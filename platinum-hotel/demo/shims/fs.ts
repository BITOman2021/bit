import { Buffer } from "buffer";
import { ASSETS, files, putFile } from "./runtime";
const none = (): never => { throw Object.assign(new Error("not available in the preview"), { code: "ENOENT" }); };
export const mkdir = async () => undefined, readdir = async () => [] as string[], stat = async () => none(), appendFile = async () => none();
export const rm = async (p: string) => { await putFile(p, null); }, writeFile = async (p: string, d: Uint8Array) => { await putFile(p, new Uint8Array(d)); };
export const readFile = async (p: string) => { const f = files.get(p); if (f) return Buffer.from(f); const a = ASSETS[p.replace(/^.*?node_modules\//, "/").replace(/^.*?public\//, "/")]; return a ? Buffer.from(a.slice(a.indexOf(",") + 1), "base64") : none(); };
export const createReadStream = none, execFile = none, pipeline = none, promisify = (f: unknown) => f;
