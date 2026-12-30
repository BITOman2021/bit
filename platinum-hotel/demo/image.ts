/** Makes the empty hotel database (schema, roles, message templates) that the preview starts from, so the phone does not have to. */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { seedReference } from "../src/server/services/reference";
import { client, db, migrate, open } from "./db";
const R = path.resolve(import.meta.dirname, ".."); await open({ extensions: { btree_gist } }); 
// pgcrypto is used for one sha256 only, which PostgreSQL also has built in; leaving it out saves the phone 1.5 MB
const sha = "digest(concat_ws(", files = ["0000_init", "0001_constraints"].map((f) => readFileSync(path.join(R, "drizzle", `${f}.sql`), "utf8")); if (!files[1].includes(sha)) throw new Error("ledger hash changed; update demo/image.ts");
files[1] = files[1].replace("CREATE EXTENSION IF NOT EXISTS pgcrypto;", "").replace(/digest\((concat_ws\(.*\)), 'sha256'\)/, "sha256(convert_to($1, 'UTF8'))"); await migrate(files); await seedReference(db as never); await client.exec("checkpoint");
writeFileSync(process.argv[2], new Uint8Array(await (await client.dumpDataDir("none")).arrayBuffer())); await client.close(); process.exit(0);
