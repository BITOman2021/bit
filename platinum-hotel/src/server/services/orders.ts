import { eq, inArray, sql } from "drizzle-orm";
import { s, type Tx } from "@/db/client";
import { fail, muscatDate } from "@/lib/core";
import { audit, need, needDept, nextNumber, property, type Actor } from "./context";
import { targetFolio } from "./facilities";
import { folioTotals, postCharge, recordPayment } from "./finance";

export const POS_DEPTS = ["restaurant", "cafe", "laundry"] as const;
export async function saveProduct(tx: Tx, a: Actor, v: { id?: string; department: string; categoryAr: string; categoryEn: string; nameAr: string; nameEn: string; descriptionAr?: string; descriptionEn?: string; price: number; trackStock: boolean; public?: boolean; active?: boolean; reorderLevel?: number }) {
  need(a, "products.manage"); needDept(a, v.department); const { id, reorderLevel, ...x } = v; const [r] = id ? await tx.update(s.products).set(x).where(eq(s.products.id, id)).returning() : await tx.insert(s.products).values(x).returning();
  if (r.trackStock) await tx.insert(s.inventory).values({ productId: r.id, reorderLevel: reorderLevel ?? 0 }).onConflictDoUpdate({ target: s.inventory.productId, set: { reorderLevel: reorderLevel ?? 0 } }); await audit(tx, a, "product.save", "product", r.id, x); return r;
}
async function stock(tx: Tx, a: Actor, productId: string, delta: number, reason: "purchase" | "sale" | "return" | "waste" | "count", reference?: string) {
  const [i] = await tx.select().from(s.inventory).where(eq(s.inventory.productId, productId)).for("update"); if (!i) return fail("المنتج لا يتتبع المخزون", "This product does not track stock"); if (i.quantity + delta < 0) fail("الكمية المتوفرة لا تكفي", "Not enough in stock", "STOCK");
  await tx.update(s.inventory).set({ quantity: i.quantity + delta }).where(eq(s.inventory.productId, productId)); await tx.insert(s.inventoryMovements).values({ productId, delta, reason, reference, createdBy: a.id });
}
export async function adjustStock(tx: Tx, a: Actor, v: { productId: string; quantity: number; reason: "purchase" | "waste" | "count"; reference?: string }) {
  need(a, "products.manage"); const [p] = await tx.select().from(s.products).where(eq(s.products.id, v.productId)); if (!p) return fail("المنتج غير موجود", "Product not found"); needDept(a, p.department); if (v.quantity < 0) fail("الكمية غير صحيحة", "Invalid quantity"); let delta = v.reason === "waste" ? -v.quantity : v.quantity;
  if (v.reason === "count") { const [i] = await tx.select().from(s.inventory).where(eq(s.inventory.productId, p.id)).for("update"); delta = v.quantity - (i?.quantity ?? 0); } if (delta) await stock(tx, a, p.id, delta, v.reason, v.reference); await audit(tx, a, "stock.adjust", "product", p.id, v);
}
type Items = { productId: string; quantity: number; notes?: string }[];
async function putItems(tx: Tx, a: Actor, order: { id: string; number: string; department: string }, items: Items) {
  if (!items.length) fail("أضف صنفاً واحداً على الأقل", "Add at least one item"); const ps = new Map((await tx.select().from(s.products).where(inArray(s.products.id, items.map((i) => i.productId)))).map((p) => [p.id, p]));
  for (const i of [...items].sort((x, y) => x.productId.localeCompare(y.productId))) { const p = ps.get(i.productId); if (!p?.active || p.department !== order.department) return fail("صنف غير متاح في هذا القسم", "An item is not available in this department"); if (!Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 500) fail("الكمية غير صحيحة", "Invalid quantity"); if (p.trackStock) await stock(tx, a, p.id, -i.quantity, "sale", order.number); await tx.insert(s.orderItems).values({ orderId: order.id, productId: p.id, nameAr: p.nameAr, nameEn: p.nameEn, quantity: i.quantity, unitPrice: p.price, notes: i.notes }); }
}
export async function createOrder(tx: Tx, a: Actor, v: { department: string; type: "dine_in" | "takeaway" | "room_service" | "laundry"; tableNo?: string; customerName?: string; reservationId?: string | null; notes?: string; items: Items }) {
  need(a, "orders.operate"); needDept(a, v.department); await property(tx); if (v.type === "room_service" && !v.reservationId) fail("اختر الغرفة", "Choose the room"); if ((v.department === "laundry") !== (v.type === "laundry")) fail("نوع الطلب لا يناسب القسم", "The order type does not match the department");
  const f = await targetFolio(tx, { reservationId: v.reservationId, kind: "order", title: v.customerName || (v.tableNo ? `Table ${v.tableNo}` : "Walk-in") });
  const { items, ...x } = v; const [o] = await tx.insert(s.restaurantOrders).values({ ...x, number: await nextNumber(tx, "ORD", muscatDate()), folioId: f.id, createdBy: a.id }).returning(); await putItems(tx, a, o, items); await audit(tx, a, "order.create", "order", o.id, { number: o.number }); return o;
}
async function lockOrder(tx: Tx, a: Actor, id: string) { need(a, "orders.operate"); const [o] = await tx.select().from(s.restaurantOrders).where(eq(s.restaurantOrders.id, id)).for("update"); if (!o) return fail("الطلب غير موجود", "Order not found"); needDept(a, o.department); if (["closed", "cancelled"].includes(o.status)) fail("الطلب مغلق", "This order is closed", "STATE"); return o; }
export async function addItems(tx: Tx, a: Actor, v: { id: string; items: Items }) { const o = await lockOrder(tx, a, v.id); await putItems(tx, a, o, v.items); await audit(tx, a, "order.add_items", "order", o.id); }
export async function moveOrder(tx: Tx, a: Actor, v: { id: string; to: "preparing" | "ready" | "delivered" | "cancelled" }) {
  const o = await lockOrder(tx, a, v.id), rank = ["open", "preparing", "ready", "delivered"]; if (v.to !== "cancelled" && rank.indexOf(v.to) <= rank.indexOf(o.status)) fail("لا يمكن إرجاع حالة الطلب", "The order cannot go back a step", "STATE");
  if (v.to === "cancelled") for (const i of await tx.select({ i: s.orderItems, p: s.products }).from(s.orderItems).innerJoin(s.products, eq(s.products.id, s.orderItems.productId)).where(eq(s.orderItems.orderId, o.id))) if (i.p.trackStock) await stock(tx, a, i.p.id, i.i.quantity, "return", o.number);
  await tx.update(s.restaurantOrders).set({ status: v.to }).where(eq(s.restaurantOrders.id, o.id)); await audit(tx, a, `order.${v.to}`, "order", o.id);
}
/** Posts the sale. Room orders go to the guest's account; others must be paid here. */
export async function closeOrder(tx: Tx, a: Actor, v: { id: string; method?: "cash" | "card" | "bank_transfer"; reference?: string }) {
  const o = await lockOrder(tx, a, v.id), items = await tx.select().from(s.orderItems).where(eq(s.orderItems.orderId, o.id)), [d] = await tx.select().from(s.departments).where(eq(s.departments.code, o.department));
  for (const i of items) await postCharge(tx, a, { folioId: o.folioId, category: d.revenueCategory, department: d.code, ar: `${i.nameAr} (${o.number})`, en: `${i.nameEn} (${o.number})`, quantity: i.quantity, unitPrice: i.unitPrice, sourceType: "order", sourceId: o.id });
  if (!o.reservationId) { if (!v.method) return fail("اختر طريقة الدفع", "Choose a payment method"); const { balance } = await folioTotals(tx, o.folioId); if (balance > 0) await recordPayment(tx, a, { folioId: o.folioId, amount: balance, method: v.method, reference: v.reference }); }
  await tx.update(s.restaurantOrders).set({ status: "closed", closedAt: new Date() }).where(eq(s.restaurantOrders.id, o.id)); await audit(tx, a, "order.close", "order", o.id);
}
export const lowStock = async (tx: Tx) => (await tx.execute<{ id: string; name_ar: string; name_en: string; department: string; quantity: number; reorder_level: number }>(sql`select p.id,p.name_ar,p.name_en,p.department,i.quantity,i.reorder_level from inventory i join products p on p.id=i.product_id where p.active and p.track_stock and i.quantity<=i.reorder_level order by i.quantity`)).rows;
