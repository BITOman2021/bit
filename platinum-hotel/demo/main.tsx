/** Preview build: the real pages, services and database schema of the hotel system, running inside one page with sample data. */
import { cloneElement, Component, Fragment, isValidElement, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { sql } from "drizzle-orm";
import { ROUTES } from "virtual:routes";
import { say, Toaster } from "@/components/form";
import { signIn } from "@/server/actions/act";
import { adminLang, explain } from "@/server/web";
import { PERMISSIONS } from "@/lib/access";
import { saveFile } from "@/server/services/files";
import { runJobs } from "@/server/jobs";
import { seedDemo } from "../scripts/demo-data";
import { client, db, open } from "./db";
import { index } from "./shims/files";
import { ASSETS, DB_NAME, FILES_DB, JAR, Nav, SAVED, go, here, jar, loadFiles, onShow, start } from "./shims/runtime";
type El = { type: unknown; key: string | null; props: Record<string, unknown> }; type Fn = ((p: unknown) => unknown) & { $client?: 1 };
declare const __bin: (k: string) => Promise<Uint8Array>; declare const __step: (t: string) => void;
/** Inside another site's frame the browser blocks printing and downloads, so they are not offered there. */
const FRAMED = self !== top;
const PASS = "preview-only-2027";

/* ── server components: call them here, wait for their data, and leave client components to React ── */
const page = { lang: "ar", dir: "rtl" };
async function tree(n: unknown): Promise<unknown> {
  if (n instanceof Promise) return tree(await n); if (Array.isArray(n)) return Promise.all(n.map(tree)); if (!isValidElement(n)) return n; const e = n as unknown as El;
  if (typeof e.type === "function" && !(e.type as Fn).$client) { const out = (await tree(await (e.type as Fn)(e.props))) as ReactNode; return e.key != null ? <Fragment key={e.key}>{out}</Fragment> : out; }
  if (e.type === "html") { page.lang = String(e.props.lang); page.dir = String(e.props.dir); return tree(e.props.children); }
  const next: Record<string, unknown> = {}; let changed = false; await Promise.all(Object.entries(e.props).map(async ([k, v]) => { if (!v || typeof v !== "object") return; const r = isValidElement(v) || Array.isArray(v) && holds(v) || v instanceof Promise ? await tree(v) : v; if (r !== v) { next[k] = r; changed = true; } }));
  if (e.type === "body") return <div className={String(e.props.className ?? "")}>{(changed && "children" in next ? next.children : e.props.children) as ReactNode}</div>;
  return changed ? cloneElement(n, next) : n;
}
const holds = (a: unknown[]): boolean => a.some((x) => isValidElement(x) || Array.isArray(x) && holds(x));

/* ── routes ── */
type Mod = { default: (p: unknown) => unknown }; type Route = { at: string[]; page: Mod; layouts: Mod[]; missing?: Mod };
function match(path: string) { const w = path.split("/").filter(Boolean); for (const r of ROUTES as Route[]) { const p: Record<string, string | string[]> = {}; let ok = true, i = 0; for (; i < r.at.length && ok; i++) { const s = r.at[i]; if (s.startsWith("[...")) { p[s.slice(4, -1)] = w.slice(i); ok = w.length > i; i = w.length; break; } if (s.startsWith("[")) { ok = i < w.length; p[s.slice(1, -1)] = decodeURIComponent(w[i] ?? ""); } else ok = s === w[i]; } if (ok && i === w.length) return { r, p }; } return null; }
async function view(): Promise<ReactNode> {
  const u = here(), path = u.pathname; if (path === "/admin/login") { const l = await adminLang(); Object.assign(page, { lang: l, dir: l === "ar" ? "rtl" : "ltr" }); return <Roles key={path + l} l={l} />; }
  const m = match(path) ?? match("/ar/-/-")!, params = Promise.resolve(m.p), q: Record<string, string | string[]> = {}; for (const k of new Set(u.searchParams.keys())) { const a = u.searchParams.getAll(k); q[k] = a.length > 1 ? a : a[0]; }
  const wrap = (inner: ReactNode) => m.r.layouts.reduceRight<ReactNode>((c, L) => { const F = L.default as never as (p: object) => ReactNode; return <F params={params}>{c}</F>; }, inner), P = m.r.page.default as never as (p: object) => ReactNode;
  const guest = /^\/(ar|en)\/room-service$/.test(path) ? (await db.execute<{ room: string; phone: string }>(sql`select rm.number room,g.phone from reservation_rooms rr join rooms rm on rm.id=rr.room_id join reservations r on r.id=rr.reservation_id join guests g on g.id=r.guest_id where r.status='checked_in' and rr.checked_out_at is null order by r.check_out desc,rm.number limit 1`)).rows[0] : null, ar = path.startsWith("/ar");
  const hint = guest && <p className="no-print bg-plat-200 px-5 py-3 text-sm" data-testid="try">{ar ? "للتجربة استخدم الغرفة" : "To try it, use room"} <b className="num">{guest.room}</b> {ar ? "والهاتف" : "and phone"} <b className="num">{guest.phone}</b></p>;
  try { return (await tree(wrap(<Fragment key={path}>{hint}<P params={params} searchParams={Promise.resolve(q)} /></Fragment>))) as ReactNode; }
  catch (e) { if (e instanceof Nav && !e.to && m.r.missing) { const N = m.r.missing.default as never as (p: object) => ReactNode; return (await tree(wrap(<Fragment key="404"><N /></Fragment>))) as ReactNode; } throw e; }
}
class Guard extends Component<{ children: ReactNode; at: string }, { bad?: string }> { state = {} as { bad?: string }; static getDerivedStateFromError(e: Error) { return { bad: e.message }; } componentDidUpdate(p: { at: string }) { if (p.at !== this.props.at && this.state.bad) this.setState({ bad: undefined }); } render() { return this.state.bad ? <Failed t={this.state.bad} /> : this.props.children; } }
const Failed = ({ t }: { t: string }) => <div className="mx-auto max-w-xl space-y-4 px-6 py-24 text-center" data-failed={t}><h1 className="text-2xl font-medium">تعذّر عرض الصفحة</h1><p lang="en">This page could not be shown</p><button className="btn btn-main" onClick={() => show()}>إعادة المحاولة / Try again</button></div>;

let run = 0, last = "", root: ReturnType<typeof createRoot>;
async function show() {
  const me = ++run, at = here().pathname; document.documentElement.dataset.busy = "1"; let body: ReactNode;
  try { index.clear(); for (const d of (await db.execute<{ id: string; k: string; mime: string }>(sql`select id,storage_key k,mime from documents`)).rows) index.set(d.id, { key: d.k, mime: d.mime }); body = await view(); }
  catch (e) { if (me !== run) return; if (e instanceof Nav && e.to) return go(e.to, { replace: true }); console.error(e); body = <Failed t={String(e)} />; }
  if (me !== run) return; document.documentElement.lang = page.lang; document.documentElement.dir = page.dir; delete document.documentElement.dataset.busy;
  root.render(<Guard at={at}><Bar l={page.lang === "en" ? "en" : "ar"} admin={at.startsWith("/admin")} />{body}</Guard>); const h = here().hash; if (at !== last) { last = at; scrollTo(0, 0); } if (h) setTimeout(() => document.getElementById(h.slice(1))?.scrollIntoView(), 60); document.documentElement.dataset.ready = at + here().search;
}

/* ── the strip that says what this is, on every page ── */
function Bar({ l, admin }: { l: "ar" | "en"; admin: boolean }) {
  const t = (a: string, e: string) => (l === "ar" ? a : e), [ask, set] = useState(false), kept = (globalThis as { __kept?: boolean }).__kept;
  return <div className="no-print bg-gilt text-ink"><div className="flex items-center justify-between gap-2 px-4 py-1 text-xs"><span>{t("تجربة ببيانات وأسعار غير حقيقية", "Preview, made-up data and prices")}</span><span className="flex shrink-0">{admin ? <a className="rounded px-2 py-1.5 font-medium underline" href={`/${l}`}>{t("الموقع", "Website")}</a> : <a className="rounded px-2 py-1.5 font-medium underline" href="/admin">{t("الإدارة", "Management")}</a>}<button className="rounded px-2 py-1.5 underline" onClick={() => set(!ask)}>{t("البدء من جديد", "Start over")}</button></span></div>
    {ask && <div className="flex flex-wrap items-center gap-3 border-t border-ink/15 px-4 py-2 text-[13px]"><span>{t("يُحذف كل ما أدخلته في هذه المعاينة ويعود المثال الأول.", "Everything you entered in this preview is deleted and the first sample returns.")} {!kept && t("هذا المتصفح لا يحفظ البيانات بعد إغلاق الصفحة.", "This browser does not keep data after the page is closed.")}</span><button className="btn btn-main btn-sm" onClick={reset}>{t("حذف والبدء من جديد", "Delete and start over")}</button></div>}</div>;
}
async function reset() { try { localStorage.removeItem(SAVED); localStorage.removeItem(JAR); } catch { /* none */ } try { await client.close(); } catch { /* closing */ } try { await drop(`/pglite/${DB_NAME}`); await drop(FILES_DB); } catch { /* memory only */ } try { history.replaceState(null, "", "#/ar"); } catch { /* viewer */ } location.reload(); }

/* ── choose a job instead of typing a password ── */
function Roles({ l }: { l: "ar" | "en" }) {
  const t = (a: string, e: string) => (l === "ar" ? a : e), [rows, set] = useState<{ code: string; ar: string; en: string; n: number }[]>([]), [busy, setBusy] = useState("");
  useEffect(() => { void db.execute<{ code: string; ar: string; en: string; n: number }>(sql`select split_part(e.email,'@',1) code,r.name_ar ar,r.name_en en,(select count(*)::int from role_permissions p where p.role_id=r.id) n from employees e join roles r on r.id=e.role_id where e.active and e.email like '%@demo.test' order by 4 desc`).then((x) => set(x.rows)); }, []);
  const enter = async (code: string) => { setBusy(code); const f = new FormData(); f.set("email", `${code}@demo.test`); f.set("password", PASS); const r = await signIn(null, f); if (r && !r.ok) { say(r.msg ?? "", false); setBusy(""); } };
  return <main className="mx-auto max-w-xl px-5 py-10"><div className="flex items-center justify-between"><img src="/brand/funun-mark.png" alt="" width={62} height={47} /><button className="rounded px-2 py-1 text-sm underline" onClick={() => { jar.set("lang", l === "ar" ? "en" : "ar"); void show(); }}>{l === "ar" ? "English" : "العربية"}</button></div><h1 className="mt-8 text-2xl font-medium">{t("ادخل بوظيفة", "Enter as a job")}</h1><p className="mt-2 text-mute">{t("كل موظف يرى ما تسمح به صلاحياته فقط. في النظام الفعلي يدخل كل موظف ببريده وكلمة مرور خاصة به.", "Each person sees only what their permissions allow. In the live system everyone signs in with their own email and password.")}</p>
    <ul className="mt-6 divide-y divide-plat-200 border-y border-plat-200">{rows.map((r) => <li key={r.code}><button data-role={r.code} disabled={!!busy} onClick={() => enter(r.code)} className="flex min-h-14 w-full items-center justify-between gap-4 text-start hover:text-gold disabled:opacity-55"><span className="font-medium">{t(r.ar, r.en)}</span><span className="text-sm text-mute">{busy === r.code ? t("جارٍ الدخول…", "Signing in…") : t(`${r.n} صلاحية`, `${r.n} permissions`)}</span></button></li>)}</ul><Toaster /></main>;
}

/* ── documents, exports and files: the real routes answer, the page shows the result ── */
async function fetchLocal(href: string) {
  const u = new URL(href, "https://preview.invalid"), [, , kind, a, b] = u.pathname.split("/"), l = document.documentElement.lang === "en" ? "en" : "ar", req = new Request(u), P = <T,>(x: T) => ({ params: Promise.resolve(x) }); say(l === "ar" ? "جارٍ تجهيز المستند…" : "Preparing the document…");
  const r = kind === "pdf" ? await (await import("../src/app/api/pdf/[kind]/[id]/route")).GET(req, P({ kind: a, id: b })) : kind === "export" ? await (await import("../src/app/api/export/[key]/route")).GET(req, P({ key: a })) : await (await import("../src/app/api/files/[id]/route")).GET(req, P({ id: a }));
  if (!r.ok) return say(await r.text(), false); const type = r.headers.get("content-type") ?? "", name = /filename="([^"]+)"/.exec(r.headers.get("content-disposition") ?? "")?.[1] ?? "file";
  if (kind !== "files" && type === "application/pdf") return paper(await r.text(), name.replace(/\.pdf$/, ""), l); const url = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type }));
  if (type.startsWith("image/")) return paper(`<body style="margin:0;background:#0b0908;display:grid;place-items:center;min-height:100vh"><img style="max-width:100%" src="${url}">`, name, l); if (FRAMED) return say(l === "ar" ? "هذا الرابط لا يسمح بتنزيل الملفات. التنزيل يعمل في ملف المعاينة وفي النظام الفعلي." : "This link does not allow downloads. They work in the preview file and in the live system.", false); const d = document.createElement("a"); d.href = url; d.download = name; d.dataset.go = "1"; document.body.append(d); d.click(); d.remove(); say(l === "ar" ? `نُزّل الملف ${name}` : `Downloaded ${name}`);
}
function paper(html: string, name: string, l: string) {
  const d = document.createElement("dialog"), t = (a: string, e: string) => (l === "ar" ? a : e); d.className = "preview-paper"; d.innerHTML = `<header><b></b><span><button class="btn btn-line btn-sm" data-zoom>${t("تكبير", "Zoom")}</button><button class="btn btn-main btn-sm" data-print>${t("طباعة / PDF", "Print / PDF")}</button><button class="btn btn-line btn-sm" data-close>${t("إغلاق", "Close")}</button></span></header><div><iframe title="document"></iframe></div>`; d.querySelector("b")!.textContent = name; if (FRAMED) d.querySelector<HTMLElement>("[data-print]")!.style.display = "none"; const f = d.querySelector("iframe")!, box = d.querySelector("div")!; let big = false;
  // on a phone the sheet is laid out narrower than A4 so its letters stay readable; printing still uses A4
  f.srcdoc = html.replace(/<style>/, `<title>${name}</title><style>@page{size:A4;margin:14mm}@media screen{body{padding:24px;background:#fff}}`); const base = Math.min(794, Math.max(500, innerWidth));
  const fit = () => { const w = Math.max(base, f.contentDocument?.body?.scrollWidth ?? 0), k = big ? 1.15 : Math.min(1, box.clientWidth / w); f.style.width = `${w}px`; const h = Math.max(box.clientHeight / k, f.contentDocument?.documentElement?.scrollHeight ?? 0); f.style.height = `${h}px`; (f.style as unknown as { zoom: string }).zoom = String(k); }; f.onload = fit;
  d.querySelector<HTMLButtonElement>("[data-zoom]")!.onclick = (e) => { big = !big; (e.currentTarget as HTMLElement).textContent = big ? t("ملء العرض", "Fit") : t("تكبير", "Zoom"); fit(); }; d.querySelector<HTMLButtonElement>("[data-close]")!.onclick = () => d.close(); d.onclose = () => { removeEventListener("resize", fit); d.remove(); }; d.querySelector<HTMLButtonElement>("[data-print]")!.onclick = () => { f.contentWindow?.focus(); f.contentWindow?.print(); }; document.body.append(d); d.showModal(); addEventListener("resize", fit);
}
addEventListener("click", (e) => {
  const a = (e.target as Element).closest?.("a"), h = a?.getAttribute("href"); if (!a || !h || e.defaultPrevented || a.dataset.go || !/^[/#?]/.test(h)) return; e.preventDefault();
  if (h.startsWith("#")) return document.getElementById(h.slice(1))?.scrollIntoView(); if (h.startsWith("/api/")) return void fetchLocal(h).catch((x) => say(explain(x)[document.documentElement.lang === "en" ? "en" : "ar"], false)); go(h);
});
/** Plain search forms, which a browser would send to the server as an address. */
addEventListener("submit", (e) => { if (e.defaultPrevented) return; const f = e.target as HTMLFormElement; e.preventDefault(); const q = new URLSearchParams(); new FormData(f, (e as SubmitEvent).submitter).forEach((v, k) => { if (v) q.set(k, String(v)); }); go(`${f.getAttribute("action") || here().pathname}?${q}`); });

/* ── start ── */
const drop = (n: string) => new Promise<void>((ok) => { const r = indexedDB.deleteDatabase(n); r.onsuccess = r.onerror = r.onblocked = () => ok(); });
const ready = async () => (await client.query<{ ok: boolean }>("select to_regclass('preview_ready') is not null ok")).rows[0].ok;
/** The hotel's own published photographs, uploaded through the same service staff use, each with its source. */
const PHOTOS: [string, string, string, string, string][] = [["20", "site", "", "فندق بلاتينيوم، الخوير", "Platinum Hotel, Al Khuwair"],
  ["23", "site", "", "مسبح السطح مساءً", "Rooftop pool in the evening"],
  ["07", "site", "", "بهو الفندق", "Hotel lobby"],
  ["24", "site", "", "مدخل الفندق", "Hotel entrance"],
  ["29", "site", "", "المطعم", "Restaurant"],
  ["25", "site", "", "غرفة بسرير كبير", "Room with a large bed"],
  ["02", "site", "", "غرفة نوم الجناح الرئاسي", "Presidential Suite bedroom"],
  ["06", "site", "", "مسبح السطح نهاراً", "Rooftop pool by day"],
  ["04", "site", "", "قاعة مجلس للاجتماعات", "Majlis Boardroom"],
  ["27", "site", "", "النادي الرياضي", "Gym"],
  ["21", "site", "", "برج المدخل", "Entrance tower"],
  ["22", "site", "", "المبنى من الخارج", "The building from outside"],
  ["03", "site", "", "غرفة نوم الجناح الملكي", "Royal Suite bedroom"],
  ["31", "site", "", "بوفيه المطعم", "Restaurant buffet"],
  ["32", "site", "", "وجبة عند المسبح", "A meal by the pool"],
  ["25", "room_type", "DEMO-D", "غرفة بسرير كبير", "Room with a large bed"],
  ["26", "room_type", "DEMO-D", "غرفة بسرير كبير", "Room with a large bed"],
  ["01", "room_type", "DEMO-S", "غرفة نوم الجناح الرئاسي", "Presidential Suite bedroom"],
  ["03", "room_type", "DEMO-S", "غرفة نوم الجناح الملكي", "Royal Suite bedroom"],
  ["23", "department", "pool", "مسبح السطح مساءً", "Rooftop pool in the evening"],
  ["06", "department", "pool", "مسبح السطح نهاراً", "Rooftop pool by day"],
  ["05", "department", "pool", "جلسات المسبح", "Poolside seating"],
  ["06", "department", "day_use", "مسبح السطح", "Rooftop pool"],
  ["27", "department", "gym", "النادي الرياضي", "Gym"],
  ["28", "department", "gym", "أجهزة النادي", "Gym equipment"],
  ["29", "department", "restaurant", "المطعم", "Restaurant"],
  ["30", "department", "restaurant", "طاولات المطعم", "Restaurant tables"],
  ["11", "department", "restaurant", "مطعم سماح", "Samah Restaurant"],
  ["09", "department", "cafe", "كافيه أرابيكا", "Cafe Arabica"],
  ["04", "venue", "meeting_room", "قاعة مجلس للاجتماعات", "Majlis Boardroom"]];
async function photographs() {
  const have = (globalThis as { __photos?: Record<string, string> }).__photos ?? {}, find = async (type: string, k: string) => type === "room_type" ? (await db.execute<{ id: string }>(sql`select id from room_types where code=${k}`)).rows[0]?.id : type === "venue" ? (await db.execute<{ id: string }>(sql`select id from meeting_rooms where kind=${k}`)).rows[0]?.id : k || "gallery", me = (await db.execute<{ id: string }>(sql`select id from employees where email='admin@demo.test'`)).rows[0].id;
  for (const [n, type, k, captionAr, captionEn] of PHOTOS) { const id = have[n] && await find(type, k); if (id) await db.transaction((t) => saveFile(t, { id: me, name: "Preview", perms: new Set(PERMISSIONS.map((p) => p[0])), departments: new Set() }, { entityType: type, entityId: id, name: `${n}.webp`, data: Buffer.from(have[n], "base64"), captionAr, captionEn, rightsNote: n >= "20" ? "من صفحة الفندق على Trip.com، وحق الاستخدام بانتظار تأكيد الفندق / From the hotel's page on Trip.com; usage rights to be confirmed" : "صورة نشرتها إدارة الفندق على Tripadvisor، وحق الاستخدام بانتظار تأكيد الفندق / Published by hotel management on Tripadvisor; usage rights to be confirmed" })); }
}
/** PGlite would copy the whole store after every query. Copy once instead, when work pauses or the page is left. */
function saver() {
  const fs = (client as unknown as { fs: { syncToFs(relaxed?: boolean): Promise<void> } }).fs, write = fs.syncToFs.bind(fs); let timer = 0, busy: Promise<void> | null = null, dirty = false;
  const save = async () => { clearTimeout(timer); if (busy) return; if (!dirty) return; dirty = false; busy = write(false); try { await busy; if (document.documentElement.dataset.ready) { localStorage.setItem(SAVED, "1"); document.documentElement.dataset.saved = String(Date.now()); } } catch (e) { console.warn("not saved", e); } busy = null; if (dirty) later(); };
  const later = () => { clearTimeout(timer); timer = window.setTimeout(save, 700); }; fs.syncToFs = async () => { dirty = true; if (document.documentElement.dataset.ready) later(); }; const leave = () => { if (document.visibilityState === "hidden") void save(); }; document.addEventListener("visibilitychange", leave); addEventListener("pagehide", () => void save()); return later;
}
async function boot() {
  __step("db"); const [wasm, initdb, data, gist, image] = await Promise.all(["pglite.wasm", "initdb.wasm", "pglite.data", "btree_gist.tar.gz", "image.tar"].map(__bin)), part = (x: Uint8Array, type: string) => new Blob([x as BlobPart], { type }), mod = await WebAssembly.compile(wasm as BufferSource);
  const ext = (name: string, x: Uint8Array) => ({ name, setup: async () => ({ bundlePath: new URL(URL.createObjectURL(part(x, "application/gzip"))) }) }), base = { pgliteWasmModule: mod, initdbWasmModule: await WebAssembly.compile(initdb as BufferSource), fsBundle: part(data, "application/octet-stream"), extensions: { btree_gist: ext("btree_gist", gist) }, relaxedDurability: true }, fresh = { ...base, loadDataDir: part(image, "application/x-tar") };
  // a copy that was closed before its first save finished has no "preview_ready" table and is made again
  let kept = true, known = false; const dataDir = `idb://${DB_NAME}`; try { known = localStorage.getItem(SAVED) === "1"; } catch { /* private */ }
  try { if (known) { await open({ ...base, dataDir }); if (!(await ready())) { await client.close(); known = false; } } if (!known) { await drop(`/pglite/${DB_NAME}`); await open({ ...fresh, dataDir }); } }
  catch (e) { console.warn("storage not available, keeping data in memory", e); kept = known = false; await open(fresh); } (globalThis as { __kept?: boolean }).__kept = kept;
  const keep = kept ? saver() : null; await loadFiles(); if (!known) { __step("sample"); await seedDemo(PASS); await photographs(); await runJobs(); await client.exec("create table preview_ready(at timestamptz default now())"); jar.clear(); }
  document.getElementById("splash")?.remove(); root = createRoot(document.getElementById("app")!); onShow(() => { void show(); }); start(); setTimeout(() => keep?.(), 1200); setInterval(() => { runJobs().catch((e) => console.error("jobs", e)); }, 60_000);
}
void ASSETS; boot().catch((e) => { console.error(e); __step("failed"); });
