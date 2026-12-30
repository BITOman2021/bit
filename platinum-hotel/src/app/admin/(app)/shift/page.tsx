import { and, eq, sql } from "drizzle-orm";
import { DL, Money, Op, OpInline, Page, Section, Table } from "@/components/ui";
import { db, s } from "@/db/client";
import { DEPARTMENTS } from "@/lib/access";
import { fmtDateTime } from "@/lib/core";
import { label } from "@/lib/labels";
import { q } from "@/server/q";
import { canDept } from "@/server/services/context";
import { guard } from "@/server/web";
export default async function P() {
  const c = await guard("finance.collect"), { t, l } = c, [o] = await db.select().from(s.shifts).where(and(eq(s.shifts.employeeId, c.a.id!), sql`opened_at is not null and closed_at is null`)), dn = (x: string) => { const d = DEPARTMENTS.find((y) => y.code === x); return d ? t(d.ar, d.en) : x; };
  const sums = o ? await q(sql`select method,sum(amount)::int a,count(*)::int n from payments where shift_id=${o.id} group by 1 order by 1`) : [], past = await db.select().from(s.shifts).where(and(eq(s.shifts.employeeId, c.a.id!), sql`closed_at is not null`)).orderBy(sql`closed_at desc`).limit(20);
  return <Page title={t("صندوقي", "My cash drawer")} actions={o && <Op c={c} op="shift.close" cls="btn btn-main" note={t("عُدّ النقد فعلياً وأدخل المبلغ. سيُقارن بالمتوقع.", "Count the cash and enter the amount. It is compared with what is expected.")} />}>{o ? <><Section title={t("الصندوق مفتوح", "Drawer is open")}><DL items={[[t("القسم", "Department"), dn(o.department)], [t("فُتح في", "Opened"), fmtDateTime(o.openedAt!, l)], [t("النقد الافتتاحي", "Opening cash"), <Money key="m" v={o.openingFloat ?? 0} />]]} /></Section><Section pad={false} title={t("المقبوضات في هذه الوردية", "Taken in this shift")}><Table empty={t("لا توجد مقبوضات بعد", "Nothing taken yet")} head={[t("الطريقة", "Method"), { h: t("المبلغ", "Amount"), end: true }]} rows={sums.map((x) => [label("method", x.method, l), <Money key="m" v={x.a} strong />])} /></Section></> : <div className="max-w-md"><Section title={t("فتح الصندوق", "Open the drawer")}><OpInline c={c} op="shift.open" options={{ department: DEPARTMENTS.filter((d) => canDept(c.a, d.code)).map((d) => [d.code, t(d.ar, d.en)]) }} /></Section></div>}
    <Section pad={false} title={t("الورديات السابقة", "Past shifts")}><Table empty={t("لا توجد ورديات مغلقة", "No closed shifts")} head={[t("القسم", "Department"), t("أُغلقت في", "Closed"), { h: t("المتوقع", "Expected"), end: true }, { h: t("المعدود", "Counted"), end: true }, { h: t("الفرق", "Difference"), end: true }]} rows={past.map((x) => [dn(x.department), fmtDateTime(x.closedAt!, l), <Money key="a" v={x.expectedCash ?? 0} />, <Money key="b" v={x.countedCash ?? 0} />, <Money key="c" v={(x.countedCash ?? 0) - (x.expectedCash ?? 0)} strong />])} /></Section></Page>;
}
