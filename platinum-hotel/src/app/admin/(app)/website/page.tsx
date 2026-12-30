import { desc } from "drizzle-orm";
import { Files } from "@/components/files";
import { Num, Op, OpInline, Page, Pill, Section, Table } from "@/components/ui";
import { db, s } from "@/db/client";
import { fmtDate, omr } from "@/lib/core";
import { siteContent } from "@/server/services/setup";
import { guard } from "@/server/web";
export default async function P() {
  const c = await guard("content.manage"), { t, l } = c, content = await siteContent(db), promos = await db.select().from(s.promotions).orderBy(desc(s.promotions.createdAt));
  return <Page title={t("الموقع والعروض", "Website and offers")} actions={<a className="btn btn-line" href={`/${l}`} target="_blank" rel="noreferrer">{t("فتح الموقع", "Open website")}</a>}><Section title={t("نصوص الموقع", "Website text")}><p className="mb-4 text-sm text-mute">{t("يظهر في الموقع ما تكتبه هنا فقط. القسم الفارغ لا يظهر.", "The website shows only what you write here. An empty section stays hidden.")}</p><OpInline c={c} op="content.save" set={content} /></Section>
    <Section pad={false} title={t("العروض", "Offers")} actions={c.can("rooms.manage") && <Op c={c} op="promo.save" text={t("إضافة عرض", "Add offer")} />}><Table empty={t("لا توجد عروض", "No offers")} head={[t("العرض", "Offer"), t("الرمز", "Code"), t("الخصم", "Discount"), t("فترة الوصول", "Arrivals"), { h: t("الاستخدام", "Used"), end: true }, "", ""]} rows={promos.map((p) => [l === "ar" ? p.nameAr : p.nameEn, <Num key="c">{p.code}</Num>, <Num key="v">{p.type === "percent" ? `${p.value / 100}%` : omr(p.value)}</Num>, `${fmtDate(p.startDate, l)} – ${fmtDate(p.endDate, l)}`, <Num key="u">{p.usedCount}{p.maxUses ? ` / ${p.maxUses}` : ""}</Num>, !p.active && <Pill key="i">{t("موقوف", "Inactive")}</Pill>, c.can("rooms.manage") && <Op key="e" c={c} op="promo.save" text={t("تعديل", "Edit")} set={{ ...p, value: p.type === "percent" ? String(p.value / 100) : omr(p.value) }} />])} /></Section><Files c={c} type="site" id="gallery" title={t("معرض الصور", "Photo gallery")} photos /></Page>;
}
