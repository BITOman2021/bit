import { redirect } from "next/navigation";
import { and, desc, eq, gt } from "drizzle-orm";
import { OpForm } from "@/components/form";
import { DL, Note, Num, Page, Section, Table, tx, uiFields } from "@/components/ui";
import { OpButton } from "@/components/form";
import { db, s } from "@/db/client";
import { fmtDateTime } from "@/lib/core";
import { adminLang, session } from "@/server/web";
export default async function P() {
  const x = await session(); if (!x) redirect("/admin/login"); const l = await adminLang(), t = (a: string, e: string) => (l === "ar" ? a : e), e = x.employee, ss = await db.select().from(s.sessions).where(and(eq(s.sessions.employeeId, e.id), gt(s.sessions.expiresAt, new Date()))).orderBy(desc(s.sessions.lastSeenAt));
  return <Page title={t("حسابي", "My account")}>{e.mustChangePassword && <Note t="warn">{t("غيّر كلمة المرور لتتمكن من متابعة العمل.", "Change your password before you continue.")}</Note>}<Section><DL items={[[t("الاسم", "Name"), e.name], [t("البريد", "Email"), e.email], [t("الدور", "Role"), l === "ar" ? e.roleAr : e.roleEn]]} /></Section><div className="grid gap-5 lg:grid-cols-2"><Section title={t("كلمة المرور", "Password")}><OpForm op="account.password" fields={uiFields("account.password", l)} submit={t("تغيير كلمة المرور", "Change password")} tx={tx(l)} /></Section>
    <Section pad={false} title={t("الأجهزة المتصلة", "Signed-in devices")} actions={ss.length > 1 && <OpButton op="account.revoke" values={{}} text={t("إنهاء الجلسات الأخرى", "Sign out other devices")} tx={tx(l)} />}><Table empty="" head={[t("الجهاز", "Device"), "IP", t("آخر نشاط", "Last active")]} rows={ss.map((z) => [<span key="u" className="line-clamp-1 max-w-52" dir="ltr">{z.userAgent}</span>, <Num key="i">{z.ip}</Num>, z.id === x.sessionId ? t("هذا الجهاز", "This device") : fmtDateTime(z.lastSeenAt, l)])} /></Section></div></Page>;
}
