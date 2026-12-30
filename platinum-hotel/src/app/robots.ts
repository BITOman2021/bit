import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/pdf", "/api/export", "/ar/reservation", "/en/reservation", "/ar/ticket", "/en/ticket"] }, sitemap: process.env.APP_URL ? `${process.env.APP_URL}/sitemap.xml` : undefined }; }
