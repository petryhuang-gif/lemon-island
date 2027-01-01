/* V3 孩子端：營地、冒險、夥伴、商店 + 共用答題畫面 */
var S = ST.S, TEST = location.hash.indexOf('test') >= 0;
var SUBN = function (id) { var s = CURR.subj(id); return s ? s.n : id };

/* ---------- 今日任務（建立時存下範圍快照，之後改教材不影響進行中的任務） ---------- */
function todayTasks() {
  var d = ST.today(), T = S.tasks[d]; if (T && !T.reset) return T; var gen = T ? (T.gen || 0) : 0;
  var wd = new Date(d + 'T12:00:00').getDay(), plan = (S.set.plan[wd] || ['en', 'review']).slice(), soon = ST.examsSoon().map(function (e) { return e.subj });
  // 考前 7 天：把第二項換成最近要考、還沒排進來的科目
  if (soon.length) { var ex = soon.filter(function (s) { return plan.indexOf(s) < 0 })[0]; if (ex) plan[plan.length - 1] = ex }
  var used = []; plan = plan.map(function (s) { if (s === 'review') s = CURR.weakestSubj(used.concat(plan.filter(function (x) { return x !== 'review' }))); if (!CURR.packs(s).length) s = CURR.weakestSubj(used); used.push(s); return s });
  T = S.tasks[d] = { items: plan.map(function (s, i) { return { slot: i, subj: s, state: 'new', qs: null, i: 0, first: [], wrong: [] } }), allDone: false, gen: gen };
  ST.save(); return T;
}
function examOf(sid) { return S.exams.filter(function (e) { return e.on && e.subj === sid && e.date && ST.dnum(e.date) >= ST.dnum(ST.today()) }).sort(function (a, b) { return a.date < b.date ? -1 : 1 })[0] }
function examUnits(sid, near) { var e = examOf(sid); if (!e || !e.units || !e.units.length) return null; if (near && ST.dnum(e.date) - ST.dnum(ST.today()) > 7) return null; return e.units }
function taskQs(it) { if (!it.qs) { it.qs = CURR.questions(it.subj, { n: +S.set.perTask || 6, prefer: 'weak', spellMax: +S.set.spellMax, units: examUnits(it.subj, true) }); ST.save() } return it.qs }

/* ---------- 導航 ---------- */
var VIEW = 'home', SUBV = '';
function nav(v, sub) { VIEW = v; SUBV = sub || ''; render(); window.scrollTo(0, 0) }
function render() {
  $('pts').textContent = ST.balance();
  document.querySelectorAll('.tabbar button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === VIEW) });
  ({ home: home, adv: adv, pals: pals, shop: shop })[VIEW]();
}

/* ---------- 營地首頁 ---------- */
function home() {
  var T = todayTasks(), soon = ST.examsSoon(), b = ST.buddy(), camp = (S.comp.camp || []).filter(function (id) { return ST.caught(id) }); if (!camp.length && b) camp = [b];
  var spots = [[50, 86, 118], [24, 80, 84], [76, 80, 84], [12, 92, 72], [88, 92, 72]];
  var scene = '<div class="scene camp"><img class="bg on" src="../art/camp_' + timeSlot() + '.jpg" alt="">' +
    DECOR.filter(function (d) { return (S.comp.decor || []).indexOf(d.id) >= 0 && owned(d) }).map(function (d) { var s = SLOT[d.id]; return '<span class="decor" style="left:' + s[0] + '%;top:' + s[1] + '%;width:' + s[2] * 100 + '%"><img src="../art/' + d.f + '.webp" alt=""></span>' }).join('') +
    camp.slice(0, 5).map(function (id, i) { var p = spots[i]; return '<button class="pal bob" data-pal="' + id + '" style="left:' + p[0] + '%;top:' + p[1] + '%;width:' + p[2] + 'px;--s:' + p[2] + 'px"><span class="pic"><span class="shadow"></span>' + monPic(id) + '</span>' + (i === 0 ? '<span class="tag">' + esc(ST.shownName(id)) + ' <b>Lv.' + ST.level(id) + '</b></span>' : '') + '</button>' }).join('') +
    (camp.length ? '' : '<div class="empty-camp">完成今天的任務，就會有夥伴來營地！</div>') + '</div>';
  var done = T.items.filter(function (x) { return x.state === 'done' }).length;
  var h = scene + (soon.length ? '<div class="exambar">📅 ' + soon.map(function (e) { return SUBN(e.subj) + (e.days ? ' 還有 ' + e.days + ' 天' : ' 今天考試') }).join('　') + '</div>' : '') +
    '<h2 class="sec">今天的任務 <small>' + done + ' / ' + T.items.length + '</small></h2><div class="tasks">' +
    T.items.map(function (it) { var s = CURR.subj(it.subj), n = it.qs ? it.qs.length : (+S.set.perTask || 6), st = it.state;
      return '<button class="task card ' + st + '" data-task="' + it.slot + '"><span class="ti" style="background:' + s.color + '">' + s.icon + '</span><span class="tt"><b>' + s.n + '</b><small>約 5 分鐘 · ' + n + ' 題 · 完成 +5 點</small>' + (st === 'doing' ? '<span class="tp"><i style="width:' + Math.round(it.i / n * 100) + '%"></i></span>' : '') + '</span><span class="tb">' + (st === 'done' ? '✅ 完成' : st === 'doing' ? '繼續' : '開始') + '</span></button>' }).join('') + '</div>';
  if (T.allDone) {
    h += '<div class="card done-box">' + (ST.seen('catch:gc:' + ST.today()) ? '<b>今天的任務都完成了！</b><p class="note">想多練一點，可以做加練' + (ST.seen('extra:' + ST.today()) ? '（今天的加練點數已經領過）' : '（第一次 +2 點）') + '，或到「冒險」自己選。</p>' : '<b>任務全部完成！有夥伴來找你了！</b><button class="btn" id="gc">去看看</button>') + '<button class="btn ghost" id="extra">加練一下</button></div>';
  }
  var bb = ST.buddy(); if (bb && ST.maxed(bb)) h += '<div class="card maxtip">🏆 <b>' + esc(ST.shownName(bb)) + '</b> 已經養成了！到「夥伴」換一隻陪你長大吧。</div>';
  h += growthCard();
  $('main').innerHTML = h;
  if ($('gall')) $('gall').onclick = function () { ledger('all') };
  if ($('help1')) $('help1').onclick = function () { howto('pts') };
  document.querySelectorAll('[data-task]').forEach(function (el) { el.onclick = function () { startTask(+el.dataset.task) } });
  document.querySelectorAll('[data-pal]').forEach(function (el) { el.onclick = function () { var id = el.dataset.pal, p = el; p.classList.remove('bob', 'hop'); void p.offsetWidth; p.classList.add('hop'); playFx(p.querySelector('.pic'), fxOf(id), 120, 900); setTimeout(function () { p.classList.add('bob') }, 600) } });
  if ($('gc')) $('gc').onclick = function () { encounter(true, 'gc:' + ST.today(), function () { ST.giveExp(ST.buddy(), 20, 'tday:' + ST.today()); render() }) };
  if ($('extra')) $('extra').onclick = function () { var sid = CURR.weakestSubj(); play({ kind: 'extra', sid: sid, title: '加練：' + SUBN(sid), qs: CURR.questions(sid, { n: 6, prefer: 'weak', spellMax: 2 }), key: 'extra' }) };
  var NS = (S.notices || []).filter(function (n) { return !n.seen }); if (NS.length && !document.querySelector('.sheet-bg')) { var neg = NS.some(function (n) { return n.amt < 0 }), ok = function () { NS.forEach(function (n) { n.seen = true; n.seenAt = Date.now() }); ST.save() };
    var sh = sheet('<div style="text-align:center"><div style="font-size:42px">🪙</div><b style="font-size:20px">爸爸媽媽的點數通知</b><ul class="list ntc">' + NS.map(function (n) { return '<li><b class="' + (n.amt < 0 ? 'neg' : 'posi') + '">' + (n.amt > 0 ? '+' : '') + n.amt + '</b>' + esc(n.reason) + '</li>' }).join('') + '</ul><p class="note">現在有 ' + ST.balance() + ' 點。' + (neg ? '好好改進，完成任務就能再賺回來。' : '') + '</p><button class="btn" id="nok">我知道了</button></div>'); /* 只有按「我知道了」才算已讀 */ $('nok').onclick = function () { ok(); sh.remove() } }
}
function owned(d) { if (d.mw) return ST.masteredCount() >= d.mw; if (d.task) return ST.taskDays() >= d.task; if (d.mock) return S.hist.some(function (h) { return /模擬考/.test(h.n) }); if (d.evo) return ST.caughtIds().some(ST.isEvo); if (d.clear) return Object.keys(S.stars).some(function (k) { return S.stars[k] >= 3 }); return true }
function startTask(slot) {
  var T = todayTasks(), it = T.items[slot]; if (it.state === 'done') { sheet('<b>這項任務今天已經完成了！</b><p class="note">想再練，可以到「冒險」選這一科。</p>'); return }
  it.state = 'doing'; ST.save(); play({ kind: 'task', sid: it.subj, slot: slot, title: '今日任務：' + SUBN(it.subj), qs: taskQs(it), task: it, key: 'task' });
}

/* ---------- 冒險 ---------- */
function adv() {
  if (SUBV) return advSubj(SUBV);
  var soon = ST.examsSoon().map(function (e) { return e.subj });
  $('main').innerHTML = '<h2 class="sec">冒險地圖</h2><div class="areas">' + CURR.SUBJ.map(function (s) { var us = CURR.units(s.id), st = 0; us.forEach(function (u) { st += S.stars['u:' + u.key] || 0 });
    return '<button class="area card" data-s="' + s.id + '" style="--c:' + s.color + '"><span class="ai">' + s.icon + '</span><b>' + s.area + '</b><small>' + s.n + ' · ' + us.length + ' 個單元 · ★' + st + '</small>' + (soon.indexOf(s.id) >= 0 ? '<span class="hot">考試快到了</span>' : '') + '</button>' }).join('') + '</div>';
  document.querySelectorAll('[data-s]').forEach(function (el) { el.onclick = function () { nav('adv', el.dataset.s) } });
}
function advSubj(sid) {
  var s = CURR.subj(sid), us = CURR.units(sid), ex = examOf(sid), exu = examUnits(sid), gen = CURR.packs(sid).some(function (p) { return p.general });
  $('main').innerHTML = '<div class="subhd"><button class="back" id="bk" aria-label="回冒險地圖">‹</button><h2>' + s.icon + ' ' + s.area + '</h2></div>' + (gen ? '<p class="note center">這一科目前是一般練習題，沒有用到課本內容。</p>' : '') +
    '<div class="row2"><button class="btn" id="weak">弱點特訓</button>' + '</div>' + (ex ? '<div class="card exbox"><b>📅 ' + ex.date.slice(5).replace('-', '/') + ' 考試</b><small>範圍：' + esc(exu ? us.filter(function (u) { return exu.indexOf(u.key) >= 0 }).map(function (u) { return u.t }).join('、') : (ex.scope || '全部')) + '</small><div class="row2"><button class="btn warm" id="exam">考前挑戰</button><button class="btn ghost" id="mock">模擬考</button></div><small>考前挑戰：每題馬上知道對錯。模擬考：全部寫完才公布答案。</small></div>' : '') +
    '<h2 class="sec">自由練習</h2><div class="units">' + us.map(function (u) { var st = S.stars['u:' + u.key] || 0; return '<button class="unit card" data-u="' + esc(u.key) + '"><b>' + esc(u.t) + '</b><span class="st">' + '★'.repeat(st) + '<i>' + '☆'.repeat(3 - st) + '</i></span></button>' }).join('') + '</div>' +
    (sid === 'en' ? '<p class="note center">英文 Reading、Science、Grammar、Phonics 題庫下一階段移進來；目前在舊版「期末特訓」。</p>' : '');
  $('bk').onclick = function () { nav('adv') };
  $('weak').onclick = function () { play({ kind: 'weak', sid: sid, title: s.n + '弱點特訓', qs: CURR.questions(sid, { n: 8, prefer: 'weak', spellMax: 3 }), key: 'weak:' + sid }) };
  if ($('exam')) $('exam').onclick = function () { play({ kind: 'exam', sid: sid, title: s.n + '考前挑戰', qs: CURR.questions(sid, { n: 10, prefer: 'weak', spellMax: 3, units: exu }), key: 'exam:' + sid }) };
  if ($('mock')) $('mock').onclick = function () { play({ kind: 'exam', mock: true, sid: sid, title: s.n + '模擬考', qs: CURR.questions(sid, { n: 12, spellMax: 0, units: exu }), key: 'mock:' + sid }) };
  document.querySelectorAll('[data-u]').forEach(function (el) { el.onclick = function () { var u = us.filter(function (x) { return x.key === el.dataset.u })[0]; play({ kind: 'free', sid: sid, title: s.n + '：' + u.t, qs: CURR.questions(sid, { n: 8, units: [u.key], spellMax: 3 }), key: 'u:' + u.key }) } });
}

/* ---------- 夥伴 ---------- */
function pals() {
  var ids = ST.allMons().map(function (m) { return m[0] }), got = ST.caughtIds().length, done = ids.filter(function (id) { return ST.caught(id) && ST.maxed(id) }).length, b = ST.buddy();
  $('main').innerHTML = (b && ST.maxed(b) ? '<div class="card maxtip">🏆 <b>' + esc(ST.shownName(b)) + '</b> 已經養成了！<br>點一隻還沒養成的夥伴，按「請牠陪我」，牠就會跟著你長大。</div>' : '') +
    '<h2 class="sec">夥伴圖鑑 <small>收服 ' + got + ' / ' + ids.length + '　養成 ' + done + ' / ' + ids.length + '</small><button class="helpl" id="help2">❓ 怎麼玩</button></h2><div class="dex">' + ids.map(function (id) { var c = ST.caught(id), i = ST.info(id), lv = ST.level(id), e = ST.exp(id) % ST.PER, mx = c && ST.maxed(id);
    return '<button class="dx card' + (c ? '' : ' no') + (b === id ? ' bud' : '') + (mx ? ' maxed' : '') + '" data-id="' + id + '">' + (b === id ? '<span class="budtag">🤝 陪我中</span>' : '') + ((S.comp.camp || []).indexOf(id) >= 0 ? '<span class="camptag" title="在營地">🏕️</span>' : '') + '<span class="dp">' + monPic(id, { sil: !c }) + '</span><b>' + (c ? esc(ST.shownName(id)) : '？？？') + '</b>' +
      (c ? '<small>Lv.' + lv + '</small>' + (mx ? '<small class="gold">🏆 養成</small>' : '<span class="xpbar sm"><i style="width:' + e / ST.PER * 100 + '%"></i></span><small class="hint">' + (ST.isEvo(id) ? '再 ' + (ST.MAXLV - lv) + ' 級養成' : '再 ' + (5 - lv) + ' 級進化！') + '</small>') : '<small>' + i.rare + '</small>') + '</button>' }).join('') + '</div>' +
    '<p class="note center">' + (ST.pityLeft() ? '再完成 ' + ST.pityLeft() + ' 天每日任務，一定遇到傳說夥伴。' : '') + '</p>' +
    '<h2 class="sec">營地裝飾</h2><div class="decos">' + DECOR.map(function (d) { var o = owned(d), on = (S.comp.decor || []).indexOf(d.id) >= 0; return '<button class="deco card' + (o ? '' : ' no') + (on && o ? ' on' : '') + '" data-d="' + d.id + '"><img src="../art/' + d.f + '.webp" alt=""><b>' + d.n + '</b><small>' + (o ? (on ? '擺放中' : '點一下擺放') : d.how) + '</small></button>' }).join('') + '</div>';
  $('help2').onclick = function () { howto('pal') };
  document.querySelectorAll('[data-id]').forEach(function (el) { el.onclick = function () { palSheet(el.dataset.id) } });
  document.querySelectorAll('[data-d]').forEach(function (el) { el.onclick = function () { var d = DECOR.filter(function (x) { return x.id === el.dataset.d })[0]; if (!owned(d)) return; var a = S.comp.decor, k = a.indexOf(d.id); if (k >= 0) a.splice(k, 1); else a.push(d.id); ST.touch(); ST.save(); pals() } });
}
function palSheet(id) {
  if (!ST.caught(id)) { sheet('<div style="text-align:center"><div class="bigpal">' + monPic(id, { sil: true }) + '</div><b>還沒遇到的夥伴</b><p class="note">' + ST.info(id).rare + '夥伴。完成任務、拿 3 顆星，就有機會遇到！</p></div>'); return }
  var i = ST.info(id), lv = ST.level(id), e = ST.exp(id) % ST.PER, camp = S.comp.camp || [];
  var sh = sheet('<div style="text-align:center"><div class="bigpal" id="bp">' + monPic(id) + '</div><b style="font-size:22px">' + esc(ST.shownName(id)) + '</b><p class="note">' + i.rare + (i.t ? ' · ' + esc(i.t) : '') + ' · 收服 ' + ST.caught(id) + ' 次</p>' +
    '<p>Lv.' + lv + (lv < ST.MAXLV ? '　<span class="xpbar"><i style="width:' + e / ST.PER * 100 + '%"></i></span> ' + e + '/' + ST.PER : '　🏆 養成了！') + '</p>' + (!ST.isEvo(id) ? '<p class="note">升到 Lv.5 就會進化成「' + esc(i.e) + '」</p>' : '') + (i.d ? '<p>' + esc(i.d) + '</p>' : '') +
    '<div class="row2"><button class="btn" id="setb"' + (ST.buddy() === id ? ' disabled' : '') + '>' + (ST.buddy() === id ? '正在陪你' : '請牠陪我') + '</button><button class="btn ghost" id="setc">' + (camp.indexOf(id) >= 0 ? '離開營地' : '放到營地') + '</button></div></div>');
  $('bp').onclick = function () { playFx($('bp'), fxOf(id), 160, 1000) };
  $('setb').onclick = function () { ST.touch(); S.comp.buddy = id; ST.save(); sh.remove(); pals() };
  $('setc').onclick = function () { var k = camp.indexOf(id); if (k >= 0) camp.splice(k, 1); else { if (camp.length >= 5) { alert('營地最多放 5 隻夥伴'); return } camp.push(id) } S.comp.camp = camp; ST.touch(); ST.save(); sh.remove(); pals() };
}

/* ---------- 商店（孩子申請，家長核准才扣點） ---------- */
function shop() {
  var bal = ST.balance(), items = S.shop.filter(function (r) { return r.on && ST.stockLeft(r) !== 0 }), mine = S.red.slice(-8).reverse();
  var STN = { pending: '等爸媽確認', approved: '已換到，等爸媽給你', delivered: '已拿到', rejected: '這次沒有換', failed: '點數不夠，沒有換', refunded: '已退回點數' };
  $('main').innerHTML = '<h2 class="sec">獎勵商店 <small>🪙 ' + bal + '</small></h2><div class="shop">' + items.map(function (r) { var ok = bal >= r.c; return '<div class="item card' + (ok ? '' : ' no') + '"><b>' + esc(r.n) + '</b><span class="pr">🪙 ' + r.c + (r.qty != null ? '　剩 ' + ST.stockLeft(r) : '') + '</span><button class="btn sm" data-r="' + r.id + '"' + (ok ? '' : ' disabled') + '>' + (ok ? '我想換' : '還差 ' + (r.c - bal)) + '</button></div>' }).join('') + '</div>' +
    '<h2 class="sec">我的兌換</h2><ul class="list">' + (mine.map(function (x) { return '<li>' + fmtTs(x.at) + '　' + esc(x.n) + '（' + x.c + ' 點）<b>' + STN[x.st] + '</b></li>' }).join('') || '<li>還沒有換過</li>') + '</ul>';
  document.querySelectorAll('[data-r]').forEach(function (el) { el.onclick = function () { var r = S.shop.filter(function (x) { return x.id === el.dataset.r })[0];
    var sh = sheet('<b>想用 ' + r.c + ' 點換「' + esc(r.n) + '」嗎？</b><p class="note">會先請爸爸媽媽確認，確認後才會扣點。</p><div class="row2"><button class="btn" id="ry">好，請爸媽確認</button><button class="btn ghost" id="rn">再想想</button></div>');
    $('rn').onclick = function () { sh.remove() }; $('ry').onclick = function () { S.red.push({ id: ST.uid(), rid: r.id, n: r.n, c: r.c, st: 'pending', at: Date.now() }); ST.emit('redeem', { rid: r.id }); ST.save(); sh.remove(); shop() } } });
}

/* ---------- ❓ 怎麼玩（夥伴／點數），可整頁唸出來；加扣點項目直接讀家長設定 ---------- */
function howto(tab) {
  tab = tab || 'pal'; var old = document.querySelector('.sheet-bg.howto'); if (old) old.remove();
  var PAL = [['🏕️', '每天做完 2 個任務', '一定有夥伴來找你'], ['⭐', '練習拿到 3 顆星', '一定遇到夥伴；2 顆星有機會'], ['📅', '一天最多遇到 3 次夥伴', '明天再來'], ['🔁', '又遇到一樣的夥伴', '那一隻經驗值 +25'], ['🤝', '選一隻夥伴「陪我」', '你認真學習，牠就長大'], ['📈', '經驗值滿 25', '升 1 級'], ['✨', '升到 5 級', '進化！樣子會改變'], ['🏆', '升到 20 級', '養成了！換下一隻陪你長大'], ['🌟', '每日任務做滿 20 天', '傳說夥伴一定會來']];
  var EXP = [['今天 2 個任務都做完', '+20'], ['每天第一次加練', '+15'], ['學會一個新東西', '+10']];
  var on = S.tpl.filter(function (t) { return t.on && t.d }), cats = ['honest', 'respect', 'self', 'grow', 'other'];
  var good = cats.map(function (c) { var a = on.filter(function (t) { return t.cat === c && t.d > 0 }); return a.length ? [CATN[c], a] : null }).filter(Boolean), bad = on.filter(function (t) { return t.d < 0 });
  var h, talk;
  if (tab === 'pal') {
    h = '<ul class="hw">' + PAL.map(function (r) { return '<li><span class="hi">' + r[0] + '</span><span><b>' + r[1] + '</b><small>' + r[2] + '</small></span></li>' }).join('') + '</ul><p class="hsub">陪你的夥伴怎麼拿經驗值</p><ul class="hw">' + EXP.map(function (r) { return '<li><span class="hi">🤝</span><span><b>' + r[0] + '</b></span><b class="posi">' + r[1] + '</b></li>' }).join('') + '</ul><p class="note">點夥伴頁的任何一隻，可以看到牠幾級、還差多少。</p>';
    talk = PAL.map(function (r) { return r[1] + '，' + r[2] }).join('。') + '。陪你的夥伴，' + EXP.map(function (r) { return r[0] + '，經驗值加' + r[1].slice(1) }).join('。') + '。';
  } else {
    h = '<p class="hsub">📚 認真學習</p><ul class="hw"><li><span class="hi">✅</span><span><b>做完 1 個每日任務</b></span><b class="posi">+5</b></li><li><span class="hi">💪</span><span><b>每天第一次加練</b></span><b class="posi">+2</b></li></ul>' +
      '<p class="hsub">🌱 好的表現，爸媽會加點</p>' + good.map(function (g) { return '<p class="hcat">' + g[0] + '</p><ul class="hw">' + g[1].map(function (t) { return '<li><span><b>' + esc(t.label) + '</b></span><b class="posi">+' + t.d + '</b></li>' }).join('') + '</ul>' }).join('') +
      (bad.length ? '<p class="hsub">⚠️ 這些行為會扣點</p><ul class="hw">' + bad.map(function (t) { return '<li><span><b>' + esc(t.label) + '</b><small>' + esc(CATN[t.cat] || '') + '</small></span><b class="neg">−' + (-t.d) + '</b></li>' }).join('') + '</ul>' : '') +
      '<p class="hsub">🎁 點數怎麼用</p><ul class="hw"><li><span class="hi">🛍️</span><span><b>到「商店」選獎品，按「我想換」</b></span></li><li><span class="hi">👨‍👩‍👦</span><span><b>爸爸媽媽同意後才會扣點</b></span></li><li><span class="hi">0️⃣</span><span><b>點數最少是 0，不會變成負的</b></span></li><li><span class="hi">📣</span><span><b>爸媽加點或扣點，你會收到通知</b><small>看完按「我知道了」</small></span></li><li><span class="hi">📒</span><span><b>每一筆都記在「我的成長紀錄」</b></span></li></ul>';
    talk = '認真學習：做完一個每日任務，加5點。每天第一次加練，加2點。好的表現，爸媽會加點：' + good.map(function (g) { return g[0] + '，' + g[1].map(function (t) { return t.label + '，加' + t.d + '點' }).join('，') }).join('。') + '。' + (bad.length ? '這些行為會扣點：' + bad.map(function (t) { return t.label + '，扣' + (-t.d) + '點' }).join('，') + '。' : '') + '點數可以到商店換獎品，爸爸媽媽同意後才會扣點。點數最少是0，不會變成負的。爸媽加點或扣點，你會收到通知，看完按我知道了。';
  }
  var sh = sheet('<div class="ftabs"><button data-h="pal"' + (tab === 'pal' ? ' class="on"' : '') + '>🐾 夥伴怎麼玩</button><button data-h="pts"' + (tab === 'pts' ? ' class="on"' : '') + '>🪙 點數怎麼賺</button></div><button class="say" id="hsay">🔊 唸給我聽</button>' + h);
  sh.classList.add('howto'); sh.querySelectorAll('[data-h]').forEach(function (x) { x.onclick = function () { try { speechSynthesis.cancel() } catch (e) {} howto(x.dataset.h) } });
  $('hsay').onclick = function () { say(talk, 'zh') };
}
/* ---------- 我的成長紀錄 ---------- */
var KN = { learn: '學習獎勵', life: '生活加減點', shop: '獎品兌換', other: '其他' };
function txKind(t) { if (t.src === 'reversal') { var o = S.tx.filter(function (x) { return x.id === t.rev })[0]; return o ? txKind(o) : 'other' } return t.src === 'learn' ? 'learn' : t.src === 'behavior' ? 'life' : t.src === 'shop' ? 'shop' : 'other' }
function whenOf(ts) { var d = ST.dayOfTs(ts), t = new Date(ts), hm = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'), diff = ST.dnum(ST.today()) - ST.dnum(d); return (diff === 0 ? '今天 ' : diff === 1 ? '昨天 ' : (t.getMonth() + 1) + '/' + t.getDate() + ' ') + hm }
function txRow(t) { var k = txKind(t), sub = k === 'life' ? (CATN[t.cat] || '生活') : KN[k]; return '<li class="gr"><span class="gt"><b>' + esc(t.reason.replace(/^完成每日任務：/, '完成') + (t.reason.indexOf('完成每日任務') === 0 ? '任務' : '')) + '</b><small>' + esc(sub) + '・' + whenOf(t.at) + (t.revBy ? '・已撤銷' : '') + (t.req !== t.amt ? '・點數不夠，只扣 ' + (-t.amt) : '') + '</small></span><b class="ga ' + (t.amt < 0 ? 'neg' : 'posi') + '">' + (t.amt > 0 ? '+' : t.amt < 0 ? '−' : '') + Math.abs(t.amt) + '</b></li>' }
function growthCard() { var L = S.tx.slice().reverse().slice(0, 3); return '<section class="card grow"><div class="ghd"><b>我的成長紀錄</b><span>🪙 ' + ST.balance() + ' 點</span></div><ul class="list gl">' + (L.map(txRow).join('') || '<li class="note">完成任務、好的表現，都會記在這裡</li>') + '</ul>' + (S.tx.length ? '<button class="btn ghost" id="gall">查看全部紀錄</button>' : '') + '<button class="helpl" id="help1">❓ 點數怎麼賺？</button></section>' }
function ledger(f) {
  f = f || 'all'; var L = S.tx.slice().reverse().filter(function (t) { return f === 'all' || txKind(t) === f });
  var old = document.querySelector('.sheet-bg.led'); if (old) old.remove();
  var sh = sheet('<b style="font-size:20px">我的成長紀錄　🪙 ' + ST.balance() + ' 點</b><div class="ftabs">' + [['all', '全部紀錄'], ['learn', '學習獎勵'], ['life', '生活加減點'], ['shop', '獎品兌換']].map(function (x) { return '<button data-f="' + x[0] + '"' + (x[0] === f ? ' class="on"' : '') + '>' + x[1] + '</button>' }).join('') + '</div><ul class="list gl">' + (L.slice(0, 200).map(txRow).join('') || '<li class="note">這一類還沒有紀錄</li>') + '</ul>');
  sh.classList.add('led'); sh.querySelectorAll('[data-f]').forEach(function (b) { b.onclick = function () { ledger(b.dataset.f) } });
}
function ledgerOld() {
  var L = S.tx.slice().reverse().slice(0, 60);
  sheet('<b style="font-size:20px">我的點數：🪙 ' + ST.balance() + '</b><ul class="list ledger">' + (L.map(function (t) { return '<li><span>' + fmtTs(t.at) + '<br><small>' + esc(CATN[t.cat] || t.cat) + '</small></span><span class="rs">' + esc(t.reason) + (t.revBy ? '（已撤銷）' : '') + '</span><b class="' + (t.amt < 0 ? 'neg' : 'posi') + '">' + (t.amt > 0 ? '+' : '') + t.amt + '</b></li>' }).join('') || '<li>還沒有點數紀錄</li>') + '</ul>');
}

/* ---------- 共用答題畫面 ---------- */
var P = null;
function play(cfg) {
  if (!cfg.qs || !cfg.qs.length) { sheet('<b>這一區還沒有題目</b><p class="note">請爸爸媽媽在家長區確認教材有啟用。</p>'); return }
  P = cfg; var t = cfg.task; P.i = t ? t.i : 0; P.first = t ? t.first : []; P.wrong = t ? t.wrong : []; P.fix = false; P.rest = false; P.picks = [];
  window.PLAYING = 1; document.body.classList.add('playing'); $('play').hidden = false; $('pttl').textContent = cfg.title; nextQ();
}
function quit() { speechSynthesis.cancel && speechSynthesis.cancel(); document.body.classList.remove('playing'); $('play').hidden = true; P = null; window.PLAYING = 0; render(); if (window.SY) SY.sync() }
function bar() { var n = P.fix ? P.wrong.length : P.qs.length; $('pcnt').textContent = (P.fix ? '訂正 ' : '') + Math.min(P.i + 1, n) + ' / ' + n; $('pbar').style.width = Math.round(P.i / n * 100) + '%' }
function nextQ() {
  var list = P.fix ? P.wrong.map(function (k) { return P.qs[k] }) : P.qs;
  if (P.i >= list.length) { if (!P.fix && P.wrong.length && !P.mock) { P.fix = true; P.i = 0; $('stage').innerHTML = '<div class="card center"><b>來訂正答錯的題目！</b><p class="note">訂正不影響星星，只是再練一次。</p><button class="btn" id="go">好</button></div>'; $('go').onclick = nextQ; return } return finish() }
  if (!P.rest && ST.overTime()) { P.rest = true; $('stage').innerHTML = '<div class="card center"><b>今天已經練習 ' + ST.minutes() + ' 分鐘囉！</b><p class="note">休息一下，眼睛看看遠方。</p><div class="row2"><button class="btn" id="stop">先休息</button>' + (S.set.allowMore ? '<button class="btn ghost" id="more">把這輪做完</button>' : '') + '</div></div>'; $('stop').onclick = quit; if ($('more')) $('more').onclick = nextQ; return }
  bar(); var q = list[P.i], b = ST.buddy();
  $('pbud').innerHTML = b ? '<span class="pal mini"><span class="pic">' + monPic(b) + '</span></span><span>' + esc(ST.shownName(b)) + ' 陪你一起加油！</span>' : '';
  (q.type === 'spell' ? askSpell : P.mock ? askMock : askChoice)(q, function (r) {
    if (!P.fix) { P.first[P.i] = r; if (r !== 'i') P.wrong.push(P.i); var m = ST.rec(q.concept, r, q.id, q.subj); if (m === 'mastered') (P.newM = P.newM || []).push(q.concept) }
    P.i++; if (P.task) { P.task.i = P.fix ? P.task.i : P.i; P.task.first = P.first; P.task.wrong = P.wrong; ST.save() }
    setTimeout(nextQ, P.mock ? 350 : r === 'x' ? 1900 : 900);
  });
}
function hop() { var p = document.querySelector('#pbud .pal'); if (!p) return; p.classList.remove('hop'); void p.offsetWidth; p.classList.add('hop') }
function askChoice(q, done) {
  var tries = 0, lock = false, left = q.opts.length, long = q.opts.some(function (o) { return (o.t + (o.z || '')).length > 7 });
  $('stage').innerHTML = (q.pic ? '<div class="qpic">' + q.pic + '</div>' : '') + (q.tag ? '<span class="qtag">' + esc(q.tag) + '</span>' : '') + '<div class="qq">' + esc(q.q) + '</div>' + (q.zh ? '<div class="qz">' + esc(q.zh) + '</div>' : '') +
    (q.say ? '<button class="say" id="sayb">🔊 ' + (q.lang === 'en' ? '再聽一次' : '唸題目') + '</button>' : '') +
    '<div class="opts' + (q.pics ? ' pics' : long ? ' one' : '') + '">' + q.opts.map(function (o, i) { return '<button class="opt' + (q.lang === 'zh' ? ' zhopt' : '') + '" data-k="' + i + '">' + (o.img || '') + (o.t ? esc(o.t) : '') + (o.z && o.z !== o.t && !o.img ? '<small>' + esc(o.z) + '</small>' : '') + '</button>' }).join('') + '</div><div class="msg" id="msg"></div>';
  if (TEST) $('stage').querySelector('[data-k="' + q.a + '"]').dataset.t = '1';
  if (q.say) { $('sayb').onclick = function () { say(q.say, q.lang, tries > 0 && q.lang === 'en') }; setTimeout(function () { say(q.say, q.lang) }, 250) }
  $('stage').querySelector('.opts').onclick = function (e) {
    var b = e.target.closest('.opt'); if (!b || lock || b.disabled) return; var k = +b.dataset.k;
    if (q.sayOpt) say(q.opts[k].t, 'en');
    if (k === q.a) { lock = true; b.classList.add('ok'); beep(true); hop(); $('msg').className = 'msg good'; $('msg').textContent = tries ? '答對了！' : '太棒了！'; done(tries ? 'h' : 'i'); return }
    tries++; left--; beep(false); b.classList.add('no'); b.disabled = true;
    if (tries === 1 && left > 1) { $('msg').className = 'msg try'; $('msg').textContent = q.subj === 'en' ? (q.pics ? '再聽一次，仔細聽喔' : '提示：意思是「' + q.wzh + '」') : '再想一想，再選一次！'; if (q.pics) setTimeout(function () { say(q.say, 'en', true) }, 300); return }
    lock = true; $('stage').querySelector('[data-k="' + q.a + '"]').classList.add('show'); $('msg').className = 'msg try'; $('msg').textContent = '答案是「' + (q.opts[q.a].t || q.opts[q.a].z) + '」，記起來喔'; if (q.lang === 'en') say(q.word, 'en'); done('x');
  };
}
function askMock(q, done) {
  var long = q.opts.some(function (o) { return (o.t + (o.z || '')).length > 7 }), lock = false;
  $('stage').innerHTML = (q.pic ? '<div class="qpic">' + q.pic + '</div>' : '') + (q.tag ? '<span class="qtag">' + esc(q.tag) + '</span>' : '') + '<div class="qq">' + esc(q.q) + '</div>' + (q.zh ? '<div class="qz">' + esc(q.zh) + '</div>' : '') +
    (q.say ? '<button class="say" id="sayb">🔊 ' + (q.lang === 'en' ? '再聽一次' : '唸題目') + '</button>' : '') +
    '<div class="opts' + (q.pics ? ' pics' : long ? ' one' : '') + '">' + q.opts.map(function (o, i) { return '<button class="opt' + (q.lang === 'zh' ? ' zhopt' : '') + '" data-k="' + i + '">' + (o.img || '') + (o.t ? esc(o.t) : '') + (o.z && o.z !== o.t && !o.img ? '<small>' + esc(o.z) + '</small>' : '') + '</button>' }).join('') + '</div><div class="msg note">模擬考：寫完全部才公布答案</div>';
  if (TEST) $('stage').querySelector('[data-k="' + q.a + '"]').dataset.t = '1';
  if (q.say) { $('sayb').onclick = function () { say(q.say, q.lang) }; setTimeout(function () { say(q.say, q.lang) }, 250) }
  $('stage').querySelector('.opts').onclick = function (e) { var b = e.target.closest('.opt'); if (!b || lock) return; lock = true; var k = +b.dataset.k; b.classList.add('pick'); P.picks[P.i] = k; done(k === q.a ? 'i' : 'x') };
}
function askSpell(q, done) {
  var en = q.word, letters = []; for (var i = 0; i < en.length; i++) if (/[a-z]/i.test(en[i])) letters.push(i);
  var H = en.replace(/[^a-z]/gi, '').length <= 4 ? letters : shuf(letters).slice(0, Math.max(2, Math.round(letters.length * .45))).sort(function (a, b) { return a - b });
  var got = 0, tries = 0, lock = false, hint = false;
  function draw() { var s = ''; for (var i = 0; i < en.length; i++) { var c = en[i], k = H.indexOf(i); if (c === ' ') s += '<span class="gap"></span>'; else if (k < 0 || k < got) s += '<span' + (k >= 0 ? ' class="hole"' : '') + '>' + esc(c) + '</span>'; else s += '<span class="hole' + (k === got ? ' cur' : '') + '">_</span>' } return s }
  var need = H.map(function (i) { return en[i].toLowerCase() }), keys = shuf(need.concat(shuf('abcdefghijklmnoprstuwy'.split('').filter(function (c) { return need.indexOf(c) < 0 })).slice(0, Math.max(3, 8 - need.length)))).filter(function (c, i, a) { return a.indexOf(c) === i });
  $('stage').innerHTML = '<div class="qpic">' + q.pic + '</div><div class="qq">' + esc(q.q) + '</div><div class="qz">' + esc(q.zh) + '</div><button class="say" id="sayb">🔊 聽單字</button><div class="word" id="wd">' + draw() + '</div><div class="keys">' + keys.map(function (c) { return '<button data-c="' + c + '">' + c + '</button>' }).join('') + '</div><div class="msg" id="msg"></div>';
  if (TEST) $('stage').dataset.ans = need.join('');
  $('sayb').onclick = function () { say(en, 'en', tries > 0) }; setTimeout(function () { say(en, 'en') }, 250);
  $('stage').querySelector('.keys').onclick = function (e) {
    var b = e.target.closest('button'); if (!b || lock) return;
    if (b.dataset.c === need[got]) { got++; beep(true); $('wd').innerHTML = draw(); if (got >= need.length) { lock = true; hop(); say(en, 'en'); $('msg').className = 'msg good'; $('msg').textContent = tries ? '拼對了！' : '太棒了，全部拼對！'; done(tries === 0 ? 'i' : hint ? 'h' : 'h') } return }
    tries++; beep(false);
    if (tries === 1) { $('msg').className = 'msg try'; $('msg').textContent = '再試一次！仔細聽' }
    else if (tries === 2) { hint = true; $('msg').className = 'msg try'; $('msg').textContent = '提示：下一個字母是「' + need[got] + '」' }
    else { lock = true; got = need.length; $('wd').innerHTML = draw(); $('msg').className = 'msg try'; $('msg').textContent = '答案是 ' + en + '，等一下再練一次'; say(en, 'en'); done('x') }
  };
}
function finish() {
  var ok = P.first.filter(function (r) { return r === 'i' }).length, tot = P.qs.length, st = ok / tot >= .9 ? 3 : ok / tot >= .6 ? 2 : 1, d = ST.today(), lines = [], b = ST.buddy();
  ST.hist(P.title, P.sid, st, ok, tot);
  (P.newM || []).forEach(function (c) { if (ST.giveExp(b, 10, 'm:' + c)) lines.push('新學會一項，夥伴 EXP +10') });
  var then = function () { summary(st, ok, tot, lines) };
  if (P.kind === 'task') {
    P.task.state = 'done'; var t = ST.post({ ek: 'task:' + d + ':' + P.slot, src: 'learn', cat: 'learn', reason: '完成每日任務：' + SUBN(P.sid), req: 5 }); if (t) lines.unshift('完成任務 +5 點');
    var T = todayTasks(); if (T.items.every(function (x) { return x.state === 'done' })) { T.allDone = true; ST.save(); lines.push('今天的任務全部完成！');
      if (!ST.seen('catch:gc:' + d)) { then = function () { encounter(true, 'gc:' + d, function (r) { var x = ST.giveExp(ST.buddy(), 20, 'tday:' + d); lines.push((r.isNew ? '收服新夥伴「' : '「') + ST.shownName(r.id) + (r.isNew ? '」' : '」又來了 EXP +25')); if (x) lines.push('陪伴夥伴 EXP +20'); summary(st, ok, tot, lines) }) } } }
    ST.save();
  } else if (P.kind === 'extra') {
    var t2 = ST.post({ ek: 'extra:' + d, src: 'learn', cat: 'learn', reason: '完成加練', req: 2 }); if (t2) lines.unshift('加練 +2 點'); if (ST.giveExp(b, 15, 'extra:' + d)) lines.push('陪伴夥伴 EXP +15');
  } else {
    var key = P.key; if (st > (S.stars[key] || 0)) S.stars[key] = st; ST.save();
    var ek = d + '|' + key, can = st >= 2 && !S.enc[ek] && ST.extraLeft() > 0 && Math.random() < (st === 3 ? 1 : .6), why = st < 2 ? '拿到 2 顆星以上，就可能遇到野生夥伴！' : S.enc[ek] ? '這一關今天已經遇過夥伴了' : ST.extraLeft() <= 0 ? '今天遇到夥伴的次數用完了，明天再來！' : '夥伴跑掉了！拿 3 顆星一定抓得到';
    Object.keys(S.enc).forEach(function (k) { if (k.split('|')[0] !== d) delete S.enc[k] }); if (st >= 2) S.enc[ek] = 1; ST.save();
    if (can) then = function () { encounter(false, 'enc:' + ek, function (r) { lines.push((r.isNew ? '收服新夥伴「' : '「') + ST.shownName(r.id) + (r.isNew ? '」' : '」又來了 EXP +25')); summary(st, ok, tot, lines) }) }; else lines.push(why);
  }
  then();
}
function summary(st, ok, tot, lines) {
  var wrongT = P.wrong.map(function (k) { var q = P.qs[k]; return q.word || (q.opts && q.opts[q.a] ? q.opts[q.a].t : '') }).filter(Boolean);
  $('pbar').style.width = '100%';
  var rev = P.mock && P.wrong.length ? '<div class="mockrev"><b>看看寫錯的題目</b>' + P.wrong.map(function (k) { var q = P.qs[k], pk = q.opts[P.picks[k]], ans = q.opts[q.a]; return '<div class="mr"><span>' + esc(q.q) + '</span><small>你選：' + esc(pk ? (pk.t || pk.z) : '—') + '　正確：<b>' + esc(ans.t || ans.z) + '</b></small></div>' }).join('') + '</div>' : '';
  $('stage').innerHTML = '<div class="card center sum"><b style="font-size:22px">' + (st === 3 ? '太厲害了！' : '完成了！') + '</b><div class="big-stars">' + '★'.repeat(st) + '<i>' + '☆'.repeat(3 - st) + '</i></div><p>' + (P.mock ? '答對 ' : '第一次就答對 ') + ok + ' / ' + tot + ' 題</p>' +
    (P.mock ? rev : wrongT.length ? '<p class="note">可以再複習：' + wrongT.map(esc).join('、') + '</p>' : '') + '<div class="lines">' + (lines.length ? lines.map(function (l) { return '<div>' + esc(l) + '</div>' }).join('') : '<div>這次是練習，夥伴陪你一起變強！</div>') + '</div>' +
    '<div class="row2">' + (P.kind === 'task' ? '' : '<button class="btn" id="again">再練一輪</button>') + '<button class="btn ghost" id="back">回去</button></div></div>';
  $('back').onclick = quit; if ($('again')) $('again').onclick = function () { var c = P; play(Object.assign({}, c, { qs: CURR.questions(c.sid, { n: c.qs.length, units: c.kind === 'free' ? [c.key.slice(2)] : c.kind === 'exam' ? examUnits(c.sid) : null, prefer: c.kind === 'free' || c.mock ? '' : 'weak', spellMax: c.mock ? 0 : 3 }), task: null })) };
}
function encounter(guaranteed, ek, cb) {
  var id = ST.rollMon(guaranteed), ov = sheet('<div class="enc"><div class="encs" style="background-image:url(../art/camp_' + timeSlot() + '.jpg)"><span class="pal bob" style="--s:150px;width:150px"><span class="pic" id="ep"><span class="shadow"></span>' + monPic(id, { sil: true }) + '</span></span></div><b id="eb">' + (guaranteed ? '完成任務的獎勵：有夥伴來找你了！' : '野生夥伴出現了！') + '</b><button class="btn" id="cb">收服！</button></div>');
  ov.querySelector('.x').hidden = true;
  $('cb').onclick = function () { $('cb').disabled = true; playFx($('ep'), 'fx_catch', 220, 1200);
    setTimeout(function () { var r = ST.doCatch(id, ek) || { id: id, isNew: false }; $('ep').innerHTML = '<span class="shadow"></span>' + monPic(id); playFx($('ep'), 'fx_confetti', 240, 1400); beep(true);
      var i = ST.info(id); $('eb').textContent = r.isNew ? '收服了「' + ST.shownName(id) + '」！' : '「' + ST.shownName(id) + '」又來找你了！EXP +25'; if (r.isNew && i.d) $('eb').insertAdjacentHTML('afterend', '<p class="note">' + esc(i.d) + '</p>');
      if (r.evo) setTimeout(function () { playFx($('ep'), 'fx_evolve', 240, 1500); $('ep').innerHTML = '<span class="shadow"></span>' + monPic(id); $('eb').textContent = '「' + i.n + '」進化成「' + i.e + '」了！' }, 1200);
      $('cb').outerHTML = '<button class="btn" id="cn">太好了！</button>'; $('cn').onclick = function () { ov.remove(); cb(r) } }, 900) };
}

/* ---------- 啟動 ---------- */
document.querySelectorAll('.tabbar button').forEach(function (b) { b.onclick = function () { nav(b.dataset.v) } });
$('ptsb').onclick = function () { ledger('all') }; $('helpb').onclick = function () { howto('pal') }; $('pquit').onclick = function () { if (P && P.task && !confirm('先離開嗎？做到一半的任務會保留，下次可以繼續。')) return; quit() };
if (!S.migrated && localStorage.getItem('aliang-rocket-v1') && !S.tx.length) $('mig').hidden = false;
window.onSynced = function () { if (!P) render() };
loadLocal(function () { render() });
