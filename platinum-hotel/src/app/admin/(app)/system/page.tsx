import { desc } from "drizzle-orm";
import { DL, Do, Note, Num, Page, Pill, Section, Table } from "@/components/ui";
import { db, s } from "@/db/client";
import { fmtDateTime } from "@/lib/core";
import { mailConfigured, waConfig } from "@/server/services/messaging";
import { guard } from "@/server/web";
export default async function P() {
  const c = await guard("system.backup", "property.manage"), { t, l } = c, b = await db.select().from(s.backupRuns).orderBy(desc(s.backupRuns.createdAt)).limit(30), ok = b.find((x) => x.status === "ok"), wa = waConfig(), on = (x: boolean) => (x ? <Pill t="good">{t("مضبوط", "Configured")}</Pill> : <Pill t="warn">{t("غير مربوط", "Not connected")}</Pill>);
  return <Page title={t("النظام والنسخ الاحتياطي", "System and backups")} actions={<Do c={c} op="backup.run" cls="btn btn-main" />}>{(!ok || Date.now() - +ok.createdAt > 36 * 36e5) && <Note t="warn">{t("لا توجد نسخة احتياطية ناجحة خلال آخر 36 ساعة.", "There has been no successful backup in the last 36 hours.")}</Note>}
    <Section title={t("الربط الخارجي", "External connections")}><DL items={[[t("واتساب للأعمال (Meta)", "WhatsApp Business (Meta)"), on(!!wa.canSend)], [t("استقبال رسائل واتساب", "WhatsApp incoming messages"), on(!!(wa.secret && wa.verify))], [t("البريد الإلكتروني (SMTP)", "Email (SMTP)"), on(mailConfigured())], [t("بوابة دفع إلكتروني", "Online payment gateway"), <Pill key="p">{t("تحتاج عقداً مع مزوّد دفع", "Needs a contract with a payment provider")}</Pill>], [t("منصات الحجز (OTA)", "Booking platforms (OTA)"), <Pill key="o">{t("تُسجَّل حجوزاتها يدوياً", "Their bookings are entered by hand")}</Pill>]]} /></Section>
    <Section pad={false} title={t("النسخ الاحتياطية", "Backups")}><Table empty={t("لا توجد نسخ بعد", "No backups yet")} head={[t("الوقت", "Time"), t("الملف", "File"), { h: t("الحجم (KB)", "Size (KB)"), end: true }, t("الحالة", "Status"), "SHA-256"]} rows={b.map((x) => [fmtDateTime(x.createdAt, l), <Num key="f">{x.file}</Num>, <Num key="s">{x.size ? Math.round(x.size / 1024) : ""}</Num>, x.status === "ok" ? <Pill key="p" t="good">{t("ناجحة", "Successful")}</Pill> : <span key="p" dir="ltr" className="text-xs text-bad">{x.error}</span>, <code key="h" dir="ltr" className="text-xs text-mute">{x.sha256?.slice(0, 16)}</code>])} /></Section></Page>;
}
