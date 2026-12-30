import { count, eq } from "drizzle-orm";
import { s, type Tx } from "@/db/client";
import { fail, muscatDate, normalizePhone } from "@/lib/core";
import { audit, need, saveSetting, setting, type Actor } from "./context";
import { taxSettings, type TaxSettings } from "./finance";
import { BOOKING_DEFAULT, type BookingSettings } from "./reservations";

/** Public listings disagree with each other, so these are offered in the wizard as unconfirmed suggestions and never applied by themselves. */
export const SUGGESTIONS = [
  { field: "rooms", ar: "إجمالي الغرف", en: "Total units", values: [{ v: "90", src: "طلب المالك / owner brief" }, { v: "85", src: "Hotel listing sites" }] },
  { field: "phone", ar: "الهاتف", en: "Phone", values: [{ v: "+96872450894", src: "رقم الحجز والاتصال من إدارة الفندق / from hotel management" }, { v: "+96824392500", src: "Hotel listing sites" }] },
  { field: "address", ar: "العنوان", en: "Address", values: [{ v: "Souk Al Khuwair Street, Al Khuwair, Muscat 112", src: "Tripadvisor" }, { v: "Dohat Al Adab Street, Al Khuwair", src: "Other listings" }] },
  { field: "checkIn", ar: "وقت الدخول", en: "Check-in time", values: [{ v: "14:00", src: "Hotel listing sites" }] },
  { field: "checkOut", ar: "وقت المغادرة", en: "Check-out time", values: [{ v: "12:00", src: "Hotel listing sites" }, { v: "13:00", src: "Hotel listing sites" }] },
  { field: "location", ar: "الموقع على الخريطة", en: "Map position", values: [{ v: "23.592394, 58.42811", src: "Tripadvisor" }] },
  { field: "pool", ar: "المسبح", en: "Pool", values: [{ v: "Rooftop", src: "Tripadvisor" }, { v: "Indoor", src: "Expedia" }] },
];
export type PropertyInput = { nameAr: string; nameEn: string; addressAr?: string; addressEn?: string; phone?: string; whatsapp?: string; email?: string; latitude?: number | null; longitude?: number | null; crNumber?: string; vatNumber?: string; checkInTime?: string; checkOutTime?: string; targetUnits: number };
export async function saveProperty(tx: Tx, a: Actor, v: PropertyInput) {
  need(a, "property.manage"); if (v.phone) v.phone = normalizePhone(v.phone); if (v.whatsapp) v.whatsapp = normalizePhone(v.whatsapp);
  const [p] = await tx.select().from(s.properties).limit(1); const [r] = p ? await tx.update(s.properties).set(v).where(eq(s.properties.id, p.id)).returning() : await tx.insert(s.properties).values({ ...v, businessDate: muscatDate() }).returning(); await audit(tx, a, "property.save", "property", r.id, v); return r;
}
export async function confirmTax(tx: Tx, a: Actor, v: Pick<TaxSettings, "pricesInclude" | "components">) { need(a, "property.manage"); if (v.components.some((c) => c.rateBp < 0 || c.rateBp > 5000)) fail("نسبة غير صحيحة", "Invalid rate"); if (v.components.some((c) => c.code === "vat" && c.enabled && c.rateBp > 0) && !(await tx.select({ n: s.properties.vatNumber }).from(s.properties).limit(1))[0]?.n) fail("أدخل رقم التسجيل الضريبي في بيانات الفندق أولاً، أو أوقف ضريبة القيمة المضافة", "Enter the VAT number in the hotel details first, or switch VAT off", "VAT_NUMBER"); await saveSetting(tx, a, "tax", { ...v, confirmed: true, confirmedBy: a.name, confirmedAt: new Date().toISOString() } satisfies TaxSettings); }
export async function saveBookingRules(tx: Tx, a: Actor, v: BookingSettings) { need(a, "property.manage"); if (v.depositPercent < 0 || v.depositPercent > 100 || v.holdHours < 1) fail("قيمة غير صحيحة", "Invalid value"); await saveSetting(tx, a, "booking", v); }
export const bookingRules = (tx: Tx) => setting(tx, "booking", BOOKING_DEFAULT);
export async function setupStatus(tx: Tx) {
  const [p] = await tx.select().from(s.properties).limit(1), [t] = await tx.select({ n: count() }).from(s.roomTypes).where(eq(s.roomTypes.active, true)), [r] = await tx.select({ n: count() }).from(s.rooms).where(eq(s.rooms.active, true)), tax = await taxSettings(tx);
  const steps = [{ key: "property", ar: "بيانات الفندق", en: "Hotel details", done: !!(p && p.checkInTime && p.checkOutTime && p.phone) }, { key: "tax", ar: "الضرائب والرسوم", en: "Taxes and fees", done: tax.confirmed }, { key: "types", ar: "فئات الغرف وأسعارها", en: "Room types and prices", done: t.n > 0 }, { key: "rooms", ar: "أرقام الغرف", en: "Room numbers", done: r.n > 0 }];
  return { property: p ?? null, tax, types: t.n, rooms: r.n, steps, ready: steps.every((x) => x.done) };
}
export async function completeSetup(tx: Tx, a: Actor) { need(a, "property.manage"); const st = await setupStatus(tx); if (!st.ready) fail("أكمل جميع الخطوات أولاً", "Finish every step first"); await tx.update(s.properties).set({ setupCompletedAt: new Date() }).where(eq(s.properties.id, st.property!.id)); await audit(tx, a, "property.setup_complete", "property", st.property!.id, { rooms: st.rooms, target: st.property!.targetUnits }); }
export async function setOnlineBooking(tx: Tx, a: Actor, on: boolean) { need(a, "property.manage"); const st = await setupStatus(tx); if (on && !st.property?.setupCompletedAt) fail("أكمل معالج الإعداد قبل فتح الحجز عبر الموقع", "Finish the setup wizard before opening online booking"); await tx.update(s.properties).set({ onlineBookingEnabled: on }).where(eq(s.properties.id, st.property!.id)); await audit(tx, a, "property.online_booking", "property", st.property!.id, { on }); }
/** Website text the hotel writes itself. Empty means the page leaves the section out. */
export type SiteContent = { aboutAr: string; aboutEn: string; policiesAr: string; policiesEn: string; ownerAr: string; ownerEn: string; welcomeAr: string; welcomeEn: string; welcomeNameAr: string; welcomeNameEn: string; welcomeTitleAr: string; welcomeTitleEn: string };
export const CONTENT_DEFAULT: SiteContent = { aboutAr: "", aboutEn: "", policiesAr: "", policiesEn: "", ownerAr: "فنون للضيافة وإدارة المشاريع السياحية ش.م.م", ownerEn: "Funun Hospitality and Project Management LLC",
  // proposed wording; the person who signs it approves or edits it under "Website and offers"
  welcomeAr: "أهلاً بكم في فندق بلاتينيوم.\n\nيسعدني أن أرحب بكم في الخوير، في قلب مسقط. نعمل في فنون على أن تكون إقامتكم مريحة وهادئة، وأن تجدوا من يصغي إليكم ويلبي طلبكم منذ وصولكم وحتى مغادرتكم.\n\nاعتبروا الفندق بيتكم في مسقط، وشاركونا رأيكم، فبه نحسّن خدمتنا.",
  welcomeEn: "Welcome to Platinum Hotel.\n\nIt is my pleasure to receive you in Al Khuwair, in the heart of Muscat. At Funun we want your stay to be comfortable and calm, with someone who listens and helps from the moment you arrive until you leave.\n\nPlease treat the hotel as your home in Muscat, and tell us what you think. That is how we improve.",
  welcomeNameAr: "سارة بنت بلقاسم شرطاني", welcomeNameEn: "Sara bint Belgacem Chortani", welcomeTitleAr: "الرئيسة التنفيذية لشركة فنون، المشغّلة للفندق", welcomeTitleEn: "Chief Executive Officer, Funun, the hotel's operating company" };
export const siteContent = (tx: Tx) => setting(tx, "content", CONTENT_DEFAULT);
export async function saveContent(tx: Tx, a: Actor, v: SiteContent) { need(a, "content.manage"); await saveSetting(tx, a, "content", v); }
export async function savePromotion(tx: Tx, a: Actor, v: { id?: string; code: string; nameAr: string; nameEn: string; descriptionAr?: string; descriptionEn?: string; type: "percent" | "amount"; value: number; startDate: string; endDate: string; minNights: number; maxUses?: number | null; public?: boolean; active?: boolean }) {
  need(a, "content.manage"); need(a, "rooms.manage"); const { id, ...x } = v; x.code = x.code.trim().toUpperCase(); if (x.endDate < x.startDate) fail("تاريخ النهاية قبل البداية", "The end date is before the start date"); const [r] = id ? await tx.update(s.promotions).set(x).where(eq(s.promotions.id, id)).returning() : await tx.insert(s.promotions).values(x).returning(); await audit(tx, a, "promotion.save", "promotion", r.id, x); return r;
}
