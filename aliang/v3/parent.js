/* V3 家長區 */
var S = ST.S, TAB = 'today';
var SUBN = function (id) { var s = CURR.subj(id); return s ? s.n : id };
var WD = ['日', '一', '二', '三', '四', '五', '六'];

/* ---------- PIN 門 ---------- */
function gate() {
  // 已登入雲端：改用雲端帳號密碼，由 Supabase 伺服器驗證（不是只靠前端 PIN）；離線時才退回 PIN
  var cloud = !!SY.auth() && navigator.onLine, pin = $('pin');
  $('gate').hidden = false; $('app').hidden = true; pin.value = ''; $('ghint').textContent = cloud ? '請輸入雲端帳號（' + (SY.auth().email || '') + '）的密碼' : '請輸入家長密碼';
  pin.type = 'password'; pin.inputMode = cloud ? 'text' : 'numeric'; pin.maxLength = cloud ? 100 : 8; pin.focus();
  var open = function () { $('gate').hidden = true; $('app').hidden = false; $('pmsg').textContent = ''; sessionStorage.setItem('al3p', '1'); draw() };
  $('pgo').onclick = function () { var v = pin.value; pin.value = '';
    if (!cloud) { if (ST.pinOk(v)) open(); else $('pmsg').textContent = '密碼不對'; return }
    $('pmsg').textContent = '確認中…'; SY.verify(v).then(open, function (e) { $('pmsg').textContent = /Invalid login/.test(e.message) ? '密碼不對' : '暫時無法驗證：' + e.message }) };
  $('pin').onkeydown = function (e) { if (e.key === 'Enter') $('pgo').click() };
}
function tabs() { document.querySelectorAll('.ptabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.t === TAB); b.onclick = function () { TAB = b.dataset.t; draw(); window.scrollTo(0, 0) } }) }
function draw() { tabs(); var pend = S.red.filter(function (r) { return r.st === 'pending' }).length; $('pbadge').textContent = pend ? pend : ''; ({ today: pToday, pals: pPals, pts: pPts, learn: pLearn, set: pSet, pack: pPack, sys: pSys })[TAB]() }
function box(t, h) { return '<section class="card pbox"><h3>' + t + '</h3>' + h + '</section>' }

/* ---------- 今日概況 ---------- */
function pToday() {
  var d = ST.today(), T = S.tasks[d], tx = S.tx.filter(function (t) { return t.d === d }), gain = 0, loss = 0; tx.forEach(function (t) { if (t.amt > 0) gain += t.amt; else loss += t.amt });
  var hs = S.hist.filter(function (h) { return h.d === d }), pend = S.red.filter(function (r) { return r.st === 'pending' });
  $('pm').innerHTML = box('今天 ' + d.slice(5).replace('-', '/') + '（' + WD[new Date(d + 'T12:00:00').getDay()] + '）',
    '<div class="kpis"><div><b>' + ST.balance() + '</b><small>目前點數</small></div><div><b>+' + gain + ' / ' + loss + '</b><small>今天加／扣</small></div><div><b>' + ST.minutes() + ' 分</b><small>今天練習</small></div></div>' +
    '<p>每日任務：' + (T ? T.items.map(function (x) { return SUBN(x.subj) + (x.state === 'done' ? ' ✅' : x.state === 'doing' ? ' 進行中' : ' 未開始') }).join('、') : '今天還沒打開') + '</p>' +
    (pend.length ? '<p class="warn">有 ' + pend.length + ' 個兌換申請等你確認 → <button class="lnk" id="gopts">去處理</button></p>' : '') +
    (ST.examsSoon().length ? '<p>考前模式：' + ST.examsSoon().map(function (e) { return SUBN(e.subj) + (e.days ? ' 還有 ' + e.days + ' 天' : ' 今天') }).join('、') + '</p>' : '')) +
    box('今天的練習', '<ul class="plist">' + (hs.map(function (h) { return '<li>' + h.h + '　' + esc(h.n) + '　' + '★'.repeat(h.st) + '　' + h.ok + '/' + h.tot + '</li>' }).join('') || '<li>還沒有練習</li>') + '</ul>') +
    box('今天的點數', ledgerHtml(tx.slice().reverse()));
  bindLedger(); if ($('gopts')) $('gopts').onclick = function () { TAB = 'pts'; draw() };
}

/* ---------- 點數與獎品 ---------- */
function ledgerHtml(L) { return '<ul class="plist ledger">' + (L.map(function (t) { return '<li><span class="lt">' + fmtTs(t.at) + '<br><small>' + esc(CATN[t.cat] || t.cat) + '</small></span><span class="lr">' + esc(t.reason) + (t.req !== t.amt ? '<br><small>申請 ' + t.req + '，實際 ' + t.amt + '（點數不足）</small>' : '') + (t.revBy ? '<br><small>已撤銷</small>' : '') + '</span><b class="' + (t.amt < 0 ? 'neg' : 'posi') + '">' + (t.amt > 0 ? '+' : '') + t.amt + '</b>' + (!t.revBy && t.src !== 'reversal' && t.amt !== 0 ? '<button class="lnk" data-rev="' + t.id + '">撤銷</button>' : '') + '</li>' }).join('') || '<li>沒有紀錄</li>') + '</ul>' }
function bindLedger() { document.querySelectorAll('[data-rev]').forEach(function (b) { b.onclick = function () { var t = S.tx.filter(function (x) { return x.id === b.dataset.rev })[0]; var rid = t.ek && t.ek.indexOf('redeem:') === 0 ? t.ek.slice(7) : '', r = rid ? byId(S.red, rid) : null;
    if (!confirm('撤銷「' + t.reason + '」（' + t.amt + ' 點）？會新增一筆反向紀錄' + (r ? '，兌換改成「已退回點數」，獎品數量加回去' : '') + '。')) return;
    if (ST.reverse(t.id) && r) { r.st = 'refunded'; r.done = Date.now(); ST.emit('redeem', { id: r.id, st: 'refunded' }); ST.save() } draw() } }) }
function pPts() {
  var cats = ['honest', 'respect', 'self', 'grow'], pend = S.red.filter(function (r) { return r.st === 'pending' || r.st === 'approved' });
  $('pm').innerHTML = box('目前 ' + ST.balance() + ' 點', '<p class="small">扣到 0 為止，不會變負數；撤銷會留下紀錄。</p>') +
    box('兌換申請', pend.length ? '<ul class="plist">' + pend.map(function (r) { return '<li class="redli"><span>' + fmtTs(r.at) + '<br><b>' + esc(r.n) + '</b>（' + r.c + ' 點）</span>' + (r.st === 'pending' ? '<button class="pbtn sm" data-ap="' + r.id + '">核准</button><button class="pbtn sm ghost" data-rj="' + r.id + '">不核准</button>' : '<button class="pbtn sm" data-dl="' + r.id + '">已給了</button>') + '</li>' }).join('') + '</ul>' : '<p class="small">沒有待處理的申請</p>') +
    box('生活表現加／扣點', cats.map(function (c) { return '<p class="catn">' + CATN[c] + '</p><div class="tpls">' + S.tpl.filter(function (t) { return t.on && t.cat === c }).map(function (t) { return '<button class="tpl ' + (t.d < 0 ? 'm' : 'p') + '" data-tp="' + t.id + '">' + esc(t.label) + '<b>' + (t.d > 0 ? '+' : '') + t.d + '</b></button>' }).join('') + '</div>' }).join('') +
      '<p class="catn">自訂</p><div class="row"><input id="camt" type="number" inputmode="numeric" placeholder="點數，扣點打負數"><input id="crsn" placeholder="具體原因（必填）"></div><button class="pbtn" id="cgo">送出</button>') +
    box('點數明細', ledgerHtml(S.tx.slice().reverse().slice(0, 50))) +
    box('管理加扣點項目', '<div id="tpll">' + S.tpl.map(function (t, i) { return '<div class="row tplrow"><select data-g="cat" data-i="' + i + '">' + ['honest', 'respect', 'self', 'grow', 'other'].map(function (c) { return '<option value="' + c + '"' + (c === t.cat ? ' selected' : '') + '>' + CATN[c] + '</option>' }).join('') + '</select><input data-g="label" data-i="' + i + '" value="' + esc(t.label) + '"><input data-g="d" data-i="' + i + '" type="number" class="num" value="' + t.d + '"><label><input type="checkbox" data-g="on" data-i="' + i + '"' + (t.on ? ' checked' : '') + '>使用</label></div>' }).join('') + '</div><p class="small">扣點打負數；不用的取消勾選（舊紀錄不受影響）。</p><div class="row"><button class="pbtn ghost" id="tadd">新增項目</button><button class="pbtn" id="tsave">儲存</button></div><p class="small" id="tmsg"></p>') +
    box('獎品管理', '<div id="shopl">' + S.shop.map(function (r, i) { return '<div class="row shoprow"><input data-f="n" data-i="' + i + '" value="' + esc(r.n) + '"><input data-f="c" data-i="' + i + '" type="number" value="' + r.c + '" class="num"><input data-f="qty" data-i="' + i + '" type="number" placeholder="數量" value="' + (r.qty == null ? '' : ST.stockLeft(r)) + '" class="num"><label><input type="checkbox" data-f="on" data-i="' + i + '"' + (r.on ? ' checked' : '') + '>上架</label></div>' }).join('') + '</div><div class="row"><button class="pbtn ghost" id="sadd">新增獎品</button><button class="pbtn" id="ssave">儲存</button></div><p class="small" id="smsg"></p>');
  bindLedger();
  document.querySelectorAll('[data-tp]').forEach(function (b) { b.onclick = function () { var t = S.tpl.filter(function (x) { return x.id === b.dataset.tp })[0]; if (!t.d) { $('crsn').focus(); return } confirmPost(t.d, t.label, t.cat) } });
  $('cgo').onclick = function () { var a = parseInt($('camt').value, 10), r = $('crsn').value.trim(); if (!a) { alert('請輸入點數'); return } if (!r) { alert('請寫具體原因'); return } confirmPost(a, r, 'other') };
  document.querySelectorAll('[data-ap]').forEach(function (b) { b.onclick = function () { approve(b.dataset.ap) } });
  document.querySelectorAll('[data-rj]').forEach(function (b) { b.onclick = function () { var r = byId(S.red, b.dataset.rj); if (r.st !== 'pending') { draw(); return } r.st = 'rejected'; r.done = Date.now(); ST.emit('redeem', { id: r.id, st: 'rejected' }); ST.save(); draw() } });
  document.querySelectorAll('[data-dl]').forEach(function (b) { b.onclick = function () { var r = byId(S.red, b.dataset.dl); if (r.st !== 'approved') { draw(); return } r.st = 'delivered'; r.done = Date.now(); ST.emit('redeem', { id: r.id, st: 'delivered' }); ST.save(); draw() } });
  var readTpl = function () { document.querySelectorAll('#tpll [data-g]').forEach(function (el) { var t = S.tpl[+el.dataset.i], g = el.dataset.g; if (g === 'on') t.on = el.checked; else if (g === 'd') t.d = parseInt(el.value, 10) || 0; else if (g === 'label') t.label = el.value.trim() || t.label; else t.cat = el.value }) };
  $('tadd').onclick = function () { readTpl(); S.tpl.push({ id: 't' + ST.uid(), cat: 'grow', label: '新的項目', d: 2, on: true }); ST.touch(); ST.save(); draw() };
  $('tsave').onclick = function () { readTpl(); ST.touch(); ST.save(); draw() };
  $('sadd').onclick = function () { readShop(); S.shop.push({ id: 'r' + ST.uid(), n: '新獎品', c: 30, on: true, qty: null }); ST.touch(); ST.save(); draw() };
  $('ssave').onclick = function () { readShop(); ST.touch(); ST.save(); $('smsg').textContent = '已儲存' };
}
function byId(a, id) { return a.filter(function (x) { return x.id === id })[0] }
function readShop() { document.querySelectorAll('#shopl [data-f]').forEach(function (el) { var r = S.shop[+el.dataset.i], f = el.dataset.f; if (f === 'on') r.on = el.checked; else if (f === 'n') r.n = el.value.trim() || r.n; else if (f === 'c') r.c = Math.max(1, parseInt(el.value, 10) || r.c); else ST.setStock(r, el.value === '' ? null : Math.max(0, parseInt(el.value, 10) || 0)) }) }
function confirmPost(amt, reason, cat) {
  var bal = ST.balance(), real = amt < 0 ? -Math.min(-amt, bal) : amt;
  var sh = sheet('<b style="font-size:19px">' + (amt < 0 ? '扣點' : '加點') + '：' + esc(reason) + '</b><p>' + (amt < 0 ? '預計扣 ' + (-amt) + '，目前 ' + bal + ' 點，實際扣 ' + (-real) + '，扣完剩 ' + (bal + real) : '加 ' + amt + ' 點，加完 ' + (bal + amt)) + '</p>' +
    '<label class="small"><input type="checkbox" id="nt" checked> 讓阿兩下次打開時看到通知（多筆會一起列出，他按「我知道了」才消失）</label><div class="row"><button class="pbtn" id="cy">確定</button><button class="pbtn ghost" id="cn">取消</button></div>');
  $('cn').onclick = function () { sh.remove() };
  $('cy').onclick = function () { var t = ST.post({ src: 'behavior', cat: cat, reason: reason, req: amt, actor: 'parent' }); if ($('nt').checked) { S.notices.push({ tx: t.id, amt: t.amt, reason: reason, cat: cat, seen: false, at: Date.now() }); S.notices = ST.trimN(S.notices) } ST.save(); sh.remove(); draw() };
}
function approve(id) {
  var r = byId(S.red, id), it = byId(S.shop, r.rid);
  if (!r || r.st !== 'pending' || ST.seen('redeem:' + r.id)) { draw(); return }
  if (ST.balance() < r.c) { r.st = 'failed'; r.done = Date.now(); ST.save(); alert('點數不夠（現在 ' + ST.balance() + ' 點），這筆改成「點數不足，未兌換」。'); draw(); return }
  if (it && ST.stockLeft(it) === 0) { alert('這個獎品已經沒有數量了'); return }
  if (!confirm('核准用 ' + r.c + ' 點換「' + r.n + '」？')) return;
  ST.post({ ek: 'redeem:' + r.id, src: 'shop', cat: 'shop', reason: '兌換：' + r.n, req: -r.c, actor: 'parent' });
  r.st = 'approved'; r.done = Date.now(); ST.emit('redeem', { id: r.id, st: 'approved' }); ST.save(); draw();
}

/* ---------- 夥伴管理：換圖、改名、新增（圖片只存這台裝置） ---------- */
function pPals() {
  var L = ST.allMons(true), RN = ['', '常見', '稀有', '傳說'];
  var row = function (m) { var id = m[0], i = ST.info(id), cu = (S.mons || []).filter(function (x) { return x.id === id })[0];
    return '<li class="mli"><span class="mpic"><span>' + monPic(id, { evo: false }) + '</span><span>' + monPic(id, { evo: true }) + '</span></span><span class="mt"><b>' + esc(i.n) + ' → ' + esc(i.e) + '</b><small>' + RN[m[6]] + (ST.caught(id) ? '・已收服 Lv.' + ST.level(id) : '・還沒收服') + (cu ? (cu.on ? '・開放中' : '・<b class="neg">先不開放</b>') : '') + '</small></span><button class="lnk" data-me="' + id + '">編輯</button></li>' };
  $('pm').innerHTML = box('夥伴（' + L.length + ' 隻）', '<p class="small">圖片只存在<b>這台裝置</b>，不會上傳雲端或網站；別台裝置會顯示替代圖示。名字會同步。</p><ul class="plist">' + L.map(row).join('') + '</ul><button class="pbtn" id="madd">＋ 新增夥伴</button>');
  document.querySelectorAll('[data-me]').forEach(function (b) { b.onclick = function () { editMon(b.dataset.me) } });
  $('madd').onclick = function () { editMon(null) };
}
function editMon(id) {
  var isNew = !id, cu = id ? (S.mons || []).filter(function (x) { return x.id === id })[0] : null, i = id ? ST.info(id) : { n: '', e: '', d: '' }, r = cu ? cu.r : id ? ST.allMons(true).filter(function (m) { return m[0] === id })[0][6] : 1;
  var sh = sheet('<div class="mform"><b style="font-size:19px">' + (isNew ? '新增夥伴' : '編輯：' + esc(i.n)) + '</b>' +
    '<label>名字</label><input id="mn" value="' + esc(i.n) + '" maxlength="12">' +
    '<label>進化後的名字</label><input id="me" value="' + esc(i.e === i.n && isNew ? '' : i.e) + '" maxlength="12" placeholder="沒有就留空＝同名字">' +
    '<label>一句介紹（收服時顯示，可留空）</label><input id="md" value="' + esc(i.d || '') + '" maxlength="40">' +
    (isNew || cu ? '<label>稀有度</label><select id="mr"><option value="1"' + (r === 1 ? ' selected' : '') + '>常見</option><option value="2"' + (r === 2 ? ' selected' : '') + '>稀有</option><option value="3"' + (r === 3 ? ' selected' : '') + '>傳說</option></select><label><input type="checkbox" id="mon"' + (!cu || cu.on ? ' checked' : '') + ' style="width:auto"> 開放（孩子可以遇到）</label>' : '') +
    '<label>一般型態圖片</label><input type="file" id="mf1" accept="image/*"><label>進化型態圖片（可留空）</label><input type="file" id="mf2" accept="image/*">' +
    '<div class="row"><button class="pbtn" id="msave">儲存</button><button class="pbtn ghost" id="mcan">取消</button></div><p class="small" id="mmsg"></p></div>');
  $('mcan').onclick = function () { sh.remove() };
  $('msave').onclick = function () {
    var n = $('mn').value.trim(), e = $('me').value.trim(), d = $('md').value.trim(); if (!n) { $('mmsg').textContent = '請輸入名字'; return }
    if (isNew) { var k = 1; while (ST.allMons(true).some(function (m) { return m[0] === 'n' + ('0' + k).slice(-2) })) k++; id = 'n' + ('0' + k).slice(-2); S.mons = (S.mons || []).concat([{ id: id, n: n, e: e || n, r: +$('mr').value, on: $('mon').checked, emoji: '⭐', color: ['#f4a261', '#90be6d', '#4cc9f0', '#c77dff', '#ff8fab'][k % 5], at: Date.now() }]) }
    else if (cu) { cu.n = n; cu.e = e || n; cu.r = +$('mr').value; cu.on = $('mon').checked }
    S.comp.names[id] = Object.assign({}, S.comp.names[id] || {}, { n: n, e: e || n, d: d, t: i.t || '' });
    ST.touch(); ST.save(); ST.emit('mon', { id: id });
    var f1 = $('mf1').files[0], f2 = $('mf2').files[0], jobs = []; if (f1) jobs.push(putLocal(id, f1)); if (f2) jobs.push(putLocal(id + 'e', f2));
    $('mmsg').textContent = jobs.length ? '存圖片中…' : ''; Promise.all(jobs).then(function () { sh.remove(); draw() }, function (er) { $('mmsg').textContent = er.message });
  };
}

/* ---------- 學習與成長 ---------- */
function pLearn() {
  var rows = CURR.SUBJ.map(function (s) { var c = Object.keys(S.mastery).filter(function (k) { return k.indexOf(s.id + ':') === 0 }), n = { mastered: 0, practice: 0, review: 0 }; c.forEach(function (k) { n[ST.status(k)]++ }); return '<tr><td>' + s.icon + ' ' + s.n + '</td><td>' + n.mastered + '</td><td>' + n.practice + '</td><td>' + n.review + '</td></tr>' }).join('');
  var weak = Object.keys(S.mastery).filter(function (k) { return ST.status(k) === 'review' }).map(function (k) { var r = ST.recs(k); return [k, r.filter(function (x) { return x[1] !== 'i' }).length] }).sort(function (a, b) { return b[1] - a[1] }).slice(0, 12);
  var days = []; for (var i = 6; i >= 0; i--) { var dd = new Date(Date.now() - i * 864e5), d = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(dd); days.push(d) }
  var beh = {}; S.tx.filter(function (t) { return t.src === 'behavior' && !t.revBy && ST.dnum(t.d) > ST.dnum(ST.today()) - 30 }).forEach(function (t) { var b = beh[t.cat] = beh[t.cat] || [0, 0]; if (t.amt > 0) b[0] += t.amt; else b[1] += t.amt });
  $('pm').innerHTML = box('熟練度', '<table class="ptab"><tr><th>科目</th><th>精熟</th><th>練習中</th><th>要複習</th></tr>' + rows + '</table><p class="small">精熟＝最近連續至少 3 次自己答對，而且分在 2 天以上。</p>') +
    box('最需要複習', '<ul class="plist">' + (weak.map(function (w) { return '<li>' + esc(cname(w[0])) + '　<small>錯 ' + w[1] + ' 次</small></li>' }).join('') || '<li>目前沒有</li>') + '</ul>') +
    box('最近 7 天', '<table class="ptab"><tr><th>日期</th><th>任務</th><th>練習</th><th>分鐘</th></tr>' + days.map(function (d) { var T = S.tasks[d]; return '<tr><td>' + d.slice(5).replace('-', '/') + '</td><td>' + (T ? T.items.filter(function (x) { return x.state === 'done' }).length + '/' + T.items.length : '—') + '</td><td>' + S.hist.filter(function (h) { return h.d === d }).length + '</td><td>' + ST.minutes(d) + '</td></tr>' }).join('') + '</table>') +
    box('生活表現（近 30 天）', '<table class="ptab"><tr><th>類別</th><th>加</th><th>扣</th></tr>' + (['honest', 'respect', 'self', 'grow', 'other'].map(function (c) { var b = beh[c] || [0, 0]; return '<tr><td>' + CATN[c] + '</td><td>+' + b[0] + '</td><td>' + b[1] + '</td></tr>' }).join('')) + '</table>');
}
function cname(k) { var p = k.split(':'); if (p[0] === 'en') return p[1] + '（' + ({ L: '聽', M: '意思', S: '拼字' }[p[2]] || p[2]) + '）'; return SUBN(p[0]) + '：' + (p.slice(1).filter(Boolean).join(' ') || '一般') }

/* ---------- 任務設定 ---------- */
function pSet() {
  var opt = function (v) { return ['en', 'zh', 'math', 'life', 'review'].map(function (s) { return '<option value="' + s + '"' + (s === v ? ' selected' : '') + '>' + (s === 'review' ? '弱點複習' : SUBN(s)) + '</option>' }).join('') };
  $('pm').innerHTML = box('每週任務（每天 2 項）', [1, 2, 3, 4, 5, 6, 0].map(function (w) { var p = S.set.plan[w]; return '<div class="row plan"><span>週' + WD[w] + '</span><select data-w="' + w + '" data-k="0">' + opt(p[0]) + '</select><select data-w="' + w + '" data-k="1">' + opt(p[1]) + '</select></div>' }).join('') + '<p class="small">考前 7 天內，第二項會自動換成最近要考的科目。</p>') +
    box('題量與時間', '<div class="row"><label>每項題數<input id="perTask" type="number" class="num" value="' + S.set.perTask + '"></label><label>拼字最多<input id="spellMax" type="number" class="num" value="' + S.set.spellMax + '"></label></div><div class="row"><label>每天建議分鐘（0＝不限）<input id="min" type="number" class="num" value="' + S.set.min + '"></label></div><label><input type="checkbox" id="allowMore"' + (S.set.allowMore ? ' checked' : '') + '> 時間到可以選擇把這輪做完</label>') +
    box('考試日期與範圍', S.exams.map(function (e, i) { var us = CURR.units(e.subj), sel = e.units && e.units.length ? us.filter(function (u) { return e.units.indexOf(u.key) >= 0 }).map(function (u) { return u.t }).join('、') : '全部單元'; return '<div class="row"><span style="min-width:48px">' + SUBN(e.subj) + '</span><input type="date" data-ex="' + i + '" value="' + e.date + '"><label><input type="checkbox" data-exon="' + i + '"' + (e.on ? ' checked' : '') + '>啟用</label><button class="lnk" data-del="' + i + '">刪除</button></div><p class="small">範圍：' + esc(sel) + '　<button class="lnk" data-scope="' + i + '">選課次／週次</button></p>' }).join('') + '<div class="row"><select id="nexs">' + CURR.SUBJ.map(function (s) { return '<option value="' + s.id + '">' + s.n + '</option>' }).join('') + '</select><button class="pbtn ghost" id="nexa">新增考試</button></div>') +
    '<button class="pbtn" id="setsave">儲存設定</button><p class="small center" id="setmsg"></p>';
  document.querySelectorAll('[data-scope]').forEach(function (b) { b.onclick = function () { var e = S.exams[+b.dataset.scope], us = CURR.units(e.subj), cur = e.units || [];
    var sh = sheet('<b>' + SUBN(e.subj) + ' 考試範圍</b><p class="small">都不勾＝全部單元。考前 7 天的每日任務、考前挑戰、模擬考都只出勾選的範圍。</p><div class="scl">' + us.map(function (u) { return '<label><input type="checkbox" value="' + esc(u.key) + '"' + (cur.indexOf(u.key) >= 0 ? ' checked' : '') + '> ' + esc(u.t) + '</label>' }).join('') + '</div><button class="pbtn" id="scok">確定</button>');
    $('scok').onclick = function () { e.units = [].slice.call(sh.querySelectorAll('.scl input:checked')).map(function (x) { return x.value }); ST.touch(); ST.save(); sh.remove(); draw() } } });
  document.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { if (!confirm('刪除這場考試？')) return; S.exams.splice(+b.dataset.del, 1); ST.touch(); ST.save(); draw() } });
  $('nexa').onclick = function () { S.exams.push({ id: 'e' + ST.uid(), subj: $('nexs').value, date: ST.today(), on: true, units: [] }); ST.touch(); ST.save(); draw() };
  $('setsave').onclick = function () {
    document.querySelectorAll('[data-w]').forEach(function (s) { S.set.plan[s.dataset.w][+s.dataset.k] = s.value });
    S.set.perTask = Math.min(15, Math.max(3, +$('perTask').value || 6)); S.set.spellMax = Math.min(10, Math.max(0, +$('spellMax').value)); S.set.min = Math.max(0, +$('min').value || 0); S.set.allowMore = $('allowMore').checked;
    document.querySelectorAll('[data-ex]').forEach(function (el) { S.exams[+el.dataset.ex].date = el.value }); document.querySelectorAll('[data-exon]').forEach(function (el) { S.exams[+el.dataset.exon].on = el.checked });
    ST.emit('settings', {}); ST.touch(); ST.save(); $('setmsg').textContent = '已儲存（已經開始的今日任務不會改，明天生效）';
  };
}

/* ---------- 教材管理 ---------- */
function pPack() {
  var SN = { active: '使用中', draft: '草稿', archived: '封存' };
  $('pm').innerHTML = box('教材包', '<ul class="plist">' + CURR.allPacks().map(function (p) { var st = CURR.pstatus(p); return '<li class="packli"><span><b>' + esc(p.name) + '</b><br><small>' + SUBN(p.subj) + ' · ' + esc(p.term) + ' · ' + esc(p.publisher) + ' · ' + p.units.length + ' 單元' + (p.general ? ' · 一般練習' : '') + (p.version ? ' · v' + p.version : '') + '</small></span><select data-pk="' + esc(p.id) + '">' + ['active', 'draft', 'archived'].map(function (s) { return '<option value="' + s + '"' + (s === st ? ' selected' : '') + '>' + SN[s] + '</option>' }).join('') + '</select><button class="lnk" data-pv="' + esc(p.id) + '">試看</button></li>' }).join('') + '</ul><p class="small">教材和孩子的存檔分開；封存教材不會刪掉學習紀錄。</p>') +
    box('匯入教材（JSON）', '<p class="small">格式依架構書 8.2，第一版支援單選題。匯入後是「草稿」，試看沒問題再改成「使用中」。</p><input type="file" id="jf" accept=".json,application/json"><textarea id="jt" rows="5" placeholder="或把 JSON 貼在這裡"></textarea><button class="pbtn" id="jgo">檢查並匯入</button><div id="jrep"></div>');
  document.querySelectorAll('[data-pk]').forEach(function (s) { s.onchange = function () { ST.touch(); S.packs[s.dataset.pk] = s.value; ST.emit('pack', { id: s.dataset.pk, st: s.value }); ST.save() } });
  document.querySelectorAll('[data-pv]').forEach(function (b) { b.onclick = function () { var p = CURR.allPacks().filter(function (x) { return x.id === b.dataset.pv })[0], old = S.packs[p.id]; S.packs[p.id] = 'active'; var qs = CURR.questions(p.subj, { n: 5, units: p.units.map(function (u) { return p.id + '/' + u.id }), spellMax: 1 }); if (old === undefined) delete S.packs[p.id]; else S.packs[p.id] = old; sheet('<b>' + esc(p.name) + ' 試看 5 題</b><ol class="pv">' + qs.map(function (q) { return '<li>' + esc(q.q) + (q.zh ? '（' + esc(q.zh) + '）' : '') + '<br><small>答案：' + esc(q.type === 'spell' ? q.word : (q.opts[q.a].t || q.opts[q.a].z)) + '</small></li>' }).join('') + '</ol>') } });
  $('jf').onchange = function () { var f = $('jf').files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { $('jt').value = r.result }; r.readAsText(f) };
  $('jgo').onclick = function () { var v = CURR.validate($('jt').value); if (v.ok && v.mode !== 'same') { ST.touch(); CURR.importPack(v.j) }
    $('jrep').innerHTML = '<div class="rep ' + (v.ok ? 'ok' : 'bad') + '">' + (v.ok ? (v.mode === 'same' ? '內容和現有版本一樣，沒有變動。' : '匯入成功（草稿）：' + v.nU + ' 個單元' + (v.nQ ? '、' + v.nQ + ' 題' : '') + (v.nW ? '、' + v.nW + ' 個單字' : '') + (v.mode === 'upgrade' ? '，已升級版本' : '') + (v.bridged && v.bridged.length ? '；熟練度已銜接 ' + v.bridged.length + ' 個概念' : '')) : '沒有匯入，請修正：') + '<ul>' + (v.err || []).concat((v.warn || []).map(function (w) { return '提醒：' + w })).map(function (e) { return '<li>' + esc(e) + '</li>' }).join('') + '</ul></div>'; if (v.ok) setTimeout(pPack, 1500) };
}

/* ---------- 系統管理 ---------- */
function v2Data() { try { return { S: JSON.parse(localStorage.getItem('aliang-rocket-v1')), V: JSON.parse(localStorage.getItem('aliang-v2')) || {} } } catch (e) { return { S: null, V: {} } } }
function migPlan() {
  var d = v2Data(), O = d.S; if (!O) return null;
  var dex = O.dex || {}, ids = Object.keys(dex).filter(function (k) { return dex[k] > 0 }), lock = {}, mx = O.mx || {};
  ids.forEach(function (id) { var e = (dex[id] - 1) * ST.PER + (mx[id] || 0); if (dex[id] >= 3 || Math.min(10, 1 + Math.floor(e / ST.PER)) >= 5) lock[id] = 1 });
  var ab = O.ab || {}, m = {}; Object.keys(ab).forEach(function (w) { Object.keys(ab[w] || {}).forEach(function (k) { if (Array.isArray(ab[w][k]) && ab[w][k].length) m['en:' + w + ':' + k] = ab[w][k] }) });
  return { O: O, V: d.V, pts: +O.pts || 0, ids: ids, lock: lock, m: m, shop: Array.isArray(O.shop) ? O.shop : null, log: O.log || [], hist: O.hist || [], hash: ST.h32(JSON.stringify([O.pts, O.dex, Object.keys(m).length, (O.log || []).length])) };
}
function doMigrate(P) {
  var O = P.O;
  if (P.pts > 0) ST.post({ ek: 'migrate:' + P.hash, src: 'migrate', cat: 'migrate', reason: 'V2 初始移轉餘額', req: P.pts, actor: 'parent' });
  var B = S.comp.base = S.comp.base || { dex: {}, mx: {} };
  P.ids.forEach(function (id) { B.dex[id] = Math.max(B.dex[id] || 0, O.dex[id]); B.mx[id] = Math.max(B.mx[id] || 0, (O.mx || {})[id] || 0); if (P.lock[id]) S.comp.evoLock[id] = 1; if ((O.names || {})[id]) S.comp.names[id] = O.names[id] });
  if (O.buddy && O.dex[O.buddy]) S.comp.buddy = O.buddy; if (Array.isArray(P.V.camp)) S.comp.camp = P.V.camp.slice(0, 5); if (Array.isArray(P.V.decor)) S.comp.decor = P.V.decor.slice();
  Object.keys(P.m).forEach(function (k) { var a = S.mastery[k] || [], seen = {}; a.concat(P.m[k]).forEach(function (r) { seen[r[0] + r[1]] = r }); S.mastery[k] = Object.keys(seen).map(function (x) { return seen[x] }).sort(function (a, b) { return a[0] - b[0] }) });
  if (P.shop) S.shop = P.shop.map(function (r, i) { return { id: 'v2r' + i, n: r.n, c: r.c, on: r.on !== false, qty: null } });
  P.log.forEach(function (l, i) { S.red.push({ id: 'v2l' + i, n: l.n, c: l.c, st: 'delivered', at: Date.parse((l.d || '').replace(' ', 'T')) || Date.now(), v2: 1 }) });
  P.hist.forEach(function (h) { S.hist.push(Object.assign({ v2: 1 }, h)) });
  if (O.pin && O.pin !== '0000' && !S.set.pinH) ST.setPin(O.pin);
  ST.recalc(); S.migrated = { at: Date.now(), hash: P.hash, pts: P.pts, pals: P.ids.length, concepts: Object.keys(P.m).length }; ST.emit('migrate', S.migrated); ST.save();
}
function pSys() {
  var P = migPlan(), M = S.migrated;
  $('pm').innerHTML = box('從 V2 轉移紀錄', M ? '<p>已在 ' + fmtTs(M.at) + ' 轉移：' + M.pts + ' 點、' + M.pals + ' 隻夥伴、' + M.concepts + ' 個單字熟練度。V2 資料沒有被改動。</p>' : P ? '<p>這台裝置的 V2 紀錄：</p><ul class="plist"><li>點數 ' + P.pts + '（轉成一筆「V2 初始移轉餘額」）</li><li>夥伴 ' + P.ids.length + ' 隻（其中 ' + Object.keys(P.lock).length + ' 隻已進化，保持進化）</li><li>單字熟練度 ' + Object.keys(P.m).length + ' 筆</li><li>兌換紀錄 ' + P.log.length + ' 筆、練習紀錄 ' + P.hist.length + ' 筆</li></ul><p class="small">只讀取 V2，不會改動或刪除 V2 資料；同一份資料重按不會重複加點。</p><button class="pbtn" id="mig">確認轉移</button>' : '<p class="small">這台裝置沒有 V2 紀錄。</p>') +
    box('備份與還原', '<div class="row"><button class="pbtn" id="bkf">下載備份檔</button><button class="pbtn ghost" id="bkc">複製備份碼</button></div><p class="small">上次備份：' + (S.lastBk ? fmtTs(S.lastBk) : '還沒有') + '</p><textarea id="rst" rows="3" placeholder="貼上備份碼（AL3: 開頭）"></textarea><input type="file" id="rsf" accept=".json"><button class="pbtn ghost" id="rsgo">還原</button><p class="small" id="bkm"></p>') +
    box('雲端同步', cloudHtml()) +
    box('聲音與密碼', '<label><input type="checkbox" id="snd"' + (S.set.snd ? ' checked' : '') + '> 答題音效</label><div class="row"><input id="np1" type="password" inputmode="numeric" autocomplete="new-password" placeholder="新密碼（4–8 位數字）"><input id="np2" type="password" inputmode="numeric" autocomplete="new-password" placeholder="再輸入一次"></div><button class="pbtn ghost" id="pinsave">更改家長密碼</button><p class="small" id="pinm"></p>') +
    box('今天重來', '<p class="small">只清掉今天的任務進度（點數、夥伴不動），用在任務出錯時。</p><button class="pbtn ghost" id="rtoday">重設今天的任務</button>');
  bindCloud();
  if ($('mig')) $('mig').onclick = function () { if (!confirm('把 V2 紀錄轉到 V3？')) return; doMigrate(P); ST.touch(); ST.save(); draw() };
  $('snd').onchange = function () { S.set.snd = $('snd').checked ? 1 : 0; ST.touch(); ST.save() };
  $('pinsave').onclick = function () { var a = $('np1').value, b = $('np2').value; $('np1').value = $('np2').value = ''; if (!/^\d{4,8}$/.test(a)) { $('pinm').textContent = '請輸入 4–8 位數字'; return } if (a !== b) { $('pinm').textContent = '兩次不一樣'; return } ST.touch(); ST.setPin(a); $('pinm').textContent = '已更改' };
  $('rtoday').onclick = function () { if (!confirm('重設今天的任務進度？')) return; var o = S.tasks[ST.today()]; S.tasks[ST.today()] = { reset: true, gen: ((o && o.gen) || 0) + 1, items: [] }; ST.save(); alert('已重設') };
  var dump = function () { var o = JSON.parse(JSON.stringify(S)); o.outbox = []; return JSON.stringify({ app: 'aliang-v3', at: Date.now(), S: o }) };
  $('bkf').onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([dump()], { type: 'application/json' })); a.download = 'aliang-v3-' + ST.today() + '.json'; a.click(); S.lastBk = Date.now(); ST.save(); $('bkm').textContent = '已下載' };
  $('bkc').onclick = function () { packCode(dump()).then(function (c) { return navigator.clipboard.writeText(c) }).then(function () { S.lastBk = Date.now(); ST.save(); $('bkm').textContent = '已複製，貼到備忘錄保存' }).catch(function () { $('bkm').textContent = '複製失敗，請用下載備份檔' }) };
  $('rsf').onchange = function () { var f = $('rsf').files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { $('rst').value = r.result }; r.readAsText(f) };
  $('rsgo').onclick = function () { var t = $('rst').value.trim(); (t.indexOf('AL3:') === 0 ? unpackCode(t) : Promise.resolve(t)).then(function (j) { var o = JSON.parse(j); if (o.app !== 'aliang-v3' || !o.S) throw 0; if (!confirm('用這份備份蓋掉目前的 V3 紀錄？')) return; localStorage.setItem(ST.KEY, JSON.stringify(o.S)); location.reload() }).catch(function () { $('bkm').textContent = '備份內容看不懂，請確認是 V3 的備份' }) };
}
function cloudHtml() {
  var a = SY.auth(), st = SY.state, SN = { off: '未登入', run: '同步中…', ok: '已同步', err: '同步失敗', wait: '等待網路' };
  if (!a) return '<p>目前只存在這台裝置。用家長帳號登入後，iPad、手機會看到同一份紀錄。</p><input id="cem" type="email" autocomplete="username" placeholder="家長 Email"><input id="cpw" type="password" autocomplete="current-password" placeholder="密碼（至少 6 碼）"><div class="row"><button class="pbtn" id="clogin">登入</button><button class="pbtn ghost" id="csign">第一次使用：建立帳號</button></div><p class="small" id="cmsg"></p>';
  return '<p>帳號：' + esc(a.email || '') + '<br>狀態：<b>' + SN[st.st] + '</b>' + (st.msg ? '　' + esc(st.msg) : '') + '<br><small class="small">上次同步：' + (S.syncAt ? fmtTs(S.syncAt) : '還沒有') + '</small></p><div class="row"><button class="pbtn" id="cnow">立即同步</button><button class="pbtn ghost" id="cout">登出這台裝置</button></div><p class="small">登出只是這台裝置不再同步，雲端和這台的紀錄都不會刪。</p>';
}
function bindCloud() {
  var msg = function (t) { if ($('cmsg')) $('cmsg').textContent = t };
  var go = function (fn) { var e = $('cem').value.trim(), p = $('cpw').value; $('cpw').value = ''; if (!/\S+@\S+/.test(e) || p.length < 6) { msg('請輸入 Email 和至少 6 碼密碼'); return } msg('處理中…');
    fn(e, p).then(function (r) { if (r === 'confirm') msg('帳號已建立，請到信箱點確認信，再回來按「登入」'); else draw() }, function (er) { msg(/Invalid login/.test(er.message) ? 'Email 或密碼不對' : /not confirmed/i.test(er.message) ? '還沒點確認信，請先到信箱確認' : /already registered/.test(er.message) ? '這個 Email 已經有帳號，請直接登入' : '失敗：' + er.message) }) };
  if ($('clogin')) { $('clogin').onclick = function () { go(SY.login) }; $('csign').onclick = function () { go(SY.signup) } }
  if ($('cnow')) { $('cnow').onclick = function () { SY.sync(true).then(draw) }; $('cout').onclick = function () { if (confirm('這台裝置登出雲端同步？')) { SY.logout(); draw() } } }
}
SY.on(function () { if (TAB === 'sys' && !$('cem')) draw() });
window.onSynced = function () { if (TAB !== 'sys') draw() };
function packCode(s) { if (!window.CompressionStream) return Promise.resolve('AL3:' + btoa(unescape(encodeURIComponent(s)))); return new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer().then(function (b) { var u = new Uint8Array(b), t = ''; for (var i = 0; i < u.length; i++) t += String.fromCharCode(u[i]); return 'AL3:z' + btoa(t) }) }
function unpackCode(c) { c = c.slice(4); if (c[0] !== 'z') return Promise.resolve(decodeURIComponent(escape(atob(c)))); var t = atob(c.slice(1)), u = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text() }

loadLocal(function () { if (sessionStorage.getItem('al3p')) { $('gate').hidden = true; $('app').hidden = false; draw() } else gate() });
$('lock').onclick = function () { sessionStorage.removeItem('al3p'); gate() };
