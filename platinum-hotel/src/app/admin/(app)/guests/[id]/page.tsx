import { eq, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Files } from "@/components/files";
import { A, Badge, DL, Money, Num, Op, Page, Pill, Section, Table } from "@/components/ui";
import { db, s } from "@/db/client";
import { fmtDate } from "@/lib/core";
import { label } from "@/lib/labels";
import { q } from "@/server/q";
import { guard } from "@/server/web";
export default async function P({ params }: { params: Promise<{ id: string }> }) {
  const c = await guard("reservations.view", "reservations.manage", "frontdesk.operate"), { t, l } = c, { id } = await params; if (!/^[0-9a-f-]{36}$/.test(id)) notFound(); const [g] = await db.select().from(s.guests).where(eq(s.guests.id, id)); if (!g) notFound(); const stays = await q(sql`select id,ref,status,check_in::text ci,check_out::text co,estimated_total from reservations where guest_id=${id} order by check_in desc limit 50`);
  return <Page title={<>{g.fullName} {g.vip && <Pill t="info">{t("مميز", "VIP")}</Pill>} {g.blocked && <Pill t="bad">{t("محظور", "Blocked")}</Pill>}</>} back={["/admin/guests", t("النزلاء", "Guests")]} actions={<Op c={c} op="guest.save" text={t("تعديل", "Edit")} set={{ ...g }} cls="btn btn-line" />}><Section title={t("البيانات", "Details")}><DL items={[[t("الهاتف", "Phone"), g.phone && <Num>{g.phone}</Num>], [t("البريد", "Email"), g.email], [t("الجنسية", "Nationality"), g.nationality], [t("نوع الهوية", "ID type"), label("idType", g.idType, l)], [t("رقم الهوية", "ID number"), g.idNumber && <Num>{g.idNumber}</Num>], [t("تاريخ الميلاد", "Date of birth"), g.dateOfBirth && fmtDate(g.dateOfBirth, l)], [t("ملاحظات", "Notes"), g.notes]]} /></Section><Section pad={false} title={t("الإقامات", "Stays")}><Table empty={t("لا توجد حجوزات", "No bookings")} head={[t("الحجز", "Booking"), t("الوصول", "Arrival"), t("المغادرة", "Departure"), t("الحالة", "Status"), { h: t("الإجمالي", "Total"), end: true }]} rows={stays.map((r) => [<A key="a" href={`/admin/reservations/${r.id}`}><Num>{r.ref}</Num></A>, fmtDate(r.ci, l), fmtDate(r.co, l), <Badge key="s" g="reservation" k={r.status} l={l} />, <Money key="m" v={r.estimated_total} />])} /></Section>{c.can("frontdesk.operate") && <Files c={c} type="guest" id={id} title={t("نسخ الهوية والمستندات", "ID copies and documents")} />}</Page>;
}
