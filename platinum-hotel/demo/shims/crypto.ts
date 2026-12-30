import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { Buffer } from "buffer";
type In = string | Uint8Array; const b = (x: In) => (typeof x === "string" ? new TextEncoder().encode(x) : x);
const H = (run: (d: Uint8Array) => Uint8Array) => { const parts: Uint8Array[] = []; const h = { update(x: In) { parts.push(b(x)); return h; }, digest(e?: "hex" | "base64" | "base64url") { const r = Buffer.from(run(Buffer.concat(parts))); return e === "base64url" ? r.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : e ? r.toString(e) : r; } }; return h; };
export const createHash = (_a: string) => H(sha256), createHmac = (_a: string, k: In) => H((d) => hmac(sha256, b(k), d));
export const randomBytes = (n: number) => { const r = crypto.getRandomValues(new Uint8Array(n)); return { toString: (e: string) => (e === "base64url" ? btoa(String.fromCharCode(...r)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : Buffer.from(r).toString(e as "hex")) }; };
export const randomUUID = () => crypto.randomUUID(), timingSafeEqual = (x: Uint8Array, y: Uint8Array) => x.length === y.length && x.every((v, i) => v === y[i]);
