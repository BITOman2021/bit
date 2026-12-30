import Link from "next/link";
import { money } from "@/lib/core";
import { label, type Lang } from "@/lib/labels";
import { departments, menu, services, site } from "@/server/site";
import { Ask, Band, H2, Hours, PriceList, Strip, Top } from "./site";
import { ServiceRequest } from "./service";
/** Shared page for one or two departments. Everything shown comes from what the hotel entered. */
export async function DeptPage({ l, codes, title, lead }: { l: Lang; codes: string[]; title: string; lead: string }) {
  const t = (a: string, e: string) => (l === "ar" ? a : e), { p, photos, gross, phone } = await site(), ds = (await departments()).filter((d) => codes.includes(d.code)), sv = await services(), mn = await menu(), first = codes.flatMap((c) => photos("department", c))[0];
  return <><Top l={l} title={title} lead={lead} photo={first} />{!ds.length && <Band><Ask l={l} phone={phone}>{t("هذا المرفق غير متاح حالياً.", "This facility is not available at the moment.")}</Ask></Band>}{ds.map((d, i) => {
    const mine = sv.filter((x) => x.department === d.code), pass = mine.filter((x) => x.kind === "pass"), appt = mine.filter((x) => x.kind !== "pass"), items = mn.filter((x) => x.department === d.code), cats = [...new Set(items.map((x) => t(x.categoryAr, x.categoryEn)))], text = t(d.descriptionAr ?? "", d.descriptionEn ?? ""), ph = photos("department", d.code), empty = !mine.length && !items.length;
    return <Band key={d.code} tint={i % 2 === 1}>{ds.length > 1 && <H2>{t(d.nameAr, d.nameEn)}</H2>}<div className="mb-8 max-w-prose space-y-3 text-lg">{text && <p className="whitespace-pre-line">{text}</p>}{d.openTime && d.closeTime && <p className="font-medium"><Hours l={l} o={d.openTime} c={d.closeTime} /></p>}</div>
      {ph.length > 1 && <div className="mb-10"><Strip photos={ph.slice(i === 0 ? 1 : 0)} l={l} /></div>}
      {pass.length > 0 && <div className="mb-10 max-w-3xl"><PriceList l={l} rows={pass.map((x) => ({ id: x.id, name: t(x.nameAr, x.nameEn), note: t(x.descriptionAr ?? "", x.descriptionEn ?? "") || label("passType", x.passType ?? "", l), price: gross(x.price), extra: x.childPrice !== null ? `${t("الطفل", "Child")} ${money(gross(x.childPrice), l)}` : undefined }))} /><Link className="btn btn-main mt-6" href={`/${l}/day-visits#book`}>{t("احجز زيارة", "Book a visit")}</Link></div>}
      {cats.length > 0 && <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">{cats.map((c) => <section key={c}><h3 className="mb-3 text-xl font-medium">{c}</h3><PriceList l={l} rows={items.filter((x) => t(x.categoryAr, x.categoryEn) === c).map((x) => ({ id: x.id, name: t(x.nameAr, x.nameEn), note: t(x.descriptionAr ?? "", x.descriptionEn ?? ""), price: gross(x.price) }))} /></section>)}</div>}
      {appt.length > 0 && <div className="grid gap-12 lg:grid-cols-2"><div><PriceList l={l} rows={appt.map((x) => ({ id: x.id, name: t(x.nameAr, x.nameEn), note: t(x.descriptionAr ?? "", x.descriptionEn ?? ""), price: gross(x.price), extra: x.kind === "appointment" ? t(`${x.durationMin} دقيقة`, `${x.durationMin} minutes`) : undefined }))} /></div><div><h3 className="mb-5 text-xl font-medium">{t("اطلب موعداً", "Request a time")}</h3><ServiceRequest l={l} list={appt} transport={appt.every((x) => x.kind === "transport")} /></div></div>}
      {empty && <Ask l={l} phone={phone}>{t(`للأسعار والمواعيد في ${d.nameAr} تواصل مع الفندق.`, `For prices and times at the ${d.nameEn.toLowerCase()}, contact the hotel.`)}</Ask>}</Band>; })}
    {(hasMenu(mn, codes) || sv.some((x) => codes.includes(x.department))) && <div className="wrap pb-12 text-sm text-mute">{t("الأسعار شاملة الضرائب والرسوم.", "Prices include taxes and fees.")}</div>}</>;
}
const hasMenu = (m: { department: string }[], c: string[]) => m.some((x) => c.includes(x.department));
