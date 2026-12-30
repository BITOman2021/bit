import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";
/** The ledger cannot be truncated, so every run starts from an empty schema. */
export default async function () {
  const url = process.env.DATABASE_URL!; if (!/_test$/.test(new URL(url).pathname)) throw new Error("Tests only run against a database whose name ends in _test");
  const pool = new pg.Pool({ connectionString: url, max: 1 }); await pool.query("drop schema if exists public cascade; create schema public; drop schema if exists drizzle cascade"); await pool.query("create extension if not exists btree_gist; create extension if not exists pgcrypto"); await migrate(drizzle(pool), { migrationsFolder: "./drizzle" }); await pool.end();
}
