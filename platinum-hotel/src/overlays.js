// node overlays.js WORKDIR  -> transparent PNG overlays (Arabic shaped by Chromium)
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const W=path.resolve(process.argv[2]),b=f=>fs.readFileSync(path.join(W,f)).toString('base64');
const F=(n,f,w)=>`@font-face{font-family:${n};font-weight:${w};src:url(data:font/woff2;base64,${b('font/node_modules/@fontsource/'+f)})}`;
const logo=`data:image/png;base64,${b('logo.png')}`,night=`data:image/jpeg;base64,${b('night.jpg')}`;
// ===== editable contact data =====
const IG='platinumhotelmuscat', EMAIL='Reservations@ftt-oman.com', PHONE='+968 7245 0894', PRICE='16';
const css=F('Am','amiri/files/amiri-arabic-400-normal.woff2',400)+F('Am','amiri/files/amiri-arabic-700-normal.woff2',700)
+F('Ta','tajawal/files/tajawal-arabic-400-normal.woff2',400)+F('Ta','tajawal/files/tajawal-arabic-500-normal.woff2',500)
+F('Ci','cinzel/files/cinzel-latin-400-normal.woff2',400)+F('Tl','tajawal/files/tajawal-latin-400-normal.woff2',400)
+`*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;position:relative;overflow:hidden;text-align:center;color:#f7efdc;font-family:Am}
.g{background:linear-gradient(100deg,#b98a2e,#f6dd92 45%,#c99a3c 75%,#f0d078);-webkit-background-clip:text;color:transparent}
.abs{position:absolute;left:0;right:0}`;
const cap=(t)=>`<div class=abs style="top:1440px;padding:0 90px;font:700 62px/1.75 Am;text-shadow:0 2px 14px #000c,0 0 40px #0009">${t}</div>`;
const arch='M60 1330 V560 C60 520 95 505 95 470 C95 435 140 425 150 385 C160 345 205 345 222 305 C240 268 285 272 310 235 C335 200 372 200 400 150 C428 200 465 200 490 235 C515 272 560 268 578 305 C595 345 640 345 650 385 C660 425 705 435 705 470 C705 505 740 520 740 560 V1330 Z';
const ic={mall:'<path d="M14 28h52l5 46H9z"/><path d="M28 36V20a12 12 0 0 1 24 0v16"/>',emb:'<path d="M8 30 40 10l32 20zM14 38v28M28 38v28M40 38v28M52 38v28M66 38v28M8 72h64"/>',hos:'<path d="M12 74V24h56v50zM6 74h68M40 32v22M29 43h22M33 74V62h14v12"/>'};
const card=(y,i,a,e)=>`<div style="position:absolute;top:${y}px;left:120px;width:840px;height:200px;border:1.5px solid #d9b25a99;border-radius:26px;background:#0b0a08c4;display:flex;align-items:center;gap:44px;padding:0 48px">
<svg width=100 height=100 viewBox="0 0 80 80" fill=none stroke=#ecc873 stroke-width=2.6 stroke-linejoin=round stroke-linecap=round>${ic[i]}</svg><div style="text-align:right"><div style="font:700 54px/1.5 Am">${a}</div><div style="font:400 25px Ci;letter-spacing:2px;color:#dcc692;direction:ltr;text-align:right">${e}</div></div></div>`;
const L=(w,y)=>`<img src="${logo}" style="position:absolute;top:${y}px;left:${(1080-w)/2}px;width:${w}px">`;
const line=y=>`<div style="position:absolute;top:${y}px;left:390px;width:300px;height:2px;background:linear-gradient(90deg,#0000,#e6c069,#0000)"></div>`;
const S={
 frame:`<div class=abs style="top:0;height:420px;background:linear-gradient(#000 0 150px,#000b 230px,#0000)"></div><div class=abs style="top:1180px;height:740px;background:linear-gradient(#0000,#000a 260px,#000d 420px,#000 585px)"></div>`+L(250,52),
 night:`<div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 42%,#2a1f10,#050403 70%)"></div>
 <svg width=1080 height=1920 style="position:absolute;inset:0"><defs><clipPath id=c><path d="${arch}"/></clipPath><linearGradient id=g x1=0 x2=1 y2=1><stop stop-color=#8f6a22 /><stop offset=.45 stop-color=#f8e09a /><stop offset=1 stop-color=#a97c2b /></linearGradient></defs>
 <g transform="translate(140 60)"><g clip-path="url(#c)"><image href="${night}" x=10 y=110 width=780 height=1390 preserveAspectRatio="xMidYMid slice"/></g><path d="${arch}" fill=none stroke=url(#g) stroke-width=7 /><path d="${arch}" fill=none stroke=url(#g) stroke-width=2 opacity=.6 transform="translate(-20 -28) scale(1.05 1.03)"/></g></svg>`,
 locbg:`<div style="position:absolute;inset:0;transform:scale(1.12);background:url(${night}) center/cover;filter:blur(26px) brightness(.38) saturate(1.1)"></div><div style="position:absolute;inset:0;background:#07050480"></div>`+L(250,52),
 lochead:`<div class="abs g" style="top:330px;font:700 84px/1.6 Am">في قلب الخوير</div>${line(485)}<div class=abs style="top:510px;font:400 44px/1.6 Am;color:#eadcb8">كل ما تحتاجونه... قريب منكم</div>`,
 loc1:card(660,'mall','الأفنيوز مول','The Avenues Mall'),loc2:card(890,'emb','السفارات والوزارات','Embassies & Ministries'),loc3:card(1120,'hos','المستشفى السلطاني','Royal Hospital'),
 endlogo:L(800,440),
 endtag:line(810)+`<div class="abs g" style="top:850px;font:700 88px/1.7 Am">إقامتكم... شرفٌ لنا</div>`,
 endcta:`<div class=abs style="top:1060px"><span style="display:inline-block;border:2px solid #e0b95f;border-radius:60px;padding:10px 70px 16px;font:700 50px/1.6 Am;color:#f6dd92">احجزوا إقامتكم الآن</span></div>
 ${PRICE?`<div class=abs style="top:1205px;font:400 40px/1.6 Am;color:#eadcb8">ابتداءً من <span style="font:400 44px Tl;color:#f6dd92">${PRICE}</span> ريالًا عُمانيًا لليلة</div>`:''}
 ${PHONE?`<div class=abs style="top:1300px;direction:ltr;font:400 66px/1.4 Tl;color:#f6dd92;letter-spacing:1px">${PHONE}</div>`:''}
 <div class=abs style="top:${PHONE?1410:1320}px;direction:ltr;font:400 38px/1.75 Tl;color:#f7efdc">@${IG}<br>${EMAIL}</div>`,
};
['في قلب الخوير<br>حيث تنبض مسقط بالحياة','صرحٌ يروي بعمارته أصالة المكان','هنا... تُفتح لكم الأبواب بابتسامة','وتبدأ الحكاية بكلمة<br>أهلًا وسهلًا','بهوٌ تتعانق فيه الزخارف','واستقبالٌ يعتني<br>بأدقّ تفاصيل إقامتكم','على إطلالةٍ مفتوحة<br>على أفق المدينة','مسبحٌ يهدأ عنده الوقت','ويصفو البال مع كل رشفة','غرفٌ أُعدّت لراحتكم','لتستيقظوا على صباحٍ يليق بكم','مع دفء الضيافة العُمانية'].forEach((t,i)=>S['c'+(i+1)]=cap(t));
(async()=>{const br=await chromium.launch(),p=await br.newPage({viewport:{width:1080,height:1920}});
for(const k in S){await p.setContent(`<style>${css}</style><div dir=ltr style="position:absolute;inset:0;overflow:hidden"><div dir=rtl>${S[k]}</div></div>`);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(80);await p.screenshot({path:`${W}/ov/${k}.png`,omitBackground:true});}
await br.close();})();
