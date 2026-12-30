"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { act, type Result } from "@/server/actions/act";

export type UiField = { n: string; label: string; t: string; opt?: boolean; min?: number; max?: number; options?: [string, string][]; value?: string | string[]; help?: string; half?: boolean; ltr?: boolean };
type T = { close: string; copy: string; copied: string; choose: string; optional: string; working: string };

/* ── toast: one small store ── */
let toast: { msg: string; ok: boolean; id: number } | null = null; const subs = new Set<() => void>(); const push = (x: typeof toast) => { toast = x; subs.forEach((f) => f()); };
export const say = (msg: string, ok = true) => { const id = Date.now(); push({ msg, ok, id }); setTimeout(() => { if (toast?.id === id) push(null); }, 5000); };
export function Toaster() { const t = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => toast, () => null); return <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[70] flex justify-center px-4">{t && <div className={`rounded-md px-4 py-3 text-sm font-medium text-white shadow-lg ${t.ok ? "bg-ink" : "bg-bad"}`}>{t.msg}</div>}</div>; }

export function Fields({ fields, tx }: { fields: UiField[]; tx: T }) {
  const base = useId();
  return <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">{fields.map((f) => { const id = `${base}-${f.n}`, wide = f.half ? "" : "sm:col-span-2", c = { id, name: f.n, required: !f.opt, defaultValue: f.value as string | undefined, "aria-describedby": f.help ? `${id}-h` : undefined, className: "field", ...(f.ltr ? { dir: "ltr" as const } : {}) };
    if (f.t === "hidden") return <input key={f.n} type="hidden" name={f.n} value={(f.value as string) ?? ""} />;
    if (f.t === "bool") return <label key={f.n} className={`flex min-h-10 items-center gap-3 text-sm ${wide}`}><input type="checkbox" name={f.n} value="1" defaultChecked={f.value === "1"} className="size-5 accent-gold" />{f.label}</label>;
    if (f.t === "checks") return <fieldset key={f.n} className={wide}><legend className="label">{f.label}</legend><div className="flex flex-wrap gap-2">{f.options?.map(([v, l]) => <label key={v} className="flex cursor-pointer items-center gap-2 rounded-md border border-plat-300 px-3 py-1.5 text-[13px] has-checked:border-gold has-checked:bg-gold/8"><input type="checkbox" name={f.n} value={v} defaultChecked={(f.value as string[] | undefined)?.includes(v)} className="accent-gold" />{l}</label>)}</div></fieldset>;
    const el = f.t === "textarea" ? <textarea {...c} rows={3} /> : f.t === "select" ? <select {...c} defaultValue={(f.value as string) ?? ""}><option value="" disabled={!f.opt}>{f.opt ? "—" : tx.choose}</option>{f.options?.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      : f.t === "file" ? <input id={id} name={f.n} type="file" required accept="image/jpeg,image/png,image/webp,application/pdf" className="field file:me-3 file:rounded file:border-0 file:bg-plat-100 file:px-3 file:py-1" />
      : <input {...c} type={({ date: "date", time: "time", datetime: "datetime-local", email: "email", tel: "tel", password: "password", int: "number" } as Record<string, string>)[f.t] ?? "text"} {...(f.t === "int" ? { min: f.min, max: f.max, inputMode: "numeric" as const } : {})} {...(["money", "pct"].includes(f.t) ? { inputMode: "decimal" as const, dir: "ltr" as const, pattern: "\\d+(\\.\\d{1,3})?", className: "field text-start" } : {})} {...(["tel", "email"].includes(f.t) ? { dir: "ltr" as const, className: "field rtl:text-right" } : {})} autoComplete={f.t === "password" ? (f.n === "current" ? "current-password" : "new-password") : "off"} />;
    return <div key={f.n} className={wide}><label htmlFor={id} className="label">{f.label}{f.opt && <span className="ms-1 font-normal text-mute">({tx.optional})</span>}</label>{el}{f.help && <p id={`${id}-h`} className="mt-1 text-xs text-mute">{f.help}</p>}</div>; })}</div>;
}
/** Runs one named operation. Holds a one-time key so a repeated submit cannot run twice. */
export function useOp(op: string, done?: () => void) {
  const router = useRouter(), [key, setKey] = useState(""), [state, run, busy] = useActionState<Result, FormData>(act.bind(null, op), null), seen = useRef(0), cb = useRef(done); useEffect(() => { cb.current = done; });
  useEffect(() => setKey(crypto.randomUUID()), []);
  useEffect(() => { if (!state || state.at === seen.current) return; seen.current = state.at; if (state.ok) { setKey(crypto.randomUUID()); if (!state.show) { if (state.msg) say(state.msg); cb.current?.(); } } if (state.to) router.push(state.to); }, [state, router]);
  return { state, run, busy, key };
}
export const Err = ({ s }: { s: Result }) => (s && !s.ok ? <p role="alert" className="rounded-md border border-bad/30 bg-bad/6 px-3 py-2 text-sm text-bad">{s.msg}</p> : null);
function Secret({ s, tx }: { s: Result; tx: T }) { const [c, setC] = useState(false); return s?.show ? <div className="space-y-2 rounded-md border border-gold/40 bg-gold/6 p-3 text-sm"><p>{s.msg}</p><input readOnly dir="ltr" value={s.show} onFocus={(e) => e.target.select()} className="field" /><button type="button" className="btn btn-line btn-sm" onClick={() => { void navigator.clipboard.writeText(s.show!); setC(true); }}>{c ? tx.copied : tx.copy}</button></div> : null; }

export function OpForm({ op, fields, submit, bad, tx, note, done, children }: { op: string; fields: UiField[]; submit: string; bad?: boolean; tx: T; note?: string; done?: () => void; children?: ReactNode }) {
  const { state, run, busy, key } = useOp(op, done), form = useRef<HTMLFormElement>(null);
  // submit through a transition: React would otherwise clear every field after a rejected submit
  return <form ref={form} action={run} onReset={(e) => { if (!state?.ok) e.preventDefault(); }} className="space-y-4"><input type="hidden" name="_key" value={key} />{note && <p className="text-sm text-mute">{note}</p>}<Fields fields={fields} tx={tx} />{children}<Err s={state} /><Secret s={state} tx={tx} />{!state?.show && <div className="flex justify-end"><button disabled={busy || !key} className={`btn ${bad ? "btn-bad" : "btn-main"}`}>{busy ? tx.working : submit}</button></div>}</form>;
}
export function OpDialog({ trigger, cls, title, icon, ...p }: { trigger: string; cls?: string; title: string; icon?: ReactNode; op: string; fields: UiField[]; submit: string; bad?: boolean; tx: T; note?: string }) {
  const [open, setOpen] = useState(false), close = useCallback(() => setOpen(false), []);
  return <Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Trigger className={cls ?? "btn btn-line btn-sm"}>{icon}{trigger}</Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-50 bg-ink/45" /><Dialog.Content aria-describedby={undefined} className="fixed inset-x-0 bottom-0 z-50 max-h-[92dvh] overflow-y-auto rounded-t-xl bg-white p-5 shadow-2xl sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[min(640px,94vw)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl sm:p-6"><div className="mb-5 flex items-start justify-between gap-4"><Dialog.Title className="text-lg font-medium">{title}</Dialog.Title><Dialog.Close aria-label={p.tx.close} className="-m-2 rounded p-2 text-mute hover:text-ink"><X className="size-5" /></Dialog.Close></div><OpForm {...p} done={close} /></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
/** One-tap operation with fixed values; asks first when `ask` is set. */
export function OpButton({ op, values, text, cls, ask, tx, title }: { op: string; values: Record<string, string>; text: ReactNode; cls?: string; ask?: string; tx: T; title?: string }) {
  const { state, run, busy, key } = useOp(op); useEffect(() => { if (state && !state.ok && state.msg) say(state.msg, false); }, [state]);
  return <form action={run} onSubmit={(e) => { if (ask && !confirm(ask)) e.preventDefault(); }} className="inline-flex"><input type="hidden" name="_key" value={key} />{Object.entries(values).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}<button title={title} disabled={busy || !key} className={cls ?? "btn btn-line btn-sm"}>{busy ? tx.working : text}</button></form>;
}
export function AuthForm({ action, fields, submit, tx, next }: { action: (p: Result, f: FormData) => Promise<Result>; fields: UiField[]; submit: string; tx: T; next?: string }) {
  const [s, run, busy] = useActionState(action, null), router = useRouter(); useEffect(() => { if (s?.ok && s.to) { if (s.msg) say(s.msg); router.push(s.to); } }, [s, router]);
  return <form action={run} className="space-y-4"><Fields fields={fields} tx={tx} /><Err s={s} />{s?.ok && s.msg && <p role="status" className="rounded-md bg-plat-100 px-3 py-2 text-sm">{s.msg}</p>}{next}<button disabled={busy} className="btn btn-main w-full">{busy ? tx.working : submit}</button></form>;
}
/** Filters apply as soon as they change; the address holds the state so a view can be shared. */
export function Filters({ children }: { children: ReactNode }) { const r = useRouter(); return <form className="no-print flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); go(e.currentTarget); }} onChange={(e) => { const x = e.target as unknown as HTMLInputElement; if (x.type !== "search" && x.type !== "text") go(e.currentTarget); }}>{children}</form>; function go(f: HTMLFormElement) { const q = new URLSearchParams(); new FormData(f).forEach((v, k) => { if (v) q.set(k, String(v)); }); r.push(`?${q}`); } }
export function AutoRefresh({ seconds }: { seconds: number }) { const r = useRouter(); useEffect(() => { const t = setInterval(() => { if (document.visibilityState === "visible" && !document.querySelector("[role=dialog]")) r.refresh(); }, seconds * 1000); return () => clearInterval(t); }, [r, seconds]); return null; }
