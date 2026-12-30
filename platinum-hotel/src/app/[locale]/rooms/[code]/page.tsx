import Link from "next/link";
import { notFound } from "next/navigation";
import { Band, Facts, H2, Strip, Top } from "@/components/site";
import { addDays, money, muscatDate } from "@/lib/core";
import { langOf, roomTypes, site } from "@/server/site";
type X = { params: Promise<{ locale: string; code: string }> };
const find = async (c: string) => (await roomTypes()).find((r) => r.code.toLowerCase() === decodeURIComponent(c).toLowerCase());
export const generateMetadata = async ({ params }: X) => { const p = await params, r = await find(p.code); return { title: r ? (p.locale === "ar" ? r.nameAr : r.nameEn) : undefined }; };
export default async function P({ params }: X) {
  const { locale, code } = await params, l = langOf(locale), t = (a: string, e: string) => (l === "ar" ? a : e), x = await find(code); if (!x) notFound(); const { photos, gross } = await site(), ph = photos("room_type", x.id), today = muscatDate();
  return <><Top l={l} title={t(x.nameAr, x.nameEn)} photo={ph[0]} lead={<>{t("من", "From")} <span className="tabular-nums">{money(gross(x.basePrice), l)}</span> {t("لليلة شاملة الضرائب", "a night, taxes included")}</>} />
    <Band><div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]"><div className="space-y-8">{(x.descriptionAr || x.descriptionEn) && <p className="max-w-prose text-lg whitespace-pre-line">{t(x.descriptionAr ?? "", x.descriptionEn ?? "")}</p>}<Facts x={x} l={l} />{x.amenities.length > 0 && <div><h2 className="mb-3 text-xl font-medium">{t("في الغرفة", "In the room")}</h2><ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">{x.amenities.map((a) => <li key={a.id} className="border-b border-plat-200 pb-2">{t(a.nameAr, a.nameEn)}</li>)}</ul></div>}</div>
      <form action={`/${l}/booking`} className="h-fit space-y-4 border-t-4 border-gold bg-plat-50 p-6"><h2 className="text-xl font-medium">{t("احجز هذه الغرفة", "Book this room")}</h2><label className="block"><span className="label">{t("الوصول", "Arrival")}</span><input className="field" type="date" name="in" required min={today} defaultValue={today} /></label><label className="block"><span className="label">{t("المغادرة", "Departure")}</span><input className="field" type="date" name="out" required min={addDays(today, 1)} defaultValue={addDays(today, 1)} /></label><input type="hidden" name="adults" value={Math.min(2, x.maxAdults)} /><button className="btn btn-main w-full">{t("تحقق من التوفر", "Check availability")}</button></form></div></Band>
    {ph.length > 1 && <Band tint><H2>{t("صور الغرفة", "Photos")}</H2><Strip photos={ph.slice(1)} l={l} /></Band>}<div className="wrap py-8"><Link className="font-medium text-gold hover:underline" href={`/${l}/rooms`}>{t("كل الغرف والأجنحة", "All rooms and suites")}</Link></div></>;
}
