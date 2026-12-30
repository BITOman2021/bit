import "./env";
import { createInterface } from "node:readline/promises";
import { eq } from "drizzle-orm";
import { db, s } from "../src/db/client";
import { createFirstAdmin } from "../src/server/services/auth";
/** Creates an administrator. There is no default password: it comes from ADMIN_PASSWORD or is typed here. */
const ask = async (q: string, hide = false) => { if (!process.stdin.isTTY) { console.error(`${q} is missing. Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD.`); process.exit(1); } const rl = createInterface({ input: process.stdin, output: process.stdout }); if (hide) (rl as unknown as { _writeToOutput: (x: string) => void })._writeToOutput = (x) => { if (x.includes(q)) process.stdout.write(x); }; const a = await rl.question(`${q}: `); rl.close(); if (hide) console.log(); return a.trim(); };
const name = process.env.ADMIN_NAME || (await ask("Full name")), email = (process.env.ADMIN_EMAIL || (await ask("Email"))).toLowerCase(), password = process.env.ADMIN_PASSWORD || (await ask("Password (12 characters or more)", true));
try { if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error("Invalid email"); if ((await db.select().from(s.employees).where(eq(s.employees.email, email))).length) throw new Error("An account with this email already exists. Use the reset link on the Staff page."); await db.transaction((t) => createFirstAdmin(t, { name, email, password })); console.log(`Administrator ${email} created. Sign in at /admin/login`); process.exit(0); } catch (e) { console.error((e as { en?: string }).en ?? (e as Error).message); process.exit(1); }
