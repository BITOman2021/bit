import { readFileSync } from "node:fs";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { migrate, open } from "./db";
await open({ extensions: { btree_gist, pgcrypto } }); await migrate(["0000_init", "0001_constraints"].map((f) => readFileSync(`drizzle/${f}.sql`, "utf8")));
