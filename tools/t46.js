// 備份：壓縮備份碼、截斷偵測、檔案還原、能量調整
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1000,height:900},acceptDownloads:true});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const URL='file://'+path.resolve(__dirname,'../index.html')+'#test';
await p.goto(URL);await p.click('[data-act="introdone"]');await p.click('[data-act="parent"]');await p.waitForTimeout(500);
const code=await p.inputValue('#exportbox');console.log('code prefix',code.slice(0,6),'len',code.length,'|',await p.textContent('#exportlen'));
await p.fill('#importbox',code.slice(0,code.length-30));await p.click('[data-act="import"]');await p.waitForTimeout(400);console.log('truncated LI2:',await p.textContent('#importmsg'));
await p.fill('#importbox','{"v":1,"tasks":{"t1":{"done":true}},"log":[');await p.click('[data-act="import"]');await p.waitForTimeout(300);console.log('truncated json:',await p.textContent('#importmsg'));
await p.setInputFiles('#importfile',process.argv[2]);await p.waitForTimeout(900);
const st=await p.evaluate(()=>{const s=__LI.st();return {done:Object.keys(s.tasks).filter(k=>s.tasks[k].done).length,energy:s.energy,outfit:s.ward.outfit,words:Object.keys(s.spell.words).length}});console.log('restored from file',JSON.stringify(st));
await p.fill('#energyin','188');await p.click('[data-act="setenergy"]');console.log(await p.textContent('#energymsg'),await p.evaluate(()=>__LI.st().energy));
await p.waitForTimeout(400);const code2=await p.inputValue('#exportbox');
await p.fill('#importbox',code2);await p.click('[data-act="import"]');await p.waitForTimeout(800);console.log('roundtrip LI2:',await p.textContent('#importmsg').catch(()=>'(rerendered)'),await p.evaluate(()=>Object.keys(__LI.st().tasks).length));
const [dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act="bkfile"]')]);console.log('download',dl.suggestedFilename());
await p.screenshot({path:'/tmp/bk.png',fullPage:false});
console.log('errors',errs);await b.close();})();
