import type { MetadataRoute } from "next";
import { roomTypes } from "@/server/site";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> { const b = process.env.APP_URL ?? "", p = ["", "/about", "/rooms", "/facilities", "/restaurant", "/pool", "/wellness", "/events", "/meetings", "/day-visits", "/offers", "/gallery", "/contact", "/booking", ...(await roomTypes()).map((r) => `/rooms/${r.code.toLowerCase()}`)]; return p.flatMap((x) => ["ar", "en"].map((l) => ({ url: `${b}/${l}${x}`, alternates: { languages: { ar: `${b}/ar${x}`, en: `${b}/en${x}` } } }))); }
