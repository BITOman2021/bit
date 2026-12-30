import "./env";
import { db, s } from "../src/db/client";
import { seedDemo } from "./demo-data";
/** Runs only on a database whose name ends in _demo or _e2e, and only when it holds no rooms. */
const name = new URL(process.env.DATABASE_URL!).pathname; if (!/_(demo|e2e)$/.test(name)) { console.error("Demo data goes only into a database whose name ends in _demo or _e2e."); process.exit(1); }
const password = process.env.DEMO_PASSWORD; if (!password) { console.error("Set DEMO_PASSWORD (12 characters or more) for the demo accounts."); process.exit(1); }
if ((await db.select().from(s.rooms).limit(1)).length) { console.error("This database already has rooms."); process.exit(1); }
await seedDemo(password);
console.log("Demo data ready. Sign in as admin@demo.test, front_office@demo.test, finance@demo.test …"); process.exit(0);
