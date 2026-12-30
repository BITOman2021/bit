import { cache } from "react";
import { and, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, s } from "@/db/client";
import { muscatDate } from "@/lib/core";
import type { Lang } from "@/lib/labels";
import { computeTax, taxSettings } from "./services/finance";
import { siteContent } from "./services/setup";
export const langOf = (x: string): Lang => { if (x !== "ar" && x !== "en") redirect("/ar"); return x; };
export type Loc = { params: Promise<{ locale: string }> };
/** The hotel's booking and contact number, as given by its management. Used until another is saved in the setup wizard. */
export const HOTEL_PHONE = "+96872450894";
/** Everything the public pages know about the hotel. Missing facts stay missing; pages leave them out. */
export const site = cache(async () => {
  const [p] = await db.select().from(s.properties).limit(1), content = await siteContent(db), tax = await taxSettings(db), docs = await db.select().from(s.documents).where(eq(s.documents.visibility, "public")).orderBy(s.documents.sort, s.documents.createdAt);
  return { p: p ?? null, phone: p?.phone || HOTEL_PHONE, content, photos: (type: string, id?: string) => docs.filter((d) => d.entityType === type && (!id || d.entityId === id)), all: docs, gross: (n: number) => computeTax(n, tax).total, online: !!p?.onlineBookingEnabled };
});
export type Photo = typeof s.documents.$inferSelect;
export const roomTypes = cache(async () => { const t = await db.select().from(s.roomTypes).where(and(eq(s.roomTypes.active, true), eq(s.roomTypes.public, true))).orderBy(s.roomTypes.sort, s.roomTypes.basePrice), a = await db.select({ id: s.roomTypeAmenities.roomTypeId, a: s.roomAmenities }).from(s.roomTypeAmenities).innerJoin(s.roomAmenities, eq(s.roomAmenities.id, s.roomTypeAmenities.amenityId)); return t.map((x) => ({ ...x, amenities: a.filter((y) => y.id === x.id).map((y) => y.a) })); });
export const departments = cache(() => db.select().from(s.departments).where(eq(s.departments.active, true)).orderBy(s.departments.sort));
export const services = cache(() => db.select().from(s.services).where(and(eq(s.services.active, true), eq(s.services.public, true))).orderBy(s.services.price));
export const menu = cache(() => db.select().from(s.products).where(and(eq(s.products.active, true), eq(s.products.public, true))).orderBy(s.products.categoryEn, s.products.price));
export const venues = cache(() => db.select().from(s.meetingRooms).where(eq(s.meetingRooms.active, true)).orderBy(sql`capacity desc`));
export const packages = cache(() => db.select().from(s.eventPackages).where(eq(s.eventPackages.active, true)).orderBy(s.eventPackages.kind, s.eventPackages.price));
export const offers = cache(() => db.select().from(s.promotions).where(and(eq(s.promotions.active, true), eq(s.promotions.public, true), sql`end_date>=${muscatDate()}::date and (max_uses is null or used_count<max_uses)`)).orderBy(s.promotions.endDate));
