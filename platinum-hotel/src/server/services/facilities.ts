import { and, eq, sql } from "drizzle-orm";
import { s, type Tx } from "@/db/client";
import { fail, fmtDateTime, fmtTime, muscatDate, muscatInstant, normalizePhone } from "@/lib/core";
import { audit, need, needDept, nextNumber, property, token, WEBSITE, type Actor } from "./context";
import { folioTotals, openFolio, postCharge, recordPayment, reverseCharge } from "./finance";
import { notify } from "./notify";

export async function saveDepartment(tx: Tx, a: Actor, v: { code: string; capacity?: number | null; openTime?: string | null; closeTime?: string | null; descriptionAr?: string; descriptionEn?: string; active: boolean }) {
  need(a, "services.manage", "property.manage"); needDept(a, v.code); const { code, ...x } = v; await tx.update(s.departments).set(x).where(eq(s.departments.code, code)); await audit(tx, a, "department.update", "department", code, x);
}
export type ServiceInput = { id?: string; department: string; nameAr: string; nameEn: string; descriptionAr?: string; descriptionEn?: string; kind: "pass" | "appointment" | "transport"; passType?: "hourly" | "half_day" | "full_day" | null; price: number; childPrice?: number | null; durationMin: number; capacity?: number | null; public?: boolean; active?: boolean };
export async function saveService(tx: Tx, a: Actor, v: ServiceInput) {
  need(a, "services.manage"); needDept(a, v.department); const { id, ...x } = v; if (x.kind === "pass" && !x.passType) fail("حدد نوع التذكرة", "Choose the pass type");
  const [r] = id ? await tx.update(s.services).set(x).where(eq(s.services.id, id)).returning() : await tx.insert(s.services).values(x).returning(); await audit(tx, a, "service.save", "service", r.id, x); return r;
}
/** Lock the department and service, then check people and unit capacity for the whole slot. */
async function reserveSlot(tx: Tx, serviceId: string, startsAt: Date, people: number, needsCapacity: boolean) {
  const [sv] = await tx.select().from(s.services).where(eq(s.services.id, serviceId)); if (!sv?.active) return fail("الخدمة غير متاحة", "This service is not available");
  const [d] = await tx.select().from(s.departments).where(eq(s.departments.code, sv.department)).for("update"); if (!d.active) fail("القسم مغلق حالياً", "This department is closed");
  if (needsCapacity && !d.capacity) fail(`حدد السعة القصوى لقسم ${d.nameAr} قبل بيع التذاكر`, `Set the maximum capacity of ${d.nameEn} before selling tickets`, "NO_CAPACITY");
  let endsAt = new Date(+startsAt + sv.durationMin * 6e4);
  if (d.openTime && d.closeTime && d.closeTime > d.openTime) {
    const day = muscatDate(startsAt), close = muscatInstant(`${day}T${d.closeTime}`); if (fmtTime(startsAt) < d.openTime || startsAt >= close) fail(`ساعات العمل من ${d.openTime} إلى ${d.closeTime}`, `Opening hours are ${d.openTime} to ${d.closeTime}`, "HOURS");
    if (endsAt > close) { if (sv.kind === "pass" && sv.passType !== "hourly") endsAt = close; else fail("ينتهي الموعد بعد وقت الإغلاق", "This would end after closing time", "HOURS"); }
  }
  const used = await tx.execute<{ people: number; units: number }>(sql`select (coalesce((select sum(adults+children) from visitor_tickets where department=${d.code} and status in ('booked','inside') and starts_at<${endsAt} and ends_at>${startsAt}),0)+coalesce((select sum(persons) from service_bookings where department=${d.code} and status in ('requested','confirmed','in_progress') and starts_at<${endsAt} and ends_at>${startsAt}),0))::int people,
    (select count(*) from service_bookings where service_id=${sv.id} and status in ('requested','confirmed','in_progress') and starts_at<${endsAt} and ends_at>${startsAt})::int units`);
  if (d.capacity && used.rows[0].people + people > d.capacity) fail(`المتبقي في هذا الوقت ${Math.max(0, d.capacity - used.rows[0].people)} شخص`, `Only ${Math.max(0, d.capacity - used.rows[0].people)} places are left at this time`, "FULL");
  if (sv.kind !== "pass" && sv.capacity && used.rows[0].units >= sv.capacity) fail("هذا الموعد محجوز، اختر وقتاً آخر", "This time is taken. Choose another time", "FULL");
  return { sv, d, endsAt };
}
export type TicketInput = { serviceId: string; startsAt: Date; adults: number; children: number; partyType: "individual" | "family" | "group"; visitor: { fullName: string; phone?: string; email?: string; idNumber?: string }; source: string; language?: string; payment?: { method: "cash" | "card" | "bank_transfer"; reference?: string } };
export async function createTicket(tx: Tx, a: Actor, v: TicketInput) {
  need(a, "visitors.manage"); await property(tx); if (v.adults < 0 || v.children < 0 || v.adults + v.children < 1) fail("أدخل عدد الزوار", "Enter the number of visitors"); if (+v.startsAt < Date.now() - 36e5) fail("الوقت المختار في الماضي", "The chosen time is in the past");
  if (v.visitor.phone) v.visitor.phone = normalizePhone(v.visitor.phone);
  const { sv, d, endsAt } = await reserveSlot(tx, v.serviceId, v.startsAt, v.adults + v.children, true); needDept(a, d.code); if (sv.kind !== "pass") fail("هذه الخدمة تحجز كموعد", "This service is booked as an appointment"); if (a === WEBSITE && !sv.public) fail("الخدمة غير متاحة", "This service is not available");
  const [vis] = await tx.insert(s.visitors).values(v.visitor).returning(), f = await openFolio(tx, { kind: "visitor", title: vis.fullName });
  const [t] = await tx.insert(s.visitorTickets).values({ number: await nextNumber(tx, "VIS", muscatDate()), accessToken: token(), visitorId: vis.id, department: d.code, serviceId: sv.id, partyType: v.partyType, adults: v.adults, children: v.children, startsAt: v.startsAt, endsAt, source: v.source, folioId: f.id, createdBy: a.id }).returning();
  await audit(tx, a, "ticket.create", "visitor_ticket", t.id, { number: t.number }); if (v.payment) await payTicket(tx, a, { id: t.id, ...v.payment });
  await notify(tx, "ticket_confirmed", { phone: vis.phone, email: vis.email, language: v.language ?? "ar" }, { name: vis.fullName, ref: t.number, service: v.language === "en" ? sv.nameEn : sv.nameAr, time: fmtDateTime(t.startsAt, v.language ?? "ar") }, { type: "ticket", id: t.id }); return t;
}
async function lockTicket(tx: Tx, a: Actor, id: string) { const [t] = await tx.select().from(s.visitorTickets).where(eq(s.visitorTickets.id, id)).for("update"); if (!t) return fail("التذكرة غير موجودة", "Ticket not found"); needDept(a, t.department); return t; }
async function chargeTicket(tx: Tx, a: Actor, t: typeof s.visitorTickets.$inferSelect) {
  const [x] = await tx.select().from(s.charges).where(and(eq(s.charges.sourceType, "ticket"), eq(s.charges.sourceId, t.id))).limit(1); if (x) return;
  const [sv] = await tx.select().from(s.services).where(eq(s.services.id, t.serviceId)), [d] = await tx.select().from(s.departments).where(eq(s.departments.code, t.department));
  const base = { folioId: t.folioId, category: d.revenueCategory, department: d.code, sourceType: "ticket", sourceId: t.id };
  if (t.adults) await postCharge(tx, a, { ...base, ar: `${sv.nameAr} (بالغ)`, en: `${sv.nameEn} (adult)`, quantity: t.adults, unitPrice: sv.price }); if (t.children) await postCharge(tx, a, { ...base, ar: `${sv.nameAr} (طفل)`, en: `${sv.nameEn} (child)`, quantity: t.children, unitPrice: sv.childPrice ?? sv.price });
}
export async function payTicket(tx: Tx, a: Actor, v: { id: string; method: "cash" | "card" | "bank_transfer"; reference?: string }) {
  const t = await lockTicket(tx, a, v.id); if (t.status === "cancelled") fail("التذكرة ملغاة", "This ticket is cancelled"); await chargeTicket(tx, a, t); const { balance } = await folioTotals(tx, t.folioId); if (balance <= 0) return; return recordPayment(tx, a, { folioId: t.folioId, amount: balance, method: v.method, reference: v.reference });
}
export async function moveTicket(tx: Tx, a: Actor, v: { id: string; to: "inside" | "completed" | "cancelled" }) {
  need(a, "visitors.manage"); const t = await lockTicket(tx, a, v.id);
  if (v.to === "inside") { if (t.status !== "booked") fail("التذكرة مستخدمة أو ملغاة", "This ticket is already used or cancelled"); if (muscatDate(t.startsAt) !== muscatDate()) fail("التذكرة ليست لهذا اليوم", "This ticket is not for today"); await chargeTicket(tx, a, t); if ((await folioTotals(tx, t.folioId)).balance > 0) fail("التذكرة غير مدفوعة", "This ticket is not paid", "UNPAID"); }
  if (v.to === "completed" && t.status !== "inside") fail("الزائر لم يدخل بعد", "The visitor has not entered yet"); if (v.to === "cancelled") { if (t.status !== "booked") fail("لا يمكن إلغاء تذكرة مستخدمة", "A used ticket cannot be cancelled"); await reverseAll(tx, a, "ticket", t.id); }
  await tx.update(s.visitorTickets).set({ status: v.to, ...(v.to === "inside" ? { enteredAt: new Date() } : v.to === "completed" ? { leftAt: new Date() } : {}) }).where(eq(s.visitorTickets.id, t.id)); await audit(tx, a, `ticket.${v.to}`, "visitor_ticket", t.id);
}
export async function reverseAll(tx: Tx, a: Actor, type: string, id: string) {
  const rows = await tx.select().from(s.charges).where(and(eq(s.charges.sourceType, type), eq(s.charges.sourceId, id))); if (!rows.length) return; need(a, "finance.refund"); const done = new Set(rows.map((r) => r.reversalOf)); for (const c of rows) if (!c.reversalOf && !done.has(c.id)) await reverseCharge(tx, a, c.id, "إلغاء / Cancelled");
}
/** The folio a department sale lands on: the guest's room account, or a new account of its own. */
export async function targetFolio(tx: Tx, v: { reservationId?: string | null; kind: "service" | "order"; title: string; guestId?: string | null }) {
  if (!v.reservationId) return openFolio(tx, { kind: v.kind, title: v.title, guestId: v.guestId }); const [r] = await tx.select().from(s.reservations).where(eq(s.reservations.id, v.reservationId)); if (!r || r.status !== "checked_in") return fail("الترحيل على الغرفة متاح للنزلاء المقيمين فقط", "Only in-house guests can charge to their room", "NOT_IN_HOUSE"); return (await tx.select().from(s.folios).where(eq(s.folios.id, r.folioId)))[0];
}
export type BookingInput = { serviceId: string; startsAt: Date; persons: number; customerName: string; customerPhone?: string; reservationId?: string | null; staffId?: string | null; source: string; language?: string; details?: { pickup?: string; dropoff?: string; flight?: string; vehicle?: string; notes?: string } };
export async function createBooking(tx: Tx, a: Actor, v: BookingInput) {
  need(a, "services.operate"); await property(tx); if (v.persons < 1) fail("أدخل عدد الأشخاص", "Enter the number of people"); if (+v.startsAt < Date.now() - 36e5) fail("الوقت المختار في الماضي", "The chosen time is in the past"); const phone = v.customerPhone ? normalizePhone(v.customerPhone) : undefined;
  const { sv, d, endsAt } = await reserveSlot(tx, v.serviceId, v.startsAt, v.persons, false); needDept(a, d.code); if (sv.kind === "pass") fail("هذه الخدمة تباع كتذكرة", "This service is sold as a ticket"); if (a === WEBSITE && !sv.public) fail("الخدمة غير متاحة", "This service is not available"); if (sv.kind === "transport" && !(v.details?.pickup && v.details?.dropoff)) fail("أدخل مكان الانطلاق والوجهة", "Enter the pick-up and drop-off places");
  if (v.staffId) { const [busy] = await tx.select().from(s.serviceBookings).where(and(eq(s.serviceBookings.staffId, v.staffId), sql`status in ('confirmed','in_progress') and starts_at<${endsAt} and ends_at>${v.startsAt}`)); if (busy) fail("الموظف لديه حجز في هذا الوقت", "This staff member already has a booking at this time", "STAFF_BUSY"); }
  const f = await targetFolio(tx, { reservationId: v.reservationId, kind: "service", title: v.customerName });
  const [b] = await tx.insert(s.serviceBookings).values({ number: await nextNumber(tx, "SRV", muscatDate()), accessToken: token(), department: d.code, serviceId: sv.id, customerName: v.customerName, customerPhone: phone, reservationId: v.reservationId, startsAt: v.startsAt, endsAt, persons: v.persons, staffId: v.staffId, status: a === WEBSITE ? "requested" : "confirmed", details: v.details ?? {}, folioId: f.id, source: v.source, createdBy: a.id }).returning(); await audit(tx, a, "service_booking.create", "service_booking", b.id, { number: b.number });
  if (a !== WEBSITE) await tellBooked(tx, b, sv, v.language); return b;
}
const tellBooked = (tx: Tx, b: typeof s.serviceBookings.$inferSelect, sv: typeof s.services.$inferSelect, l = "ar") => notify(tx, "service_confirmed", { phone: b.customerPhone, language: l }, { name: b.customerName, ref: b.number, service: l === "en" ? sv.nameEn : sv.nameAr, time: fmtDateTime(b.startsAt, l) }, { type: "service_booking", id: b.id });
export async function moveBooking(tx: Tx, a: Actor, v: { id: string; to: "confirmed" | "in_progress" | "completed" | "cancelled" }) {
  need(a, "services.operate"); const [b] = await tx.select().from(s.serviceBookings).where(eq(s.serviceBookings.id, v.id)).for("update"); if (!b) return fail("الحجز غير موجود", "Booking not found"); needDept(a, b.department);
  const flow: Record<string, string[]> = { requested: ["confirmed", "cancelled"], confirmed: ["in_progress", "completed", "cancelled"], in_progress: ["completed"], completed: [], cancelled: [] }; if (!flow[b.status].includes(v.to)) fail("حالة الحجز لا تسمح بهذا الإجراء", "The booking status does not allow this", "STATE");
  const [sv] = await tx.select().from(s.services).where(eq(s.services.id, b.serviceId)); if (v.to === "confirmed") await tellBooked(tx, b, sv);
  if (v.to === "completed") { const [d] = await tx.select().from(s.departments).where(eq(s.departments.code, b.department)); await postCharge(tx, a, { folioId: b.folioId, category: d.revenueCategory, department: d.code, ar: `${sv.nameAr} ${b.number}`, en: `${sv.nameEn} ${b.number}`, quantity: sv.kind === "transport" ? 1 : b.persons, unitPrice: sv.price, sourceType: "service_booking", sourceId: b.id }); }
  await tx.update(s.serviceBookings).set({ status: v.to }).where(eq(s.serviceBookings.id, b.id)); await audit(tx, a, `service_booking.${v.to}`, "service_booking", b.id);
}
