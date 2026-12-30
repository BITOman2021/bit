import { AuthForm } from "@/components/form";
import { AuthShell } from "@/components/authshell";
import { tx } from "@/components/ui";
import { setPassword } from "@/server/actions/act";
import { adminLang } from "@/server/web";
export const metadata = { referrer: "no-referrer" as const };
export default async function P({ params }: { params: Promise<{ token: string }> }) { const { token } = await params, l = await adminLang(), t = (a: string, e: string) => (l === "ar" ? a : e); return <AuthShell l={l} title={t("تعيين كلمة مرور جديدة", "Set a new password")}><AuthForm action={setPassword.bind(null, token)} submit={t("حفظ كلمة المرور", "Save password")} tx={tx(l)} fields={[{ n: "password", label: t("كلمة المرور الجديدة", "New password"), t: "password", help: t("12 حرفاً على الأقل", "At least 12 characters") }]} /></AuthShell>; }
