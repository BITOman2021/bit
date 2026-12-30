export type Lang = "ar" | "en";
export type Tone = "good" | "warn" | "bad" | "info" | "idle";
type L = [ar: string, en: string, tone?: Tone];
export const LABELS: Record<string, Record<string, L>> = {
  reservation: { pending: ["بانتظار التأكيد", "Awaiting confirmation", "warn"], confirmed: ["مؤكد", "Confirmed", "info"], checked_in: ["مقيم", "In house", "good"], checked_out: ["غادر", "Checked out", "idle"], cancelled: ["ملغى", "Cancelled", "bad"], no_show: ["لم يحضر", "No-show", "bad"] },
  source: { website: ["الموقع", "Website"], whatsapp: ["واتساب", "WhatsApp"], phone: ["هاتف", "Phone"], walk_in: ["حضور مباشر", "Walk-in"], reception: ["الاستقبال", "Reception"], corporate: ["شركات", "Corporate"], ota: ["منصة خارجية", "Booking platform"] },
  method: { cash: ["نقداً", "Cash"], card: ["بطاقة", "Card"], bank_transfer: ["تحويل بنكي", "Bank transfer"], cheque: ["شيك", "Cheque"], online: ["دفع إلكتروني", "Online"] },
  payKind: { deposit: ["عربون", "Deposit", "info"], payment: ["دفعة", "Payment", "good"], refund: ["استرداد", "Refund", "warn"], reversal: ["عكس قيد", "Reversal", "bad"] },
  housekeeping: { clean: ["نظيفة", "Clean", "good"], dirty: ["تحتاج تنظيفاً", "Dirty", "bad"], cleaning: ["قيد التنظيف", "Being cleaned", "warn"], inspected: ["مفحوصة", "Inspected", "good"] },
  hkType: { checkout_clean: ["تنظيف بعد المغادرة", "Departure clean"], stay_clean: ["تنظيف يومي", "Daily clean"], deep_clean: ["تنظيف عميق", "Deep clean"], inspection: ["فحص", "Inspection"], request: ["طلب نزيل", "Guest request"] },
  task: { open: ["مفتوحة", "Open", "warn"], in_progress: ["قيد التنفيذ", "In progress", "info"], done: ["منجزة", "Done", "good"], resolved: ["تم الحل", "Resolved", "good"] },
  priority: { low: ["منخفضة", "Low", "idle"], normal: ["عادية", "Normal", "idle"], high: ["عالية", "High", "warn"], urgent: ["عاجلة", "Urgent", "bad"] },
  ticket: { booked: ["محجوزة", "Booked", "info"], inside: ["داخل المرفق", "Inside", "good"], completed: ["انتهت", "Completed", "idle"], cancelled: ["ملغاة", "Cancelled", "bad"] },
  party: { individual: ["فرد", "Individual"], family: ["عائلة", "Family"], group: ["مجموعة", "Group"] },
  passType: { hourly: ["بالساعة", "Hourly"], half_day: ["نصف يوم", "Half day"], full_day: ["يوم كامل", "Full day"] },
  serviceKind: { pass: ["تذكرة دخول", "Entry ticket"], appointment: ["موعد", "Appointment"], transport: ["نقل", "Transfer"] },
  booking: { requested: ["طلب جديد", "Requested", "warn"], confirmed: ["مؤكد", "Confirmed", "info"], in_progress: ["جارٍ", "In progress", "info"], completed: ["مكتمل", "Completed", "good"], cancelled: ["ملغى", "Cancelled", "bad"] },
  order: { open: ["جديد", "New", "warn"], preparing: ["قيد التحضير", "Preparing", "info"], ready: ["جاهز", "Ready", "good"], delivered: ["تم التسليم", "Delivered", "good"], closed: ["مغلق", "Closed", "idle"], cancelled: ["ملغى", "Cancelled", "bad"] },
  orderType: { dine_in: ["في المكان", "Dine in"], takeaway: ["سفري", "Takeaway"], room_service: ["خدمة غرف", "Room service"], laundry: ["مغسلة", "Laundry"] },
  event: { inquiry: ["استفسار", "Inquiry", "warn"], quoted: ["عُرض السعر", "Quoted", "info"], contracted: ["موقّع العقد", "Contract signed", "info"], confirmed: ["مؤكدة", "Confirmed", "good"], completed: ["منتهية", "Completed", "idle"], cancelled: ["ملغاة", "Cancelled", "bad"] },
  eventType: { wedding: ["زفاف", "Wedding"], engagement: ["خطوبة", "Engagement"], conference: ["مؤتمر", "Conference"], meeting: ["اجتماع", "Meeting"], training: ["تدريب", "Training"], party: ["حفل", "Party"], exhibition: ["معرض", "Exhibition"], other: ["أخرى", "Other"] },
  venue: { hall: ["قاعة مناسبات", "Events hall"], meeting_room: ["غرفة اجتماعات", "Meeting room"] },
  pkgKind: { package: ["باقة", "Package"], catering: ["ضيافة وطعام", "Catering"], extra: ["إضافة", "Extra"] },
  pricing: { per_person: ["للشخص", "Per person"], fixed: ["سعر ثابت", "Fixed price"] },
  doc: { quotation: ["عرض سعر", "Quotation"], contract: ["عقد", "Contract"], issued: ["صادر", "Issued", "info"], accepted: ["مقبول", "Accepted", "good"], superseded: ["مستبدل", "Replaced", "idle"] },
  invoice: { invoice: ["فاتورة", "Invoice", "info"], credit_note: ["إشعار دائن", "Credit note", "warn"] },
  folio: { open: ["مفتوح", "Open", "info"], closed: ["مغلق", "Closed", "idle"] },
  bank: { cash_to_bank: ["إيداع نقد في البنك", "Cash deposited to bank"], bank_to_cash: ["سحب نقد من البنك", "Cash withdrawn from bank"], bank_fee: ["رسوم بنكية", "Bank fee"], bank_credit: ["إضافة بنكية", "Bank credit"], bank_debit: ["خصم بنكي", "Bank debit"] },
  expense: { salaries: ["رواتب", "Salaries"], supplies: ["مستلزمات", "Supplies"], food: ["مواد غذائية", "Food and drink"], catering: ["ضيافة فعاليات", "Event catering"], utilities: ["كهرباء ومياه", "Utilities"], maintenance: ["صيانة", "Maintenance"], marketing: ["تسويق", "Marketing"], government: ["رسوم حكومية", "Government fees"], other: ["أخرى", "Other"] },
  notif: { queued: ["في الانتظار", "Queued", "info"], sending: ["جارٍ الإرسال", "Sending", "info"], sent: ["قبلها المزوّد", "Accepted by provider", "good"], failed: ["فشل الإرسال", "Failed", "bad"], not_configured: ["لم تُرسل: القناة غير مربوطة", "Not sent: channel not connected", "warn"], cancelled: ["ألغيت", "Cancelled", "idle"] },
  wa: { received: ["واردة", "Received", "idle"], accepted: ["قبلتها Meta", "Accepted by Meta", "info"], sent: ["أُرسلت", "Sent", "info"], delivered: ["وصلت", "Delivered", "good"], read: ["قُرئت", "Read", "good"], failed: ["فشلت", "Failed", "bad"], not_configured: ["لم تُرسل", "Not sent", "warn"] },
  stock: { purchase: ["توريد", "Received"], waste: ["تالف", "Waste"], count: ["جرد فعلي", "Stock count"], sale: ["بيع", "Sale"], return: ["إرجاع", "Return"] },
  roomKind: { room: ["غرفة", "Room"], suite: ["جناح", "Suite"] },
  idType: { civil_id: ["بطاقة مدنية", "Civil ID"], resident: ["بطاقة مقيم", "Resident card"], passport: ["جواز سفر", "Passport"], gcc: ["هوية خليجية", "GCC ID"] },
  promo: { percent: ["نسبة مئوية", "Percentage"], amount: ["مبلغ لكل ليلة", "Amount per night"] },
};
export const label = (group: string, key: string | null | undefined, l: Lang) => { const x = LABELS[group]?.[key ?? ""]; return x ? x[l === "ar" ? 0 : 1] : key ?? ""; };
export const tone = (group: string, key: string): Tone => LABELS[group]?.[key]?.[2] ?? "idle";
export const opts = (group: string, only?: string[]) => Object.entries(LABELS[group]).filter(([k]) => !only || only.includes(k)).map(([k, v]) => [k, v[0], v[1]] as [string, string, string]);
