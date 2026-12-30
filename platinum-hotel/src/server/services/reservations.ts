import { and, eq, inArray, sql } from "drizzle-orm";
import { s, type Tx } from "@/db/client";
import { addDays, eachNight, fail, fmtDate, money, muscatDate, normalizePhone, nightsBetween } from "@/lib/core";
import { audit, need, nextNumber, property, setting, token, WEBSITE, type Actor } from "./context";
import { businessDay, closeFolio, computeTax, folioTotals, invoiceRest, openFolio, postCharge, taxSettings } from "./finance";
import { availability, lockTypes, minFree, nightlyPrices } from "./rooms";
import { notify } from "./notify";

export type BookingSettings = { holdHours: number; depositPercent: number; maxNights: number; maxAdvanceDays: number };
export const BOOKING_DEFAULT: BookingSettings = { holdHours: 24, depositPercent: 0, maxNights: 60, maxAdvanceDays: 365 };
type Res = typeof s.reservations.$inferSelect;
const log = (tx: Tx, a: Actor, reservationId: string, action: string, details?: unknown) => tx.insert(s.reservationHistory).values({ reservationId, action, details: (details ?? null) as object, actorId: a.id });

export type GuestInput = { id?: string; fullName: string; phone?: string; email?: string; nationality?: string; idType?: string; idNumber?: string; dateOfBirth?: string; language?: "ar" | "en"; vip?: boolean; blocked?: boolean; marketingConsent?: boolean; corporateId?: string | null; notes?: string };
export async function saveGuest(tx: Tx, a: Actor, v: GuestInput) {
  need(a, "reservations.manage", "events.manage", "frontdesk.operate"); const { id, ...x } = v; if (x.phone) x.phone = normalizePhone(x.phone);
  if (id) { const [g] = await tx.update(s.guests).set(x).where(eq(s.guests.id, id)).returning(); await audit(tx, a, "guest.update", "guest", id); return g; }
  // The website must not match an existing profile: that would let a stranger attach to it.
  if (a !== WEBSITE && x.phone) { const [g] = await tx.select().from(s.guests).where(and(eq(s.guests.phone, x.phone), sql`lower(${s.guests.fullName}) = lower(${x.fullName})`)); if (g) return g; }
  const [g] = await tx.insert(s.guests).values(x).returning(); await audit(tx, a, "guest.create", "guest", g.id); return g;
}

/** Release website holds whose time has passed. */
export async function expireHolds(tx: Tx) {
  const r = await tx.execute<{ id: string }>(sql`update reservations set status='cancelled', cancel_reason='hold_expired', updated_at=now() where status='pending' and hold_expires_at < now() and not exists (select 1 from payments p where p.folio_id=reservations.folio_id) returning id`);
  if (!r.rows.length) return 0; const ids = r.rows.map((x) => x.id);
  await tx.update(s.reservationRooms).set({ holding: false }).where(inArray(s.reservationRooms.reservationId, ids));
  await tx.execute(sql`delete from room_allocations where reservation_room_id in (select id from reservation_rooms where reservation_id in (${sql.join(ids.map((i) => sql`${i}::uuid`), sql`, `)}))`);
  await tx.insert(s.reservationHistory).values(ids.map((reservationId) => ({ reservationId, action: "expired" }))); return ids.length;
}

async function discounts(tx: Tx, v: { corporateId?: string | null; promoCode?: string; checkIn: string; checkOut: string }, consume: boolean) {
  let bp = 0, fixed = 0, promo: typeof s.promotions.$inferSelect | null = null;
  if (v.corporateId) { const [c] = await tx.select().from(s.corporateAccounts).where(eq(s.corporateAccounts.id, v.corporateId)); if (!c?.active) fail("حساب الشركة غير نشط", "The corporate account is not active"); bp = c.discountBp; }
  if (v.promoCode?.trim()) {
    const q = tx.select().from(s.promotions).where(eq(s.promotions.code, v.promoCode.trim().toUpperCase())); [promo] = consume ? await q.for("update") : await q;
    if (!promo || !promo.active || v.checkIn < promo.startDate || v.checkIn > promo.endDate || (promo.maxUses && promo.usedCount >= promo.maxUses)) return fail("رمز العرض غير صالح لهذه التواريخ", "This offer code is not valid for these dates", "PROMO");
    if (nightsBetween(v.checkIn, v.checkOut) < promo.minNights) fail(`العرض يتطلب ${promo.minNights} ليالٍ على الأقل`, `This offer needs at least ${promo.minNights} nights`, "PROMO");
    if (promo.type === "percent") bp = Math.max(bp, promo.value); else fixed = promo.value;
    if (consume) await tx.update(s.promotions).set({ usedCount: promo.usedCount + 1 }).where(eq(s.promotions.id, promo.id));
  }
  return { promo, apply: (p: number) => Math.max(0, Math.round((p * (10000 - bp)) / 10000) - fixed) };
}
export type StayInput = { checkIn: string; checkOut: string; adults: number; children: number; rooms: { roomTypeId: string; quantity: number }[]; corporateId?: string | null; promoCode?: string };
function checkStay(v: StayInput, b: BookingSettings) {
  const n = nightsBetween(v.checkIn, v.checkOut);
  if (!(n >= 1)) fail("تاريخ المغادرة يجب أن يكون بعد تاريخ الوصول", "Departure must be after arrival", "DATES");
  if (n > b.maxNights) fail(`الحد الأقصى ${b.maxNights} ليلة`, `The maximum stay is ${b.maxNights} nights`, "DATES");
  if (v.adults < 1 || v.children < 0) fail("عدد النزلاء غير صحيح", "Invalid number of guests");
  if (!v.rooms.length || v.rooms.some((r) => !Number.isInteger(r.quantity) || r.quantity < 1 || r.quantity > 90)) fail("اختر غرفة واحدة على الأقل", "Choose at least one room");
  if (new Set(v.rooms.map((r) => r.roomTypeId)).size !== v.rooms.length) fail("اختر كل فئة مرة واحدة", "Choose each room type once");
}
/** Price a stay without reserving anything. */
export async function quoteStay(tx: Tx, v: StayInput, consume = false, overridePrice?: number) {
  checkStay(v, await setting(tx, "booking", BOOKING_DEFAULT));
  const nights = eachNight(v.checkIn, v.checkOut), d = await discounts(tx, v, consume), lines = []; let capA = 0, capT = 0, minNights = 1;
  for (const r of v.rooms) { const p = await nightlyPrices(tx, r.roomTypeId, nights); if (!p.type.active) fail("فئة الغرفة غير متاحة", "This room type is not available"); capA += p.type.maxAdults * r.quantity; capT += (p.type.maxAdults + p.type.maxChildren) * r.quantity; minNights = Math.max(minNights, p.minNights); lines.push({ ...r, type: p.type, nightly: p.nightly.map((x) => ({ date: x.date, price: overridePrice ?? d.apply(x.price) })) }); }
  if (v.adults > capA || v.adults + v.children > capT) fail("عدد النزلاء أكبر من سعة الغرف المختارة", "There are more guests than the chosen rooms can hold", "CAPACITY");
  const t = await taxSettings(tx); let net = 0, tax = 0, total = 0;
  for (const l of lines) for (const x of l.nightly) { const c = computeTax(x.price, t); net += c.net * l.quantity; tax += c.taxTotal * l.quantity; total += c.total * l.quantity; }
  return { nights: nights.length, lines, net, tax, total, minNights, promo: d.promo };
}
/** Free rooms and price of every sellable type for a stay. */
export async function searchStay(tx: Tx, v: { checkIn: string; checkOut: string; adults: number; children: number; publicOnly?: boolean }) {
  await expireHolds(tx); checkStay({ ...v, rooms: [{ roomTypeId: "x", quantity: 1 }] }, await setting(tx, "booking", BOOKING_DEFAULT));
  const types = await tx.select().from(s.roomTypes).where(and(eq(s.roomTypes.active, true), v.publicOnly ? eq(s.roomTypes.public, true) : undefined)).orderBy(s.roomTypes.sort, s.roomTypes.basePrice);
  const t = await taxSettings(tx), out = [];
  for (const type of types) { const free = Math.max(0, await minFree(tx, type.id, v.checkIn, v.checkOut)), p = await nightlyPrices(tx, type.id, eachNight(v.checkIn, v.checkOut)); let net = 0, total = 0; for (const n of p.nightly) { const c = computeTax(n.price, t); net += c.net; total += c.total; } out.push({ type, free, net, total, minNights: p.minNights, nightly: p.nightly, fits: type.maxAdults >= v.adults && type.maxAdults + type.maxChildren >= v.adults + v.children }); }
  return out;
}

export type ReservationInput = StayInput & { guest: GuestInput; source: Res["source"]; groupName?: string; externalRef?: string; specialRequests?: string; internalNotes?: string; confirm?: boolean; nightlyOverride?: number };
export async function createReservation(tx: Tx, a: Actor, v: ReservationInput) {
  need(a, "reservations.manage"); const p = await property(tx), b = await setting(tx, "booking", BOOKING_DEFAULT), today = muscatDate();
  if (v.checkIn < (a === WEBSITE ? today : p.businessDate)) fail("تاريخ الوصول في الماضي", "The arrival date is in the past", "DATES");
  if (nightsBetween(today, v.checkIn) > b.maxAdvanceDays) fail("تاريخ الوصول بعيد جداً", "The arrival date is too far ahead", "DATES");
  if (a === WEBSITE && !p.onlineBookingEnabled) fail("الحجز عبر الموقع غير مفعّل حالياً، يرجى الاتصال بالفندق", "Online booking is not open yet. Please call the hotel", "ONLINE_CLOSED");
  if (v.nightlyOverride != null) need(a, "rooms.manage");
  if (v.source === "corporate" && !v.corporateId) fail("اختر حساب الشركة", "Choose the corporate account");
  await expireHolds(tx); await lockTypes(tx, v.rooms.map((r) => r.roomTypeId));
  for (const r of v.rooms) if ((await minFree(tx, r.roomTypeId, v.checkIn, v.checkOut)) < r.quantity) fail("لم يعد العدد المطلوب متاحاً في هذه التواريخ", "The rooms you chose are no longer available for these dates", "UNAVAILABLE");
  const q = await quoteStay(tx, v, true, v.nightlyOverride);
  if (a === WEBSITE && q.nights < q.minNights) fail(`الحد الأدنى ${q.minNights} ليالٍ في هذه الفترة`, `The minimum stay for these dates is ${q.minNights} nights`, "MIN_NIGHTS");
  const guest = v.guest.id ? (await tx.select().from(s.guests).where(eq(s.guests.id, v.guest.id)))[0] : await saveGuest(tx, a, v.guest); if (!guest) return fail("النزيل غير موجود", "Guest not found");
  if (guest.blocked) fail("هذا النزيل محظور من الحجز", "This guest is blocked from booking", "GUEST_BLOCKED");
  const folio = await openFolio(tx, { kind: "stay", title: v.groupName || guest.fullName, guestId: guest.id, corporateId: v.corporateId });
  const confirm = a !== WEBSITE && v.confirm !== false;
  const [r] = await tx.insert(s.reservations).values({ ref: await nextNumber(tx, "PLT", today), accessToken: token(), guestId: guest.id, corporateId: v.corporateId, groupName: v.groupName, source: v.source, externalRef: v.externalRef || null, status: confirm ? "confirmed" : "pending", checkIn: v.checkIn, checkOut: v.checkOut, adults: v.adults, children: v.children, promotionId: q.promo?.id, folioId: folio.id, estimatedNet: q.net, estimatedTotal: q.total, depositRequired: Math.round((q.total * b.depositPercent) / 100), holdExpiresAt: confirm ? null : new Date(Date.now() + b.holdHours * 36e5), specialRequests: v.specialRequests, internalNotes: v.internalNotes, createdBy: a.id }).returning();
  await tx.insert(s.reservationRooms).values(q.lines.flatMap((l) => Array.from({ length: l.quantity }, () => ({ reservationId: r.id, roomTypeId: l.roomTypeId, checkIn: v.checkIn, checkOut: v.checkOut, nightly: l.nightly }))));
  await tx.insert(s.reservationGuests).values({ reservationId: r.id, guestId: guest.id, isPrimary: true });
  await log(tx, a, r.id, "created", { source: v.source, status: r.status, total: q.total }); await audit(tx, a, "reservation.create", "reservation", r.id, { ref: r.ref });
  await notifyGuest(tx, r, confirm ? "booking_confirmed" : "booking_received"); return r;
}
async function notifyGuest(tx: Tx, r: Res, event: Parameters<typeof notify>[1], extra: Record<string, string> = {}) {
  const [g] = await tx.select().from(s.guests).where(eq(s.guests.id, r.guestId)); const l = g.language;
  await notify(tx, event, g, { name: g.fullName, ref: r.ref, check_in: fmtDate(r.checkIn, l), check_out: fmtDate(r.checkOut, l), total: money(r.estimatedTotal, l), ...extra }, { type: "reservation", id: r.id });
}
export { notifyGuest };
export async function lockReservation(tx: Tx, id: string) { const [r] = await tx.select().from(s.reservations).where(eq(s.reservations.id, id)).for("update"); return r ?? fail("الحجز غير موجود", "Reservation not found"); }
const roomsOf = (tx: Tx, id: string) => tx.select().from(s.reservationRooms).where(eq(s.reservationRooms.reservationId, id)).orderBy(s.reservationRooms.id);
const inState = (r: Res, ...st: Res["status"][]) => { if (!st.includes(r.status)) fail("حالة الحجز لا تسمح بهذا الإجراء", "The reservation status does not allow this", "STATE"); };

export async function confirmReservation(tx: Tx, a: Actor, id: string) {
  need(a, "reservations.manage"); const r = await lockReservation(tx, id); inState(r, "pending");
  // a hold that ran out may already have been resold, so check again
  await lockTypes(tx, (await roomsOf(tx, id)).map((x) => x.roomTypeId)); for (const x of await roomsOf(tx, id)) if ((await minFree(tx, x.roomTypeId, r.checkIn, r.checkOut)) < 0) fail("لم تعد الغرف متاحة", "The rooms are no longer available", "UNAVAILABLE");
  await tx.update(s.reservations).set({ status: "confirmed", holdExpiresAt: null }).where(eq(s.reservations.id, id)); await log(tx, a, id, "confirmed"); await audit(tx, a, "reservation.confirm", "reservation", id); await notifyGuest(tx, r, "booking_confirmed");
}
async function release(tx: Tx, id: string) {
  await tx.update(s.reservationRooms).set({ holding: false }).where(eq(s.reservationRooms.reservationId, id));
  await tx.execute(sql`delete from room_allocations where reservation_room_id in (select id from reservation_rooms where reservation_id=${id})`);
}
export async function cancelReservation(tx: Tx, a: Actor, v: { id: string; reason: string; fee?: number; noShow?: boolean }) {
  need(a, "reservations.manage"); const r = await lockReservation(tx, v.id); inState(r, "pending", "confirmed"); if (v.reason.trim().length < 2) fail("سبب الإلغاء مطلوب", "A cancellation reason is required");
  if (v.noShow && r.checkIn > (await businessDay(tx))) fail("لا يمكن تسجيل عدم حضور قبل يوم الوصول", "No-show can only be recorded from the arrival date");
  await release(tx, v.id); if (r.promotionId) await tx.execute(sql`update promotions set used_count=greatest(0,used_count-1) where id=${r.promotionId}`);
  if (v.fee) await postCharge(tx, a, { folioId: r.folioId, category: "accommodation", department: "rooms", ar: `رسوم ${v.noShow ? "عدم حضور" : "إلغاء"} ${r.ref}`, en: `${v.noShow ? "No-show" : "Cancellation"} fee ${r.ref}`, unitPrice: v.fee, sourceType: "cancellation", sourceId: r.id });
  await tx.update(s.reservations).set({ status: v.noShow ? "no_show" : "cancelled", cancelReason: v.reason }).where(eq(s.reservations.id, v.id));
  await log(tx, a, v.id, v.noShow ? "no_show" : "cancelled", { reason: v.reason, fee: v.fee }); await audit(tx, a, "reservation.cancel", "reservation", v.id, { reason: v.reason }); if (!v.noShow) await notifyGuest(tx, r, "booking_cancelled");
}
/** Change the dates. In-house stays can only change their departure. Nights kept from the old stay keep their price. */
export async function changeDates(tx: Tx, a: Actor, v: { id: string; checkIn: string; checkOut: string }) {
  need(a, "reservations.manage"); const r = await lockReservation(tx, v.id); inState(r, "pending", "confirmed", "checked_in"); const day = await businessDay(tx), inHouse = r.status === "checked_in";
  if (nightsBetween(v.checkIn, v.checkOut) < 1) fail("تاريخ المغادرة يجب أن يكون بعد تاريخ الوصول", "Departure must be after arrival", "DATES");
  if (inHouse && v.checkIn !== r.checkIn) fail("لا يمكن تغيير تاريخ وصول نزيل مقيم", "The arrival date of an in-house guest cannot change"); if (inHouse && v.checkOut < day) fail("تاريخ المغادرة في الماضي", "The departure date is in the past"); if (!inHouse && v.checkIn < day) fail("تاريخ الوصول في الماضي", "The arrival date is in the past");
  const rows = (await roomsOf(tx, v.id)).filter((x) => x.holding && !x.checkedOutAt); await lockTypes(tx, rows.map((x) => x.roomTypeId)); const ex = rows.map((x) => x.id);
  const need_ = new Map<string, number>(); rows.forEach((x) => need_.set(x.roomTypeId, (need_.get(x.roomTypeId) ?? 0) + 1));
  for (const [t, n] of need_) if ((await minFree(tx, t, v.checkIn, v.checkOut, ex)) < n) fail("الغرف غير متاحة في التواريخ الجديدة", "The rooms are not available for the new dates", "UNAVAILABLE");
  const d = await discounts(tx, { corporateId: r.corporateId, checkIn: v.checkIn, checkOut: v.checkOut }, false), t = await taxSettings(tx); let net = 0, total = 0;
  for (const x of rows) {
    const p = await nightlyPrices(tx, x.roomTypeId, eachNight(v.checkIn, v.checkOut)), old = new Map(x.nightly.map((n) => [n.date, n.price])), nightly = p.nightly.map((n) => ({ date: n.date, price: old.get(n.date) ?? d.apply(n.price) }));
    for (const n of nightly) { const c = computeTax(n.price, t); net += c.net; total += c.total; }
    await tx.update(s.reservationRooms).set({ checkIn: v.checkIn, checkOut: v.checkOut, nightly }).where(eq(s.reservationRooms.id, x.id)); await tx.update(s.roomAllocations).set({ ...(inHouse ? {} : { startDate: v.checkIn }), endDate: v.checkOut > day || !inHouse ? v.checkOut : addDays(day, 1) }).where(eq(s.roomAllocations.reservationRoomId, x.id));
  }
  const [u] = await tx.update(s.reservations).set({ checkIn: v.checkIn, checkOut: v.checkOut, estimatedNet: net, estimatedTotal: total }).where(eq(s.reservations.id, v.id)).returning();
  await log(tx, a, v.id, "dates_changed", { from: [r.checkIn, r.checkOut], to: [v.checkIn, v.checkOut] }); await audit(tx, a, "reservation.dates", "reservation", v.id); await notifyGuest(tx, u, "booking_changed"); return u;
}
export async function updateDetails(tx: Tx, a: Actor, v: { id: string; adults: number; children: number; groupName?: string; specialRequests?: string; internalNotes?: string }) {
  need(a, "reservations.manage"); const r = await lockReservation(tx, v.id); inState(r, "pending", "confirmed", "checked_in"); const { id, ...x } = v;
  const cap = await tx.execute<{ a: number; t: number }>(sql`select sum(max_adults)::int a, sum(max_adults+max_children)::int t from reservation_rooms rr join room_types t on t.id=rr.room_type_id where rr.reservation_id=${id} and rr.holding`); if (v.adults < 1 || v.adults > cap.rows[0].a || v.adults + v.children > cap.rows[0].t) fail("عدد النزلاء أكبر من سعة الغرف", "There are more guests than the rooms can hold", "CAPACITY");
  await tx.update(s.reservations).set(x).where(eq(s.reservations.id, id)); await log(tx, a, id, "details_changed", { adults: v.adults, children: v.children }); await audit(tx, a, "reservation.update", "reservation", id);
}
export async function addCompanion(tx: Tx, a: Actor, v: { reservationId: string; guest: GuestInput }) {
  need(a, "reservations.manage", "frontdesk.operate"); const r = await lockReservation(tx, v.reservationId); inState(r, "pending", "confirmed", "checked_in"); const g = await saveGuest(tx, a, v.guest); await tx.insert(s.reservationGuests).values({ reservationId: r.id, guestId: g.id }).onConflictDoNothing(); await log(tx, a, r.id, "guest_added", { name: g.fullName });
}
export async function removeCompanion(tx: Tx, a: Actor, id: string) { need(a, "reservations.manage", "frontdesk.operate"); const [x] = await tx.delete(s.reservationGuests).where(and(eq(s.reservationGuests.id, id), eq(s.reservationGuests.isPrimary, false))).returning(); if (x) await log(tx, a, x.reservationId, "guest_removed"); }

/** Assign or move a physical room. Moving to another type keeps the agreed price. */
export async function assignRoom(tx: Tx, a: Actor, v: { reservationRoomId: string; roomId: string }) {
  need(a, "frontdesk.operate", "reservations.manage"); const [x] = await tx.select().from(s.reservationRooms).where(eq(s.reservationRooms.id, v.reservationRoomId)); if (!x) return fail("الغرفة غير موجودة في الحجز", "Room line not found");
  const r = await lockReservation(tx, x.reservationId); inState(r, "pending", "confirmed", "checked_in"); if (x.checkedOutAt) fail("غادر نزيل هذه الغرفة", "This room is already checked out");
  const [room] = await tx.select().from(s.rooms).where(eq(s.rooms.id, v.roomId)).for("update"); if (!room?.active) return fail("الغرفة غير متاحة", "The room is not available"); if (x.roomId === room.id) return;
  await lockTypes(tx, [x.roomTypeId, room.roomTypeId]);
  const live = !!x.checkedInAt; if (live && !["clean", "inspected"].includes(room.housekeeping)) fail("الغرفة الجديدة ليست جاهزة", "The new room is not ready", "NOT_READY");
  const day = await businessDay(tx), from = live && day > x.checkIn ? day : x.checkIn;
  if (room.roomTypeId !== x.roomTypeId && (await minFree(tx, room.roomTypeId, from, x.checkOut > from ? x.checkOut : addDays(from, 1))) < 1) fail("الفئة الأخرى محجوزة بالكامل", "The other room type is fully reserved", "UNAVAILABLE");
  await tx.delete(s.roomAllocations).where(eq(s.roomAllocations.reservationRoomId, x.id));
  await tx.insert(s.roomAllocations).values({ roomId: room.id, kind: "stay", reservationRoomId: x.id, startDate: from, endDate: x.checkOut > from ? x.checkOut : addDays(from, 1), createdBy: a.id });
  await tx.update(s.reservationRooms).set({ roomId: room.id, roomTypeId: room.roomTypeId }).where(eq(s.reservationRooms.id, x.id));
  if (live && x.roomId) { await tx.update(s.rooms).set({ housekeeping: "dirty" }).where(eq(s.rooms.id, x.roomId)); await tx.insert(s.housekeepingTasks).values({ roomId: x.roomId, type: "checkout_clean", priority: "high", dueDate: day }); }
  await log(tx, a, r.id, live ? "room_moved" : "room_assigned", { room: room.number }); await audit(tx, a, "reservation.assign_room", "reservation", r.id, { room: room.number });
}
/** Rooms with nothing on them for the whole period. */
export async function freeRooms(tx: Tx, from: string, to: string) {
  return (await tx.execute<{ id: string; number: string; floor: number; housekeeping: string; room_type_id: string; name_ar: string; name_en: string }>(sql`select r.id, r.number, r.floor, r.housekeeping, r.room_type_id, t.name_ar, t.name_en from rooms r join room_types t on t.id=r.room_type_id where r.active and not exists (select 1 from room_allocations a where a.room_id=r.id and a.start_date<${to} and a.end_date>${from}) and not exists (select 1 from reservation_rooms rr where rr.room_id=r.id and rr.checked_in_at is not null and rr.checked_out_at is null) order by r.floor, r.number`)).rows;
}
export async function checkIn(tx: Tx, a: Actor, v: { id: string }) {
  need(a, "frontdesk.operate"); const r = await lockReservation(tx, v.id); inState(r, "confirmed"); const day = await businessDay(tx);
  if (r.checkIn > day) fail("لم يحن موعد الوصول. عدّل التاريخ إن وصل النزيل مبكراً", "It is before the arrival date. Change the dates if the guest is early", "EARLY"); if (r.checkOut <= day) fail("انتهت فترة هذا الحجز", "This reservation period has ended");
  if (!(await taxSettings(tx)).confirmed) fail("يجب اعتماد إعدادات الضرائب قبل تسجيل الدخول", "Confirm the tax settings before checking guests in", "TAX_UNCONFIRMED");
  const [g] = await tx.select().from(s.guests).where(eq(s.guests.id, r.guestId)); if (!g.idNumber) fail("سجّل رقم هوية أو جواز النزيل أولاً", "Record the guest's ID or passport number first", "ID_REQUIRED");
  const rows = (await roomsOf(tx, v.id)).filter((x) => x.holding); if (rows.some((x) => !x.roomId)) fail("خصّص رقم غرفة لكل غرفة في الحجز", "Assign a room number to every room", "ROOM_REQUIRED");
  const rs = await tx.select().from(s.rooms).where(inArray(s.rooms.id, rows.map((x) => x.roomId!))); const bad = rs.filter((x) => !["clean", "inspected"].includes(x.housekeeping)); if (bad.length) fail(`غرف غير جاهزة: ${bad.map((x) => x.number).join("، ")}`, `Rooms not ready: ${bad.map((x) => x.number).join(", ")}`, "NOT_READY");
  await tx.update(s.reservationRooms).set({ checkedInAt: new Date() }).where(inArray(s.reservationRooms.id, rows.map((x) => x.id))); await tx.update(s.reservations).set({ status: "checked_in" }).where(eq(s.reservations.id, v.id));
  await log(tx, a, v.id, "checked_in", { rooms: rs.map((x) => x.number) }); await audit(tx, a, "reservation.check_in", "reservation", v.id);
}
/** Bill every unbilled night before `before`. Safe to repeat: the database refuses a second charge for the same night. */
export async function postNights(tx: Tx, a: Actor, r: Res, before: string) {
  let n = 0; for (const x of await roomsOf(tx, r.id)) { if (!x.checkedInAt) continue;
    const done = new Set((await tx.select({ d: s.charges.serviceDate }).from(s.charges).where(and(eq(s.charges.sourceType, "room_night"), eq(s.charges.sourceId, x.id)))).map((c) => c.d)); const [room] = await tx.select().from(s.rooms).where(eq(s.rooms.id, x.roomId!));
    for (const night of x.nightly) if (night.date < before && !done.has(night.date) && night.price > 0) { await postCharge(tx, a, { folioId: r.folioId, category: "accommodation", department: "rooms", ar: `إقامة غرفة ${room.number}، ليلة ${fmtDate(night.date, "ar")}`, en: `Room ${room.number}, night of ${fmtDate(night.date)}`, unitPrice: night.price, sourceType: "room_night", sourceId: x.id, serviceDate: night.date }); n++; } }
  return n;
}
export async function postAllNights(tx: Tx, a: Actor, day: string) { let n = 0; for (const r of await tx.select().from(s.reservations).where(eq(s.reservations.status, "checked_in"))) n += await postNights(tx, a, r, addDays(day, 1)); return n; }
export async function checkOut(tx: Tx, a: Actor, v: { id: string; toCompany?: boolean }) {
  need(a, "frontdesk.operate"); const r = await lockReservation(tx, v.id); inState(r, "checked_in"); const day = await businessDay(tx), end = day > r.checkIn ? day : addDays(r.checkIn, 1);
  await postNights(tx, a, r, end);
  const open = await tx.execute<{ number: string }>(sql`select number from restaurant_orders where reservation_id=${r.id} and status not in ('closed','cancelled')`); if (open.rows.length) fail(`طلبات مفتوحة على الغرفة: ${open.rows.map((o) => o.number).join("، ")}`, `Open orders on this stay: ${open.rows.map((o) => o.number).join(", ")}`, "OPEN_ORDERS");
  const t = await folioTotals(tx, r.folioId);
  if (t.balance < 0) fail(`للنزيل رصيد ${money(-t.balance, "ar")} يجب رده قبل المغادرة`, `The guest has a credit of ${money(-t.balance)} to refund before check-out`, "CREDIT_DUE");
  if (t.balance > 0) {
    if (!v.toCompany || !r.corporateId) fail(`الرصيد المستحق ${money(t.balance, "ar")}. استلم الدفعة أولاً`, `Balance due ${money(t.balance)}. Take payment first`, "BALANCE_DUE");
    const [c] = await tx.select().from(s.corporateAccounts).where(eq(s.corporateAccounts.id, r.corporateId!)).for("update"); const owed = await corporateBalance(tx, c.id); // includes this folio
    if (owed > c.creditLimit) fail("المبلغ يتجاوز الحد الائتماني للشركة", "This exceeds the company credit limit", "CREDIT_LIMIT");
  }
  await invoiceRest(tx, a, r.folioId);
  const rows = (await roomsOf(tx, v.id)).filter((x) => x.checkedInAt && !x.checkedOutAt);
  await tx.execute(sql`delete from room_allocations where reservation_room_id in (select id from reservation_rooms where reservation_id=${r.id})`);
  await tx.update(s.reservationRooms).set({ checkedOutAt: new Date(), holding: false, checkOut: end }).where(eq(s.reservationRooms.reservationId, r.id));
  for (const x of rows) { await tx.update(s.rooms).set({ housekeeping: "dirty" }).where(eq(s.rooms.id, x.roomId!)); await tx.insert(s.housekeepingTasks).values({ roomId: x.roomId!, type: "checkout_clean", priority: "high", dueDate: day }); }
  await tx.update(s.reservations).set({ status: "checked_out", checkOut: end }).where(eq(s.reservations.id, r.id)); if (t.balance === 0) await closeFolio(tx, a, r.folioId);
  await log(tx, a, r.id, "checked_out", { balance: t.balance }); await audit(tx, a, "reservation.check_out", "reservation", r.id, { balance: t.balance });
}
export async function corporateBalance(tx: Tx, id: string) {
  return Number((await tx.execute<{ b: string }>(sql`select coalesce((select sum(c.total) from charges c join folios f on f.id=c.folio_id where f.corporate_id=${id}),0)-coalesce((select sum(p.amount) from payments p join folios f on f.id=p.folio_id where f.corporate_id=${id}),0) b`)).rows[0].b);
}
export async function saveCorporate(tx: Tx, a: Actor, v: { id?: string; name: string; crNumber?: string; vatNumber?: string; contactName?: string; phone?: string; email?: string; discountBp: number; creditLimit: number; active?: boolean; notes?: string }) {
  need(a, "corporate.manage"); const { id, ...x } = v; const [r] = id ? await tx.update(s.corporateAccounts).set(x).where(eq(s.corporateAccounts.id, id)).returning() : await tx.insert(s.corporateAccounts).values(x).returning(); await audit(tx, a, "corporate.save", "corporate", r.id, x); return r;
}
export { availability };
