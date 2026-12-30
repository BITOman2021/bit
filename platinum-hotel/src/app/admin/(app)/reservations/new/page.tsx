import { and, asc, eq, ilike, or } from "drizzle-orm";
import { db, s } from "@/db/client";
import { NewReservation } from "@/components/newres";
import { Filters } from "@/components/form";
import { Note, Page, Section, tx, uiFields } from "@/components/ui";
import { addDays, muscatDate } from "@/lib/core";
import { corpOptions } from "@/server/q";
import { searchStay } from "@/server/services/reservations";
import { explain, guard } from "@/server/web";
export default async function P({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const c = await guard("reservations.manage"), { t, l } = c, p = await searchParams, today = muscatDate(), v = { checkIn: p.in ?? today, checkOut: p.out ?? addDays(p.in && /^\d{4}-\d\d-\d\d$/.test(p.in) ? p.in : today, 1), adults: Number(p.adults) || 1, children: Number(p.children) || 0 };
  let found: Awaited<ReturnType<typeof searchStay>> = [], err = ""; try { found = await db.transaction((x) => searchStay(x, v)); } catch (e) { const x = explain(e); err = l === "ar" ? x.ar : x.en; }
  const g = (p.guest ?? "").trim().replace(/[%_\\]/g, "\\$&"), guests = g.length > 1 ? await db.select().from(s.guests).where(and(eq(s.guests.blocked, false), or(ilike(s.guests.fullName, `%${g}%`), ilike(s.guests.phone, `%${g}%`), ilike(s.guests.idNumber, `%${g}%`)))).orderBy(asc(s.guests.fullName)).limit(12) : [];
  const f = uiFields("res.create", l, { source: p.source ?? "phone", language: "ar" }, { corporateId: await corpOptions() }), pick = (...n: string[]) => f.filter((x) => n.includes(x.n));
  return <Page title={t("حجز جديد", "New reservation")} back={["/admin/reservations", t("الحجوزات", "Reservations")]}>
    <Section title={t("التواريخ والنزلاء", "Dates and guests")}><Filters>{([["in", "الوصول", "Arrival", "date", v.checkIn], ["out", "المغادرة", "Departure", "date", v.checkOut], ["adults", "البالغون", "Adults", "number", v.adults], ["children", "الأطفال", "Children", "number", v.children]] as const).map(([n, a, e, ty, d]) => <label key={n}><span className="label">{t(a, e)}</span><input className="field" type={ty} name={n} min={ty === "number" ? (n === "adults" ? 1 : 0) : undefined} defaultValue={d} key={String(d)} /></label>)}<label className="grow sm:max-w-sm"><span className="label">{t("نزيل سابق (اختياري)", "Returning guest (optional)")}</span><input className="field" type="search" name="guest" defaultValue={p.guest} placeholder={t("الاسم أو الهاتف أو الهوية", "Name, phone or ID")} /></label>{p.source && <input type="hidden" name="source" value={p.source} />}<button className="btn btn-soft">{t("بحث", "Search")}</button></Filters></Section>
    {err ? <Note t="bad">{err}</Note> : <NewReservation key={JSON.stringify(v)} l={l} stay={v} types={found.map((x) => ({ id: x.type.id, name: l === "ar" ? x.type.nameAr : x.type.nameEn, free: x.free, total: x.total, max: x.type.maxAdults + x.type.maxChildren, minNights: x.minNights }))} guests={guests.map((x) => ({ id: x.id, name: x.fullName, phone: x.phone }))} corps={await corpOptions()} tx={tx(l)} guestFields={pick("fullName", "phone", "email", "idType", "idNumber", "nationality", "dateOfBirth", "language")} moreFields={pick("source", "externalRef", "groupName", "promoCode", "nightlyOverride", "specialRequests", "internalNotes").filter((x) => x.n !== "nightlyOverride" || c.can("rooms.manage"))} />}</Page>;
}
