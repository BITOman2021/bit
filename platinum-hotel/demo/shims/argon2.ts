import { createHash } from "./crypto";
/** Sample accounts only. The real system stores passwords with Argon2id on the server. */
export const hash = async (p: string) => `preview$${createHash("sha256").update(p).digest("hex")}`, verify = async (h: string, p: string) => h === (await hash(p));
