// node cover.js WORKDIR -> ../gsw-1-or-2-cover-{ar,en}.png (WORKDIR needs font/node_modules). Text stays inside the centre 3:4 area (y 240-1680) that profile grids show.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const W=path.resolve(process.argv[2]),b=f=>fs.readFileSync(f).toString('base64'),f=(r,u)=>`@font-face{font-family:Tj;font-weight:700;src:url(data:font/woff2;base64,${b(path.join(W,`font/node_modules/@fontsource/tajawal/files/tajawal-${r}-700-normal.woff2`))});unicode-range:${u}}`;
const bg=b(path.join(__dirname,'../assets/cover-frame.png'));
const L={ar:['rtl','1 أم 2؟','أي حمّام سيحتاج إلى<br>إصلاح بعد سنة؟','شركة الجناح الثلجي العالمية',76],en:['ltr','1 or 2?','Which bathroom will<br>need repairs in a year?','Global Snow Wing',72]};
(async()=>{const br=await chromium.launch(),p=await br.newPage({viewport:{width:1080,height:1920}});
for(const k in L){const [d,q,t,c,z]=L[k];
await p.setContent(`<style>${f('arabic','U+0600-06FF,U+FE70-FEFF')+f('latin','U+0000-00FF,U+2000-206F')}*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;overflow:hidden;background:#0b1d3a;font-family:Tj;font-weight:700;text-align:center;color:#fff}div{position:absolute;left:0;right:0}</style>
<div style="top:230px;height:1920px;background:url(data:image/png;base64,${bg})"></div>
<div style="top:0;height:1000px;background:linear-gradient(#0b1d3a 0 66%,#0b1d3a00)"></div>
<div dir=${d} style="top:292px;font-size:200px;line-height:1.1;color:#f3cf74">${q}</div>
<div dir=${d} style="top:520px;font-size:${z}px;line-height:1.35">${t}</div>
<div dir=${d} style="top:1530px"><span style="display:inline-block;background:#0b1d3a;border:4px solid #d9a93c;border-radius:40px;padding:22px 56px 14px;font-size:54px;line-height:1.3">${c}</span></div>`);
await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);await p.screenshot({path:path.join(__dirname,`../gsw-1-or-2-cover-${k}.png`)});}
await br.close();})();
