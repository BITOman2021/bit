const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const v=process.argv[2],fps=30;const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('http://127.0.0.1:8766/sk.html?v='+v);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
const dur=await p.evaluate(()=>window.DUR);
if(process.argv[3]==='prev'){const pdir=__dirname+'/preview';fs.mkdirSync(pdir,{recursive:true});for(const t of process.argv[4].split(',').map(Number)){await p.evaluate(t=>window.render(t),t);await p.screenshot({path:`${pdir}/sk_${v}_${t}.png`})}await b.close();return}
const dir=__dirname+'/frames_'+v;fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir);const n=Math.round(dur*fps);
for(let i=0;i<n;i++){await p.evaluate(t=>window.render(t),i/fps);await p.screenshot({path:`${dir}/${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:92});}
await b.close();console.log('done',v,n)})();
