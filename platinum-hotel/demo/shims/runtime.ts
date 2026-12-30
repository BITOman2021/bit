/** What Next.js and Node give the application on a server, provided inside the page instead. */
import { useSyncExternalStore } from "react";
export const ASSETS: Record<string, string> = (globalThis as never as { __A?: Record<string, string> }).__A ?? {}; // "/brand/x.png" → data: address
/** Data belongs to one build of the file. */
const BUILD = (globalThis as never as { __build: string }).__build; export const FILES_DB = `platinum-files-${BUILD}`, DB_NAME = `platinum-${BUILD}`, SAVED = `ph-saved-${BUILD}`, JAR = `ph-jar-${BUILD}`;
/* ── address ── */
let url = new URL("https://preview.invalid/ar"); const subs = new Set<() => void>(); let show: () => void = () => undefined;
export const here = () => url;
export const onShow = (f: () => void) => { show = f; };
const fromHash = () => { const h = decodeURI(location.hash.slice(1)); return h.startsWith("/") ? h : null; };
export function go(to: string, o: { replace?: boolean; silent?: boolean } = {}) {
  const next = new URL(to, url); if (next.pathname === "/") next.pathname = "/ar"; url = next; const lang = /^\/(ar|en)(\/|$)/.exec(url.pathname)?.[1]; if (lang) jar.set("lang", lang);
  if (!o.silent) try { history[o.replace ? "replaceState" : "pushState"](null, "", `#${url.pathname}${url.search}`); } catch { /* some viewers forbid it; the preview still works */ }
  subs.forEach((f) => f()); show();
}
export const start = () => { addEventListener("popstate", () => { const h = fromHash(); if (h && h !== url.pathname + url.search) go(h, { silent: true }); }); go(fromHash() ?? `/${jar.get("lang") === "en" ? "en" : "ar"}`, { replace: true }); };
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const usePathname = () => useSyncExternalStore(sub, () => url.pathname);
export const useSearchParams = () => new URLSearchParams(useSyncExternalStore(sub, () => url.search));
const router = { push: (x: string) => go(x), replace: (x: string) => go(x, { replace: true }), refresh: () => show(), back: () => history.back(), prefetch: () => undefined };
export const useRouter = () => router;
/* ── redirect / not found ── */
export class Nav extends Error { constructor(public to: string | null) { super(to ? `redirect ${to}` : "not found"); } }
export const redirect = (to: string): never => { throw new Nav(to); };
export const notFound = (): never => { throw new Nav(null); };
export const refresh = () => { setTimeout(show); };
export const after = (f: () => unknown) => { setTimeout(async () => { await f(); show(); }, 50); };
/** A server action: runs here, and a redirect moves the page. */
export const action = <A extends unknown[], R>(f: (...a: A) => Promise<R>) => async (...a: A): Promise<R | null> => { try { return await f(...a); } catch (e) { if (e instanceof Nav && e.to) { setTimeout(() => go(e.to!)); return null; } throw e; } };
/* ── cookies and headers ── */
const store = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
export const jar = new Map<string, string>(JSON.parse(store.get(JAR) ?? "[]")); const keep = () => store.set(JAR, JSON.stringify([...jar]));
export const cookies = async () => ({ get: (k: string) => (jar.has(k) ? { name: k, value: jar.get(k)! } : undefined), set: (k: string, v: string) => { jar.set(k, v); keep(); }, delete: (k: string | { name: string }) => { jar.delete(typeof k === "string" ? k : k.name); keep(); } });
export const headers = async () => new Headers({ host: "preview.invalid", "x-forwarded-for": "preview", "user-agent": navigator.userAgent });
/* ── uploaded files, kept on this device ── */
export const files = new Map<string, Uint8Array>();
const idb = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(FILES_DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export async function loadFiles() { try { const d = await idb(), st = d.transaction("f").objectStore("f"); await new Promise<void>((ok) => { const c = st.openCursor(); c.onsuccess = () => { const x = c.result; if (!x) return ok(); files.set(String(x.key), x.value); x.continue(); }; c.onerror = () => ok(); }); d.close(); } catch { /* memory only */ } }
export async function putFile(k: string, v: Uint8Array | null) { if (v) files.set(k, v); else files.delete(k); try { const d = await idb(), st = d.transaction("f", "readwrite").objectStore("f"); if (v) st.put(v, k); else st.delete(k); d.close(); } catch { /* memory only */ } }
/* ── confirm() is blocked in many viewers, so ask inside the page ── */
export function ask(e: { preventDefault(): void; currentTarget: HTMLFormElement }, q?: string) {
  const f = e.currentTarget; if (!q || f.dataset.yes) { delete f.dataset.yes; return; } e.preventDefault(); const ar = document.documentElement.lang === "ar", d = document.createElement("dialog"); d.className = "preview-ask"; d.innerHTML = `<p></p><div><button value="1" class="btn btn-main">${ar ? "نعم" : "Yes"}</button><button class="btn btn-line">${ar ? "رجوع" : "Back"}</button></div>`; d.querySelector("p")!.textContent = q;
  d.querySelectorAll("button").forEach((b) => { b.onclick = () => { d.close(); d.remove(); if (b.value) { f.dataset.yes = "1"; f.requestSubmit(); } }; }); document.body.append(d); d.showModal();
}
