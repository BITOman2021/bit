#!/usr/bin/env node
// Export a GSW HTML document to an A4 PDF with the brand fonts embedded. Usage is in SKILL.md.
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { createRequire } = require('module');

const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error('usage: pdf.cjs in.html out.pdf'); process.exit(1); }
const here = createRequire(path.join(process.cwd(), 'x.js'));
const load = (n) => { try { return here(n); } catch { return require(n); } };

const LATIN = 'U+0000-00FF,U+2000-206F,U+20AC,U+2122,U+2212';
const ARABIC = 'U+0600-06FF,U+0750-077F,U+200C-200E,U+FB50-FDFF,U+FE70-FEFF';
const FONTS = [
  ['Playfair Display', 'playfair-display', 'latin', [600, 700]],
  ['Inter', 'inter', 'latin', [400, 600]],
  ['Tajawal', 'tajawal', 'arabic', [400, 700, 800]],
  ['Amiri', 'amiri', 'arabic', [700]],
  ['Amiri', 'amiri', 'latin', [700]],
];

(async () => {
  const css = FONTS.flatMap(([family, pkg, subset, weights]) => weights.map((w) => {
    const file = here.resolve(`@fontsource/${pkg}/files/${pkg}-${subset}-${w}-normal.woff2`);
    return `@font-face{font-family:"${family}";font-weight:${w};unicode-range:${subset === 'arabic' ? ARABIC : LATIN};src:url(data:font/woff2;base64,${fs.readFileSync(file).toString('base64')})}`;
  })).join('');
  const browser = await load('playwright').chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(path.resolve(src)).href, { waitUntil: 'load' });
    await page.addStyleTag({ content: css });
    const problems = await page.evaluate(async () => {
      await document.fonts.ready;
      const found = [...document.images].filter((i) => !i.naturalWidth).map((i) => `image not loaded: ${i.getAttribute('src')}`);
      document.querySelectorAll('.page').forEach((p, i) => {
        const bar = p.querySelector('.bar, .foot'), box = p.getBoundingClientRect();
        const limit = bar ? bar.getBoundingClientRect().top : box.bottom;
        const low = [...p.children].filter((c) => c !== bar && !c.matches('.wing')).some((c) => c.getBoundingClientRect().bottom > limit + 1);
        if (low || p.scrollWidth > p.clientWidth + 1) found.push(`page ${i + 1} overflows`);
      });
      return found;
    });
    await page.pdf({ path: out, preferCSSPageSize: true, printBackground: true });
    problems.forEach((p) => console.warn('WARNING', p));
    console.log('ok', out);
    if (problems.length) process.exitCode = 2;
  } finally { await browser.close(); }
})().catch((e) => { console.error(e.message); process.exit(1); });
