/** Builds dist/platinum-hotel-preview.html: one file, no server, no network. Run: npm run build:preview The same file can be put on any web host as index.html. */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync, globSync } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import tailwind from "@tailwindcss/postcss";
import { build, type Plugin } from "esbuild";
import postcss from "postcss";
const R = path.resolve(import.meta.dirname, ".."), at = (...p: string[]) => path.join(R, ...p), b64 = (p: string) => readFileSync(p).toString("base64"), sh = (n: string) => at("demo/shims", n);
const NODE: Record<string, string> = { "node:crypto": "crypto.ts", "node:fs": "fs.ts", "node:fs/promises": "fs.ts", "node:path": "path.ts", "node:child_process": "fs.ts", "node:stream/promises": "fs.ts", "node:util": "fs.ts", "next/link": "link.tsx", "next/navigation": "navigation.ts", "next/headers": "server.ts", "next/cache": "server.ts", "next/server": "server.ts", "@node-rs/argon2": "argon2.ts", "playwright-core": "chromium.ts", nodemailer: "mail.ts" };
/* every page.tsx becomes a route; fixed words win over [names], which win over [...rest] */
const pages = globSync("src/app/**/page.tsx", { cwd: R }).map((f) => ({ f, at: path.dirname(f).split("/").slice(2).filter((x) => !x.startsWith("(")) })), rank = (x: string) => (x.startsWith("[...") ? 2 : x.startsWith("[") ? 1 : 0);
pages.sort((a, b) => { for (let i = 0; i < Math.max(a.at.length, b.at.length); i++) { const d = rank(a.at[i] ?? "") - rank(b.at[i] ?? ""); if (d) return d; } return a.at.length - b.at.length; });
const routes = () => { const imp: string[] = [], id = (f: string) => { let i = imp.indexOf(f); if (i < 0) i = imp.push(f) - 1; return `m${i}`; }; const rows = pages.map(({ f, at: a }) => { const l = f.includes("[locale]") ? ["src/app/[locale]/layout.tsx"] : ["src/app/admin/layout.tsx", ...(f.includes("(app)") ? ["src/app/admin/(app)/layout.tsx"] : [])], n = f.includes("[locale]") ? "src/app/[locale]/not-found.tsx" : f.includes("(app)") ? "src/app/admin/(app)/not-found.tsx" : ""; return `{at:${JSON.stringify(a)},page:${id(f)},layouts:[${l.map(id)}]${n ? `,missing:${id(n)}` : ""}}`; }); return `${imp.map((f, i) => `import * as m${i} from ${JSON.stringify(at(f))};`).join("\n")}\nexport const ROUTES=[${rows.join(",\n")}];`; };
const swap = (t: string, a: string, b: string, f: string) => { if (!t.includes(a)) throw new Error(`${f}: expected text not found: ${a}`); return t.replace(a, b); };
const bridge: Plugin = { name: "preview", setup(b) {
  b.onResolve({ filter: /^virtual:routes$/ }, () => ({ path: "routes", namespace: "v" })); b.onLoad({ filter: /.*/, namespace: "v" }, () => ({ contents: routes(), loader: "ts", resolveDir: R }));
  b.onResolve({ filter: /^@real\/jsx-runtime$/ }, () => ({ path: at("node_modules/react/jsx-runtime.js") }));
  b.onResolve({ filter: /^react\/jsx-runtime$/ }, (a) => (a.importer.includes("node_modules") ? undefined : { path: sh("jsx.ts") }));
  b.onResolve({ filter: /^@\/db\/client$/ }, () => ({ path: at("demo/db.ts") })); b.onResolve({ filter: /\/db\/client$/ }, () => ({ path: at("demo/db.ts") }));
  b.onResolve({ filter: /services\/backup$|^\.\/backup$/ }, (a) => (a.importer.includes("node_modules") ? undefined : { path: sh("backup.ts") }));
  b.onResolve({ filter: /.*/ }, (a) => (NODE[a.path] && !a.importer.includes("node_modules") ? { path: sh(NODE[a.path]) } : undefined));
  b.onResolve({ filter: /^(node:)?(fs|fs\/promises|path|module|url|crypto|util|os|stream|net|tls|dns|events|child_process|ws)$/ }, (a) => (a.importer.includes("@electric-sql") ? { path: a.path, external: true } : undefined));
  b.onLoad({ filter: /src\/.*\.css$/ }, () => ({ contents: "", loader: "js" }));
  b.onLoad({ filter: /src\/.*\.tsx?$/ }, (a) => {
    if (a.path.includes("node_modules")) return; let t = readFileSync(a.path, "utf8"); const f = path.relative(R, a.path), loader = f.endsWith("x") ? "tsx" as const : "ts" as const;
    if (/^"use client"/.test(t)) { const n = [...t.matchAll(/export (?:default )?(?:function|const) ([A-Z]\w*)/g)].map((m) => m[1]); t += `\n;for (const c of [${n}] as any[]) c.$client = 1;`; }
    if (/^"use server"/.test(t)) { const n = [...t.matchAll(/export async function (\w+)/g)].map((m) => m[1]); t += `\nimport { action as $a } from "${sh("runtime.ts")}";\n${n.map((x) => `// @ts-ignore\n${x} = $a(${x});`).join("\n")}`; }
    if (f === "src/components/form.tsx") t = `import { ask as $ask } from "${sh("runtime.ts")}";\n${swap(t.replace('"use client";', ""), "if (ask && !confirm(ask)) e.preventDefault();", "$ask(e, ask);", f)}`;
    // one visitor owns this copy, so per-address limits have nobody to protect against; the repeat-submit guard stays
    if (f === "src/server/services/auth.ts") t += `\n;const $allow = allow;\n// @ts-ignore\nallow = (t, k, m, w) => (/^(form|webkey):/.test(k) ? $allow(t, k, m, w) : Promise.resolve(true));`;
    // the wording was drafted for her and is not approved yet; take this line out once it is
    if (f === "src/components/site.tsx") t = swap(t, "{t(c.welcomeTitleAr, c.welcomeTitleEn)}</span>", `{t(c.welcomeTitleAr, c.welcomeTitleEn)}</span><span className="mt-3 block text-sm text-gilt" data-testid="draft">{t("نص مقترح بانتظار اعتماد الأستاذة سارة", "Proposed wording, awaiting her approval")}</span>`, f);
    if (f === "src/components/siteclient.tsx") t += `\n;// @ts-ignore\nPwa = Object.assign(() => null, { $client: 1 });`; // no service worker in a preview
    return { contents: t, loader };
  });
} };
const js = await build({ entryPoints: [at("demo/main.tsx")], bundle: true, write: false, format: "iife", platform: "browser", target: ["es2022", "safari16.4"], minify: true, jsx: "automatic", alias: { "@": at("src") }, inject: [sh("globals.ts")], plugins: [bridge], define: { "process.env.NODE_ENV": '"production"', "import.meta.url": '"https://preview.invalid/x.js"', global: "globalThis" }, legalComments: "none", logLevel: "warning", metafile: true });
/* pictures and letters */
const F = "node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic", V = "node_modules/@fontsource-variable/readex-pro/files/readex-pro", assets: Record<string, string> = {};
for (const f of ["funun.png", "funun-mark.png"]) assets[`/brand/${f}`] = `data:image/${f.split(".")[1]};base64,${b64(at("public/brand", f))}`;
const AR = "U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+FB50-FDFF,U+FE70-FEFC", LA = "U+0000-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-200B,U+2010-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+FEFF,U+FFFD", faces: [string, string, string, string][] = [];
for (const w of ["400", "500", "600"]) for (const [s, r] of [["arabic", AR], ["latin", LA]]) faces.push(["IBM Plex Sans Arabic", w, `${F}-${s}-${w}-normal.woff2`, r]); for (const [s, r] of [["arabic", AR], ["latin", LA]]) faces.push(["Readex Pro Variable", "160 700", `${V}-${s}-wght-normal.woff2`, r]);
for (const [, , f] of faces) assets[f.replace("node_modules", "")] = `data:font/woff2;base64,${b64(at(f))}`;
let css = (await postcss([tailwind({ base: R, optimize: true })]).process(readFileSync(at("src/app/globals.css"), "utf8") + '\n@source "../../demo";', { from: at("src/app/globals.css") })).css;
css = css.replace(/@font-face\s*\{[^}]*\}/g, "");
css += `.preview-ask,.preview-paper{color:var(--color-ink);background:#fff;border:0}.preview-ask{margin:auto;max-width:min(420px,92vw);padding:24px;border-radius:12px}.preview-ask div{display:flex;gap:12px;margin-top:20px}.preview-ask::backdrop{background:#1b171480}.preview-paper{width:100%;height:100%;max-width:100%;max-height:100%;margin:0;padding:0;overflow:hidden}.preview-paper header{display:flex;align-items:center;justify-content:space-between;gap:8px;height:56px;padding:0 12px;border-bottom:1px solid var(--color-plat-200)}.preview-paper header span{display:flex;gap:8px}.preview-paper>div{height:calc(100% - 56px);overflow:auto;-webkit-overflow-scrolling:touch}.preview-paper b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px}.preview-paper header span{flex-shrink:0}.preview-paper iframe{border:0;display:block}html[data-busy]::before{content:"";position:fixed;z-index:99;inset:0 0 auto;height:3px;background:var(--color-gold);animation:busy 1.2s ease-in-out infinite}@keyframes busy{0%{transform:scaleX(0)}100%{transform:scaleX(1)}}`;
const P = "node_modules/@electric-sql/pglite/dist", pack = (b: Uint8Array | string) => gzipSync(b, { level: 9 }).toString("base64"), bin: Record<string, string> = Object.fromEntries(["pglite.wasm", "initdb.wasm", "pglite.data", "btree_gist.tar.gz"].map((f) => [f, pack(readFileSync(at(P, f)))]));
mkdirSync(at("dist"), { recursive: true }); execFileSync("npx", ["tsx", at("demo/image.ts"), at("dist/image.tar")], { cwd: R, stdio: "inherit", env: { ...process.env, DATABASE_URL: "postgres://none@localhost/none" } }); bin["image.tar"] = pack(readFileSync(at("dist/image.tar")));
/* optional hotel photographs: demo/photos/<number>.webp, kept out of the repository until their rights are confirmed */
const photos = Object.fromEntries((process.env.NO_PHOTOS ? [] : globSync("demo/photos/*.webp", { cwd: R })).map((f) => [path.basename(f, ".webp"), b64(at(f))]));
/* each build keeps its own data, so a newer file never opens what an older one saved */
const id = createHash("sha256").update(js.outputFiles[0].text).update(JSON.stringify([photos, bin["image.tar"].length])).digest("hex").slice(0, 10);
const head = `globalThis.__build="${id}";globalThis.__photos=${JSON.stringify(photos)};const __A=${JSON.stringify(assets)};globalThis.__A=__A;`, code = pack(head + js.outputFiles[0].text);
const T = { db: "تشغيل قاعدة البيانات", sample: "تجهيز الغرف والحجوزات التجريبية", failed: "تعذّر التشغيل هنا. على أندرويد أو الكمبيوتر افتح الملف في متصفح Chrome محدّث. على آيفون اطلب رابط المعاينة ممن أرسل الملف.", web: "تعذّر التشغيل هنا. حدّث نظام الهاتف أو المتصفح ثم افتح الرابط من جديد في Safari أو Chrome.", load: "جارٍ التحميل. قد يستغرق الفتح الأول دقيقة على شبكة بطيئة" };
const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#0b0908"><title>فندق بلاتينيوم، نسخة تجريبية</title><link rel="icon" href="data:image/png;base64,${b64(at("public/icons/icon-48.png"))}"><style>${css.replace(/<\/style/gi, "<\\/style")}
#splash{position:fixed;inset:0;z-index:100;display:grid;place-content:center;justify-items:center;gap:18px;padding:32px;background:#0b0908;color:#fff;text-align:center;font:16px/1.7 system-ui,sans-serif}#splash img{width:200px;border-radius:4px}#splash b{font-size:30px;font-weight:500;color:#e6bd6e}#splash small{color:#bab6b0;max-width:34ch}</style></head><body><div id="splash"><img alt="فنون، الشركة المشغّلة" src="${assets["/brand/funun.png"]}"><b dir="ltr">Platinum Hotel</b><p id="step">على أندرويد أو الكمبيوتر: افتح هذا الملف في متصفح Chrome. على آيفون: اطلب رابط المعاينة ممن أرسل الملف.</p><small id="hint">تبقى هذه الرسالة عندما يُعرض الملف داخل عارض لا يشغّل التطبيقات، مثل عارض ملفات آيفون.</small></div><div id="app"></div>
<script>if(location.protocol!=="file:"){document.getElementById("step").textContent=${JSON.stringify(T.load)}+"…";document.getElementById("hint").textContent="";}</script>
${Object.entries(bin).map(([k, v]) => `<script type="text/plain" id="${k}">${v}</script>`).join("\n")}
<script type="text/plain" id="code">${code}</script>
<script>(()=>{const T=${JSON.stringify(T)},$=(i)=>document.getElementById(i);window.__step=(k)=>{if(k==="failed"&&location.protocol!=="file:")k="web";if($("step"))$("step").textContent=T[k]+(k==="failed"||k==="web"?"":"…")};$("hint").textContent="الفتح الأول يستغرق وقتاً أطول، ثم تُحفظ البيانات على هذا الجهاز.";
window.__bin=async(id)=>{const e=$(id),s=atob(e.textContent.trim()),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);e.remove();return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())};
if(!window.DecompressionStream||!window.WebAssembly){__step("failed");return}__step("db");setTimeout(async()=>{try{const t=new TextDecoder().decode(await __bin("code")),x=document.createElement("script");x.textContent=t;document.head.append(x)}catch(e){console.error(e);__step("failed")}},50)})()</script></body></html>`;
/* letters are attached at run time so they are stored once */
const out = html.replace("x.textContent=t;", `x.textContent=t+${JSON.stringify(`;(()=>{const s=document.createElement("style");s.textContent=${JSON.stringify(faces.map(([n, w, f, r]) => [n, w, f.replace("node_modules", ""), r]))}.map(([n,w,f,r])=>'@font-face{font-family:"'+n+'";font-weight:'+w+';font-display:swap;src:url('+__A[f]+') format("woff2");unicode-range:'+r+'}').join("");document.head.append(s)})()`)};`);
const file = process.argv[2] ?? at("dist/platinum-hotel-preview.html"); writeFileSync(file, out); console.log(`${path.relative(R, file)} build ${id} ${(out.length / 1048576).toFixed(1)} MB; script ${(js.outputFiles[0].text.length / 1048576).toFixed(1)} MB before packing; ${pages.length} pages`);
