import Link from "next/link";
import type { ReactNode } from "react";
import { cell, type Col } from "@/server/services/reports";
import { omr } from "@/lib/core";
import { label, tone, type Lang, type Tone } from "@/lib/labels";
import { opOf, type OpName } from "@/server/ops";
import type { Ctx } from "@/server/web";
import { OpButton, OpDialog, OpForm, type UiField } from "./form";

export const tx = (l: Lang) => (l === "ar" ? { close: "إغلاق", copy: "نسخ الرابط", copied: "تم النسخ", choose: "اختر…", optional: "اختياري", working: "جارٍ التنفيذ…" } : { close: "Close", copy: "Copy link", copied: "Copied", choose: "Choose…", optional: "optional", working: "Working…" });
const TONE: Record<Tone, string> = { good: "bg-good/10 text-good", warn: "bg-warn/10 text-warn", bad: "bg-bad/10 text-bad", info: "bg-gold/10 text-gold-deep", idle: "bg-plat-100 text-mute" };
export const Badge = ({ g, k, l }: { g: string; k: string; l: Lang }) => <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONE[tone(g, k)]}`}>{label(g, k, l)}</span>;
export const Pill = ({ t = "idle", children }: { t?: Tone; children: ReactNode }) => <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONE[t]}`}>{children}</span>;
export const Money = ({ v, strong }: { v: number; strong?: boolean }) => <span className={`num whitespace-nowrap ${strong ? "font-semibold" : ""} ${v < 0 ? "text-bad" : ""}`}>{omr(v)}</span>;
export const Num = ({ children }: { children: ReactNode }) => <span className="num">{children}</span>;
export function Page({ title, sub, actions, back, children }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; back?: [string, string]; children: ReactNode }) {
  return <main id="main" className="mx-auto w-full max-w-[1400px] space-y-5 px-4 py-6 sm:px-7">{back && <Link href={back[0]} className="text-sm text-gold hover:underline">{back[1]}</Link>}<header className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-[22px] font-medium sm:text-2xl">{title}</h1>{sub && <div className="mt-1 text-sm text-mute">{sub}</div>}</div><div className="no-print flex flex-wrap gap-2">{actions}</div></header>{children}</main>;
}
export const Section = ({ title, actions, children, pad = true, id }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; pad?: boolean; id?: string }) => <section id={id} className="panel min-w-0">{(title || actions) && <div className="flex flex-wrap items-center justify-between gap-3 border-b border-plat-200 px-4 py-3">{title && <h2 className="text-base font-medium">{title}</h2>}<div className="no-print flex flex-wrap gap-2">{actions}</div></div>}<div className={pad ? "p-4" : ""}>{children}</div></section>;
export const Empty = ({ children }: { children: ReactNode }) => <div className="px-4 py-10 text-center text-sm text-mute">{children}</div>;
export type Cell = { h: string; end?: boolean };
/** Rows keep their shape on a phone by scrolling inside the panel, never the page. */
export function Table({ head, rows, empty }: { head: (string | Cell)[]; rows: ReactNode[][]; empty: ReactNode }) {
  if (!rows.length) return <Empty>{empty}</Empty>; const h = head.map((x) => (typeof x === "string" ? { h: x, end: false } : x));
  return <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={h[0].h}><table className="w-full text-sm"><thead><tr className="border-b border-plat-200 bg-plat-50 text-mute">{h.map((x, i) => <th key={i} scope="col" className={`px-4 py-2.5 text-[13px] font-medium whitespace-nowrap ${x.end ? "text-end" : "text-start"}`}>{x.h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i} className="border-b border-plat-100 last:border-0 hover:bg-plat-50/70">{r.map((c, j) => <td key={j} className={`px-4 py-2.5 align-middle ${h[j]?.end ? "text-end" : ""}`}>{c}</td>)}</tr>)}</tbody></table></div>;
}
export const Stat = ({ k, v, href, t }: { k: string; v: ReactNode; href?: string; t?: Tone }) => { const c = <><div className="text-[13px] text-mute">{k}</div><div className={`mt-1 font-display text-2xl font-medium ${t === "bad" ? "text-bad" : t === "warn" ? "text-warn" : ""}`}>{v}</div></>; return href ? <Link href={href} className="panel block p-4 transition-colors hover:border-gold">{c}</Link> : <div className="panel p-4">{c}</div>; };
export const Tabs = ({ items, on }: { items: [string, string, string][]; on: string }) => <nav className="no-print -mx-1 flex gap-1 overflow-x-auto border-b border-plat-200">{items.map(([k, href, n]) => <Link key={k} href={href} aria-current={k === on ? "page" : undefined} className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap ${k === on ? "border-gold text-gold" : "border-transparent text-mute hover:text-ink"}`}>{n}</Link>)}</nav>;
export const DL = ({ items }: { items: [string, ReactNode][] }) => <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">{items.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => <div key={k}><dt className="text-[13px] text-mute">{k}</dt><dd className="mt-0.5 text-sm font-medium break-words">{v}</dd></div>)}</dl>;
export const Note = ({ t = "info", children }: { t?: Tone; children: ReactNode }) => <div role="note" className={`rounded-md px-4 py-3 text-sm ${TONE[t]}`}>{children}</div>;
export const A = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="font-medium text-gold hover:underline">{children}</Link>;

type V = Record<string, unknown>;
/** Build the form for an operation from its own definition: `set` fills fields, `hide` turns them into hidden inputs. */
export function uiFields(op: OpName, l: Lang, set: V = {}, options: Record<string, [string, string][]> = {}, only?: string[]): UiField[] {
  const editing = !!set.id; return opOf(op)!.f.filter((x) => !only || only.includes(x.n) || x.n in set).flatMap<UiField>((x) => {
    let v = x.n in set ? set[x.n] : editing ? undefined : x.def; if (typeof v === "boolean") v = v ? "1" : ""; if (v !== null && v !== undefined && typeof v === "number") v = x.t === "money" ? omr(v).replace(/,/g, "") : x.t === "pct" ? String(v / 100) : String(v); const value = (v ?? undefined) as string | string[] | undefined;
    const named = l === "ar" ? x.ar : x.en; if (x.t === "id" || !named) return value === undefined ? [] : [{ n: x.n, label: "", t: "hidden", value }]; if (set[`_${x.n}`] === "hide") return [{ n: x.n, label: "", t: "hidden", value }];
    return [{ n: x.n, label: named, t: x.t, opt: x.opt, min: x.min, max: x.max, half: x.half, ltr: x.ltr, help: l === "ar" ? x.helpAr : x.helpEn, value, options: options[x.n] ?? x.options?.map((o) => [o[0], l === "ar" ? o[1] : o[2]]) }]; });
}
const allowed = (c: Ctx, op: OpName) => { const p = opOf(op)!.perm; return !p.length || p.some((x) => c.can(x)); };
type P = { c: Ctx; op: OpName; set?: V; options?: Record<string, [string, string][]>; text?: string; note?: string; cls?: string; icon?: ReactNode; only?: string[] };
/** A button that opens the operation's form. Not rendered for people without the permission. */
export function Op({ c, op, set, options, text, note, cls, icon, only }: P) { if (!allowed(c, op)) return null; const o = opOf(op)!, n = text ?? c.t(o.ar, o.en); return <OpDialog op={op} trigger={n} icon={icon} title={c.t(o.ar, o.en)} submit={c.t(o.ar, o.en)} cls={cls} bad={o.bad} note={note} tx={tx(c.l)} fields={uiFields(op, c.l, set, options, only)} />; }
export function OpInline({ c, op, set, options, text, note, only }: P) { if (!allowed(c, op)) return null; const o = opOf(op)!; return <OpForm op={op} submit={text ?? c.t(o.ar, o.en)} bad={o.bad} note={note} tx={tx(c.l)} fields={uiFields(op, c.l, set, options, only)} />; }
export function Do({ c, op, v = {}, text, cls, ask }: { c: Ctx; op: OpName; v?: Record<string, string>; text?: ReactNode; cls?: string; ask?: string }) { if (!allowed(c, op)) return null; const o = opOf(op)!; return <OpButton op={op} values={v} text={text ?? c.t(o.ar, o.en)} cls={cls} ask={ask ?? (o.bad ? c.t(`${o.ar}؟`, `${o.en}?`) : undefined)} tx={tx(c.l)} />; }
export const ReportTable = ({ cols, rows, totals, l }: { cols: Col[]; rows: Record<string, string | number | null>[]; totals: Record<string, number>; l: Lang }) => { const n = (c: Col) => ["money", "int", "pct"].includes(c.type ?? ""); return <Table empty={l === "ar" ? "لا توجد بيانات في هذه الفترة" : "There is nothing in this period"} head={cols.map((c) => ({ h: l === "ar" ? c.ar : c.en, end: n(c) }))} rows={[...rows, ...(rows.length && Object.keys(totals).length ? [totals as Record<string, number | null>] : [])].map((r, i) => cols.map((c, j) => i === rows.length ? <b key={j} className={n(c) ? "num" : ""}>{j === 0 ? (l === "ar" ? "الإجمالي" : "Total") : c.key in totals ? cell(c, totals[c.key]) : ""}</b> : <span key={j} className={n(c) ? "num" : ""}>{cell(c, r[c.key])}</span>))} />; };
