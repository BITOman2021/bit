import type { Metadata, Viewport } from "next";
import "../globals.css";
import { Toaster } from "@/components/form";
import { adminLang } from "@/server/web";
export const metadata: Metadata = { title: { default: "Platinum Hotel", template: "%s | Platinum Hotel" }, robots: { index: false }, icons: { icon: "/icons/icon-192.png" } };
export const viewport: Viewport = { themeColor: "#0b0908" };
export default async function L({ children }: { children: React.ReactNode }) { const l = await adminLang(); return <html lang={l} dir={l === "ar" ? "rtl" : "ltr"}><body className="bg-plat-50">{children}<Toaster /></body></html>; }
