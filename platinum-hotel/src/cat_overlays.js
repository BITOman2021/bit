// node cat_overlays.js WORKDIR -> transparent PNG overlays for the cat-family ad (WORKDIR needs font/node_modules)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const W=path.resolve(process.argv[2]),A=path.join(__dirname,'../assets'),b=f=>fs.readFileSync(f).toString('base64');
// ===== editable data =====
const IG='platinumhotelmuscat', EMAIL='Reservations@ftt-oman.com', PHONE='+968 7245 0894', PRICE='16';
const F=(n,f,w)=>`@font-face{font-family:${n};font-weight:${w};src:url(data:font/woff2;base64,${b(path.join(W,'font/node_modules/@fontsource',f))})}`;
const logo=`data:image/png;base64,${b(A+'/logo-platinum-funoon.png')}`,fun=`data:image/png;base64,${b(A+'/logo-funoon.png')}`;
const css=F('Am','amiri/files/amiri-arabic-400-normal.woff2',400)+F('Am','amiri/files/amiri-arabic-700-normal.woff2',700)+F('Tl','tajawal/files/tajawal-latin-400-normal.woff2',400)
+`*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;position:relative;overflow:hidden;text-align:center;color:#f7efdc;font-family:Am}
.g{background:linear-gradient(100deg,#c99a3c,#ffe9a8 45%,#dcae4c 75%,#f6dd92);-webkit-background-clip:text;color:transparent}.abs{position:absolute;left:0;right:0}`;
const cap=t=>`<div class=abs style="top:322px"><span style="display:inline-block;background:#120d06d9;border:2px solid #e0b95f;border-radius:70px;padding:8px 58px 18px;font:700 58px/1.6 Am;color:#fff3d2">${t}</span></div>`;
const line=y=>`<div style="position:absolute;top:${y}px;left:390px;width:300px;height:2px;background:linear-gradient(90deg,#0000,#e6c069,#0000)"></div>`;
const S={
 top:`<div class=abs style="top:0;height:430px;background:linear-gradient(#0a0704e6,#0a0704b8 45%,#0000)"></div><img src="${logo}" style="position:absolute;top:92px;left:380px;width:320px">`,
 c1:cap('في قلب الخوير'),c2:cap('راحةٌ تستحقونها'),c3:cap('مسبحٌ بإطلالةٍ على المدينة'),c4:cap('قريبٌ من الأفنيوز مول'),
 c5:cap(`ابتداءً من <span style="font:400 62px Tl;color:#ffdf8a">${PRICE}</span> ريالًا عُمانيًا لليلة`),
 endbg:`<div style="position:absolute;inset:0;background:linear-gradient(#120c06fa 48%,#0a0704ec 70%,#070503fa)"></div>`,
 endlogo:`<img src="${logo}" style="position:absolute;top:300px;left:150px;width:780px">`,
 endtag:line(800)+`<div class="abs g" style="top:825px;font:700 86px/1.7 Am">إقامتكم... شرفٌ لنا</div>`,
 endcta:`<div class=abs style="top:1010px"><span style="display:inline-block;border:2px solid #e0b95f;border-radius:60px;padding:8px 70px 16px;font:700 50px/1.6 Am;color:#f6dd92">احجزوا إقامتكم الآن</span></div>
 <div class=abs style="top:1140px;font:400 42px/1.6 Am;color:#eadcb8">ابتداءً من <span style="font:400 46px Tl;color:#f6dd92">${PRICE}</span> ريالًا عُمانيًا لليلة</div>
 <div class=abs style="top:1220px;direction:ltr;font:400 72px/1.4 Tl;color:#ffe39a;letter-spacing:1px">${PHONE}</div>
 <div class=abs style="top:1335px;direction:ltr;font:400 38px/1.65 Tl;color:#f7efdc">@${IG}<br>${EMAIL}</div>
 ${line(1495)}<div class=abs style="top:1515px;font:400 38px/1.5 Am;color:#eadcb8">المشغّل</div><img src="${fun}" style="position:absolute;top:1585px;left:465px;width:150px">`,
};
(async()=>{const br=await chromium.launch(),p=await br.newPage({viewport:{width:1080,height:1920}});
for(const k in S){await p.setContent(`<style>${css}</style><div dir=ltr style="position:absolute;inset:0;overflow:hidden"><div dir=rtl>${S[k]}</div></div>`);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(80);await p.screenshot({path:`${W}/ov/${k}.png`,omitBackground:true});}
await br.close();})();
