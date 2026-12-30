import { and, eq, isNull, sql } from "drizzle-orm";
import { s, type Tx } from "@/db/client";
import { fail, fmtTime, muscatDate, normalizePhone } from "@/lib/core";
import { GUEST } from "./context";
import { createMaintenance, createTask } from "./operations";
import { createOrder, moveOrder } from "./orders";

export const MENU_DEPTS = ["restaurant", "cafe"] as const;
/** What a guest can ask for besides food. `repair` goes to maintenance, the rest to housekeeping. */
export const REQUESTS: Record<string, [string, string]> = { towels: ["مناشف إضافية", "Extra towels"], cleaning: ["تنظيف الغرفة", "Clean the room"], bedding: ["وسائد أو أغطية إضافية", "Extra pillows or blankets"], toiletries: ["مستلزمات الحمّام", "Toiletries"], laundry: ["استلام ملابس للغسيل", "Collect laundry"], clear_tray: ["رفع أطباق الطعام", "Collect dishes"], repair: ["عطل في الغرفة", "Something is not working"], other: ["طلب آخر", "Something else"] };

/** The stay behind a private link, only while the guest is in the hotel. */
export async function stay(tx: Tx, token: string) {
  if (!/^[\w-]{32}$/.test(token)) return null; const [r] = await tx.select().from(s.reservations).where(and(eq(s.reservations.accessToken, token), eq(s.reservations.status, "checked_in"))); if (!r) return null;
  const rooms = await tx.select({ id: s.rooms.id, number: s.rooms.number }).from(s.reservationRooms).innerJoin(s.rooms, eq(s.rooms.id, s.reservationRooms.roomId)).where(and(eq(s.reservationRooms.reservationId, r.id), sql`${s.reservationRooms.checkedInAt} is not null`, isNull(s.reservationRooms.checkedOutAt))).orderBy(s.rooms.number); return rooms.length ? { r, rooms } : null;
}
async function mine(tx: Tx, token: string, roomId?: string) { const x = await stay(tx, token); if (!x) return fail("خدمة الغرف متاحة أثناء الإقامة فقط", "Room service is available only during your stay", "NOT_STAYING"); const room = roomId ? x.rooms.find((y) => y.id === roomId) : x.rooms[0]; if (!room) return fail("اختر غرفتك", "Choose your room", "ROOM"); return { ...x, room }; }
/** Room number and the phone on the booking lead to the stay's private link. */
export async function signIn(tx: Tx, v: { room: string; phone: string }) {
  const phone = normalizePhone(v.phone), [x] = await tx.select({ k: s.reservations.accessToken }).from(s.reservationRooms).innerJoin(s.rooms, eq(s.rooms.id, s.reservationRooms.roomId)).innerJoin(s.reservations, eq(s.reservations.id, s.reservationRooms.reservationId)).innerJoin(s.guests, eq(s.guests.id, s.reservations.guestId)).where(and(eq(s.rooms.number, v.room.trim()), eq(s.reservations.status, "checked_in"), sql`${s.reservationRooms.checkedInAt} is not null`, isNull(s.reservationRooms.checkedOutAt), eq(s.guests.phone, phone)));
  if (!x) return fail("لا توجد إقامة حالية بهذه الغرفة وهذا الهاتف. اتصل بالاستقبال", "No current stay matches that room and phone. Call reception", "NOT_FOUND"); return x.k;
}
export const isOpen = (d: { openTime: string | null; closeTime: string | null }, now = fmtTime(new Date())) => { const o = d.openTime?.slice(0, 5), c = d.closeTime?.slice(0, 5); return !o || !c || (c > o ? now >= o && now <= c : now >= o || now <= c); };
/** Places one order for each kitchen involved. Staff post it to the room account when it is delivered. */
export async function guestOrder(tx: Tx, v: { token: string; roomId?: string; items: { productId: string; quantity: number }[]; notes?: string }) {
  const { r, room } = await mine(tx, v.token, v.roomId); if (!v.items.length) fail("أضف صنفاً واحداً على الأقل", "Add at least one item"); if (v.items.length > 40 || v.items.some((i) => i.quantity > 20)) fail("للكميات الكبيرة اتصل بالاستقبال", "For large quantities, call reception", "TOO_MANY");
  const ps = await tx.select().from(s.products), ds = await tx.select().from(s.departments), out = [], left = new Set(v.items.map((i) => i.productId));
  for (const d of ds.filter((x) => x.active && (MENU_DEPTS as readonly string[]).includes(x.code))) {
    const items = v.items.filter((i) => ps.some((p) => p.id === i.productId && p.department === d.code && p.public && p.active)); if (!items.length) continue; if (!isOpen(d)) fail(`${d.nameAr} مغلق الآن`, `The ${d.nameEn.toLowerCase()} is closed now`, "CLOSED"); items.forEach((i) => left.delete(i.productId));
    out.push(await createOrder(tx, GUEST, { department: d.code, type: "room_service", reservationId: r.id, customerName: `غرفة ${room.number} / Room ${room.number}`, notes: v.notes, items }));
  }
  if (left.size) fail("صنف لم يعد متاحاً. حدّث الصفحة", "An item is no longer available. Refresh the page", "GONE"); return out;
}
export async function guestRequest(tx: Tx, v: { token: string; roomId?: string; kind: string; notes?: string }) {
  const { room } = await mine(tx, v.token, v.roomId), k = REQUESTS[v.kind]; if (!k) return fail("اختر نوع الطلب", "Choose what you need"); if (v.kind === "other" && !v.notes?.trim()) fail("اكتب ما تحتاجه", "Write what you need"); const title = `طلب النزيل: ${k[0]} / Guest request: ${k[1]}`;
  return v.kind === "repair" ? createMaintenance(tx, GUEST, { roomId: room.id, title, description: v.notes, priority: "high" }) : createTask(tx, GUEST, { roomId: room.id, type: "request", priority: "high", notes: [title, v.notes?.trim()].filter(Boolean).join("\n"), dueDate: muscatDate() });
}
/** A guest can withdraw an order until the kitchen starts it. */
export async function guestCancel(tx: Tx, v: { token: string; id: string }) { const { r } = await mine(tx, v.token), [o] = await tx.select().from(s.restaurantOrders).where(and(eq(s.restaurantOrders.id, v.id), eq(s.restaurantOrders.reservationId, r.id))).for("update"); if (!o || o.createdBy) return fail("الطلب غير موجود", "Order not found", "NOT_FOUND"); if (o.status !== "open") fail("بدأ تحضير الطلب. اتصل بالاستقبال", "The kitchen has started this order. Call reception", "STATE"); await moveOrder(tx, GUEST, { id: o.id, to: "cancelled" }); }
