// 遊玩時間：連續操作累計、停超過 3 分鐘不算、家長區顯示
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:1000,height:900}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.clock.install({time:new Date('2026-12-06T19:40:00+08:00')});
await p.goto('file://'+path.resolve(__dirname,'../index.html')+'#test');await p.click('[data-act="introdone"]');
for(let i=0;i<10;i++){await p.clock.fastForward(60000);await p.mouse.click(5,5);}   // 10 分鐘連續操作
await p.clock.fastForward(600000);await p.mouse.click(5,5);                           // 停 10 分鐘：不算
for(let i=0;i<2;i++){await p.clock.fastForward(60000);await p.mouse.click(5,5);}    // 再 2 分鐘
console.log('play',JSON.stringify(await p.evaluate(()=>__LI.st().play)));
await p.evaluate(()=>{__LI.st().log=[{id:'t1',at:'2026-12-04T11:00:00Z',tries:1,hints:0}];});await p.click('[data-act="parent"]');console.log((await p.textContent('section.panel')).replace(/\s+/g,' ').slice(0,90));
await p.locator('section.panel').first().screenshot({path:'/tmp/play.png'});console.log('errors',errs);await b.close();})();
