import { randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { s, type Tx } from "@/db/client";
import { fail } from "@/lib/core";
import type { Perm } from "@/lib/access";

export type Actor = { id: string | null; name: string; perms: Set<string>; departments: Set<string>; ip?: string };
const actor = (name: string, perms: Perm[]): Actor => ({ id: null, name, perms: new Set(perms), departments: new Set() });
/** Used only by the public website flows; never built from a session. */
export const WEBSITE = actor("Website", ["reservations.manage", "visitors.manage", "services.operate", "events.manage", "departments.all"]);
/** A guest staying in the hotel, using the room-service page. The service limits it to their own room. */
export const GUEST = actor("Guest", ["orders.operate", "housekeeping.operate", "maintenance.operate", "departments.all"]);
export const SYSTEM = actor("System", ["reservations.manage", "whatsapp.operate"]);

export const can = (a: Actor, p: Perm) => a.perms.has(p);
export const canDept = (a: Actor, d: string) => a.perms.has("departments.all") || a.departments.has(d);
export function need(a: Actor, ...ps: Perm[]) { if (!ps.some((p) => a.perms.has(p))) fail("ليست لديك صلاحية لهذا الإجراء", "You do not have permission for this action", "FORBIDDEN"); }
export function needDept(a: Actor, d: string) { if (!canDept(a, d)) fail("هذا القسم خارج صلاحياتك", "This department is outside your access", "FORBIDDEN"); }

export const token = () => randomBytes(24).toString("base64url");
export async function audit(tx: Tx, a: Actor, action: string, entityType?: string, entityId?: string, details?: unknown) {
  await tx.insert(s.auditLogs).values({ actorId: a.id, actorName: a.name, action, entityType, entityId, details: details ?? null, ip: a.ip });
}
/** Gap-free yearly sequence: the counter row is locked until the transaction ends. */
export async function nextNumber(tx: Tx, prefix: string, day: string) {
  const key = `${prefix}-${day.slice(0, 4)}`;
  const [r] = await tx.insert(s.counters).values({ key, value: 1 }).onConflictDoUpdate({ target: s.counters.key, set: { value: sql`${s.counters.value} + 1` } }).returning();
  return `${key}-${String(r.value).padStart(5, "0")}`;
}
export async function property(tx: Tx) { const [p] = await tx.select().from(s.properties).limit(1); return p ?? fail("يجب إكمال معالج الإعداد أولاً", "Complete the setup wizard first", "NO_PROPERTY"); }
export async function setting<T>(tx: Tx, key: string, fallback: T): Promise<T> {
  const [r] = await tx.select().from(s.systemSettings).where(eq(s.systemSettings.key, key)); return r ? { ...(fallback as object), ...(r.value as object) } as T : fallback;
}
export async function saveSetting(tx: Tx, a: Actor, key: string, value: unknown) {
  await tx.insert(s.systemSettings).values({ key, value, updatedBy: a.id }).onConflictDoUpdate({ target: s.systemSettings.key, set: { value, updatedBy: a.id, updatedAt: new Date() } });
  await audit(tx, a, "settings.update", "setting", key, value);
}
