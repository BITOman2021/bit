import * as R from "@real/jsx-runtime";
import { ASSETS } from "./runtime";
import { fileUrl } from "./files";
/** Pictures live inside the page, so their addresses are swapped as elements are made. */
const fix = (t: unknown, p: Record<string, unknown>) => (t === "img" && typeof p.src === "string" && p.src.startsWith("/") ? { ...p, src: ASSETS[p.src] ?? fileUrl(p.src) } : p);
export const Fragment = R.Fragment, jsx = (t: never, p: never, k?: never) => R.jsx(t, fix(t, p) as never, k), jsxs = (t: never, p: never, k?: never) => R.jsxs(t, fix(t, p) as never, k);
