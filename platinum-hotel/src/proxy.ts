import { NextResponse, type NextRequest } from "next/server";
/** Language routing and a per-request script nonce. Access control lives in the pages and actions, not here. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/") { const l = req.cookies.get("lang")?.value ?? (/^\s*ar\b|,\s*ar\b/i.test(req.headers.get("accept-language") ?? "ar") ? "ar" : "en"); return NextResponse.redirect(new URL(`/${l === "en" ? "en" : "ar"}`, req.url)); }
  const nonce = btoa(crypto.randomUUID()), dev = process.env.NODE_ENV === "development";
  const csp = `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self' data:; connect-src 'self'${dev ? " ws:" : ""}; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; worker-src 'self'; manifest-src 'self'`;
  const h = new Headers(req.headers); h.set("x-nonce", nonce); h.set("content-security-policy", csp); h.set("x-path", pathname);
  const res = NextResponse.next({ request: { headers: h } }); res.headers.set("content-security-policy", csp); if (pathname.startsWith("/admin")) { res.headers.set("x-robots-tag", "noindex"); res.headers.set("cache-control", "no-store"); } return res;
}
export const config = { matcher: ["/((?!api|_next/static|_next/image|brand|icons|sw.js|manifest.webmanifest|robots.txt|sitemap.xml|favicon.ico).*)"] };
