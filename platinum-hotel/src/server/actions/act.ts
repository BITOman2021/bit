"use server";
import { after } from "next/server";
import { cookies, headers } from "next/headers";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/db/client";
import { fail } from "@/lib/core";
import { opOf, parse } from "../ops";
import * as Auth from "../services/auth";
import { processOutbox } from "../services/messaging";
import { adminLang, baseUrl, clientIp, COOKIE, explain, session } from "../web";

export type Result = { ok: boolean; msg?: string; to?: string; show?: string; at: number } | null;
/** The only entry point for staff actions. The browser names an operation; everything else is decided here. */
export async function act(name: string, _prev: Result, fd: FormData): Promise<Result> {
  const l = await adminLang(), say = (x: { ar?: string; en?: string }) => (l === "ar" ? x.ar : x.en), x = await session(); if (!x) return { ok: false, msg: l === "ar" ? "انتهت الجلسة. سجّل الدخول من جديد" : "Your session ended. Sign in again", to: "/admin/login", at: Date.now() };
  try {
    const op = opOf(name); if (!op) return fail("عملية غير معروفة", "Unknown operation"); if (op.perm.length && !op.perm.some((p) => x.actor.perms.has(p))) fail("ليست لديك صلاحية لهذا الإجراء", "You do not have permission for this action", "FORBIDDEN"); if (x.employee.mustChangePassword && name !== "account.password") fail("غيّر كلمة المرور أولاً", "Change your password first");
    const v = parse(op.f, fd), key = String(fd.get("_key") ?? "").slice(0, 64), ctx = { sessionId: x.sessionId, baseUrl: await baseUrl() };
    // the same form submitted twice (double click, network retry) runs once; a failed attempt releases the key
    const once = async (t: Parameters<typeof Auth.allow>[0]) => { if (key && !(await Auth.allow(t, `form:${x.actor.id}:${key}`, 1, 86400))) fail("تم تنفيذ هذا الإجراء من قبل", "This was already submitted", "REPEATED"); };
    const r = (op.raw ? await op.run(db, x.actor, v, ctx) : await db.transaction(async (t) => { await once(t); return op.run(t, x.actor, v, ctx); })) as { to?: string; show?: string; ar?: string; en?: string } | undefined;
    refresh(); after(() => processOutbox().catch((e) => console.error("outbox", e))); const own = r && typeof r === "object" && ("to" in r || "ar" in r || "show" in r) && !("folioId" in r) ? r : {}; return { ok: true, msg: say(own) ?? (l === "ar" ? "تم" : "Done"), to: own.to, show: own.show, at: Date.now() };
  } catch (e) { return { ok: false, msg: say(explain(e)), at: Date.now() }; }
}
export async function signIn(_p: Result, fd: FormData): Promise<Result> {
  const r = await db.transaction(async (t) => Auth.login(t, { email: String(fd.get("email") ?? ""), password: String(fd.get("password") ?? "").slice(0, 200), ip: await clientIp(), userAgent: (await headers()).get("user-agent") ?? undefined })); if (!r.ok) return { ok: false, msg: (await adminLang()) === "ar" ? r.ar : r.en, at: Date.now() };
  (await cookies()).set(COOKIE, r.token, { httpOnly: true, sameSite: "lax", secure: COOKIE.startsWith("__Host"), path: "/", maxAge: Auth.SESSION_HOURS * 3600 }); redirect("/admin");
}
export async function signOut() { const c = await cookies(), t = c.get(COOKIE)?.value; if (t) await Auth.logout(db, t); c.delete({ name: COOKIE, path: "/", secure: COOKIE.startsWith("__Host") }); redirect("/admin/login"); }
export async function forgot(_p: Result, fd: FormData): Promise<Result> { const l = await adminLang(); await db.transaction(async (t) => Auth.requestReset(t, { email: String(fd.get("email") ?? ""), ip: await clientIp(), baseUrl: await baseUrl(), language: l })); after(() => processOutbox().catch((e) => console.error("outbox", e))); return { ok: true, msg: l === "ar" ? "إذا كان البريد مسجلاً فسيصله رابط صالح لساعة واحدة. إن لم يصل، اطلب رابطاً من مدير النظام" : "If this email is registered, a link valid for one hour is on its way. If it does not arrive, ask the administrator for a link", at: Date.now() }; }
export async function setPassword(token: string, _p: Result, fd: FormData): Promise<Result> { const l = await adminLang(); try { if (!(await Auth.allow(db, `setpw:${await clientIp()}`, 20, 900))) fail("محاولات كثيرة", "Too many attempts"); await db.transaction((t) => Auth.resetPassword(t, { token, password: String(fd.get("password") ?? "") })); return { ok: true, msg: l === "ar" ? "تم تعيين كلمة المرور. سجّل الدخول" : "Password set. Sign in now", to: "/admin/login", at: Date.now() }; } catch (e) { const x = explain(e); return { ok: false, msg: l === "ar" ? x.ar : x.en, at: Date.now() }; } }
export async function setLang(fd: FormData) { (await cookies()).set("lang", fd.get("lang") === "en" ? "en" : "ar", { path: "/", maxAge: 31536000, sameSite: "lax" }); refresh(); }
