import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/form";
import { AuthShell } from "@/components/authshell";
import { tx } from "@/components/ui";
import { signIn } from "@/server/actions/act";
import { adminLang, session } from "@/server/web";
export default async function P() { if (await session()) redirect("/admin"); const l = await adminLang(), t = (a: string, e: string) => (l === "ar" ? a : e); return <AuthShell l={l} title={t("تسجيل دخول الموظفين", "Staff sign in")}><AuthForm action={signIn} submit={t("تسجيل الدخول", "Sign in")} tx={tx(l)} fields={[{ n: "email", label: t("البريد الإلكتروني", "Email"), t: "email" }, { n: "password", label: t("كلمة المرور", "Password"), t: "password" }]} /><Link href="/admin/forgot" className="mt-4 inline-block text-sm text-gold hover:underline">{t("نسيت كلمة المرور؟", "Forgot your password?")}</Link></AuthShell>; }
