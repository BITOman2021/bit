import { expect, type Page } from "@playwright/test";
export const PW = "demo-training-2027";
export const day = (n = 0) => new Date(Date.now() + 4 * 36e5 + n * 864e5).toISOString().slice(0, 10);
export const later = (min: number) => new Date(Date.now() + 4 * 36e5 + min * 6e4).toISOString().slice(0, 16);
export async function login(p: Page, who = "admin", lang = "en") { await p.context().addCookies([{ name: "lang", value: lang, url: "http://localhost:3100" }]); await p.goto("/admin/login"); await p.fill("[name=email]", `${who}@demo.test`); await p.fill("[name=password]", PW); await p.locator("main form .btn-main").click(); await p.waitForURL((u) => !u.pathname.includes("login")); }
type V = Record<string, string | boolean>;
export async function fill(scope: ReturnType<Page["locator"]>, v: V) { for (const [k, x] of Object.entries(v)) { const f = scope.locator(`[name=${k}]`); if (typeof x === "boolean") await f.setChecked(x); else if ((await f.evaluate((e) => e.tagName)) === "SELECT") await f.selectOption(x.startsWith("#") ? { index: Number(x.slice(1)) } : x); else await f.fill(x); } }
/** Opens an operation dialog by its button, fills it and waits until it closes on success. */
export async function dialog(p: Page, button: string | ReturnType<Page["locator"]>, v: V, ok = true) { await (typeof button === "string" ? p.getByRole("button", { name: button, exact: true }).first() : button).click(); const d = p.getByRole("dialog"); await fill(d, v); await d.locator("form button.btn-main, form button.btn-bad").last().click(); if (ok) await expect(d).toBeHidden(); return d; }
export const balance = async (p: Page) => Number((await p.getByTestId("balance").first().innerText()).replace(/,/g, ""));
export const pdf = async (p: Page, u: string) => { const r = await p.request.get(u); expect(r.status(), u).toBe(200); const b = await r.body(); expect(b.subarray(0, 5).toString()).toBe("%PDF-"); return b; };
