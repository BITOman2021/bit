#!/usr/bin/env node
// Sam Kidz title: Cairo 900, yellow with a round navy outline. Usage is in SKILL.md.
const fs = require('fs'), path = require('path');
const { createRequire } = require('module');
const { parseArgs } = require('util');

const { values: o, positionals: [text, out] } = parseArgs({
  allowPositionals: true,
  options: {
    size: { type: 'string', default: '1920x1080' },
    bg: { type: 'string' },
    pos: { type: 'string', default: 'bottom' },
    'font-size': { type: 'string' },
  },
});
const [W, H] = o.size.split('x').map(Number);
if (!text || !out || !W || !H || !['top', 'bottom'].includes(o.pos)) {
  console.error('usage: title.cjs "text" out.png [--size WxH] [--bg image] [--pos top|bottom] [--font-size N]');
  process.exit(1);
}
const here = createRequire(path.join(process.cwd(), 'x.js'));
const load = (n) => { try { return here(n); } catch { return require(n); } };
const b64 = (f) => fs.readFileSync(f).toString('base64');
const face = (s, range) => `@font-face{font-family:Cairo;font-weight:900;unicode-range:${range};src:url(data:font/woff2;base64,${
  b64(here.resolve(`@fontsource/cairo/files/cairo-${s}-900-normal.woff2`))})}`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const mime = { '.png': 'image/png', '.webp': 'image/webp' };
const bg = o.bg ? `<img src="data:${mime[path.extname(o.bg).toLowerCase()] || 'image/jpeg'};base64,${b64(o.bg)}">` : '';

(async () => {
  const browser = await load('playwright').chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H } });
    await page.setContent(`<!doctype html><meta charset="utf-8"><style>
      ${face('arabic', 'U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF')}${face('latin', 'U+0000-00FF,U+2000-206F')}
      body{margin:0}img,svg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
      text{font-family:Cairo;font-weight:900;fill:#FFD600;stroke:#10286E;stroke-linejoin:round;paint-order:stroke}
      </style>${bg}<svg viewBox="0 0 ${W} ${H}"><text x="${W / 2}" text-anchor="middle" direction="${/[\u0600-\u06FF]/.test(text) ? 'rtl' : 'ltr'}">${esc(text)}</text></svg>`);
    await page.evaluate(async ({ W, H, pos, fixed, text }) => {
      await document.fonts.load('900 50px Cairo', text);
      await Promise.all([...document.images].map((i) => i.decode()));
      const t = document.querySelector('text'), pad = H * 0.04;
      let size = fixed || W * 0.14;
      const set = () => { t.style.fontSize = size + 'px'; t.style.strokeWidth = size * 0.2 + 'px'; t.setAttribute('y', 0); };
      set();
      const max = W * 0.92, w = t.getBBox().width + size * 0.2;
      if (!fixed && w > max) { size *= max / w; set(); }
      const b = t.getBBox();
      t.setAttribute('y', pos === 'top' ? pad - b.y : H - pad - (b.y + b.height));
    }, { W, H, pos: o.pos, fixed: Number(o['font-size']) || 0, text });
    await page.screenshot({ path: out, omitBackground: true });
  } finally { await browser.close(); }
  console.log('ok', out);
})().catch((e) => { console.error(e.message); process.exit(1); });
