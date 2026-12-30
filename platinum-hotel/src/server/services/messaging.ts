import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import nodemailer from "nodemailer";
import { db, s, type Tx } from "@/db/client";
import { addDays, fail, fmtDate, money, muscatDate, normalizePhone } from "@/lib/core";
import { audit, need, SYSTEM, type Actor } from "./context";
import { notify } from "./notify";
import { searchStay } from "./reservations";

/* ───── provider settings: environment only ───── */
export const waConfig = () => { const e = process.env, c = { phoneId: e.WHATSAPP_PHONE_NUMBER_ID, token: e.WHATSAPP_ACCESS_TOKEN, secret: e.WHATSAPP_APP_SECRET, verify: e.WHATSAPP_VERIFY_TOKEN, base: e.WHATSAPP_API_BASE ?? "https://graph.facebook.com", version: e.WHATSAPP_GRAPH_VERSION ?? "v26.0" }; return { ...c, canSend: !!(c.phoneId && c.token), canReceive: !!(c.secret && c.verify) }; };
export const mailConfigured = () => !!(process.env.SMTP_URL && process.env.SMTP_FROM);
const NO_WA = "WhatsApp Cloud API credentials are not set", NO_MAIL = "SMTP_URL / SMTP_FROM are not set";

type Sent = { ok: true; id: string } | { ok: false; error: string; retry: boolean };
async function graphSend(body: object): Promise<Sent> {
  const c = waConfig(); try {
    const r = await fetch(`${c.base}/${c.version}/${c.phoneId}/messages`, { method: "POST", headers: { authorization: `Bearer ${c.token}`, "content-type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", ...body }), signal: AbortSignal.timeout(15000) });
    const j = (await r.json().catch(() => ({}))) as { messages?: { id?: string }[]; error?: { message?: string; code?: number } }; const id = j.messages?.[0]?.id;
    // accepted only when Meta returns a message id
    if (r.ok && id) return { ok: true, id }; return { ok: false, error: `${r.status} ${j.error?.code ?? ""} ${j.error?.message ?? "no message id returned"}`.trim().slice(0, 400), retry: r.status === 429 || r.status >= 500 };
  } catch (e) { return { ok: false, error: String((e as Error).message).slice(0, 400), retry: true }; }
}
const digits = (p: string) => p.replace(/\D/g, "");
export const fill = (t: string, p: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k) => p[k] ?? "");

async function conversationFor(tx: Tx, waId: string, name?: string, language?: string) {
  await tx.insert(s.whatsappConversations).values({ waId, name, language: language ?? "ar" }).onConflictDoNothing(); const [c] = await tx.select().from(s.whatsappConversations).where(eq(s.whatsappConversations.waId, waId)); return c;
}
const inWindow = (c?: { lastInboundAt: Date | null }) => !!c?.lastInboundAt && Date.now() - +c.lastInboundAt < 24 * 36e5 - 6e4;

/* ───── outbox ───── */
type Row = typeof s.notifications.$inferSelect;
export async function processOutbox(limit = 25) {
  // a worker that died mid-send leaves rows in "sending"; give them back after ten minutes
  await db.execute(sql`update notifications set status='queued' where status='sending' and send_after < now()-interval '10 minutes'`);
  const rows = (await db.execute<{ id: string }>(sql`update notifications set status='sending', attempts=attempts+1, send_after=now() where id in (select id from notifications where status='queued' and send_after<=now() order by created_at limit ${limit} for update skip locked) returning id`)).rows;
  let sent = 0; for (const { id } of rows) { const [n] = await db.select().from(s.notifications).where(eq(s.notifications.id, id)); if (await deliver(n)) sent++; } return { claimed: rows.length, sent };
}
async function deliver(n: Row) {
  const set = (v: Partial<typeof s.notifications.$inferInsert>) => db.update(s.notifications).set(v).where(eq(s.notifications.id, n.id));
  const [t] = await db.select().from(s.whatsappTemplates).where(eq(s.whatsappTemplates.event, n.event)); if (!t || !t.enabled) { await set({ status: "cancelled", error: "Template disabled" }); return false; }
  const text = fill(n.language === "en" ? t.bodyEn : t.bodyAr, n.payload), done = (r: Sent) => r.ok ? set({ status: "sent", providerId: r.id, sentAt: new Date(), error: null, ...(n.event === "password_reset" ? { payload: {} } : {}) }) : set(r.retry && n.attempts < 5 ? { status: "queued", error: r.error, sendAfter: new Date(Date.now() + 2 ** n.attempts * 6e4) } : { status: "failed", error: r.error });
  if (n.channel === "email") {
    if (!mailConfigured()) { await set({ status: "not_configured", error: NO_MAIL }); return false; }
    const r: Sent = await nodemailer.createTransport(process.env.SMTP_URL!).sendMail({ from: process.env.SMTP_FROM, to: n.recipient, subject: `${n.language === "en" ? t.nameEn : t.nameAr} – Platinum Hotel`, text }).then((x) => ({ ok: true as const, id: x.messageId }), (e) => ({ ok: false as const, error: String(e.message).slice(0, 400), retry: true })); await done(r); return r.ok;
  }
  if (!waConfig().canSend) { await set({ status: "not_configured", error: NO_WA }); return false; }
  const waId = digits(n.recipient), [c] = await db.select().from(s.whatsappConversations).where(eq(s.whatsappConversations.waId, waId));
  // outside the 24-hour window Meta only accepts an approved template
  if (!inWindow(c) && !t.metaName) { await set({ status: "not_configured", error: "No approved Meta template name is set for this message" }); return false; }
  const r = await graphSend(inWindow(c) ? { to: waId, type: "text", text: { body: text } } : { to: waId, type: "template", template: { name: t.metaName, language: { code: n.language === "en" ? "en" : "ar" }, components: [{ type: "body", parameters: t.variables.map((k) => ({ type: "text", text: n.payload[k] || "-" })) }] } });
  await done(r); if (r.ok) { const conv = c ?? (await conversationFor(db, waId, n.payload.name, n.language)); await db.insert(s.whatsappMessages).values({ conversationId: conv.id, direction: "out", providerId: r.id, type: inWindow(c) ? "text" : "template", body: text, status: "accepted" }).onConflictDoNothing(); await db.update(s.whatsappConversations).set({ lastMessageAt: new Date() }).where(eq(s.whatsappConversations.id, conv.id)); } return r.ok;
}
/** Put failed or unconfigured messages back in the queue, e.g. after connecting the API. */
export async function requeue(tx: Tx, a: Actor, id: string) { need(a, "whatsapp.manage"); const [n] = await tx.update(s.notifications).set({ status: "queued", attempts: 0, error: null, sendAfter: new Date() }).where(and(eq(s.notifications.id, id), sql`status in ('failed','not_configured')`)).returning(); if (!n) fail("لا يمكن إعادة إرسال هذه الرسالة", "This message cannot be sent again"); await audit(tx, a, "notification.requeue", "notification", id); }
export async function queueReminders(tx: Tx) {
  const r = await tx.execute<{ id: string; ref: string; ci: string; full_name: string; phone: string; email: string; language: string }>(sql`select r.id,r.ref,to_char(r.check_in,'YYYY-MM-DD') ci,g.full_name,g.phone,g.email,g.language from reservations r join guests g on g.id=r.guest_id where r.status='confirmed' and r.check_in=${addDays(muscatDate(), 1)}::date`);
  for (const x of r.rows) await notify(tx, "reminder_arrival", x, { name: x.full_name, ref: x.ref, check_in: fmtDate(x.ci, x.language) }, { type: "reservation", id: x.id }); return r.rows.length;
}

/* ───── staff inbox ───── */
async function sendText(conv: typeof s.whatsappConversations.$inferSelect, body: string, by: string | null) {
  const r: Sent | null = waConfig().canSend ? await graphSend({ to: conv.waId, type: "text", text: { body } }) : null;
  const [m] = await db.insert(s.whatsappMessages).values({ conversationId: conv.id, direction: "out", body, sentBy: by, ...(r === null ? { status: "not_configured" as const, error: NO_WA } : r.ok ? { status: "accepted" as const, providerId: r.id } : { status: "failed" as const, error: r.error }) }).returning(); await db.update(s.whatsappConversations).set({ lastMessageAt: new Date() }).where(eq(s.whatsappConversations.id, conv.id)); return m;
}
export async function staffReply(a: Actor, v: { conversationId: string; body: string }) {
  need(a, "whatsapp.operate"); const [c] = await db.select().from(s.whatsappConversations).where(eq(s.whatsappConversations.id, v.conversationId)); if (!c) return fail("المحادثة غير موجودة", "Conversation not found"); if (!v.body.trim()) fail("اكتب الرسالة", "Write a message"); if (!waConfig().canSend) fail("واتساب غير مربوط. أضف بيانات WhatsApp Cloud API أولاً", "WhatsApp is not connected. Add the WhatsApp Cloud API credentials first", "NOT_CONFIGURED");
  if (!inWindow(c)) fail("مرّ أكثر من 24 ساعة على آخر رسالة من العميل، وتسمح Meta بعدها بالقوالب المعتمدة فقط", "More than 24 hours passed since the customer's last message. Meta only allows approved templates after that", "WINDOW"); const m = await sendText(c, v.body.trim(), a.id); await db.update(s.whatsappConversations).set({ mode: "human", assignedTo: c.assignedTo ?? a.id, unread: 0 }).where(eq(s.whatsappConversations.id, c.id)); if (m.status === "failed") fail(`رفضت Meta الرسالة: ${m.error}`, `Meta refused the message: ${m.error}`, "SEND_FAILED"); return m;
}
export async function setConversation(tx: Tx, a: Actor, v: { id: string; mode?: "bot" | "human"; status?: "open" | "closed"; assignedTo?: string | null; read?: boolean }) { need(a, "whatsapp.operate"); const { id, read, ...x } = v; await tx.update(s.whatsappConversations).set({ ...x, ...(read ? { unread: 0 } : {}), ...(x.mode === "bot" ? { botState: {}, assignedTo: null } : {}) }).where(eq(s.whatsappConversations.id, id)); if (!read) await audit(tx, a, "whatsapp.conversation", "conversation", id, x); }
export async function saveTemplate(tx: Tx, a: Actor, v: { event: string; metaName?: string; bodyAr: string; bodyEn: string; enabled: boolean }) { need(a, "whatsapp.manage"); const { event, metaName, ...x } = v; await tx.update(s.whatsappTemplates).set({ ...x, metaName: metaName?.trim() || null }).where(eq(s.whatsappTemplates.event, event)); await audit(tx, a, "whatsapp.template", "template", event, v); }

/* ───── webhook ───── */
export function validSignature(raw: string, header: string | null) { const c = waConfig(); if (!c.secret || !header?.startsWith("sha256=")) return false; const a = Buffer.from(createHmac("sha256", c.secret).update(raw, "utf8").digest("hex")), b = Buffer.from(header.slice(7)); return a.length === b.length && timingSafeEqual(a, b); }
type Hook = { entry?: { changes?: { value?: { contacts?: { wa_id: string; profile?: { name?: string } }[]; messages?: { id: string; from: string; type: string; text?: { body?: string }; button?: { text?: string }; interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } } }[]; statuses?: { id: string; status: string; errors?: { title?: string; message?: string }[] }[] } }[] }[] };
const RANK = ["accepted", "sent", "delivered", "read"];
export async function ingest(p: Hook) {
  for (const v of (p.entry ?? []).flatMap((e) => e.changes ?? []).map((c) => c.value ?? {})) {
    for (const st of v.statuses ?? []) { const [m] = await db.select().from(s.whatsappMessages).where(eq(s.whatsappMessages.providerId, st.id)); if (!m) continue; if (st.status === "failed") { const error = st.errors?.[0]?.message ?? st.errors?.[0]?.title ?? "failed"; await db.update(s.whatsappMessages).set({ status: "failed", error }).where(eq(s.whatsappMessages.id, m.id)); await db.update(s.notifications).set({ status: "failed", error }).where(eq(s.notifications.providerId, st.id)); }
      // updates can arrive out of order; never step back from "read" to "delivered"
      else if (RANK.indexOf(st.status) > RANK.indexOf(m.status)) await db.update(s.whatsappMessages).set({ status: st.status as "sent" }).where(eq(s.whatsappMessages.id, m.id)); }
    for (const m of v.messages ?? []) {
      const conv = await conversationFor(db, m.from, v.contacts?.find((c) => c.wa_id === m.from)?.profile?.name), body = m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? `[${m.type}]`;
      const ins = await db.insert(s.whatsappMessages).values({ conversationId: conv.id, direction: "in", providerId: m.id, type: m.type, body: body.slice(0, 4000), status: "received" }).onConflictDoNothing().returning(); if (!ins.length) continue; // Meta retries deliveries
      const language = /[\u0600-\u06ff]/.test(body) ? "ar" : /[a-z]{2}/i.test(body) ? "en" : conv.language; const [c] = await db.update(s.whatsappConversations).set({ lastInboundAt: new Date(), lastMessageAt: new Date(), unread: sql`unread+1`, status: "open", language }).where(eq(s.whatsappConversations.id, conv.id)).returning();
      if (c.mode === "bot") for (const reply of await botReply(c, body)) await sendText(c, reply, null);
    }
  }
}

/* ───── assistant: fixed menu over live data; it never invents an answer ───── */
const latin = (x: string) => x.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
export async function botReply(c: typeof s.whatsappConversations.$inferSelect, raw: string): Promise<string[]> {
  const t = (ar: string, en: string) => (c.language === "en" ? en : ar), q = latin(raw).trim().toLowerCase(), state = (b: Record<string, string>) => db.update(s.whatsappConversations).set({ botState: b }).where(eq(s.whatsappConversations.id, c.id));
  const [p] = await db.select().from(s.properties).limit(1), site = process.env.APP_URL ?? "";
  const menu = t("أهلاً بك في فندق بلاتينيوم. أرسل رقم الخدمة:\n1. الغرف المتاحة والأسعار\n2. الاستعلام عن حجزي\n3. الموقع والتواصل\n4. المرافق والخدمات\n5. التحدث مع موظف", "Welcome to Platinum Hotel. Send a number:\n1. Available rooms and prices\n2. Check my booking\n3. Location and contact\n4. Facilities and services\n5. Talk to our staff");
  const human = async () => { await db.update(s.whatsappConversations).set({ mode: "human", botState: {} }).where(eq(s.whatsappConversations.id, c.id)); return [t("تم تحويلك إلى موظف، وسيرد عليك هنا.", "You are now with our staff. Someone will reply here.")]; };
  if (/^5$|موظف|بشري|agent|staff|human/.test(q)) return human(); if (/^(0|menu|القائمة|قائمة)$/.test(q)) { await state({}); return [menu]; }
  if (c.botState.step === "dates") {
    const d = [...q.matchAll(/(\d{4})-(\d{1,2})-(\d{1,2})/g)].map((m) => `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`); if (d.length !== 2) return [t("أرسل التاريخين بهذا الشكل: 2027-01-20 إلى 2027-01-22، أو 0 للقائمة.", "Send both dates like this: 2027-01-20 to 2027-01-22, or 0 for the menu.")];
    try { const r = (await searchStay(db, { checkIn: d[0], checkOut: d[1], adults: 1, children: 0, publicOnly: true })).filter((x) => x.free > 0); if (d[0] < muscatDate()) return [t("تاريخ الوصول في الماضي. أرسل تاريخين جديدين.", "The arrival date is in the past. Send new dates.")]; await state({}); if (!r.length) return [t("لا توجد غرف متاحة عبر الحجز المباشر في هذه التواريخ. أرسل 5 للتحدث مع موظف.", "No rooms are open for direct booking on these dates. Send 5 to talk to our staff.")];
      return [`${t("المتاح من", "Available from")} ${fmtDate(d[0], c.language)} ${t("إلى", "to")} ${fmtDate(d[1], c.language)}:\n${r.map((x) => `• ${t(x.type.nameAr, x.type.nameEn)}: ${money(x.total, c.language)} ${t("للإقامة كاملة", "for the whole stay")}`).join("\n")}${p?.onlineBookingEnabled && site ? `\n${t("للحجز", "Book")}: ${site}/${c.language}/booking?in=${d[0]}&out=${d[1]}` : `\n${t("أرسل 5 لإتمام الحجز مع موظف.", "Send 5 to book with our staff.")}`}`]; }
    catch (e) { return [c.language === "en" ? (e as { en?: string }).en ?? menu : (e as { ar?: string }).ar ?? menu]; }
  }
  if (c.botState.step === "ref") { const [r] = await db.select({ r: s.reservations, g: s.guests }).from(s.reservations).innerJoin(s.guests, eq(s.guests.id, s.reservations.guestId)).where(eq(s.reservations.ref, q.toUpperCase())); await state({});
    // details go only to the phone number on the booking
    let same = false; try { same = !!r?.g.phone && digits(normalizePhone(r.g.phone)) === c.waId; } catch { /* unusable number */ } if (!same) return [t("لم نجد حجزاً بهذا الرقم مرتبطاً برقم هاتفك. أرسل 5 للتحدث مع موظف.", "We found no booking with that number for this phone. Send 5 to talk to our staff.")];
    const st: Record<string, [string, string]> = { pending: ["بانتظار التأكيد", "awaiting confirmation"], confirmed: ["مؤكد", "confirmed"], checked_in: ["نزيل مقيم", "checked in"], checked_out: ["منتهٍ", "completed"], cancelled: ["ملغى", "cancelled"], no_show: ["لم يحضر", "no-show"] }; return [t(`الحجز ${r.r.ref}: ${st[r.r.status][0]}\nالوصول ${fmtDate(r.r.checkIn, "ar")} والمغادرة ${fmtDate(r.r.checkOut, "ar")}\nالإجمالي ${money(r.r.estimatedTotal, "ar")}`, `Booking ${r.r.ref}: ${st[r.r.status][1]}\nArrival ${fmtDate(r.r.checkIn)}, departure ${fmtDate(r.r.checkOut)}\nTotal ${money(r.r.estimatedTotal)}`)]; }
  if (/^1$|غرف|سعر|أسعار|room|price|availab/.test(q)) { await state({ step: "dates" }); return [t("أرسل تاريخ الوصول والمغادرة بهذا الشكل: 2027-01-20 إلى 2027-01-22", "Send your arrival and departure dates like this: 2027-01-20 to 2027-01-22")]; }
  if (/^2$|حجزي|my booking/.test(q)) { await state({ step: "ref" }); return [t("أرسل رقم الحجز، مثل PLT-2027-00012", "Send your booking number, like PLT-2027-00012")]; }
  if (/^3$|موقع|عنوان|location|address/.test(q)) return [[p?.nameAr && t(p.nameAr, p.nameEn), t(p?.addressAr ?? "الخوير، مسقط", p?.addressEn ?? "Al Khuwair, Muscat"), p?.phone, p?.latitude ? `https://maps.google.com/?q=${p.latitude},${p.longitude}` : null].filter(Boolean).join("\n")];
  if (/^4$|مرافق|خدمات|facilit|service/.test(q)) { const d = await db.select().from(s.departments).where(eq(s.departments.active, true)).orderBy(s.departments.sort); return [d.map((x) => `• ${t(x.nameAr, x.nameEn)}${x.openTime && x.closeTime ? ` (${x.openTime}–${x.closeTime})` : ""}`).join("\n")]; }
  return [menu];
}
export { SYSTEM };
