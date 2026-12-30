/** Makes the empty hotel database (schema, roles, message templates) that the preview starts from, so the phone does not have to. */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { seedReference } from "../src/server/services/reference";
import { client, db, migrate, open } from "./db";
const R = path.resolve(import.meta.dirname, ".."); await open({ extensions: { btree_gist, pgcrypto } }); await migrate(["0000_init", "0001_constraints"].map((f) => readFileSync(path.join(R, "drizzle", `${f}.sql`), "utf8"))); await seedReference(db as never); await client.exec("checkpoint");
writeFileSync(process.argv[2], new Uint8Array(await (await client.dumpDataDir("none")).arrayBuffer())); await client.close(); process.exit(0);
