import { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db/client";
import type { Perm } from "@/lib/access";
import { AppError } from "@/lib/core";
import type { Lang } from "@/lib/labels";
import { readSession } from "./services/auth";
export const COOKIE = process.env.APP_URL?.startsWith("https") ? "__Host-ph" : "ph";
/** The last hop is the one our own reverse proxy (or the server itself) added; earlier ones can be forged. */
export const clientIp = async () => (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
export const baseUrl = async () => { if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, ""); const h = await headers(); return `http://${h.get("host") ?? "localhost:3000"}`; };
export const session = cache(async () => readSession(db, (await cookies()).get(COOKIE)?.value, await clientIp()));
export const adminLang = cache(async (): Promise<Lang> => ((await cookies()).get("lang")?.value === "en" ? "en" : "ar"));
/** Page guard: signed in, password set, and holding at least one of the permissions. */
export async function guard(...perms: Perm[]) {
  const x = await session(), l = await adminLang(); if (!x) redirect("/admin/login"); if (x.employee.mustChangePassword) redirect("/admin/account");
  if (perms.length && !perms.some((p) => x.actor.perms.has(p))) notFound(); return { a: x.actor, me: x.employee, sessionId: x.sessionId, l, t: (ar: string, en: string) => (l === "ar" ? ar : en), can: (p: Perm) => x.actor.perms.has(p) };
}
export type Ctx = Awaited<ReturnType<typeof guard>>;
/** Turn any failure into a sentence for people. Unknown errors are logged, not shown. */
export function explain(e: unknown): { ar: string; en: string; code: string } {
  if (e instanceof AppError) return { ar: e.ar, en: e.en, code: e.code }; const c = ((e as { cause?: unknown }).cause ?? e) as { code?: string; constraint?: string; message?: string };
  if (c.constraint === "room_no_overlap" || c.constraint === "one_inhouse_per_room") return { ar: "الغرفة مشغولة في هذه الفترة", en: "This room is taken in that period", code: "OVERLAP" }; if (c.constraint === "venue_no_overlap") return { ar: "المكان محجوز في هذا الوقت", en: "This venue is booked at that time", code: "OVERLAP" };
  if (c.message?.includes("DAY_CLOSED")) return { ar: "هذا اليوم مقفل محاسبياً", en: "This day is closed in the accounts", code: "DAY_CLOSED" }; if (c.code === "23505") return { ar: "هذه القيمة مسجلة من قبل", en: "This value already exists", code: "DUPLICATE" }; if (c.code === "23503") return { ar: "العنصر مرتبط بسجلات أخرى", en: "This is linked to other records", code: "LINKED" }; if (c.code === "23514") return { ar: "قيمة خارج الحدود المسموحة", en: "A value is outside the allowed range", code: "RANGE" };
  console.error(e); return { ar: "تعذر إكمال العملية. حاول مرة أخرى", en: "This could not be completed. Try again", code: "UNKNOWN" };
}
