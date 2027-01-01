// node overlays.js WORKDIR [en] -> WORKDIR/ov/*.png (WORKDIR needs font/node_modules; subs.json optional: [[start,end,text],...])
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const W=path.resolve(process.argv[2]),b=f=>fs.readFileSync(f).toString('base64');
const EN=process.argv[3]=='en',PHONE=EN?'+968 9508 7873':'95087873',WA=EN?'WhatsApp':'واتساب';
const ff=(r,w)=>`@font-face{font-family:Tj;font-weight:${w};src:url(data:font/woff2;base64,${b(path.join(W,'font/node_modules/@fontsource/tajawal/files/tajawal-'+r+'-'+w+'-normal.woff2'))});unicode-range:${r=='arabic'?'U+0600-06FF,U+FE70-FEFF':'U+0000-00FF,U+2000-206F'}}`;
const css=[['arabic',700],['latin',700]].map(x=>ff(...x)).join('')+`*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;overflow:hidden;font-family:Tj;font-weight:700;text-align:center}.a{position:absolute;left:0;right:0}`;
const num=s=>`<span style="direction:ltr;unicode-bidi:isolate;letter-spacing:4px">${s}</span>`;
const logo=`data:image/png;base64,${b(path.join(__dirname,'../assets/gsw-primary.png'))}`;
const sub=(t,y=1500)=>`<div class=a style="top:${y}px;padding:0 70px"><span style="display:inline-block;background:#0b1d3ae6;color:#fff;border-radius:26px;padding:16px 40px 12px;font-size:56px;line-height:1.55">${t}</span></div>`;
const S={
 quiz:`<div class=a style="top:300px"><span style="display:inline-block;background:#0b1d3a;border:5px solid #d9a93c;color:#fff;border-radius:60px;padding:26px 80px 16px;font-size:130px;line-height:1.2">${EN?'1 or 2?':'1 أم 2؟'}</span></div>`,
 phone:`<div class=a style="top:1290px"><span style="display:inline-block;background:#0b1d3a;border:5px solid #d9a93c;border-radius:50px;padding:26px 60px 18px;color:#fff"><div style="font-size:54px;line-height:1.3;color:#f3cf74">${WA}</div><div style="font-size:${EN?92:112}px;line-height:1.2">${num(PHONE)}</div></span></div>`,
 end:`<div style="position:absolute;inset:0;background:linear-gradient(#cfe4f4,#ffffff 45%,#eef4f9)"></div><img src="${logo}" style="position:absolute;left:170px;top:270px;width:740px">
 <div class=a style="top:780px;color:#0b1d3a;font-size:84px;line-height:1.5">${EN?'Send a photo of your<br>bathroom and your area':'صَوِّرْ حَمَّامَكَ<br>وَاكْتُبْ مِنْطَقَتَكَ'}</div>
 <div style="position:absolute;left:110px;right:110px;top:1085px;background:#0b1d3a;border:5px solid #d9a93c;border-radius:50px;padding:34px 0 22px;color:#fff"><div style="font-size:60px;line-height:1.3;color:#f3cf74">${WA}</div><div style="font-size:${EN?104:136}px;line-height:1.2">${num(PHONE)}</div></div>
 <div class=a style="top:1430px;color:#0b1d3a;font-size:54px;line-height:1.5">${EN?'Global Snow Wing':'شركة الجناح الثلجي العالمية'}</div>`};
const sj=path.join(W,'subs.json');if(fs.existsSync(sj))JSON.parse(fs.readFileSync(sj)).forEach((x,i)=>S['s'+i]=sub(x[2],x[3]));
(async()=>{const br=await chromium.launch(),p=await br.newPage({viewport:{width:1080,height:1920}});
for(const k in S){await p.setContent(`<style>${css}</style><div dir=${EN?'ltr':'rtl'}>${S[k]}</div>`);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(60);await p.screenshot({path:`${W}/ov/${k}.png`,omitBackground:true});}
await br.close();})();
