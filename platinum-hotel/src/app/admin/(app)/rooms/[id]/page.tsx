import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Files } from "@/components/files";
import { OpInline, Page, Section } from "@/components/ui";
import { db, s } from "@/db/client";
import { guard } from "@/server/web";
export default async function P({ params }: { params: Promise<{ id: string }> }) { const c = await guard("rooms.manage"), { t, l } = c, { id } = await params; if (!/^[0-9a-f-]{36}$/.test(id)) notFound(); const [r] = await db.select().from(s.roomTypes).where(eq(s.roomTypes.id, id)); if (!r) notFound(); const am = await db.select().from(s.roomAmenities).orderBy(s.roomAmenities.nameEn), on = await db.select().from(s.roomTypeAmenities).where(eq(s.roomTypeAmenities.roomTypeId, id)); return <Page title={l === "ar" ? r.nameAr : r.nameEn} back={["/admin/rooms", t("الغرف والأسعار", "Rooms and prices")]}><Section title={t("بيانات الفئة", "Type details")}><OpInline c={c} op="type.save" text={t("حفظ", "Save")} set={{ ...r, amenityIds: on.map((x) => x.amenityId) }} options={{ amenityIds: am.map((a) => [a.id, l === "ar" ? a.nameAr : a.nameEn]) }} /></Section><Files c={c} type="room_type" id={id} title={t("صور الفئة", "Photos")} photos /></Page>; }
