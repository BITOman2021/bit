/** Domain error with a message safe to show to people. */
export class AppError extends Error {
  constructor(public ar: string, public en: string, public code = "ERROR") { super(en); }
}
export const fail = (ar: string, en: string, code?: string): never => { throw new AppError(ar, en, code); };

/* money: integer baisa */
export const toBaisa = (v: string | number) => {
  const str = String(v).trim();
  if (!/^\d+(\.\d{1,3})?$/.test(str)) throw new AppError("المبلغ غير صحيح (ثلاث خانات عشرية كحد أقصى)", "Invalid amount (up to 3 decimals)");
  const [a, b = ""] = str.split(".");
  return Number(a) * 1000 + Number(b.padEnd(3, "0"));
};
export const omr = (b: number) => { const n = Math.abs(b); return `${b < 0 ? "-" : ""}${Math.floor(n / 1000).toLocaleString("en-US")}.${String(n % 1000).padStart(3, "0")}`; };
export const money = (b: number, locale = "en") => (locale === "ar" ? `${omr(b)} ر.ع.` : `OMR ${omr(b)}`);

/* dates: hotel time is Asia/Muscat, UTC+4 with no daylight saving */
export const TZ = "Asia/Muscat";
export const muscatDate = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
export const addDays = (d: string, n: number) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
export const nightsBetween = (a: string, b: string) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
export const eachNight = (a: string, b: string) => Array.from({ length: Math.max(0, nightsBetween(a, b)) }, (_, i) => addDays(a, i));
export const isoWeekday = (d: string) => new Date(d + "T00:00:00Z").getUTCDay() || 7;
/** "2027-01-05T14:00" typed at the hotel → absolute instant */
export const muscatInstant = (local: string) => { const d = new Date(local.slice(0, 16) + ":00+04:00"); if (isNaN(+d)) throw new AppError("التاريخ أو الوقت غير صحيح", "Invalid date or time"); return d; };
export const fmtDate = (d: string | Date, locale = "en") => new Intl.DateTimeFormat(locale === "ar" ? "ar-OM-u-nu-latn" : "en-GB", { timeZone: typeof d === "string" && d.length === 10 ? "UTC" : TZ, day: "numeric", month: "short", year: "numeric" }).format(typeof d === "string" ? new Date(d) : d).replace(/ /g, "\u00a0"); // one date never breaks over two lines
export const fmtDateTime = (d: Date | string, locale = "en") => new Intl.DateTimeFormat(locale === "ar" ? "ar-OM-u-nu-latn" : "en-GB", { timeZone: TZ, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(d)).replace(/ /g, "\u00a0");
export const fmtTime = (d: Date | string) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(d));
export const normalizePhone = (p: string) => { let x = p.replace(/[^\d+]/g, "").replace(/^00/, "+"); if (/^\d{8}$/.test(x)) x = "+968" + x; if (/^\d/.test(x)) x = "+" + x; if (!/^\+\d{8,15}$/.test(x)) throw new AppError("رقم الهاتف غير صحيح", "Invalid phone number"); return x; };
