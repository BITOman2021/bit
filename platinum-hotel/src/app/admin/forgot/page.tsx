import Link from "next/link";
import { AuthForm } from "@/components/form";
import { AuthShell } from "@/components/authshell";
import { tx } from "@/components/ui";
import { forgot } from "@/server/actions/act";
import { adminLang } from "@/server/web";
export default async function P() { const l = await adminLang(), t = (a: string, e: string) => (l === "ar" ? a : e); return <AuthShell l={l} title={t("إعادة تعيين كلمة المرور", "Reset your password")}><AuthForm action={forgot} submit={t("إرسال الرابط", "Send the link")} tx={tx(l)} fields={[{ n: "email", label: t("البريد الإلكتروني", "Email"), t: "email" }]} /><Link href="/admin/login" className="mt-4 inline-block text-sm text-gold hover:underline">{t("العودة لتسجيل الدخول", "Back to sign in")}</Link></AuthShell>; }
