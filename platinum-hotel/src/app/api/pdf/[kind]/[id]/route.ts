import { eq, sql } from "drizzle-orm";
import { db, s } from "@/db/client";
import { fmtDate, fmtDateTime, money } from "@/lib/core";
import { label } from "@/lib/labels";
import type { Perm } from "@/lib/access";
import { one } from "@/server/q";
import { property } from "@/server/services/context";
import { folioTotals } from "@/server/services/finance";
import { bookingHtml, eventDocHtml, invoiceHtml, receiptHtml, renderPdf } from "@/server/services/pdf";
import { allow } from "@/server/services/auth";
import { baseUrl, clientIp, explain, session } from "@/server/web";
const no = (n = 404) => new Response(n === 403 ? "Forbidden" : "Not found", { status: n });
/** Staff documents need a permission. `booking` and `pass` are opened by guests with the secret link they were given. */
const NEED: Record<string, Perm[]> = { invoice: ["finance.view", "frontdesk.operate", "finance.collect"], receipt: ["finance.view", "frontdesk.operate", "finance.collect"], "event-doc": ["events.view", "events.manage"], reservation: ["reservations.view", "reservations.manage", "frontdesk.operate"], ticket: ["visitors.manage"] };
export async function GET(req: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params, l = new URL(req.url).searchParams.get("l") === "en" ? "en" as const : "ar" as const, t = (a: string, e: string) => (l === "ar" ? a : e), guest = kind === "booking" || kind === "pass";
  if (guest) { if (!/^[\w-]{32}$/.test(id)) return no(); if (!(await allow(db, `pdf:${await clientIp()}`, 30, 600))) return new Response("Too many requests", { status: 429 }); } else { const x = await session(); if (!x || x.employee.mustChangePassword || !Object.hasOwn(NEED, kind) || !NEED[kind].some((p) => x.actor.perms.has(p))) return no(403); if (!/^[0-9a-f-]{36}$/.test(id)) return no(); }
  try {
    const h = (await property(db)) as never as Record<string, string | null>, base = await baseUrl(); let html = "", name = kind;
    if (kind === "invoice") { const [i] = await db.select().from(s.invoices).where(eq(s.invoices.id, id)); if (!i) return no(); html = invoiceHtml(i, l); name = i.number; }
    else if (kind === "receipt") { const [p] = await db.select().from(s.payments).where(eq(s.payments.id, id)); if (!p) return no(); const [f] = await db.select().from(s.folios).where(eq(s.folios.id, p.folioId)); html = receiptHtml(p, f, h, l, label("method", p.method, l)); name = p.number; }
    else if (kind === "event-doc") { const [d] = await db.select().from(s.eventDocuments).where(eq(s.eventDocuments.id, id)); if (!d) return no(); html = eventDocHtml(d, h, l); name = d.number; }
    else if (kind === "reservation" || kind === "booking") {
      const [r] = await db.select({ r: s.reservations, g: s.guests }).from(s.reservations).innerJoin(s.guests, eq(s.guests.id, s.reservations.guestId)).where(eq(guest ? s.reservations.accessToken : s.reservations.id, id)); if (!r) return no();
      const rooms = (await one(sql`select string_agg(n||' × '||nm, '، ') x from (select count(*) n,case when ${l}='ar' then t.name_ar else t.name_en end nm from reservation_rooms rr join room_types t on t.id=rr.room_type_id where rr.reservation_id=${r.r.id} group by 2) q`))?.x, paid = (await folioTotals(db, r.r.folioId)).paid;
      html = await bookingHtml({ ref: r.r.ref, status: label("reservation", r.r.status, l), guest: r.g.fullName, title: r.r.status === "pending" ? t("طلب حجز", "Booking request") : t("تأكيد الحجز", "Booking confirmation"), total: r.r.estimatedTotal, link: `${base}/${l}/reservation/${r.r.accessToken}`, lines: [[t("الوصول", "Arrival"), `${fmtDate(r.r.checkIn, l)} ${h.checkInTime ?? ""}`], [t("المغادرة", "Departure"), `${fmtDate(r.r.checkOut, l)} ${h.checkOutTime ?? ""}`], [t("الغرف", "Rooms"), l === "en" ? String(rooms).replaceAll("،", ",") : rooms], [t("النزلاء", "Guests"), t(`${r.r.adults} بالغ، ${r.r.children} طفل`, `${r.r.adults} adults, ${r.r.children} children`)], [t("المدفوع", "Paid"), money(paid, l)]] }, h, l); name = r.r.ref;
    } else {
      const [k] = await db.select({ k: s.visitorTickets, v: s.visitors, sv: s.services }).from(s.visitorTickets).innerJoin(s.visitors, eq(s.visitors.id, s.visitorTickets.visitorId)).innerJoin(s.services, eq(s.services.id, s.visitorTickets.serviceId)).where(eq(guest ? s.visitorTickets.accessToken : s.visitorTickets.id, id)); if (!k) return no(); const f = await folioTotals(db, k.k.folioId);
      html = await bookingHtml({ ref: k.k.number, status: label("ticket", k.k.status, l), guest: k.v.fullName, title: t("تذكرة دخول", "Entry ticket"), total: f.charges || (await estimate(k.k, k.sv)), link: `${base}/${l}/ticket/${k.k.accessToken}`, lines: [[t("الخدمة", "Service"), t(k.sv.nameAr, k.sv.nameEn)], [t("الدخول", "Entry"), fmtDateTime(k.k.startsAt, l)], [t("حتى", "Until"), fmtDateTime(k.k.endsAt, l)], [t("العدد", "People"), t(`${k.k.adults} بالغ، ${k.k.children} طفل`, `${k.k.adults} adults, ${k.k.children} children`)], [t("المدفوع", "Paid"), money(f.paid, l)]] }, h, l); name = k.k.number;
    }
    return new Response(new Uint8Array(await renderPdf(html, { locale: l })), { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${name}.pdf"`, "cache-control": "private, no-store" } });
  } catch (e) { return new Response(explain(e)[l], { status: 500 }); }
}
async function estimate(k: { adults: number; children: number }, v: { price: number; childPrice: number | null }) { const { computeTax, taxSettings } = await import("@/server/services/finance"), t = await taxSettings(db); return (k.adults ? computeTax(v.price * k.adults, t).total : 0) + (k.children ? computeTax((v.childPrice ?? v.price) * k.children, t).total : 0); }
