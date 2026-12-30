import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import pg from "pg";
if (existsSync(".env")) process.loadEnvFile(".env");
const url = process.env.E2E_DATABASE_URL ?? "postgres://platinum:platinum@localhost:5432/platinum_e2e", u = new URL(url), name = u.pathname.slice(1); if (!/^[a-z0-9_]+_e2e$/.test(name)) throw new Error("The e2e database name must end in _e2e");
u.pathname = "/postgres"; const c = new pg.Client({ connectionString: u.toString() }); await c.connect(); await c.query(`drop database if exists ${name} with (force)`); await c.query(`create database ${name}`); await c.end();
const env = { ...process.env, DATABASE_URL: url, DEMO_PASSWORD: "demo-training-2027" }; for (const s of ["db:migrate", "demo:seed"]) execSync(`npm run -s ${s}`, { stdio: "inherit", env });
