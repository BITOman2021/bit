import { and, eq, isNull, sql, desc } from "drizzle-orm";
import { s, type Tx } from "@/db/client";
import type { TaxLine } from "@/db/schema";
import { addDays, fail, money } from "@/lib/core";
import { audit, can, need, needDept, nextNumber, setting, type Actor } from "./context";
import { notify } from "./notify";

/* ───── taxes ───── */
export type TaxComponent = { code: string; nameAr: string; nameEn: string; rateBp: number; base: "net" | "running"; enabled: boolean };
export type TaxSettings = { confirmed: boolean; confirmedBy?: string; confirmedAt?: string; pricesInclude: boolean; components: TaxComponent[] };
export const TAX_DEFAULT: TaxSettings = { confirmed: false, pricesInclude: false, components: [
  { code: "service", nameAr: "رسوم الخدمة", nameEn: "Service charge", rateBp: 800, base: "net", enabled: true },
  { code: "tourism", nameAr: "رسوم السياحة", nameEn: "Tourism fee", rateBp: 400, base: "net", enabled: true },
  { code: "municipality", nameAr: "رسوم البلدية", nameEn: "Municipality fee", rateBp: 500, base: "net", enabled: false },
  { code: "vat", nameAr: "ضريبة القيمة المضافة", nameEn: "VAT", rateBp: 500, base: "running", enabled: true },
] };
const roundDiv = (a: number, b: number) => Math.floor((a + b / 2) / b);
export function computeTax(amount: number, t: TaxSettings) {
  const active = t.components.filter((c) => c.enabled && c.rateBp > 0);
  const lines = (net: number) => { let run = net; return active.map<TaxLine>((c) => { const a = roundDiv((c.base === "net" ? net : run) * c.rateBp, 10000); run += a; return { code: c.code, nameAr: c.nameAr, nameEn: c.nameEn, rateBp: c.rateBp, amount: a }; }); };
  let net = amount;
  if (t.pricesInclude && active.length) { let f = 1; for (const c of active) f += (c.base === "net" ? 1 : f) * (c.rateBp / 10000); net = Math.round(amount / f); }
  const taxes = lines(net);
  if (t.pricesInclude && active.length) { taxes[taxes.length - 1].amount += amount - net - taxes.reduce((x, l) => x + l.amount, 0); }
  const taxTotal = taxes.reduce((x, l) => x + l.amount, 0);
  return { net, taxes, taxTotal, total: net + taxTotal };
}
export const taxSettings = (tx: Tx) => setting<TaxSettings>(tx, "tax", TAX_DEFAULT);

/** Current business date; holds a share lock so a daily close cannot run at the same moment. */
export async function businessDay(tx: Tx) {
  const r = await tx.execute<{ d: string }>(sql`select to_char(business_date,'YYYY-MM-DD') d from properties limit 1 for share`);
  return r.rows[0]?.d ?? fail("يجب إكمال معالج الإعداد أولاً", "Complete the setup wizard first", "NO_PROPERTY");
}
async function currentShift(tx: Tx, a: Actor) {
  if (!a.id) return null;
  const [r] = await tx.select({ id: s.shifts.id }).from(s.shifts).where(and(eq(s.shifts.employeeId, a.id), isNull(s.shifts.closedAt), sql`${s.shifts.openedAt} is not null`)); return r?.id ?? null;
}

/* ───── folios ───── */
export async function openFolio(tx: Tx, v: { kind: "stay" | "visitor" | "service" | "order" | "event"; title: string; guestId?: string | null; corporateId?: string | null }) {
  const day = await businessDay(tx);
  const [f] = await tx.insert(s.folios).values({ ...v, number: await nextNumber(tx, "FOL", day) }).returning(); return f;
}
export async function lockFolio(tx: Tx, id: string) { const [f] = await tx.select().from(s.folios).where(eq(s.folios.id, id)).for("update"); return f ?? fail("الحساب غير موجود", "Folio not found"); }
export async function folioTotals(tx: Tx, id: string) {
  const r = await tx.execute<{ charges: string; paid: string }>(sql`select coalesce((select sum(total) from charges where folio_id=${id}),0) charges, coalesce((select sum(amount) from payments where folio_id=${id}),0) paid`);
  const charges = Number(r.rows[0].charges), paid = Number(r.rows[0].paid); return { charges, paid, balance: charges - paid };
}

/* ───── charges ───── */
export type ChargeInput = { folioId: string; category: string; department: string; ar: string; en: string; quantity?: number; unitPrice: number; sourceType: string; sourceId: string; serviceDate?: string };
export async function postCharge(tx: Tx, a: Actor, c: ChargeInput) {
  const f = await lockFolio(tx, c.folioId); if (f.status !== "open") fail("الحساب مغلق", "This folio is closed", "FOLIO_CLOSED");
  const t = await taxSettings(tx); if (!t.confirmed) fail("يجب اعتماد إعدادات الضرائب قبل تسجيل أي مبلغ", "Confirm the tax settings before posting any amount", "TAX_UNCONFIRMED");
  const day = await businessDay(tx), quantity = c.quantity ?? 1;
  if (!Number.isInteger(quantity) || quantity < 1 || c.unitPrice < 0) fail("الكمية أو السعر غير صحيح", "Invalid quantity or price");
  const x = computeTax(c.unitPrice * quantity, t);
  const [r] = await tx.insert(s.charges).values({ folioId: c.folioId, category: c.category, department: c.department, descriptionAr: c.ar, descriptionEn: c.en, quantity, unitPrice: c.unitPrice, ...x, sourceType: c.sourceType, sourceId: c.sourceId, serviceDate: c.serviceDate ?? day, businessDate: day, createdBy: a.id }).returning();
  return r;
}
/** Extra charge typed by staff on a guest account. */
export async function manualCharge(tx: Tx, a: Actor, v: { folioId: string; department: string; description: string; quantity: number; unitPrice: number }) {
  need(a, "frontdesk.operate", "finance.manage"); needDept(a, v.department);
  const [d] = await tx.select().from(s.departments).where(eq(s.departments.code, v.department)); if (!d) return fail("القسم غير موجود", "Department not found");
  const r = await postCharge(tx, a, { folioId: v.folioId, category: d.revenueCategory, department: d.code, ar: v.description, en: v.description, quantity: v.quantity, unitPrice: v.unitPrice, sourceType: "manual", sourceId: v.folioId });
  await audit(tx, a, "charge.manual", "charge", r.id, { total: r.total, description: v.description }); return r;
}
export async function reverseCharge(tx: Tx, a: Actor, id: string, reason: string, internal = false) {
  if (!internal) need(a, "finance.refund");
  if (reason.trim().length < 3) fail("سبب العكس مطلوب", "A reason is required");
  const [c] = await tx.select().from(s.charges).where(eq(s.charges.id, id)); if (!c) return fail("القيد غير موجود", "Charge not found");
  if (c.reversalOf) fail("لا يمكن عكس قيد عكسي", "A reversal cannot be reversed");
  const f = await lockFolio(tx, c.folioId); if (f.status !== "open") fail("الحساب مغلق", "This folio is closed");
  const [inv] = await tx.select().from(s.invoiceCharges).where(eq(s.invoiceCharges.chargeId, id)); if (inv) fail("القيد مدرج في فاتورة، أصدر إشعاراً دائناً", "This charge is on an invoice. Issue a credit note instead", "INVOICED");
  const [dup] = await tx.select().from(s.charges).where(eq(s.charges.reversalOf, id)); if (dup) fail("تم عكس القيد من قبل", "Already reversed");
  return insertReversal(tx, a, c, reason);
}
async function insertReversal(tx: Tx, a: Actor, c: typeof s.charges.$inferSelect, reason: string) {
  const day = await businessDay(tx);
  const [r] = await tx.insert(s.charges).values({ folioId: c.folioId, category: c.category, department: c.department, descriptionAr: `عكس: ${c.descriptionAr}`, descriptionEn: `Reversal: ${c.descriptionEn}`, quantity: c.quantity, unitPrice: -c.unitPrice, net: -c.net, taxes: c.taxes.map((t) => ({ ...t, amount: -t.amount })), taxTotal: -c.taxTotal, total: -c.total, sourceType: c.sourceType, sourceId: c.sourceId, serviceDate: c.serviceDate, businessDate: day, reversalOf: c.id, reason, createdBy: a.id }).returning();
  await audit(tx, a, "charge.reverse", "charge", c.id, { reason, total: c.total }); return r;
}

/* ───── payments ───── */
type Method = "cash" | "card" | "bank_transfer" | "cheque" | "online";
export async function recordPayment(tx: Tx, a: Actor, v: { folioId: string; amount: number; method: Method; kind?: "payment" | "deposit"; reference?: string; notes?: string }) {
  need(a, "finance.collect");
  if (!Number.isSafeInteger(v.amount) || v.amount <= 0) fail("المبلغ يجب أن يكون أكبر من صفر", "The amount must be greater than zero");
  if (v.method !== "cash" && !v.reference?.trim()) fail("رقم المرجع مطلوب للدفع غير النقدي", "A reference is required for non-cash payments");
  const f = await lockFolio(tx, v.folioId); if (f.status !== "open") fail("الحساب مغلق", "This folio is closed");
  const day = await businessDay(tx);
  const [p] = await tx.insert(s.payments).values({ number: await nextNumber(tx, "RCT", day), folioId: v.folioId, amount: v.amount, method: v.method, kind: v.kind ?? "payment", reference: v.reference, notes: v.notes, businessDate: day, shiftId: await currentShift(tx, a), createdBy: a.id }).returning();
  await audit(tx, a, "payment.record", "payment", p.id, { number: p.number, amount: p.amount, method: p.method });
  if (f.guestId) { const [g] = await tx.select().from(s.guests).where(eq(s.guests.id, f.guestId)); await notify(tx, "payment_received", g, { name: g.fullName, amount: money(p.amount, g.language), receipt: p.number, ref: f.number }, { type: "payment", id: p.id }); } return p;
}
export async function refund(tx: Tx, a: Actor, v: { folioId: string; amount: number; method: Method; reference?: string; notes: string }) {
  need(a, "finance.refund"); if (v.notes.trim().length < 3) fail("سبب الاسترداد مطلوب", "A refund reason is required");
  if (!Number.isSafeInteger(v.amount) || v.amount <= 0) fail("المبلغ يجب أن يكون أكبر من صفر", "The amount must be greater than zero");
  await lockFolio(tx, v.folioId); const t = await folioTotals(tx, v.folioId);
  if (v.amount > -t.balance) fail("المبلغ أكبر من الرصيد الدائن للحساب", "The amount is more than the credit on this folio", "REFUND_LIMIT");
  const day = await businessDay(tx);
  const [p] = await tx.insert(s.payments).values({ number: await nextNumber(tx, "REF", day), folioId: v.folioId, amount: -v.amount, method: v.method, kind: "refund", reference: v.reference, notes: v.notes, businessDate: day, shiftId: await currentShift(tx, a), createdBy: a.id }).returning();
  await audit(tx, a, "payment.refund", "payment", p.id, { amount: v.amount, reason: v.notes }); return p;
}
/** Correct a payment entered by mistake: a mirrored entry, same method, today's business date. */
export async function reversePayment(tx: Tx, a: Actor, id: string, reason: string) {
  need(a, "finance.refund"); if (reason.trim().length < 3) fail("السبب مطلوب", "A reason is required");
  const [p] = await tx.select().from(s.payments).where(eq(s.payments.id, id)); if (!p) return fail("الدفعة غير موجودة", "Payment not found");
  if (p.reversalOf) fail("لا يمكن عكس قيد عكسي", "A reversal cannot be reversed");
  const f = await lockFolio(tx, p.folioId); if (f.status !== "open") fail("الحساب مغلق", "This folio is closed");
  const [dup] = await tx.select().from(s.payments).where(eq(s.payments.reversalOf, id)); if (dup) fail("تم عكس الدفعة من قبل", "Already reversed");
  const day = await businessDay(tx);
  const [r] = await tx.insert(s.payments).values({ number: await nextNumber(tx, "RCT", day), folioId: p.folioId, amount: -p.amount, method: p.method, kind: "reversal", reversalOf: p.id, reference: p.reference, notes: reason, businessDate: day, shiftId: await currentShift(tx, a), createdBy: a.id }).returning();
  await audit(tx, a, "payment.reverse", "payment", id, { reason }); return r;
}

/* ───── invoices ───── */
export type InvoiceSnapshot = { hotel: Record<string, string | null>; customer: Record<string, string | null>; folio: string; lines: { date: string; ar: string; en: string; quantity: number; net: number; tax: number; total: number }[]; taxes: { nameAr: string; nameEn: string; rateBp: number; amount: number }[]; original?: string; reason?: string };
async function hotelSnapshot(tx: Tx) { const [p] = await tx.select().from(s.properties).limit(1); return { nameAr: p.nameAr, nameEn: p.nameEn, addressAr: p.addressAr, addressEn: p.addressEn, phone: p.phone, email: p.email, crNumber: p.crNumber, vatNumber: p.vatNumber }; }
async function customerSnapshot(tx: Tx, f: typeof s.folios.$inferSelect) {
  const g = f.guestId ? (await tx.select().from(s.guests).where(eq(s.guests.id, f.guestId)))[0] : null; const c = f.corporateId ? (await tx.select().from(s.corporateAccounts).where(eq(s.corporateAccounts.id, f.corporateId)))[0] : null;
  return { name: c?.name ?? g?.fullName ?? f.title, contact: c ? g?.fullName ?? null : null, phone: g?.phone ?? c?.phone ?? null, vatNumber: c?.vatNumber ?? null };
}
function sumTaxes(rows: (typeof s.charges.$inferSelect)[]) { const m = new Map<string, InvoiceSnapshot["taxes"][number]>(); for (const r of rows) for (const t of r.taxes) { const k = t.code + t.rateBp; const e = m.get(k) ?? { nameAr: t.nameAr, nameEn: t.nameEn, rateBp: t.rateBp, amount: 0 }; e.amount += t.amount; m.set(k, e); } return [...m.values()]; }
/** Invoice every charge on the folio that is not invoiced yet. */
export async function issueInvoice(tx: Tx, a: Actor, folioId: string) {
  need(a, "finance.manage", "frontdesk.operate", "events.manage");
  const f = await lockFolio(tx, folioId);
  const rows = await tx.select().from(s.charges).where(and(eq(s.charges.folioId, folioId), sql`not exists (select 1 from invoice_charges ic where ic.charge_id = ${s.charges.id})`)).orderBy(s.charges.serviceDate, s.charges.createdAt);
  // a charge and its reversal cancel out, so neither belongs on the invoice
  const reversed = new Set(rows.map((r) => r.reversalOf).filter(Boolean)); const live = rows.filter((r) => !r.reversalOf && !reversed.has(r.id));
  if (!live.length) return fail("لا توجد مبالغ غير مفوترة في هذا الحساب", "There is nothing to invoice on this folio", "NOTHING_TO_INVOICE");
  const p = await hotelSnapshot(tx); if (!p.vatNumber && live.some((r) => r.taxes.some((t) => t.code === "vat"))) fail("أدخل رقم التسجيل الضريبي للفندق قبل إصدار فاتورة فيها ضريبة قيمة مضافة", "Enter the hotel VAT number before issuing an invoice that includes VAT", "VAT_NUMBER");
  const day = await businessDay(tx), net = live.reduce((x, r) => x + r.net, 0), taxTotal = live.reduce((x, r) => x + r.taxTotal, 0), paid = (await folioTotals(tx, folioId)).paid;
  const snapshot: InvoiceSnapshot = { hotel: p, customer: await customerSnapshot(tx, f), folio: f.number, lines: live.map((r) => ({ date: r.serviceDate, ar: r.descriptionAr, en: r.descriptionEn, quantity: r.quantity, net: r.net, tax: r.taxTotal, total: r.total })), taxes: sumTaxes(live) };
  const [inv] = await tx.insert(s.invoices).values({ number: await nextNumber(tx, "INV", day), folioId, snapshot, net, taxTotal, total: net + taxTotal, paid, businessDate: day, issuedBy: a.id }).returning();
  await tx.insert(s.invoiceCharges).values(live.map((r) => ({ invoiceId: inv.id, chargeId: r.id })));
  await audit(tx, a, "invoice.issue", "invoice", inv.id, { number: inv.number, total: inv.total }); return inv;
}
/** Cancels an invoice in full: reverses its charges and issues a numbered credit note. */
export async function creditNote(tx: Tx, a: Actor, invoiceId: string, reason: string) {
  need(a, "finance.refund"); if (reason.trim().length < 3) fail("السبب مطلوب", "A reason is required");
  const [inv] = await tx.select().from(s.invoices).where(eq(s.invoices.id, invoiceId)); if (!inv || inv.kind !== "invoice") return fail("الفاتورة غير موجودة", "Invoice not found");
  const f = await lockFolio(tx, inv.folioId); if (f.status === "closed") await tx.update(s.folios).set({ status: "open", closedAt: null }).where(eq(s.folios.id, f.id));
  const rows = (await tx.select({ c: s.charges }).from(s.invoiceCharges).innerJoin(s.charges, eq(s.charges.id, s.invoiceCharges.chargeId)).where(eq(s.invoiceCharges.invoiceId, invoiceId))).map((r) => r.c);
  const [dup] = await tx.select().from(s.charges).where(eq(s.charges.reversalOf, rows[0].id)); if (dup) fail("صدر إشعار دائن لهذه الفاتورة من قبل", "A credit note already exists for this invoice");
  const rev = []; for (const c of rows) rev.push(await insertReversal(tx, a, c, reason));
  const day = await businessDay(tx), snap = inv.snapshot as InvoiceSnapshot;
  const [cn] = await tx.insert(s.invoices).values({ number: await nextNumber(tx, "CRN", day), kind: "credit_note", folioId: inv.folioId, net: -inv.net, taxTotal: -inv.taxTotal, total: -inv.total, paid: 0, businessDate: day, issuedBy: a.id, snapshot: { ...snap, original: inv.number, reason, lines: snap.lines.map((l) => ({ ...l, net: -l.net, tax: -l.tax, total: -l.total })), taxes: snap.taxes.map((t) => ({ ...t, amount: -t.amount })) } }).returning();
  await tx.insert(s.invoiceCharges).values(rev.map((r) => ({ invoiceId: cn.id, chargeId: r.id })));
  await audit(tx, a, "invoice.credit", "invoice", cn.id, { original: inv.number, reason }); return cn;
}
export async function closeFolio(tx: Tx, a: Actor, id: string) {
  const f = await lockFolio(tx, id); if (f.status === "closed") return; const t = await folioTotals(tx, id);
  if (t.balance !== 0) fail("لا يمكن إغلاق حساب عليه رصيد", "A folio with a balance cannot be closed", "BALANCE_DUE");
  await tx.update(s.folios).set({ status: "closed", closedAt: new Date() }).where(eq(s.folios.id, id)); await audit(tx, a, "folio.close", "folio", id);
}

/** Invoice whatever is left on the folio; a folio already fully invoiced is left as it is. */
export async function invoiceRest(tx: Tx, a: Actor, folioId: string) {
  try { return await issueInvoice(tx, a, folioId); } catch (e) { if ((e as { code?: string }).code === "NOTHING_TO_INVOICE") return null; throw e; }
}

/* ───── expenses & bank ───── */
export async function recordExpense(tx: Tx, a: Actor, v: { category: string; department?: string; eventId?: string; vendor?: string; description: string; amount: number; method: "cash" | "card" | "bank_transfer" | "cheque"; reference?: string }) {
  if (v.eventId) need(a, "events.manage", "finance.manage"); else need(a, "finance.manage");
  if (v.amount <= 0) fail("المبلغ يجب أن يكون أكبر من صفر", "The amount must be greater than zero");
  const day = await businessDay(tx);
  const [e] = await tx.insert(s.expenses).values({ ...v, number: await nextNumber(tx, "EXP", day), businessDate: day, shiftId: await currentShift(tx, a), createdBy: a.id }).returning();
  await audit(tx, a, "expense.record", "expense", e.id, { amount: e.amount, category: e.category }); return e;
}
export async function reverseExpense(tx: Tx, a: Actor, id: string, reason: string) {
  need(a, "finance.refund"); if (reason.trim().length < 3) fail("السبب مطلوب", "A reason is required");
  const [e] = await tx.select().from(s.expenses).where(eq(s.expenses.id, id)).for("update"); if (!e || e.reversalOf) return fail("المصروف غير موجود", "Expense not found");
  const [dup] = await tx.select().from(s.expenses).where(eq(s.expenses.reversalOf, id)); if (dup) fail("تم عكس المصروف من قبل", "Already reversed");
  const day = await businessDay(tx); const { id: _i, createdAt: _c, ...rest } = e;
  const [r] = await tx.insert(s.expenses).values({ ...rest, number: await nextNumber(tx, "EXP", day), amount: -e.amount, description: `عكس ${e.number}: ${reason}`, reversalOf: id, businessDate: day, shiftId: await currentShift(tx, a), createdBy: a.id }).returning();
  await audit(tx, a, "expense.reverse", "expense", id, { reason }); return r;
}
export async function recordBank(tx: Tx, a: Actor, v: { kind: "cash_to_bank" | "bank_to_cash" | "bank_fee" | "bank_credit" | "bank_debit"; amount: number; bankName?: string; reference?: string; notes?: string }) {
  need(a, "finance.manage"); if (v.amount <= 0) fail("المبلغ يجب أن يكون أكبر من صفر", "The amount must be greater than zero"); const day = await businessDay(tx);
  const [r] = await tx.insert(s.bankTransactions).values({ ...v, number: await nextNumber(tx, "BNK", day), businessDate: day, createdBy: a.id }).returning(); await audit(tx, a, "bank.record", "bank_transaction", r.id, { kind: v.kind, amount: v.amount }); return r;
}

/* ───── daily totals and close ───── */
export type DayTotals = { revenue: { category: string; net: number; tax: number; total: number }[]; taxes: { code: string; nameAr: string; nameEn: string; amount: number }[]; payments: { method: string; received: number; returned: number }[]; expenses: { method: string; amount: number }[]; cashMoves: number; revenueTotal: number; paymentsTotal: number; expensesTotal: number; cashOpening: number; cashExpected: number };
export async function dayTotals(tx: Tx, from: string, to = from): Promise<DayTotals> {
  const q = async <T extends Record<string, unknown>>(x: ReturnType<typeof sql>) => (await tx.execute<T>(x)).rows;
  const revenue = (await q<{ category: string; net: string; tax: string; total: string }>(sql`select category, sum(net) net, sum(tax_total) tax, sum(total) total from charges where business_date between ${from} and ${to} group by 1 order by 1`)).map((r) => ({ category: r.category, net: +r.net, tax: +r.tax, total: +r.total }));
  const taxes = (await q<{ code: string; ar: string; en: string; amount: string }>(sql`select t->>'code' code, max(t->>'nameAr') ar, max(t->>'nameEn') en, sum((t->>'amount')::bigint) amount from charges, jsonb_array_elements(taxes) t where business_date between ${from} and ${to} group by 1 order by 1`)).map((r) => ({ code: r.code, nameAr: r.ar, nameEn: r.en, amount: +r.amount }));
  const payments = (await q<{ method: string; i: string; o: string }>(sql`select method, coalesce(sum(amount) filter (where amount>0),0) i, coalesce(sum(amount) filter (where amount<0),0) o from payments where business_date between ${from} and ${to} group by 1 order by 1`)).map((r) => ({ method: r.method, received: +r.i, returned: +r.o }));
  const expenses = (await q<{ method: string; a: string }>(sql`select method, sum(amount) a from expenses where business_date between ${from} and ${to} group by 1 order by 1`)).map((r) => ({ method: r.method, amount: +r.a }));
  const moves = +(await q<{ a: string }>(sql`select coalesce(sum(case kind when 'cash_to_bank' then -amount when 'bank_to_cash' then amount else 0 end),0) a from bank_transactions where business_date between ${from} and ${to}`))[0].a;
  // the drawer starts from what was counted at the last close
  const opening = +((await q<{ a: string }>(sql`select counted_cash a from daily_closings where business_date < ${from} order by business_date desc limit 1`))[0]?.a ?? 0);
  const cash = payments.filter((p) => p.method === "cash").reduce((x, p) => x + p.received + p.returned, 0) - expenses.filter((e) => e.method === "cash").reduce((x, e) => x + e.amount, 0);
  return { revenue, taxes, payments, expenses, cashMoves: moves, revenueTotal: revenue.reduce((x, r) => x + r.total, 0), paymentsTotal: payments.reduce((x, p) => x + p.received + p.returned, 0), expensesTotal: expenses.reduce((x, e) => x + e.amount, 0), cashOpening: opening, cashExpected: opening + cash + moves };
}
export async function closeDay(tx: Tx, a: Actor, v: { countedCash: number; notes?: string }, postNights: (tx: Tx, a: Actor, day: string) => Promise<number>) {
  need(a, "finance.close");
  const r = await tx.execute<{ id: string; d: string; today: string }>(sql`select id, to_char(business_date,'YYYY-MM-DD') d, to_char(now() at time zone 'Asia/Muscat','YYYY-MM-DD') today from properties limit 1 for update`);
  const p = r.rows[0] ?? fail("يجب إكمال معالج الإعداد أولاً", "Complete the setup wizard first");
  if (p.d > p.today) fail("يوم العمل الحالي لم يبدأ بعد", "The current business date has not started yet", "TOO_EARLY");
  const [open] = await tx.select({ id: s.shifts.id }).from(s.shifts).where(and(isNull(s.shifts.closedAt), sql`opened_at is not null`)); if (open) fail("أغلق جميع ورديات الصندوق أولاً", "Close every open cash shift first", "SHIFT_OPEN");
  const late = await tx.execute<{ ref: string }>(sql`select ref from reservations where status='checked_in' and check_out <= ${p.d}`);
  if (late.rows.length) fail(`نزلاء تجاوزوا موعد المغادرة: ${late.rows.map((x) => x.ref).join("، ")}. سجّل المغادرة أو مدّد الإقامة`, `Guests past their departure: ${late.rows.map((x) => x.ref).join(", ")}. Check them out or extend the stay`, "OVERSTAY");
  await postNights(tx, a, p.d);
  const totals = await dayTotals(tx, p.d), variance = v.countedCash - totals.cashExpected;
  if (variance !== 0 && !(v.notes && v.notes.trim().length > 2)) fail(`يوجد فرق في النقد قدره ${(variance / 1000).toFixed(3)} ر.ع. اكتب ملاحظة توضح السبب`, `Cash differs by OMR ${(variance / 1000).toFixed(3)}. Add a note explaining it`, "VARIANCE");
  const [c] = await tx.insert(s.dailyClosings).values({ businessDate: p.d, totals, expectedCash: totals.cashExpected, countedCash: v.countedCash, variance, notes: v.notes, closedBy: a.id }).returning();
  await tx.update(s.properties).set({ businessDate: addDays(p.d, 1) }).where(eq(s.properties.id, p.id)); await audit(tx, a, "day.close", "daily_closing", p.d, { variance }); return c;
}
/** Recomputes the hash chain and confirms every source row is present with the same amount. */
export async function verifyLedger(tx: Tx) {
  const r = await tx.execute<{ n: string; broken: string | null }>(sql`with l as (select *, lag(hash) over (order by seq) p, lag(seq) over (order by seq) ps from financial_ledger)
    select count(*) n, min(seq) filter (where prev_hash <> coalesce(p,'GENESIS') or seq <> coalesce(ps,0)+1 or hash <> ledger_hash(prev_hash, seq, entry_type, source_id, category, method, amount, business_date)) broken from l`);
  const m = await tx.execute<{ n: string }>(sql`select count(*) n from (select id, total amt, 'charges' t from charges union all select id, amount, 'payments' from payments union all select id, -amount, 'expenses' from expenses) x left join financial_ledger l on l.source_table=x.t and l.source_id=x.id where l.seq is null or l.amount<>x.amt`);
  return { entries: +r.rows[0].n, brokenAt: r.rows[0].broken ? +r.rows[0].broken : null, mismatched: +m.rows[0].n, ok: !r.rows[0].broken && m.rows[0].n === "0" };
}
export const folioDetail = async (tx: Tx, id: string) => ({
  folio: (await tx.select().from(s.folios).where(eq(s.folios.id, id)))[0], charges: await tx.select().from(s.charges).where(eq(s.charges.folioId, id)).orderBy(s.charges.createdAt),
  payments: await tx.select().from(s.payments).where(eq(s.payments.folioId, id)).orderBy(s.payments.createdAt), invoices: await tx.select().from(s.invoices).where(eq(s.invoices.folioId, id)).orderBy(desc(s.invoices.issuedAt)), totals: await folioTotals(tx, id),
});
export { can };
