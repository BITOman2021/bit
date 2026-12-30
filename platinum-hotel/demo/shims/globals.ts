import { Buffer } from "buffer";
/** Links the system writes point back into this page. No credentials exist here, so outside services report "not connected". */
const process = { env: { APP_URL: `${location.href.split("#")[0]}#` } as Record<string, string | undefined>, cwd: () => "", versions: {}, nextTick: (f: () => void) => queueMicrotask(f), browser: true };
(globalThis as Record<string, unknown>).Buffer = Buffer; export { Buffer, process };
