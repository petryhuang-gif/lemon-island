// 存檔健檢：重開頁面紀錄還在、嵌在 iframe 會警告
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1000,height:900}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const URL='file://'+path.resolve(__dirname,'../index.html');
await p.goto(URL+'#test');await p.click('[data-act="introdone"]');
await p.evaluate(()=>{const s=__LI.st();s.energy=42;s.tasks.t1={done:true};});await p.click('[data-act="shop"]');await p.click('[data-act="home"]');
await p.close();const p2=await ctx.newPage();p2.on('pageerror',e=>errs.push(e.message));await p2.goto(URL+'#test');
const st=await p2.evaluate(()=>({e:__LI.st().energy,t1:!!__LI.st().tasks.t1,at:__LI.st().savedAt}));console.log('after reopen:',JSON.stringify(st));
console.log('footer:',(await p2.textContent('.foot')).replace(/\s+/g,' ').slice(-40));
await p2.click('[data-act="parent"]');console.log('check:',(await p2.textContent('section.panel')).replace(/\s+/g,' ').slice(0,160));
require('fs').writeFileSync('/tmp/fr.html','<iframe src="'+URL+'" width=900 height=800></iframe>');
const p3=await ctx.newPage();await p3.goto('file:///tmp/fr.html');await p3.waitForTimeout(800);const f=p3.frames()[1];
try{await f.click('[data-act="introdone"]',{timeout:2000});}catch(e){}console.log('iframe warn:',!!(await f.$('.note'))&&(await f.textContent('body')).includes('嵌在別的網頁'));
console.log('errors',errs);await b.close();})();
