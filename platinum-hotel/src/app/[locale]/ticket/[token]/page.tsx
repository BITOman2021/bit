import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Band, Top } from "@/components/site";
import { db, s } from "@/db/client";
import { fmtDateTime, money } from "@/lib/core";
import { label } from "@/lib/labels";
import { folioTotals } from "@/server/services/finance";
import { langOf } from "@/server/site";
export const metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function P({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const { locale, token } = await params, l = langOf(locale), t = (a: string, e: string) => (l === "ar" ? a : e); if (!/^[\w-]{32}$/.test(token)) notFound();
  const [x] = await db.select({ k: s.visitorTickets, v: s.visitors, sv: s.services }).from(s.visitorTickets).innerJoin(s.visitors, eq(s.visitors.id, s.visitorTickets.visitorId)).innerJoin(s.services, eq(s.services.id, s.visitorTickets.serviceId)).where(eq(s.visitorTickets.accessToken, token)); if (!x) notFound(); const f = await folioTotals(db, x.k.folioId), paid = f.charges > 0 && f.balance <= 0;
  return <><Top l={l} title={x.k.status === "cancelled" ? t("أُلغيت هذه التذكرة", "This ticket was cancelled") : t("تذكرتك جاهزة", "Your ticket is ready")} lead={x.k.status === "booked" && !paid && t("ادفع عند الاستقبال قبل الدخول.", "Pay at reception before you enter.")} /><Band><div className="max-w-xl"><dl className="divide-y divide-plat-200 border-y border-plat-200">{([[t("رقم التذكرة", "Ticket number"), <b key="n" className="num">{x.k.number}</b>], [t("الحالة", "Status"), label("ticket", x.k.status, l)], [t("الاسم", "Name"), x.v.fullName], [t("الخدمة", "Service"), t(x.sv.nameAr, x.sv.nameEn)], [t("الدخول", "Entry"), fmtDateTime(x.k.startsAt, l)], [t("حتى", "Until"), fmtDateTime(x.k.endsAt, l)], [t("العدد", "People"), t(`${x.k.adults} بالغ، ${x.k.children} طفل`, `${x.k.adults} adults, ${x.k.children} children`)], [t("المدفوع", "Paid"), money(f.paid, l)]] as [string, React.ReactNode][]).map(([k, v]) => <div key={k} className="flex justify-between gap-6 py-3"><dt className="text-mute">{k}</dt><dd className="text-end">{v}</dd></div>)}</dl><a className="btn btn-main mt-8" href={`/api/pdf/pass/${token}?l=${l}`} target="_blank" rel="noreferrer">{t("تنزيل التذكرة PDF", "Download ticket PDF")}</a></div></Band></>;
}
