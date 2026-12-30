import { and, eq, sql } from "drizzle-orm";
import { s, type Tx } from "@/db/client";
import { addDays, fail, muscatDate } from "@/lib/core";
import { audit, need, type Actor } from "./context";

/** Lock room types in a stable order; every inventory change goes through this. */
export async function lockTypes(tx: Tx, ids: string[]) {
  const u = [...new Set(ids)].sort(); if (!u.length) return;
  await tx.execute(sql`select id from room_types where id in (${sql.join(u.map((i) => sql`${i}::uuid`), sql`, `)}) order by id for update`);
}
/** Rooms left per night. `exclude` = reservation_room ids to ignore (when changing them). */
export async function availability(tx: Tx, typeId: string, from: string, to: string, exclude: string[] = []) {
  const ex = exclude.length ? sql`and rr.id not in (${sql.join(exclude.map((i) => sql`${i}::uuid`), sql`, `)})` : sql``;
  const r = await tx.execute<{ night: string; free: number }>(sql`
    select to_char(d,'YYYY-MM-DD') night, (
      (select count(*) from rooms r where r.room_type_id=${typeId} and r.active)
      - (select count(*) from room_allocations a join rooms r on r.id=a.room_id where a.kind='block' and r.room_type_id=${typeId} and r.active and a.start_date<=d and a.end_date>d)
      - (select count(*) from reservation_rooms rr where rr.holding and rr.room_type_id=${typeId} ${ex} and rr.check_in<=d
          and (case when rr.checked_in_at is not null and rr.checked_out_at is null then greatest(rr.check_out, (select business_date+1 from properties limit 1)) else rr.check_out end) > d)
    )::int free from generate_series(${from}::date, ${to}::date - 1, interval '1 day') g, lateral (select g::date d) x order by 1`);
  return r.rows;
}
export const minFree = async (tx: Tx, typeId: string, from: string, to: string, exclude: string[] = []) => Math.min(...(await availability(tx, typeId, from, to, exclude)).map((x) => x.free));
async function guardOversell(tx: Tx, typeId: string) {
  const t = muscatDate(); if ((await minFree(tx, typeId, t, addDays(t, 730))) < 0) fail("توجد حجوزات تعتمد على هذه الغرفة في هذه الفترة. انقل الحجوزات أولاً", "Reservations depend on this room in that period. Move them first", "OVERSELL");
}

export type TypeInput = { code: string; nameAr: string; nameEn: string; kind: "room" | "suite"; descriptionAr?: string; descriptionEn?: string; maxAdults: number; maxChildren: number; bedsAr?: string; bedsEn?: string; sizeSqm?: number; basePrice: number; public?: boolean; active?: boolean; sort?: number; amenityIds?: string[] };
export async function saveRoomType(tx: Tx, a: Actor, v: TypeInput & { id?: string }) {
  need(a, "rooms.manage"); const { id, amenityIds, ...x } = v;
  if (id && x.active === false) { const [u] = await tx.select().from(s.reservationRooms).where(and(eq(s.reservationRooms.roomTypeId, id), eq(s.reservationRooms.holding, true))).limit(1); if (u) fail("لا يمكن إيقاف فئة عليها حجوزات قائمة", "A room type with active reservations cannot be disabled"); }
  const [r] = id ? await tx.update(s.roomTypes).set(x).where(eq(s.roomTypes.id, id)).returning() : await tx.insert(s.roomTypes).values(x).returning();
  if (amenityIds) { await tx.delete(s.roomTypeAmenities).where(eq(s.roomTypeAmenities.roomTypeId, r.id)); if (amenityIds.length) await tx.insert(s.roomTypeAmenities).values(amenityIds.map((amenityId) => ({ roomTypeId: r.id, amenityId }))); }
  await audit(tx, a, id ? "room_type.update" : "room_type.create", "room_type", r.id, x); return r;
}
export async function saveRoom(tx: Tx, a: Actor, v: { id?: string; number: string; floor: number; roomTypeId: string; notes?: string; active?: boolean }) {
  need(a, "rooms.manage"); const { id, ...x } = v;
  if (!id) { const [r] = await tx.insert(s.rooms).values(x).returning(); await audit(tx, a, "room.create", "room", r.id, x); return r; }
  const [old] = await tx.select().from(s.rooms).where(eq(s.rooms.id, id)); if (!old) return fail("الغرفة غير موجودة", "Room not found");
  await lockTypes(tx, [old.roomTypeId, x.roomTypeId]);
  if (old.roomTypeId !== x.roomTypeId || (old.active && x.active === false)) { const [al] = await tx.select().from(s.roomAllocations).where(and(eq(s.roomAllocations.roomId, id), eq(s.roomAllocations.kind, "stay"), sql`end_date > ${muscatDate()}`)).limit(1); if (al) fail("الغرفة مخصصة لحجز قائم", "The room is assigned to an active reservation"); }
  const [r] = await tx.update(s.rooms).set(x).where(eq(s.rooms.id, id)).returning(); await guardOversell(tx, old.roomTypeId); await audit(tx, a, "room.update", "room", id, { from: old, to: x }); return r;
}
/** Enter many rooms at once: "101-110, 115, 201-220". The floor is given, never guessed. */
export async function addRoomRange(tx: Tx, a: Actor, v: { numbers: string; floor: number; roomTypeId: string }) {
  need(a, "rooms.manage"); const list: string[] = [];
  for (const part of v.numbers.split(/[,،\s]+/).filter(Boolean)) { const m = part.match(/^(\d+)-(\d+)$/); if (m) { const [x, y] = [+m[1], +m[2]]; if (y < x || y - x > 200) fail(`النطاق ${part} غير صحيح`, `Invalid range ${part}`); for (let i = x; i <= y; i++) list.push(String(i).padStart(m[1].length, "0")); } else if (/^[\w-]{1,10}$/.test(part)) list.push(part); else fail(`رقم الغرفة ${part} غير صحيح`, `Invalid room number ${part}`); }
  const uniq = [...new Set(list)]; if (!uniq.length) fail("أدخل رقماً واحداً على الأقل", "Enter at least one number");
  const dup = await tx.execute<{ number: string }>(sql`select number from rooms where number in (${sql.join(uniq.map((n) => sql`${n}`), sql`, `)})`); if (dup.rows.length) fail(`أرقام مسجلة من قبل: ${dup.rows.map((d) => d.number).join("، ")}`, `Already registered: ${dup.rows.map((d) => d.number).join(", ")}`);
  await tx.insert(s.rooms).values(uniq.map((number) => ({ number, floor: v.floor, roomTypeId: v.roomTypeId }))); await audit(tx, a, "room.bulk_create", "room_type", v.roomTypeId, { rooms: uniq, floor: v.floor }); return uniq.length;
}
export async function saveRate(tx: Tx, a: Actor, v: { roomTypeId: string; name: string; startDate: string; endDate: string; price: number; weekdays: number[]; minNights: number }) {
  need(a, "rooms.manage"); if (v.endDate < v.startDate) fail("تاريخ النهاية قبل البداية", "The end date is before the start date");
  const [r] = await tx.insert(s.seasonalRates).values(v).returning(); await audit(tx, a, "rate.create", "seasonal_rate", r.id, v); return r;
}
export async function deleteRate(tx: Tx, a: Actor, id: string) { need(a, "rooms.manage"); const [r] = await tx.delete(s.seasonalRates).where(eq(s.seasonalRates.id, id)).returning(); await audit(tx, a, "rate.delete", "seasonal_rate", id, r); }
export async function saveAmenity(tx: Tx, a: Actor, v: { nameAr: string; nameEn: string }) { need(a, "rooms.manage"); const [r] = await tx.insert(s.roomAmenities).values(v).returning(); await audit(tx, a, "amenity.create", "amenity", r.id, v); return r; }

/** Nightly net prices. A later, more specific seasonal rate wins over the base price. */
export async function nightlyPrices(tx: Tx, typeId: string, nights: string[]) {
  const [t] = await tx.select().from(s.roomTypes).where(eq(s.roomTypes.id, typeId)); if (!t) return fail("فئة الغرفة غير موجودة", "Room type not found");
  const r = nights.length ? await tx.execute<{ d: string; price: string | null; min: number | null }>(sql`select to_char(g,'YYYY-MM-DD') d, x.price, x.min_nights min from generate_series(${nights[0]}::date, ${nights[nights.length - 1]}::date, interval '1 day') g
    left join lateral (select price, min_nights from seasonal_rates r where r.room_type_id=${typeId} and g::date between r.start_date and r.end_date and (cardinality(r.weekdays)=0 or extract(isodow from g)::int = any(r.weekdays)) order by (r.end_date-r.start_date), cardinality(r.weekdays)=0, r.created_at desc limit 1) x on true order by 1`) : { rows: [] };
  return { type: t, minNights: Math.max(1, ...r.rows.map((x) => x.min ?? 1)), nightly: r.rows.map((x) => ({ date: x.d, price: x.price ? +x.price : t.basePrice })) };
}
export async function blockRoom(tx: Tx, a: Actor, v: { roomId: string; startDate: string; endDate: string; reason: string }) {
  need(a, "rooms.manage", "maintenance.operate"); if (v.endDate <= v.startDate) fail("تاريخ النهاية يجب أن يكون بعد البداية", "The end date must be after the start date");
  const [room] = await tx.select().from(s.rooms).where(eq(s.rooms.id, v.roomId)); if (!room) return fail("الغرفة غير موجودة", "Room not found");
  await lockTypes(tx, [room.roomTypeId]);
  if ((await minFree(tx, room.roomTypeId, v.startDate, v.endDate)) < 1) fail("كل غرف هذه الفئة محجوزة في هذه الفترة", "Every room of this type is reserved in that period", "OVERSELL");
  const [b] = await tx.insert(s.roomAllocations).values({ ...v, kind: "block", createdBy: a.id }).returning(); await audit(tx, a, "room.block", "room", v.roomId, v); return b;
}
export async function unblockRoom(tx: Tx, a: Actor, id: string) { need(a, "rooms.manage", "maintenance.operate"); const [b] = await tx.delete(s.roomAllocations).where(and(eq(s.roomAllocations.id, id), eq(s.roomAllocations.kind, "block"))).returning(); if (b) await audit(tx, a, "room.unblock", "room", b.roomId, b); }
