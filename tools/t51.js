// 學校單字：期末文法特訓（選擇＋寫出來、答錯一次再給機會、能量、統計）
const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:820,height:1100}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(/quizlet|flickr|fonts/,r=>r.abort());
await p.goto('file://'+path.resolve(__dirname,'../school/index.html')+'#test');
await p.click('#mGram');let shot=false;
for(let i=0;i<10;i++){
  const it=await p.evaluate(()=>{const g=__SC.GG();return g.q[g.i]});
  if(it.t==='c'){ if(i===0){const wrong=it.d[2][0];await p.click(`.gopt[data-o="${wrong}"]`);console.log('wrong1 msg:',await p.textContent('#gMsg'));}
    await p.click(`.gopt[data-o="${it.d[1]}"]`);}
  else { await p.fill('#gInp',i%2?it.d[1][0].toUpperCase():'zz');await p.press('#gInp','Enter');if(i%2===0){await p.fill('#gInp','zz');await p.press('#gInp','Enter');} }
  if(!shot&&it.t==='w'){await p.screenshot({path:'/tmp/gw.png'});shot=true}
  if(i===2)await p.screenshot({path:'/tmp/gc.png'});
  await p.click('#gNext');
}
console.log('done:',await p.textContent('#dMsg'));console.log('stats',JSON.stringify(await p.evaluate(()=>__SC.S().gr)));
const types=await p.evaluate(()=>{const n={};for(const k in __SC.GR){n[k]=[__SC.GR[k].c.length,__SC.GR[k].w.length];const all=__SC.GR[k].c;all.forEach(c=>{if(c[2].includes(c[1]))throw 'dup '+c[0]});}return n});console.log('bank',JSON.stringify(types));
await p.click('#again');console.log('again→gram:',await p.isVisible('#gram'));
await p.click('#gram [data-home]');await p.click('#mFinal');await p.waitForTimeout(200);console.log('final still works:',await p.isVisible('#play'));
await p.screenshot({path:'/tmp/ghome.png'});
console.log('errors',errs);await b.close();})();
