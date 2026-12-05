// 老師進度：本週字優先、再補已過的週；拼字每天 6 個
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext();const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
if(p.clock)await p.clock.install({time:new Date('2026-12-05T19:00:00+08:00')});
await p.goto('file://'+path.resolve(__dirname,'../index.html')+'#test');await p.click('[data-act="introdone"]');
if(process.argv[2]){await p.evaluate(s=>{localStorage.setItem('lemon-island-ch1-v1',s)},fs.readFileSync(process.argv[2],'utf8'));await p.reload();}
await p.click('[data-act="go"]',{timeout:5000});await p.click('[data-act="sp-start"]',{timeout:5000});
const r=await p.evaluate(()=>{const R=w=>window.__wr?__wr(w):'';const s=__LI.sp();const rec=s.items.find(i=>i.k==='rec');const words=s.items.filter(i=>i.k==='word').map(i=>i.a);return {rec:rec?rec.list.map(x=>x[0]):[],words}});
console.log('rec',r.rec.join(' '));console.log('spell('+r.words.length+')',r.words.join(' '));console.log('errors',errs);await b.close();})();
