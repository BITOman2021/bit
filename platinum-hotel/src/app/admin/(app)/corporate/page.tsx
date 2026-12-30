import { sql } from "drizzle-orm";
import { A, Money, Num, Op, Page, Pill, Section, Table } from "@/components/ui";
import { q } from "@/server/q";
import { guard } from "@/server/web";
export default async function P() {
  const c = await guard("corporate.manage", "finance.view"), { t } = c, rows = await q(sql`select a.*,(coalesce((select sum(ch.total) from charges ch join folios f on f.id=ch.folio_id where f.corporate_id=a.id),0)-coalesce((select sum(p.amount) from payments p join folios f on f.id=p.folio_id where f.corporate_id=a.id),0))::bigint::int bal from corporate_accounts a order by active desc,name`);
  return <Page title={t("حسابات الشركات", "Company accounts")} actions={<Op c={c} op="corp.save" text={t("إضافة شركة", "Add company")} cls="btn btn-main" />}><Section pad={false}><Table empty={t("لا توجد حسابات شركات", "No company accounts yet")} head={[t("الشركة", "Company"), t("المسؤول", "Contact"), { h: t("الخصم", "Discount"), end: true }, { h: t("الحد الائتماني", "Credit limit"), end: true }, { h: t("الرصيد المستحق", "Balance due"), end: true }, ""]} rows={rows.map((r) => [<A key="a" href={`/admin/corporate/${r.id}`}>{r.name}</A>, <span key="c">{r.contact_name}<span className="block text-xs text-mute"><Num>{r.phone}</Num></span></span>, <Num key="d">{r.discount_bp / 100}%</Num>, <Money key="l" v={r.credit_limit} />, <Money key="b" v={r.bal} strong />, !r.active && <Pill key="x">{t("غير مفعّل", "Inactive")}</Pill>])} /></Section></Page>;
}
