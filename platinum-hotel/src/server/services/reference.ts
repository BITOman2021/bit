import { sql } from "drizzle-orm";
import { s, type DB } from "@/db/client";
import { DEPARTMENTS, PERMISSIONS, ROLES } from "@/lib/access";

/** Message wording. `variables` is the order Meta expects for {{1}}, {{2}}… */
export const TEMPLATES = [
  { event: "booking_received", nameAr: "استلام طلب حجز", nameEn: "Booking received", variables: ["name", "ref", "check_in", "check_out", "total"], bodyAr: "مرحباً {name}، استلمنا طلب حجزك رقم {ref} في فندق بلاتينيوم من {check_in} إلى {check_out}. الإجمالي التقديري {total}. سنؤكد لك الحجز قريباً.", bodyEn: "Hello {name}, we received your booking request {ref} at Platinum Hotel from {check_in} to {check_out}. Estimated total {total}. We will confirm it shortly." },
  { event: "booking_confirmed", nameAr: "تأكيد حجز", nameEn: "Booking confirmed", variables: ["name", "ref", "check_in", "check_out", "total"], bodyAr: "مرحباً {name}، تم تأكيد حجزك رقم {ref} في فندق بلاتينيوم. الوصول {check_in} والمغادرة {check_out}. الإجمالي {total}.", bodyEn: "Hello {name}, your booking {ref} at Platinum Hotel is confirmed. Arrival {check_in}, departure {check_out}. Total {total}." },
  { event: "booking_changed", nameAr: "تعديل حجز", nameEn: "Booking changed", variables: ["name", "ref", "check_in", "check_out", "total"], bodyAr: "مرحباً {name}، تم تعديل حجزك رقم {ref}. الوصول {check_in} والمغادرة {check_out}. الإجمالي {total}.", bodyEn: "Hello {name}, your booking {ref} was changed. Arrival {check_in}, departure {check_out}. Total {total}." },
  { event: "booking_cancelled", nameAr: "إلغاء حجز", nameEn: "Booking cancelled", variables: ["name", "ref"], bodyAr: "مرحباً {name}، تم إلغاء حجزك رقم {ref} في فندق بلاتينيوم.", bodyEn: "Hello {name}, your booking {ref} at Platinum Hotel was cancelled." },
  { event: "payment_received", nameAr: "استلام دفعة", nameEn: "Payment received", variables: ["name", "amount", "receipt", "ref"], bodyAr: "مرحباً {name}، استلمنا دفعة بقيمة {amount} برقم إيصال {receipt} لحسابك {ref}. شكراً لك.", bodyEn: "Hello {name}, we received your payment of {amount}, receipt {receipt}, for {ref}. Thank you." },
  { event: "reminder_arrival", nameAr: "تذكير بالوصول", nameEn: "Arrival reminder", variables: ["name", "ref", "check_in"], bodyAr: "مرحباً {name}، ننتظرك غداً {check_in} في فندق بلاتينيوم. رقم حجزك {ref}.", bodyEn: "Hello {name}, we look forward to welcoming you tomorrow, {check_in}, at Platinum Hotel. Your booking is {ref}." },
  { event: "ticket_confirmed", nameAr: "تذكرة زائر", nameEn: "Visitor ticket", variables: ["name", "service", "time", "ref"], bodyAr: "مرحباً {name}، تذكرتك لخدمة {service} بتاريخ {time}. رقم التذكرة {ref}.", bodyEn: "Hello {name}, your ticket for {service} on {time}. Ticket number {ref}." },
  { event: "service_confirmed", nameAr: "تأكيد خدمة", nameEn: "Service confirmed", variables: ["name", "service", "time", "ref"], bodyAr: "مرحباً {name}، تم تأكيد {service} بتاريخ {time}. رقم الحجز {ref}.", bodyEn: "Hello {name}, {service} is confirmed for {time}. Booking number {ref}." },
  { event: "event_quotation", nameAr: "عرض سعر فعالية", nameEn: "Event quotation", variables: ["name", "ref", "total", "link"], bodyAr: "مرحباً {name}، عرض السعر رقم {ref} لفعاليتك بقيمة {total}. التفاصيل: {link}", bodyEn: "Hello {name}, quotation {ref} for your event totals {total}. Details: {link}" },
  { event: "password_reset", nameAr: "إعادة تعيين كلمة المرور", nameEn: "Password reset", variables: ["name", "link"], bodyAr: "مرحباً {name}، لتعيين كلمة مرور جديدة افتح الرابط خلال ساعة: {link}", bodyEn: "Hello {name}, to set a new password open this link within one hour: {link}" },
];
/** Idempotent. Adds what is missing; never touches hotel data, prices, or edits made by staff. */
export async function seedReference(db: DB) {
  await db.transaction(async (tx) => {
    await tx.insert(s.departments).values(DEPARTMENTS.map((d, i) => ({ code: d.code, nameAr: d.ar, nameEn: d.en, revenueCategory: d.cat, sort: i }))).onConflictDoNothing();
    await tx.insert(s.permissions).values(PERMISSIONS.map(([code, nameAr, nameEn, group]) => ({ code, nameAr, nameEn, group }))).onConflictDoUpdate({ target: s.permissions.code, set: { nameAr: sql`excluded.name_ar`, nameEn: sql`excluded.name_en`, group: sql`excluded."group"` } });
    for (const r of ROLES) { const [n] = await tx.insert(s.roles).values({ code: r.code, nameAr: r.ar, nameEn: r.en, system: true }).onConflictDoNothing().returning(); if (n) await tx.insert(s.rolePermissions).values(r.perms.map((permission) => ({ roleId: n.id, permission }))); }
    // the administrator always holds every permission, including ones added by an upgrade
    await tx.execute(sql`insert into role_permissions(role_id,permission) select r.id,p.code from roles r cross join permissions p where r.code='admin' on conflict do nothing`);
    await tx.insert(s.whatsappTemplates).values(TEMPLATES).onConflictDoNothing();
  });
}
