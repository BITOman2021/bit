import { createHash } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { and, eq, isNull, ne, sql } from "drizzle-orm";
import { s, type Tx } from "@/db/client";
import { fail, normalizePhone } from "@/lib/core";
import { audit, need, token, type Actor } from "./context";
import { notify } from "./notify";

const sha = (t: string) => createHash("sha256").update(t).digest("hex");
export const SESSION_HOURS = 12, IDLE_MINUTES = 120;
const MAX_FAILS = 5, LOCK_MINUTES = 15;
export function checkPassword(p: string) { if (p.length < 12 || p.length > 200) fail("كلمة المرور يجب ألا تقل عن 12 حرفاً", "The password must have at least 12 characters", "WEAK"); if (new Set(p).size < 5) fail("كلمة المرور سهلة التخمين", "The password is too easy to guess", "WEAK"); }
export const hashPassword = (p: string) => hash(p, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
let dummy: Promise<string> | undefined;

/** Counts one attempt; false when the limit for the window is used up. */
export async function allow(tx: Tx, key: string, max: number, windowSec: number) {
  const r = await tx.execute<{ count: number }>(sql`insert into rate_limits(key,count,reset_at) values(${key},1,now()+make_interval(secs=>${windowSec})) on conflict(key) do update set count=case when rate_limits.reset_at<now() then 1 else rate_limits.count+1 end, reset_at=case when rate_limits.reset_at<now() then excluded.reset_at else rate_limits.reset_at end returning count`);
  return r.rows[0].count <= max;
}
const badLogin = { ok: false as const, ar: "البريد أو كلمة المرور غير صحيحة", en: "The email or password is not correct" }, slow = { ok: false as const, ar: "محاولات كثيرة، حاول بعد 15 دقيقة", en: "Too many attempts. Try again in 15 minutes" };
/** Returns a result instead of throwing, so failed-attempt counters are saved. */
export async function login(tx: Tx, v: { email: string; password: string; ip: string; userAgent?: string }) {
  if (!(await allow(tx, `login:${v.ip}`, 30, 900))) return slow;
  const [e] = await tx.select().from(s.employees).where(eq(s.employees.email, v.email.trim().toLowerCase())).for("update");
  // same work for unknown accounts, so timing does not reveal which emails exist
  dummy ??= hashPassword(token()); const ok = await verify(e?.passwordHash ?? (await dummy), v.password).catch(() => false);
  if (e?.lockedUntil && e.lockedUntil > new Date()) return slow;
  if (!e || !e.active || !e.passwordHash || !ok) { if (e) { const n = e.failedLogins + 1, lock = n >= MAX_FAILS; await tx.update(s.employees).set({ failedLogins: lock ? 0 : n, lockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 6e4) : null }).where(eq(s.employees.id, e.id)); await tx.insert(s.auditLogs).values({ actorId: e.id, actorName: e.name, action: lock ? "auth.locked" : "auth.failed", ip: v.ip }); } return badLogin; }
  await tx.update(s.employees).set({ failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() }).where(eq(s.employees.id, e.id)); const t = await startSession(tx, e.id, v.ip, v.userAgent); await tx.insert(s.auditLogs).values({ actorId: e.id, actorName: e.name, action: "auth.login", ip: v.ip }); return { ok: true as const, token: t };
}
async function startSession(tx: Tx, employeeId: string, ip: string, userAgent?: string) { const t = token(); await tx.insert(s.sessions).values({ tokenHash: sha(t), employeeId, ip, userAgent: userAgent?.slice(0, 300), expiresAt: new Date(Date.now() + SESSION_HOURS * 36e5) }); return t; }
export type Session = { actor: Actor; sessionId: string; employee: { id: string; name: string; email: string; position: string | null; mustChangePassword: boolean; roleAr: string; roleEn: string } };
/** Permissions are read on every request, so a role change or a deactivation applies at once. */
export async function readSession(tx: Tx, t: string | undefined, ip?: string): Promise<Session | null> {
  if (!t) return null; const r = await tx.execute<{ sid: string; id: string; name: string; email: string; position: string | null; must: boolean; ar: string; en: string; perms: string[]; depts: string[]; stale: boolean }>(sql`select x.id sid, e.id, e.name, e.email, e.position, e.must_change_password must, r.name_ar ar, r.name_en en, array(select permission from role_permissions where role_id=r.id) perms, array(select department from employee_departments where employee_id=e.id) depts, x.last_seen_at < now()-interval '1 minute' stale
    from sessions x join employees e on e.id=x.employee_id join roles r on r.id=e.role_id where x.token_hash=${sha(t)} and x.expires_at>now() and x.last_seen_at > now()-make_interval(mins=>${IDLE_MINUTES}) and e.active`);
  const u = r.rows[0]; if (!u) return null; if (u.stale) await tx.update(s.sessions).set({ lastSeenAt: new Date() }).where(eq(s.sessions.id, u.sid));
  return { sessionId: u.sid, actor: { id: u.id, name: u.name, perms: new Set(u.perms), departments: new Set(u.depts), ip }, employee: { id: u.id, name: u.name, email: u.email, position: u.position, mustChangePassword: u.must, roleAr: u.ar, roleEn: u.en } };
}
export const logout = (tx: Tx, t: string) => tx.delete(s.sessions).where(eq(s.sessions.tokenHash, sha(t)));
export async function revokeSessions(tx: Tx, a: Actor, employeeId: string, except?: string) { if (employeeId !== a.id) { need(a, "staff.manage"); await guardRank(tx, a, employeeId); } await tx.delete(s.sessions).where(and(eq(s.sessions.employeeId, employeeId), except ? ne(s.sessions.id, except) : undefined)); await audit(tx, a, "auth.revoke_sessions", "employee", employeeId); }
export async function changePassword(tx: Tx, a: Actor, v: { current: string; password: string; sessionId: string }) {
  const [e] = await tx.select().from(s.employees).where(eq(s.employees.id, a.id!)); if (!e?.passwordHash || !(await verify(e.passwordHash, v.current).catch(() => false))) fail("كلمة المرور الحالية غير صحيحة", "The current password is not correct"); checkPassword(v.password); if (v.current === v.password) fail("اختر كلمة مرور جديدة", "Choose a new password");
  await tx.update(s.employees).set({ passwordHash: await hashPassword(v.password), mustChangePassword: false }).where(eq(s.employees.id, e.id)); await tx.delete(s.sessions).where(and(eq(s.sessions.employeeId, e.id), ne(s.sessions.id, v.sessionId))); await audit(tx, a, "auth.change_password", "employee", e.id);
}
async function makeReset(tx: Tx, employeeId: string, hours: number, by: string | null) { const t = token(); await tx.update(s.passwordResets).set({ usedAt: new Date() }).where(and(eq(s.passwordResets.employeeId, employeeId), isNull(s.passwordResets.usedAt))); await tx.insert(s.passwordResets).values({ tokenHash: sha(t), employeeId, expiresAt: new Date(Date.now() + hours * 36e5), createdBy: by }); return t; }
/** Always answers the same way, whether or not the email exists. */
export async function requestReset(tx: Tx, v: { email: string; ip: string; baseUrl: string; language: string }) {
  if (!(await allow(tx, `reset:${v.ip}`, 5, 3600))) return; const [e] = await tx.select().from(s.employees).where(eq(s.employees.email, v.email.trim().toLowerCase())); if (!e?.active) return; const t = await makeReset(tx, e.id, 1, null);
  await notify(tx, "password_reset", { email: e.email, language: v.language }, { name: e.name, link: `${v.baseUrl}/admin/reset/${t}` }, { type: "employee", id: e.id });
}
/** A link the administrator hands over in person when email is not connected. */
export async function issueReset(tx: Tx, a: Actor, employeeId: string) { need(a, "staff.manage"); await guardRank(tx, a, employeeId); const t = await makeReset(tx, employeeId, 24, a.id); await audit(tx, a, "auth.issue_reset", "employee", employeeId); return t; }
export async function resetPassword(tx: Tx, v: { token: string; password: string }) {
  checkPassword(v.password); const [r] = await tx.select().from(s.passwordResets).where(eq(s.passwordResets.tokenHash, sha(v.token))).for("update"); if (!r || r.usedAt || r.expiresAt < new Date()) return fail("الرابط منتهي أو مستخدم. اطلب رابطاً جديداً", "This link has expired or was used. Ask for a new one", "LINK");
  await tx.update(s.passwordResets).set({ usedAt: new Date() }).where(eq(s.passwordResets.id, r.id)); await tx.update(s.employees).set({ passwordHash: await hashPassword(v.password), mustChangePassword: false, failedLogins: 0, lockedUntil: null }).where(eq(s.employees.id, r.employeeId)); await tx.delete(s.sessions).where(eq(s.sessions.employeeId, r.employeeId)); await tx.insert(s.auditLogs).values({ actorId: r.employeeId, action: "auth.reset_password" });
}

/* staff & roles: nobody can grant, or act on, more access than they hold */
const permsOf = async (tx: Tx, roleId: string) => (await tx.select().from(s.rolePermissions).where(eq(s.rolePermissions.roleId, roleId))).map((r) => r.permission);
const guardPerms = (a: Actor, perms: string[]) => { if (perms.some((p) => !a.perms.has(p))) fail("لا يمكنك منح أو تعديل صلاحيات أعلى من صلاحياتك", "You cannot grant or change access higher than your own", "ESCALATION"); };
async function guardRank(tx: Tx, a: Actor, employeeId: string) { const [e] = await tx.select().from(s.employees).where(eq(s.employees.id, employeeId)); if (!e) return fail("الموظف غير موجود", "Employee not found"); guardPerms(a, await permsOf(tx, e.roleId)); return e; }
async function guardLastAdmin(tx: Tx) { const r = await tx.execute<{ n: string }>(sql`select count(*) n from employees e join roles r on r.id=e.role_id where r.code='admin' and e.active`); if (r.rows[0].n === "0") fail("يجب أن يبقى مدير نظام واحد على الأقل", "At least one administrator must remain", "LAST_ADMIN"); }
export async function saveEmployee(tx: Tx, a: Actor, v: { id?: string; name: string; email: string; phone?: string; position?: string; roleId: string; departments: string[]; hiredOn?: string | null; active?: boolean }) {
  need(a, "staff.manage"); if (v.id) await guardRank(tx, a, v.id); guardPerms(a, await permsOf(tx, v.roleId)); const { id, departments, ...x } = v; x.email = x.email.trim().toLowerCase(); if (x.phone) x.phone = normalizePhone(x.phone);
  const [e] = id ? await tx.update(s.employees).set(x).where(eq(s.employees.id, id)).returning() : await tx.insert(s.employees).values(x).returning(); await tx.delete(s.employeeDepartments).where(eq(s.employeeDepartments.employeeId, e.id)); if (departments.length) await tx.insert(s.employeeDepartments).values(departments.map((department) => ({ employeeId: e.id, department })));
  if (x.active === false) await tx.delete(s.sessions).where(eq(s.sessions.employeeId, e.id)); await guardLastAdmin(tx); await audit(tx, a, id ? "employee.update" : "employee.create", "employee", e.id, { name: e.name, roleId: e.roleId, departments, active: e.active }); return e;
}
export async function saveRole(tx: Tx, a: Actor, v: { id?: string; nameAr: string; nameEn: string; permissions: string[] }) {
  need(a, "staff.manage"); guardPerms(a, v.permissions); let id = v.id; if (id) { const [r] = await tx.select().from(s.roles).where(eq(s.roles.id, id)); if (!r) return fail("الدور غير موجود", "Role not found"); if (r.code === "admin") fail("دور مدير النظام ثابت", "The administrator role cannot be changed"); guardPerms(a, await permsOf(tx, id)); await tx.update(s.roles).set({ nameAr: v.nameAr, nameEn: v.nameEn }).where(eq(s.roles.id, id)); await tx.delete(s.rolePermissions).where(eq(s.rolePermissions.roleId, id)); }
  else id = (await tx.insert(s.roles).values({ code: `custom_${token().slice(0, 8)}`, nameAr: v.nameAr, nameEn: v.nameEn }).returning())[0].id; if (v.permissions.length) await tx.insert(s.rolePermissions).values(v.permissions.map((permission) => ({ roleId: id, permission }))); await audit(tx, a, "role.save", "role", id, v); return id;
}
export async function createFirstAdmin(tx: Tx, v: { name: string; email: string; password: string }) {
  checkPassword(v.password); const [r] = await tx.select().from(s.roles).where(eq(s.roles.code, "admin")); const [e] = await tx.insert(s.employees).values({ name: v.name, email: v.email.trim().toLowerCase(), roleId: r.id, passwordHash: await hashPassword(v.password) }).returning(); await tx.insert(s.auditLogs).values({ actorName: "CLI", action: "employee.create_admin", entityType: "employee", entityId: e.id }); return e;
}
