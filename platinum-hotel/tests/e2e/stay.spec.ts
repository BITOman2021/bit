import { expect, test } from "@playwright/test";
import { balance, day, dialog, fill, login, pdf } from "./helpers";
test("W1–W2, W4–W9: reservation, availability, confirm, check-in, services, payment, check-out, invoice", async ({ page: p }) => {
  p.on("dialog", (d) => d.accept()); await login(p); const url = `/admin/reservations/new?in=${day()}&out=${day(1)}&checkIn=${day()}&checkOut=${day(1)}`; await p.goto(url);
  const row = p.locator("li", { hasText: "Demo suite" }), free = async () => Number((await row.innerText()).match(/(\d+) free/)![1]), before = await free();
  await p.getByLabel("Rooms Demo suite").selectOption("1"); const f = p.locator("main form").last(); await fill(f, { fullName: "E2E Guest", phone: "92223333", idNumber: "ID-778" }); await p.getByRole("button", { name: "Create reservation" }).click(); await p.waitForURL(/\/admin\/reservations\/[0-9a-f-]{36}/); const res = p.url();
  await expect(p.locator("h1")).toContainText("Confirmed"); await p.goto(url); expect(await free()).toBe(before - 1);
  await p.goto(res); await dialog(p, "Assign room", { roomId: "#1" }); await p.getByRole("button", { name: "Check in", exact: true }).click(); await expect(p.locator("h1")).toContainText("In house");
  await dialog(p, "Add a charge", { department: "laundry", description: "Laundry", quantity: "1", unitPrice: "2.500" }); await expect.poll(() => balance(p)).toBeGreaterThan(2.5);
  // checking out with money owed is refused
  await p.getByRole("button", { name: "Check out", exact: true }).click(); await p.getByRole("dialog").locator("button.btn-main").click(); await expect(p.getByRole("dialog").getByRole("alert")).toBeVisible(); await p.keyboard.press("Escape");
  const owed = await p.getByText("Expected total").locator("xpath=..").innerText(); const total = Number(owed.match(/([\d,]+\.\d{3})/)![1].replace(/,/g, "")) + (await balance(p));
  await dialog(p, "Take payment", { amount: total.toFixed(3), method: "card", reference: "POS-1" }); await expect.poll(() => balance(p)).toBeLessThan(0);
  await dialog(p, "Check out", {}); await expect(p.locator("h1")).toContainText("Checked out"); expect(await balance(p)).toBe(0);
  for (const n of ["PDF عربي", "PDF English"]) expect((await pdf(p, (await p.getByRole("link", { name: n }).first().getAttribute("href"))!)).length).toBeGreaterThan(8000); await pdf(p, (await p.getByRole("link", { name: "Receipt" }).first().getAttribute("href"))!);
});
test("W1, W3, W4: a visitor books on the website, staff confirm it, and the last room cannot be sold twice", async ({ browser }) => {
  const a = await (await browser.newContext()).newPage(), qs = `in=${day(200)}&out=${day(202)}&adults=2&children=0`; await a.goto(`/en/booking?${qs}`); await a.getByLabel("Number of Demo suite rooms").selectOption("9");
  const go = async (p: typeof a, n: string, phone: string) => { await fill(p.locator("main form").last(), { fullName: n, phone, agree: true }); await p.getByRole("button", { name: "Send booking request" }).click(); }; await go(a, "Web One", "93334444"); await a.waitForURL(/\/en\/reservation\//); await expect(a.locator("h1")).toContainText("We have your request");
  const link = a.url(), ref = (await a.locator("dd b.num").first().innerText()).trim(); await pdf(a, (await a.getByRole("link", { name: "Download PDF" }).getAttribute("href"))!);
  // one suite is left: two visitors race for it
  const [b, c] = await Promise.all([1, 2].map(async () => { const p = await (await browser.newContext()).newPage(); await p.goto(`/en/booking?${qs}`); await p.getByLabel("Number of Demo suite rooms").selectOption("1"); return p; })); await Promise.all([go(b, "Racer B", "93330001"), go(c, "Racer C", "93330002")]);
  await expect.poll(async () => { const s = await Promise.all([b, c].map(async (p) => (p.url().includes("/reservation/") ? "won" : (await p.locator("main [role=alert]").count()) ? "refused" : "wait"))); return s.sort().join(); }).toBe("refused,won");
  // find it again by number and phone, not with a wrong phone
  await a.goto("/en/contact"); const f = a.locator("#find form"); await fill(f, { ref, phone: "99999999" }); await f.locator("button.btn-main").click(); await expect(f.getByRole("alert")).toContainText("No booking matches"); await fill(f, { phone: "93334444" }); await f.locator("button.btn-main").click(); await a.waitForURL(link);
  const s = await (await browser.newContext()).newPage(); await login(s, "reservations"); await s.goto(`/admin/reservations?q=${ref}`); await s.getByRole("link", { name: /Web One|PLT-/ }).first().click(); await s.getByRole("button", { name: "Confirm booking" }).click(); await expect(s.locator("h1")).toContainText("Confirmed"); await a.reload(); await expect(a.locator("h1")).toContainText("confirmed");
  await expect(s.getByText("Not connected").or(s.getByText(/not sent/i)).first()).toBeVisible(); // nothing pretends to be delivered
});
