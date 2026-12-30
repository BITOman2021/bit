import { label, opts, type Lang } from "@/lib/labels";
import type { UiField } from "./form";
const f = (l: Lang) => (n: string, a: string, e: string, t: string, o: Partial<UiField> = {}): UiField => ({ n, label: l === "ar" ? a : e, t, half: true, ...o });
export const who = (l: Lang): UiField[] => { const x = f(l); return [x("fullName", "الاسم الكامل", "Full name", "text", { max: 120, half: false }), x("phone", "الهاتف", "Phone", "tel", { ltr: true, help: l === "ar" ? "مثال: +968 9XXX XXXX" : "Example: +968 9XXX XXXX" }), x("email", "البريد الإلكتروني", "Email", "email", { opt: true, ltr: true })]; };
export const choices = (g: string, l: Lang) => opts(g).map(([k]) => [k, label(g, k, l)] as [string, string]);
export const when = (l: Lang, day: string, time = ""): UiField[] => { const x = f(l); return [x("day", "اليوم", "Day", "date", { value: day }), x("time", "الوقت", "Time", "time", { value: time })]; };
export const field = f;
