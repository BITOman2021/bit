import { requestService } from "@/server/actions/site";
import type { Lang } from "@/lib/labels";
import { muscatDate } from "@/lib/core";
import { SiteForm } from "./siteclient";
import { field, when, who } from "./sitefields";
/** Booking request for an appointment or a transfer. Staff confirm it before it counts. */
export function ServiceRequest({ l, list, transport }: { l: Lang; list: { id: string; nameAr: string; nameEn: string }[]; transport?: boolean }) { const x = field(l), t = (a: string, e: string) => (l === "ar" ? a : e); return <SiteForm l={l} action={requestService.bind(null, l)} submit={t("إرسال الطلب", "Send request")} thanks={t("وصلنا طلبك. سيتواصل معك الفندق لتأكيد الموعد.", "We have your request. The hotel will contact you to confirm the time.")} fields={[x("serviceId", "الخدمة", "Service", "select", { half: false, options: list.map((s) => [s.id, t(s.nameAr, s.nameEn)]) }), ...when(l, muscatDate()), x("persons", "عدد الأشخاص", "People", "int", { min: 1, max: 50, value: "1" }), ...(transport ? [x("flight", "رقم الرحلة", "Flight number", "text", { opt: true, ltr: true }), x("pickup", "مكان الانطلاق", "Pick-up place", "text"), x("dropoff", "الوجهة", "Drop-off place", "text")] : []), ...who(l), x("notes", "ملاحظات", "Notes", "textarea", { opt: true, half: false })]} />; }
