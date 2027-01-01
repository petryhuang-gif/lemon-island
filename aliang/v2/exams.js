/* 中文期末特訓題庫：國語、生活、數學。V2（play.html?exam=）與 v1（../?exam=）共用。 */
(function(){
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var shuf=function(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.random()*(i+1)|0,t=a[i];a[i]=a[j];a[j]=t}return a};
var pick=function(a){return a[Math.random()*a.length|0]};
var mk=function(q,zh,pic,right,wrongs){var opts=shuf([right].concat(wrongs));return {q:q,zh:zh,pic:pic,opts:opts,a:opts.indexOf(right),say:q}};
/* ===== 國語 1上第一冊（翰林）P.72–75 本冊生字 ===== */
const ZL=['數字','一起走','大風吹','火車過山洞','請問','七彩的滑梯','秋千','回音'];
const ZRAW={0:'一ㄧ 二ㄦˋ 三ㄙㄢ 四ㄙˋ 五ㄨˇ 六ㄌㄧㄡˋ 七ㄑㄧ 八ㄅㄚ 九ㄐㄧㄡˇ 十ㄕˊ',
1:'起ㄑㄧˇ 走ㄗㄡˇ 你ㄋㄧˇ 在ㄗㄞˋ 左ㄗㄨㄛˇ 我ㄨㄛˇ 右ㄧㄡˋ 和ㄏㄢˋ 向ㄒㄧㄤˋ 前ㄑㄧㄢˊ',
2:'大ㄉㄚˋ 風ㄈㄥ 吹ㄔㄨㄟ 們ㄇㄣ˙ 來ㄌㄞˊ 玩ㄨㄢˊ 不ㄅㄨˋ 停ㄊㄧㄥˊ 的ㄉㄜ˙ 跑ㄆㄠˇ',
3:'火ㄏㄨㄛˇ 車ㄔㄜ 山ㄕㄢ 洞ㄉㄨㄥˋ 個ㄍㄜˋ 又ㄧㄡˋ 出ㄔㄨ 小ㄒㄧㄠˇ 堆ㄉㄨㄟ 開ㄎㄞ 心ㄒㄧㄣ',
4:'請ㄑㄧㄥˇ 問ㄨㄣˋ 草ㄘㄠˇ 天ㄊㄧㄢ 有ㄧㄡˇ 多ㄉㄨㄛ 高ㄍㄠ 星ㄒㄧㄥ 少ㄕㄠˇ 太ㄊㄞˋ 了ㄌㄜ˙ 水ㄕㄨㄟˇ 去ㄑㄩˋ',
5:'彩ㄘㄞˇ 上ㄕㄤˋ 好ㄏㄠˇ 想ㄒㄧㄤˇ 爬ㄆㄚˊ 看ㄎㄢˋ 沒ㄇㄟˊ 棉ㄇㄧㄢˊ 花ㄏㄨㄚ 下ㄒㄧㄚˋ 泡ㄆㄠˋ 池ㄔˊ',
6:'秋ㄑㄧㄡ 千ㄑㄧㄢ 子ㄗˇ 空ㄎㄨㄥ 說ㄕㄨㄛ 早ㄗㄠˇ 田ㄊㄧㄢˊ 是ㄕˋ 誰ㄕㄟˊ 陪ㄆㄟˊ 他ㄊㄚ',
7:'回ㄏㄨㄟˊ 音ㄧㄣ 到ㄉㄠˋ 谷ㄍㄨˇ 叫ㄐㄧㄠˋ 人ㄖㄣˊ 嗎ㄇㄚ˙ 也ㄧㄝˇ 笑ㄒㄧㄠˋ 哈ㄏㄚ'};
const ZREAD='過ㄍㄨㄛˋ3 做ㄗㄨㄛˋ3 陽ㄧㄤˊ4 珠ㄓㄨ4 哪ㄋㄚˇ4 滑ㄏㄨㄚˊ5 梯ㄊㄧ5 糖ㄊㄤˊ5 低ㄉㄧ6 找ㄓㄠˇ6';
const ZC=[];for(const l in ZRAW)ZRAW[l].split(' ').forEach(x=>ZC.push({c:x[0],p:x.slice(1),l:+l}));
const ZBY={};ZC.forEach(o=>ZBY[o.c]=o);
const ZW={起:['一起','起來'],走:['走路','走開'],你:['你們','你好'],在:['在家','現在'],左:['左手','左邊'],我:['我們'],右:['右手','右邊'],和:['你和我'],向:['向前','向上'],前:['前面','向前'],
大:['大風','大人'],風:['大風','風車'],吹:['吹風'],們:['我們','你們'],來:['過來','來玩'],玩:['好玩','玩具'],不:['不要','不是'],停:['不停','停下來'],的:['我的','你的'],跑:['跑步'],
火:['火車'],車:['火車','車子'],山:['山洞','爬山'],洞:['山洞'],個:['一個'],又:['又來了'],出:['出去','出來'],小:['小心','大小'],堆:['一堆'],開:['開心','開門'],心:['開心','小心'],
請:['請問'],問:['請問','問問題'],草:['小草','草地'],天:['天空','天上'],有:['沒有'],多:['多少','好多'],高:['好高','高山'],星:['星星'],少:['多少','好少'],太:['太陽'],了:['好了'],水:['水池','水花'],去:['出去','去玩'],
彩:['七彩'],上:['上面','天上'],好:['好玩','你好'],想:['想要','想一想'],爬:['爬山','爬上'],看:['好看','看見'],沒:['沒有'],棉:['棉花'],花:['棉花','花草'],下:['下面','下來'],泡:['泡泡'],池:['水池'],
秋:['秋千','秋天'],千:['秋千'],子:['車子','孩子'],空:['天空'],說:['說話'],早:['早上'],田:['田地'],是:['不是','是誰'],誰:['是誰'],陪:['陪你'],他:['他們'],
回:['回音','回家'],音:['回音','聲音'],到:['到了','聽到'],谷:['山谷'],叫:['大叫'],人:['大人','人們'],嗎:['好嗎'],也:['也是','我也'],笑:['大笑','笑一笑'],哈:['哈哈']};
const ZRAD=[['你們停個他','亻'],['洞沒泡池','氵'],['吹叫嗎哈問和右','口'],['請說誰','言'],['草花','艹'],['在堆','土'],['想心','心'],['早星是','日'],['好','女'],['看','目'],['棉','木'],['秋','禾'],['空','穴'],['陪','阝'],['開','門'],['跑','足'],['起走','走'],['車','車'],['田','田'],['山','山'],['火','火'],['水','水']];
const ZRBY={};ZRAD.forEach(([cs,r])=>[...cs].forEach(c=>ZRBY[c]=r));
const ZSENT=[['大風（ ）來了。','吹'],['我們一起（ ）火車。','玩'],['火車（ ）過山洞。','開'],['天上有好多（ ）星。','星'],['（ ）問你要去哪裡？','請'],['我想（ ）上七彩的滑梯。','爬'],['我想吃棉花（ ）。','糖'],['秋千飛到（ ）空。','天'],['是（ ）在山谷大叫？','誰'],['哈哈，山谷也（ ）了。','笑'],['小朋友在草地上（ ）步。','跑'],['我們手拉手，一起向（ ）走。','前'],['水池裡有好多（ ）泡。','泡'],['你（ ）我一起去玩。','和'],['弟弟（ ）心的跑來跑去。','開']];
const ZPUNC=[['你要去哪裡','？'],['誰在山谷叫我','？'],['你好嗎','？'],['這是誰的車子','？'],['天上有多少星星','？'],['我們一起玩','。'],['大風吹來了','。'],['火車開過山洞','。'],['我想爬上滑梯','。'],['哈哈，山谷也笑了','。']];
const TONE=['','ˊ','ˇ','ˋ','˙'];
const zBase=p=>p.replace(/[ˊˇˋ˙]/g,'');
function zAlt(p){const b=zBase(p),o=TONE.map(t=>t==='˙'?'˙'+b:b+t).concat(TONE.map(t=>t==='˙'?'˙'+b:b+t));return shuf([...new Set(o)].filter(x=>x!==zFmt(p)))}
const zFmt=p=>p.includes('˙')?'˙'+zBase(p):p;
const zUniq=(a,n,r)=>a.filter((x,i)=>x!==r&&a.indexOf(x)===i).slice(0,n);
const zPick=(n,ex)=>shuf(ZC.filter(o=>!ex.includes(o.c))).slice(0,n);
const ZO=(t,z)=>({t,z:z||''});
const zBig=c=>`<div class="emo" style="color:#1d2a5c;font-size:min(20vh,150px);font-family:'BpmfIansui','Kaiti TC','DFKai-SB','標楷體',serif;line-height:1">${esc(c)}</div>`;
function zQ(t){const o=pick(ZC),les='第'+o.l+'課 '+ZL[o.l];const tag=o.l?les:'數字';
 if(t==='py'){const w=zUniq([zAlt(o.p)[0],...zPick(4,[o.c]).map(x=>zFmt(x.p)),...zAlt(o.p)],2,zFmt(o.p));return Object.assign(mk(`「${o.c}」的注音是哪一個？`,'圈出正確的注音',zBig(o.c),ZO(zFmt(o.p)),w.map(x=>ZO(x))),{tag,say:'選出正確的注音'})}
 if(t==='zi'){const same=ZC.filter(x=>x.c!==o.c&&zBase(x.p)===zBase(o.p));const w=shuf(same).concat(zPick(4,[o.c])).filter((x,i,a)=>a.findIndex(y=>y.c===x.c)===i).slice(0,2);
  return Object.assign(mk(`注音「${zFmt(o.p)}」是哪個字？`,'看注音選國字',`<div class="emo" style="color:#1d2a5c;font-size:54px">${esc(zFmt(o.p))}</div>`,ZO(o.c),w.map(x=>ZO(x.c))),{tag,say:`${(ZW[o.c]||[o.c])[0]}的${o.c}`})}
 if(t==='rad'){const c=pick(Object.keys(ZRBY)),r=ZRBY[c],w=shuf([...new Set(ZRAD.map(x=>x[1]))].filter(x=>x!==r)).slice(0,2),ob=ZBY[c];
  return Object.assign(mk(`「${c}」的部首是哪一個？`,'先圈出字的部首',zBig(c),ZO(r),w.map(x=>ZO(x))),{tag:'第'+ob.l+'課 '+ZL[ob.l],say:`${c}的部首是哪一個`})}
 if(t==='ci'){const c=pick(Object.keys(ZW).filter(k=>ZBY[k])),r=pick(ZW[c]),w=shuf(Object.keys(ZW).filter(k=>k!==c)).map(k=>pick(ZW[k])).filter(x=>!x.includes(c)&&x!==r).filter((x,i,a)=>a.indexOf(x)===i).slice(0,2),ob=ZBY[c];
  return Object.assign(mk(`用「${c}」造詞，哪一個對？`,'再造詞',zBig(c),ZO(r),w.map(x=>ZO(x))),{tag:'第'+ob.l+'課 '+ZL[ob.l],say:`用${c}造詞`})}
 if(t==='fill'){const [s,a]=pick(ZSENT),w=zPick(2,[a]).map(x=>x.c);
  return Object.assign(mk(s,'填入正確的字，完成通順的句子','<div class="emo" style="color:#1d2a5c;font-size:60px">✏️</div>',ZO(a),w.map(x=>ZO(x))),{tag:'句子',say:s.replace('（ ）','什麼')})}
 if(t==='punc'){const [s,a]=pick(ZPUNC);return Object.assign(mk(s+'（ ）','填入句號或問號','<div class="emo" style="color:#1d2a5c;font-size:60px">？。</div>',ZO(a,a==='？'?'問號':'句號'),[ZO(a==='？'?'。':'？',a==='？'?'句號':'問號')]),{tag:'標點符號',say:s})}
 const rs=ZREAD.split(' '),x=pick(rs),c=x[0],p=x.slice(1,-1),l=+x.slice(-1),wd={過:'過山洞',做:'做什麼',陽:'太陽',珠:'水珠',哪:'哪裡',滑:'滑梯',梯:'滑梯',糖:'棉花糖',低:'高低',找:'找一找'}[c];
 return Object.assign(mk(`「${wd}」的「${c}」注音是？`,'認讀字：會唸就好',zBig(c),ZO(zFmt(p)),zUniq([zAlt(p)[0],...shuf(ZC).slice(0,4).map(x=>zFmt(x.p)),...zAlt(p)],2,zFmt(p)).map(x=>ZO(x))),{tag:'第'+l+'課 認讀字',say:'選出正確的注音'})}

const ZTXT={1:['一二一，你在左。','一二一，我在右。','一二一二，一起走。','你和我，一起向前走。'],
2:['大風吹，大風吹，','我們來玩大風吹。','我們不停的跑，','大風不停的吹。'],
3:['來來來，一起玩，','你一個，我一個，','一個又一個，做出小火車，','一個又一個，堆出大山洞。','火車過山洞，','開開心心一起玩。'],
4:['小草，小草，請問你，','天有多大？','山有多高？','星星有多少？','太陽出來了，','小水珠跑哪去？'],
5:['七彩的滑梯，','高高在天上。','好想爬上去，看一看，','有沒有棉花糖？','好想滑下去，看一看，','有沒有泡泡池？'],
6:['秋千一下子高，','和天空說早。','秋千一下子低，','向小草問好。','秋千去花田問一問，','去天上找一找。','是誰陪他上上下下？'],
7:['爬上高山，來到山谷。','我大叫：「你好！」','有人回：「你好！」','我問：「你開心嗎？」','他也問：「你開心嗎？」','我笑，他也笑，','我們一起哈哈大笑。']};
const ZRC={1:[['「你在左」，那「我」在哪裡？','右',['左','前']],['你和我，一起向哪裡走？','前',['後','上']]],
2:[['我們在玩什麼遊戲？','大風吹',['火車過山洞','盪秋千']],['「我們不停的跑」，那什麼不停的吹？','大風',['火車','小水珠']]],
3:[['一個又一個，做出什麼？','小火車',['大山洞','七彩的滑梯']],['一個又一個，堆出什麼？','大山洞',['小火車','花田']],['火車過山洞，大家覺得怎麼樣？','開開心心',['很害怕','很想睡覺']]],
4:[['小朋友在問誰問題？','小草',['太陽','星星']],['太陽出來了，他想知道誰跑去哪裡？','小水珠',['小草','星星']],['哪一個「不是」課文裡問的問題？','火車有多長？',['天有多大？','山有多高？']]],
5:[['七彩的滑梯在哪裡？','高高在天上',['在水池裡','在山洞裡']],['爬上去，想看看有沒有什麼？','棉花糖',['泡泡池','小火車']],['滑下去，想看看有沒有什麼？','泡泡池',['棉花糖','星星']]],
6:[['秋千高的時候，和誰說早？','天空',['小草','花田']],['秋千低的時候，向誰問好？','小草',['天空','太陽']],['「一下子高，一下子低」說的是什麼？','秋千',['滑梯','火車']]],
7:[['他們爬上高山，來到哪裡？','山谷',['花田','教室']],['「有人回：你好！」回話的其實是什麼？','回音',['小草','老師']],['最後大家怎麼了？','哈哈大笑',['大哭','睡著了']]]};
const ZPAT=[['「一個又一個」','照樣寫：一（ ）又一（ ）','朵，朵',['朵，個','個，朵']],['「開開心心」','照樣寫：高高（ ）（ ）','興，興',['高，興','興，高']],['「上上下下」','照樣寫：左左（ ）（ ）','右，右',['左，右','前，前']],['「天有多大？」','照樣寫：山有多（ ）？','高',['山','天']],['「一下子高，一下子低」','照樣寫：一下子（ ），一下子（ ）','大，小',['大，大','高，高']]];
const ZP2=[['天有多大','？'],['星星有多少','？'],['小水珠跑哪去','？'],['有沒有棉花糖','？'],['是誰陪他上上下下','？'],['你開心嗎','？'],['一起向前走','。'],['堆出大山洞','。'],['和天空說早','。'],['向小草問好','。'],['我們一起哈哈大笑','。'],['大風吹（ ）大風吹','，'],['小草（ ）小草，請問你','，'],['弟弟長大了（ ）會自己穿衣服','，'],['我喜歡吃香蕉和李子','。']];
function zCloze(){const l=1+(Math.random()*7|0),line=pick(ZTXT[l]),cs=[...line].map((c,i)=>[c,i]).filter(([c])=>ZBY[c]);const [c,i]=pick(cs);
 const s=line.slice(0,i)+'（ ）'+line.slice(i+1);const w=zPick(2,[...line]).map(x=>x.c);
 return Object.assign(mk(s,'課文填空：選出正確的字','<div class="emo" style="color:#1d2a5c;font-size:60px">📖</div>',ZO(c),w.map(x=>ZO(x))),{tag:'第'+l+'課 '+ZL[l],say:s.replace('（ ）','什麼')})}
function zRead(){const l=1+(Math.random()*7|0),[q,a,w]=pick(ZRC[l]);
 return Object.assign(mk(q,'閱讀測驗',`<div style="color:#1d2a5c;font-size:clamp(15px,4.2vw,20px);line-height:1.6;text-align:left;padding:10px 14px;overflow:auto;max-height:100%">${ZTXT[l].map(esc).join('')}</div>`,ZO(a),w.map(x=>ZO(x))),{tag:'第'+l+'課 '+ZL[l],say:q})}
function zPat(){const [ex,q,a,w]=pick(ZPAT);return Object.assign(mk(q,'照樣寫一寫，例：'+ex,'<div class="emo" style="color:#1d2a5c;font-size:60px">✏️</div>',ZO(a),w.map(x=>ZO(x))),{tag:'照樣寫一寫',say:q.replace(/（ ）/g,'什麼')})}
function zPunc(){const [s,a]=pick(ZP2),t=s.includes('（ ）')?s:s+'（ ）',nm={'？':'問號','。':'句號','，':'逗號'};
 return Object.assign(mk(t,'填入逗號、句號或問號','<div class="emo" style="color:#1d2a5c;font-size:60px">，。？</div>',ZO(a,nm[a]),['？','。','，'].filter(x=>x!==a).map(x=>ZO(x,nm[x]))),{tag:'標點符號',say:s.replace('（ ）','，')})}
function zhQs(){if(!document.getElementById('zhcss')){const st=document.createElement('style');st.id='zhcss';st.textContent='.zhq .ot{font-size:30px!important}';document.head.appendChild(st)}const F={cloze:zCloze,read:zRead,pat:zPat,punc:zPunc};return shuf(['py','py','zi','zi','rad','ci','ci','cloze','cloze','read','read','read','punc','pat','rd']).map(t=>Object.assign(F[t]?F[t]():zQ(t),{lang:'zh',noSayOpt:true}))}


/* ===== 數學 1上（翰林）全冊，依目錄單元出題 ===== */
const MEMO=['🍎','🍊','🐱','🐶','⭐','🚗','🐟','🌸','🎈','🍓','🐤','⚽'];
const rnd=(a,b)=>a+(Math.random()*(b-a+1)|0);
const MO=x=>ZO(String(x));
const mBox=h=>`<div style="color:#1d2a5c;font-size:clamp(26px,8vw,40px);line-height:1.35;text-align:center;padding:8px;word-break:break-all">${h}</div>`;
function mNums(a,n,lo,hi){const o=[];[a+1,a-1,a+2,a-2,a+10,a-10].forEach(x=>{if(x>=lo&&x<=hi&&x!==a&&o.indexOf(x)<0)o.push(x)});return shuf(o).slice(0,n)}
function clockSVG(h,m){const ha=((h%12)+m/60)*30*Math.PI/180,ma=m*6*Math.PI/180,L=(a,r)=>[100+r*Math.sin(a),100-r*Math.cos(a)];
 const nums=[...Array(12)].map((_,i)=>{const [x,y]=L((i+1)*30*Math.PI/180,76);return `<text x="${x}" y="${y+7}" font-size="20" text-anchor="middle" fill="#1d2a5c" font-weight="700">${i+1}</text>`}).join('');
 const [hx,hy]=L(ha,48),[mx,my]=L(ma,72);
 return `<svg viewBox="0 0 200 200" style="height:100%;max-height:200px"><circle cx="100" cy="100" r="95" fill="#fff" stroke="#1d2a5c" stroke-width="6"/>${nums}<line x1="100" y1="100" x2="${hx}" y2="${hy}" stroke="#e63946" stroke-width="9" stroke-linecap="round"/><line x1="100" y1="100" x2="${mx}" y2="${my}" stroke="#4361ee" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="100" r="7" fill="#1d2a5c"/></svg>`}
const SHP={圓形:'<circle cx="60" cy="60" r="48"/>',三角形:'<polygon points="60,10 112,108 8,108"/>',正方形:'<rect x="14" y="14" width="92" height="92"/>',長方形:'<rect x="4" y="30" width="112" height="60"/>'};
function mQ(t){
 if(t==='count'){const n=rnd(1,10),e=pick(MEMO);return Object.assign(mk(`${e} 有幾個？`,'點數看看',mBox(e.repeat(n)),MO(n),mNums(n,2,1,10).map(MO)),{tag:'1 10以內的數'})}
 if(t==='seq'){const n=rnd(2,29),af=Math.random()<.5,a=af?n+1:n-1;return Object.assign(mk(`${n} 的${af?'後面':'前面'}是多少？`,'數的順序',mBox(af?`${n} → ？`:`？ → ${n}`),MO(a),mNums(a,2,1,30).filter(x=>x!==n).concat([n]).slice(0,2).map(MO)),{tag:'8 30以內的數'})}
 if(t==='order'){const row=shuf(MEMO).slice(0,6),k=rnd(1,6),left=Math.random()<.5,idx=left?k-1:6-k;
  return Object.assign(mk(`從${left?'左':'右'}邊數，第 ${k} 個是什麼？`,'第幾個',mBox(row.join('')),ZO(row[idx]),shuf(row.filter((x,i)=>i!==idx)).slice(0,2).map(x=>ZO(x))),{tag:'3 順序與多少'})}
 if(t==='more'){const [e1,e2]=shuf(MEMO),a=rnd(3,9),b=rnd(1,a-1);return Object.assign(mk(`${e1} 比 ${e2} 多幾個？`,'比多少',mBox(e1.repeat(a)+'<br>'+e2.repeat(b)),MO(a-b),mNums(a-b,2,0,10).map(MO)),{tag:'3 順序與多少'})}
 if(t==='split'){const n=rnd(3,10),a=rnd(1,n-1);return Object.assign(mk(`${n} 可以分成 ${a} 和（ ）`,'分與合',mBox(`${n}<br>↙ ↘<br>${a}　？`),MO(n-a),mNums(n-a,2,0,10).map(MO)),{tag:'4 分與合'})}
 if(t==='shape'){const k=pick(Object.keys(SHP));return Object.assign(mk('這是什麼形狀？','認識形狀',`<svg viewBox="0 0 120 120" style="height:100%;max-height:180px"><g fill="#ffd23f" stroke="#1d2a5c" stroke-width="4">${SHP[k]}</g></svg>`,ZO(k),shuf(Object.keys(SHP).filter(x=>x!==k)).slice(0,2).map(x=>ZO(x))),{tag:'5 認識形狀'})}
 if(t==='add'){const a=rnd(0,9),b=rnd(0,10-a);return Object.assign(mk(`${a} + ${b} = （ ）`,'算算看',mBox(`${a} + ${b} = ?`),MO(a+b),mNums(a+b,2,0,10).map(MO)),{tag:'6 10以內的加法'})}
 if(t==='sub'){const a=rnd(1,10),b=rnd(0,a);return Object.assign(mk(`${a} − ${b} = （ ）`,'算算看',mBox(`${a} − ${b} = ?`),MO(a-b),mNums(a-b,2,0,10).map(MO)),{tag:'7 10以內的減法'})}
 if(t==='word'){const e=pick(['🍎 蘋果','🍬 糖果','🎈 氣球','🐟 魚']),[ic,nm]=e.split(' '),add=Math.random()<.5;let a,b,s;
  if(add){a=rnd(1,7);b=rnd(1,10-a);s=`哥哥有 ${a} 個${nm}，媽媽又給他 ${b} 個，一共有幾個？`}else{a=rnd(3,10);b=rnd(1,a-1);s=`桌上有 ${a} 個${nm}，吃掉（用掉）${b} 個，還剩幾個？`}
  const r=add?`${a}+${b}=${a+b}`:`${a}-${b}=${a-b}`,w=add?[`${a}-${b}=${a-b}`,`${a}+${b}=${a+b+1}`]:[`${a}+${b}=${a+b}`,`${a}-${b}=${a-b+1}`];
  return Object.assign(mk(s,'把算式和答案記下來',mBox(ic.repeat(a)+(add?'<br>'+ic.repeat(b):'')),ZO(r),[...new Set(w)].filter(x=>x!==r).map(x=>ZO(x))),{tag:'應用題'})}
 if(t==='cmp'){const a=rnd(1,30);let b=rnd(1,30);if(Math.random()<.15)b=a;const r=a>b?'>':a<b?'<':'=';return Object.assign(mk(`${a} ○ ${b}，○ 裡要填什麼？`,'數的比較',mBox(`${a} ○ ${b}`),ZO(r,{'>':'大於','<':'小於','=':'等於'}[r]),['>','<','='].filter(x=>x!==r).map(x=>ZO(x,{'>':'大於','<':'小於','=':'等於'}[x]))),{tag:'8 30以內的數'})}
 if(t==='tens'){const te=rnd(1,2),on=rnd(0,9),n=te*10+on;return Object.assign(mk(`${te} 個十和 ${on} 個一，合起來是多少？`,'30以內的數',mBox('🔟'.repeat(te)+' '+'1️⃣'.repeat(on)),MO(n),[on*10+te,n+1,n-1,n+10].filter(x=>x!==n&&x>0&&x<=30).slice(0,2).map(MO)),{tag:'8 30以內的數'})}
 if(t==='long'){const a=rnd(3,9);let b=rnd(3,9);if(b===a)b=a>5?a-2:a+2;const lo=Math.random()<.5,ans=lo?(a>b?'紅色':'藍色'):(a<b?'紅色':'藍色');
  return Object.assign(mk(`哪一條比較${lo?'長':'短'}？`,'比長短（左邊對齊）',`<svg viewBox="0 0 220 110" style="width:100%;max-height:180px"><rect x="10" y="20" width="${a*22}" height="24" rx="6" fill="#e63946"/><rect x="10" y="66" width="${b*22}" height="24" rx="6" fill="#4361ee"/></svg>`,ZO(ans),[ZO(ans==='紅色'?'藍色':'紅色')]),{tag:'2 比長短'})}
 const h=rnd(1,12),half=Math.random()<.5,ans=h+'點'+(half?'半':''),w=half?[(h%12+1)+'點半',h+'點',(h%12+1)+'點']:[(h%12+1)+'點',h+'點半',((h+10)%12+1)+'點'];
 return Object.assign(mk('時鐘上是幾點？','短針是紅色，長針是藍色',clockSVG(h,half?30:0),ZO(ans),[...new Set(w)].filter(x=>x!==ans).slice(0,2).map(x=>ZO(x))),{tag:'9 時間'})}
function mathQs(){const sy=q=>q.replace(/\+/g,'加').replace(/−/g,'減').replace(/=/g,'等於').replace(/（ ）/g,'多少').replace(/○/g,'圈圈');return shuf(['count','seq','order','more','split','shape','add','add','sub','sub','word','word','cmp','tens','long','clock','clock']).map(t=>{const q=mQ(t);return Object.assign(q,{lang:'zh',noSayOpt:true,say:sy(q.q)})})}

/* ===== 生活 1上（康軒）依目錄單元出的常識題（沒有課本內容） ===== */
const LU=['一 我上一年級','二 走，校園探索去','三 一起來玩吧','四 風兒吹過來','五 聽！那是什麼聲音','六 過年囉'];
const LTF=[[0,'過馬路要走斑馬線，看清楚紅綠燈。',1],[0,'綠燈亮了，也要左右看，確定安全再走。',1],[0,'紅燈的時候，可以快跑過馬路。',0],[0,'下課要先上廁所、喝水，再去玩。',1],[0,'上課想說話，要先舉手。',1],[0,'認識新同學，可以介紹自己的名字和喜歡的東西。',1],[0,'在走廊上可以奔跑、追來追去。',0],[0,'書包要自己整理。',1],
[1,'在學校受傷了，要告訴老師或去健康中心。',1],[1,'玩遊樂器材時，可以推別人、搶著玩。',0],[1,'溜滑梯要從樓梯爬上去，坐著往下滑。',1],[1,'下雨天走廊很滑，要慢慢走。',1],[1,'不認識的人叫你跟他走，可以跟他走。',0],
[2,'玩遊戲要遵守規則，大家輪流玩。',1],[2,'玩遊戲輸了，就生氣不玩了。',0],[2,'可以和同學一起想出新的玩法。',1],
[3,'風看不見，但是看到樹葉在搖動，就知道有風。',1],[3,'風可以讓風車轉動。',1],[3,'風可以把濕衣服吹乾。',1],[3,'颱風天很適合去海邊玩。',0],[3,'風箏要有風才飛得起來。',1],
[4,'聽到救護車的聲音，要讓路。',1],[4,'上課鐘響了，要回教室。',1],[4,'在圖書館裡要大聲說話。',0],[4,'拍手、敲桌子都可以發出聲音。',1],
[5,'除夕晚上全家一起吃年夜飯，也叫團圓飯。',1],[5,'過年的時候，長輩會給小孩紅包。',1],[5,'過年會在門上貼春聯。',1],[5,'過年見到長輩，要說「新年快樂」。',1],[5,'年夜飯是在中秋節吃的。',0]];
const LMC=[[0,'過馬路要走哪裡？','斑馬線',['馬路中間','停車場']],[0,'小綠人亮了，要怎麼做？','左右看，安全再走',['快跑過去','站著不動']],[1,'在學校受傷了，要去哪裡？','健康中心',['操場','圖書館']],[1,'上課鐘響了，要做什麼？','回教室',['去盪秋千','繼續玩']],
[2,'和同學一起玩遊戲，要怎麼做？','輪流、遵守規則',['搶著玩','輸了就哭']],[3,'從哪裡可以看出有風？','樹葉在搖動',['太陽很大','地上有水']],[3,'哪一個要靠風才能玩？','風箏',['積木','拼圖']],[3,'風可以幫我們做什麼？','把衣服吹乾',['把飯煮熟','把字寫好']],
[4,'聽到什麼聲音，要趕快讓路？','救護車',['小鳥叫','音樂盒']],[4,'在圖書館看書，聲音要怎麼樣？','小小聲',['大大聲','唱歌']],[5,'除夕晚上全家一起吃的是？','年夜飯',['早餐','便當']],[5,'過年長輩會給小孩什麼？','紅包',['作業','雨傘']],[5,'過年門上會貼什麼？','春聯',['考卷','海報']]];
function lifeQs(){const tf=LTF.map(([u,s,a])=>()=>Object.assign(mk(s,'對的畫○，錯的打✕',mBox(['🚸','🏫','🤸','🌬️','🔔','🧧'][u]),ZO(a?'○':'✕',a?'對':'錯'),[ZO(a?'✕':'○',a?'錯':'對')]),{tag:LU[u]}));
 const mc=LMC.map(([u,q,a,w])=>()=>Object.assign(mk(q,'選出最正確的答案',mBox(['🚸','🏫','🤸','🌬️','🔔','🧧'][u]),ZO(a),w.map(x=>ZO(x))),{tag:LU[u]}));
 return shuf(shuf(tf).slice(0,9).concat(shuf(mc).slice(0,7))).map(f=>{const q=f();return Object.assign(q,{lang:'zh',noSayOpt:true,say:q.q})})}

window.EXZ={zhQs:zhQs,mathQs:mathQs,lifeQs:lifeQs,
 META:{zh:['國語','1/12','翰林 1上第一冊：生字注音、部首、造詞、課文填空、閱讀測驗、標點、照樣寫'],life:['生活','1/12','康軒 1上 6 個單元（常識題，沒有課本內容）'],math:['數學','1/13','翰林 1上全冊 9 單元：數數、順序、分與合、形狀、加減、應用題、時鐘']}};
})();
