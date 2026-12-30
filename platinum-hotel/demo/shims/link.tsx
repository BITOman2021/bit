import type { AnchorHTMLAttributes } from "react";
/** Clicks on in-app addresses are handled once, on the document (see main.tsx). */
export default function Link({ prefetch: _p, scroll: _s, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { prefetch?: boolean; scroll?: boolean }) { return <a {...p} />; }
