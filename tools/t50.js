// 學校單字：遊玩時間記錄、備份碼包含學校紀錄、還原寫回、家長區兩欄
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1000,height:900}});const errs=[];
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.route(/quizlet|flickr|fonts/,r=>r.abort());
await p.clock.install({time:new Date('2026-12-09T20:00:00+08:00')});
await p.goto('file://'+path.resolve(__dirname,'../school/index.html'));
for(let i=0;i<5;i++){await p.clock.fastForward(60000);await p.mouse.click(5,5);}
await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
const sc=await p.evaluate(()=>JSON.parse(localStorage.getItem('lemon-school-v1')));console.log('school play',JSON.stringify(sc.play));
await p.goto('file://'+path.resolve(__dirname,'../index.html')+'#test');await p.click('[data-act="introdone"]').catch(()=>{});
for(let i=0;i<3;i++){await p.clock.fastForward(60000);await p.mouse.click(5,5);}
await p.click('[data-act="parent"]');await p.waitForTimeout(600);
console.log((await p.locator('section.panel').first().textContent()).replace(/\s+/g,' ').slice(0,160));
await p.locator('section.panel').first().screenshot({path:'/tmp/play2.png'});
const code=await p.inputValue('#exportbox');console.log('code',code.slice(0,4),code.length);
// 清掉學校紀錄後用備份碼還原
await p.evaluate(()=>localStorage.removeItem('lemon-school-v1'));
await p.fill('#importbox',code);await p.click('[data-act="import"]');await p.waitForTimeout(800);
console.log('restored school',await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('lemon-school-v1')||'null');return s?JSON.stringify(s.play):'none'}),'| _school in state?',await p.evaluate(()=>!!__LI.st()._school));
console.log('errors',errs);await b.close();})();
