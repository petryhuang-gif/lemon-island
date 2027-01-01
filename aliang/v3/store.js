/* V3 資料層：孩子存檔（點數交易帳、熟練度、任務、夥伴、商店、設定）
   - 存在 localStorage「aliang-v3」，不讀寫 V2 的「aliang-rocket-v1」（V2 只在遷移時唯讀）
   - 點數 = 交易明細加總；每筆有 event key 去重；撤銷用反向交易，不刪歷史
   - 所有會改資料的動作都寫入 outbox，之後接雲端同步時依事件 ID 上傳 */
var ST = (function () {
  var KEY = 'aliang-v3';
  function ld(k) { try { return JSON.parse(localStorage.getItem(k)) } catch (e) { return null } }
  function today() { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date()) } catch (e) { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') } }
  function dnum(s) { return Math.floor(Date.parse(s + 'T00:00:00Z') / 864e5) }
  function dayOfTs(ts) { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date(ts)) } catch (e) { return today() } }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8) }
  function h32(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) } return (h >>> 0).toString(16) }

  function fresh() {
    return { schema: 4, cev: {}, profile: { id: 'aliang', name: '阿兩' }, created: Date.now(),
      tx: [], ek: {}, mastery: {}, att: [], tasks: {}, stars: {}, catches: {}, enc: {},
      comp: { dex: {}, mx: {}, evoLock: {}, names: {}, buddy: '', camp: [], decor: ['tree', 'bench'] },
      shop: null, red: [], tpl: null, exams: null, set: {}, packs: {}, custom: [], auto: {},
      notice: null, notices: [], hist: [], tm: {}, migrated: null, outbox: [], lastBk: 0 };
  }
  var S = ld(KEY) || fresh();
  var F = fresh(); Object.keys(F).forEach(function (k) { if (S[k] === undefined) S[k] = F[k] });
  ['dex', 'mx', 'evoLock', 'names'].forEach(function (k) { if (!S.comp[k]) S.comp[k] = {} });
  if (!S.shop) S.shop = SHOP_DEFAULT.map(function (x, i) { return { id: 'r' + i, n: x[0], c: x[1], on: true, qty: null } });
  if (!S.tpl) S.tpl = TPL_DEFAULT.map(function (x, i) { return { id: 't' + i, cat: x[0], label: x[2], d: x[3], on: true } });
  if (!S.exams) S.exams = [{ id: 'e-zh', subj: 'zh', date: '2027-01-12', on: true, scope: '第一冊全冊' }, { id: 'e-life', subj: 'life', date: '2027-01-12', on: true, scope: '全冊' }, { id: 'e-math', subj: 'math', date: '2027-01-13', on: true, scope: '全冊' }];
  var SET0 = { plan: { 1: ['en', 'zh'], 2: ['en', 'math'], 3: ['en', 'zh'], 4: ['en', 'life'], 5: ['en', 'review'], 6: ['en', 'review'], 0: ['en', 'review'] }, perTask: 6, spellMax: 3, min: 15, allowMore: true, snd: 1, voice: '', pinH: '' };
  Object.keys(SET0).forEach(function (k) { if (S.set[k] === undefined) S.set[k] = SET0[k] });

  if (S.notice && !S.notices.length) { S.notices.push(S.notice) } S.notice = null;
  // 第三輪升級：先把原存檔另存一份，再把夥伴數值轉成「基礎值＋事件」、庫存改成「總數－已兌換」
  if ((S.schema || 3) < 4) {
    try { if (!localStorage.getItem(KEY + '-bak-r3') && localStorage.getItem(KEY)) localStorage.setItem(KEY + '-bak-r3', localStorage.getItem(KEY)) } catch (e) {}
    S.comp.base = { dex: JSON.parse(JSON.stringify(S.comp.dex || {})), mx: JSON.parse(JSON.stringify(S.comp.mx || {})) }; S.cev = S.cev || {};
    (S.shop || []).forEach(function (it) { if (it.qty != null) it.qty = it.qty + usedOf(it.id) });
    var td = today(); for (var i = 0; i < ((S.catches || {})[td] || 0); i++) S.cev['c:pre' + i + ':' + td] = { t: 'c', id: '', d: td, at: Date.now() };
    S.schema = 4;
  }
  if (!S.comp.base) S.comp.base = { dex: {}, mx: {} };
  var listeners = [], lastW = S._w || '';
  function notify() { listeners.forEach(function (f) { try { f() } catch (e) {} }) }
  // 同一台裝置同時開孩子端和家長端：寫入前先看另一個分頁有沒有先寫，有就先合併再寫，不會互相蓋掉
  function absorb() { var cur = ld(KEY); if (cur && cur._w && cur._w !== lastW) { apply(merge(S, cur)); } }
  function save() { try { absorb(); S._w = uid(); lastW = S._w; localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) {} notify() }
  window.addEventListener('storage', function (e) { if (e.key !== KEY || !e.newValue) return; try { var cur = JSON.parse(e.newValue); if (cur._w === lastW) return; apply(merge(S, cur)); lastW = cur._w; if (window.onSynced) window.onSynced() } catch (x) {} });
  function emit(type, data) { S.outbox.push({ id: uid(), type: type, data: data, at: Date.now() }); if (S.outbox.length > 500) S.outbox.splice(0, S.outbox.length - 500) }

  /* ---------- 點數交易帳 ---------- */
  // 依時間重算每筆實際點數：扣點最多扣到當下餘額（兩台同時扣也不會變負數）；撤銷＝原筆實際點數的相反
  function recalc() {
    S.tx.sort(function (a, b) { return a.at - b.at || (a.id < b.id ? -1 : 1) });
    var run = 0, eff = {}, rb = {};
    S.tx.forEach(function (t) {
      var want = t.src === 'reversal' ? -(eff[t.rev] || 0) : t.req;
      t.amt = want < 0 ? -Math.min(-want, run) : want; run += t.amt; eff[t.id] = t.amt; if (t.src === 'reversal' && t.rev) rb[t.rev] = t.id;
    });
    S.tx.forEach(function (t) { if (rb[t.id]) t.revBy = rb[t.id]; else delete t.revBy });
    // 夥伴：基礎值（V2／升級前）＋捕捉、經驗事件
    var B = S.comp.base || { dex: {}, mx: {} }, dex = Object.assign({}, B.dex), mx = Object.assign({}, B.mx), cat = {};
    Object.keys(S.cev || {}).forEach(function (k) { var e = S.cev[k]; if (e.t === 'c') { if (e.id) dex[e.id] = (dex[e.id] || 0) + 1; cat[e.d] = (cat[e.d] || 0) + 1 } else if (e.id) mx[e.id] = (mx[e.id] || 0) + e.n });
    S.comp.dex = dex; S.comp.mx = mx; var d = today(); S.catches = {}; if (cat[d]) S.catches[d] = cat[d];
  }
  function balance() { var b = 0; S.tx.forEach(function (t) { b += t.amt }); return b }
  // 獎品庫存：qty＝總數，剩餘＝總數－已核准（退回的不算）
  function usedOf(rid) { return (S.red || []).filter(function (r) { return r.rid === rid && (r.st === 'approved' || r.st === 'delivered') }).length }
  function stockLeft(it) { return it.qty == null ? null : Math.max(0, it.qty - usedOf(it.id)) }
  function setStock(it, left) { it.qty = left == null ? null : left + usedOf(it.id) }
  // post：ek 相同只記一次；扣點不足時實扣到 0，保留申請額
  function post(o) {
    if (o.ek && S.ek[o.ek]) return null;
    var req = o.req, bal = balance(), amt = req < 0 ? -Math.min(-req, bal) : req;
    var t = { id: uid(), ek: o.ek || '', src: o.src, cat: o.cat || o.src, reason: o.reason || '', req: req, amt: amt, at: Date.now(), d: today(), actor: o.actor || 'system', rev: o.rev || '' };
    S.tx.push(t); if (t.ek) S.ek[t.ek] = t.id; recalc(); emit('tx', t); save(); return t;
  }
  function reverse(id, actor) {
    var t = S.tx.filter(function (x) { return x.id === id })[0]; if (!t || t.revBy || t.src === 'reversal') return null;
    var r = post({ ek: 'rev:' + id, src: 'reversal', cat: t.cat, reason: '撤銷：' + t.reason, req: -t.amt, actor: actor || 'parent', rev: id });
    if (r) { t.revBy = r.id; S.notices.forEach(function (n) { if (n.tx === id) n.seen = true }); save() } return r;
  }
  function once(ek) { if (S.ek[ek]) return false; S.ek[ek] = 'x'; save(); return true }
  function seen(ek) { return !!S.ek[ek] }

  /* ---------- 熟練度（每個概念獨立） ----------
     mastery[cid] = [[時間, 'i' 自己答對 | 'h' 提示後答對 | 'x' 看答案／答錯]]
     精熟：最近連續至少 3 次自己答對，且分布在至少 2 個日期 */
  var GAP = [0, 1, 3, 7, 14, 30];
  function recs(c) { return S.mastery[c] || [] }
  function streak(c) { var r = recs(c), n = 0, days = {}; for (var i = r.length - 1; i >= 0; i--) { if (r[i][1] !== 'i') break; n++; days[dayOfTs(r[i][0])] = 1 } return { n: n, d: Object.keys(days).length } }
  function status(c) { var r = recs(c); if (!r.length) return 'new'; if (r[r.length - 1][1] !== 'i') return 'review'; var s = streak(c); return s.n >= 3 && s.d >= 2 ? 'mastered' : 'practice' }
  function dueIn(c) { var r = recs(c); if (!r.length) return null; var last = r[r.length - 1]; if (last[1] !== 'i') return 0; var k = Math.min(streak(c).d, 5); return dnum(dayOfTs(last[0])) + GAP[k] - dnum(today()) }
  // 精熟的也要照間隔（7、14、30 天）回來複習，只是權重比較低
  function isDue(c) { var s = status(c), d = dueIn(c); return s === 'review' || ((s === 'practice' || s === 'mastered') && d !== null && d <= 0) }
  function weak(c) { var s = status(c); return s === 'review' ? 3 : s === 'new' ? 1.5 : isDue(c) ? (s === 'mastered' ? 1.2 : 2) : s === 'practice' ? 1 : 0 }
  function rec(c, r, qid, subj) {
    if (!c) return; var a = S.mastery[c] = S.mastery[c] || []; var st0 = status(c); a.push([Date.now(), r]); if (a.length > 20) a.splice(0, a.length - 20);
    S.att.push({ q: qid || '', c: c, s: subj || '', r: r, at: Date.now() }); if (S.att.length > 3000) S.att.splice(0, S.att.length - 3000);
    emit('att', { c: c, r: r, q: qid });
    if (st0 !== 'mastered' && status(c) === 'mastered') return 'mastered';
  }
  function masteredCount(prefix) { var n = 0; Object.keys(S.mastery).forEach(function (c) { if ((!prefix || c.indexOf(prefix) === 0) && status(c) === 'mastered') n++ }); return n }

  /* ---------- 夥伴 ---------- */
  var PER = 25;
  // 夥伴清單＝內建 12 隻＋家長新增的（S.mons）；新增的可以「先不開放」，開放後才會遇到
  function allMons(all) { return MONS.concat((S.mons || []).filter(function (m) { return all || m.on || caught(m.id) }).map(function (m) { return [m.id, m.n, m.e || m.n, m.t || '', m.color || '#9aa7b8', m.emoji || '⭐', m.r || 1] })) }
  function mon(id) { var L = allMons(true); for (var i = 0; i < L.length; i++) if (L[i][0] === id) return L[i]; return [id, '夥伴', '夥伴', '', '#9aa7b8', '⭐', 1] }
  function caught(id) { return S.comp.dex[id] || 0 }
  function exp(id) { var n = caught(id); return n ? (n - 1) * PER + (S.comp.mx[id] || 0) : 0 }
  var MAXLV = 20; // 滿級＝養成（Lv.5 進化，Lv.20 養成）
  function level(id) { return caught(id) ? Math.min(MAXLV, 1 + Math.floor(exp(id) / PER)) : 0 }
  function maxed(id) { return level(id) >= MAXLV }
  function isEvo(id) { return !!S.comp.evoLock[id] || level(id) >= 5 }
  function info(id) { var m = mon(id), c = S.comp.names[id] || {}, cu = !!(c.n || c.e); return { id: id, n: c.n || m[1], e: c.e || c.n || m[2], t: c.t || (cu ? '' : m[3]), d: c.d || '', color: m[4], emoji: m[5], r: m[6], rare: RARE[m[6]] } }
  function shownName(id) { var i = info(id); return isEvo(id) ? i.e : i.n }
  function caughtIds() { return Object.keys(S.comp.dex).filter(function (k) { return S.comp.dex[k] > 0 }).sort(function (a, b) { return S.comp.dex[b] - S.comp.dex[a] || (a < b ? -1 : 1) }) }
  function buddy() { if (S.comp.buddy && caught(S.comp.buddy)) return S.comp.buddy; return caughtIds()[0] || '' }
  function giveExp(id, n, ek) { if (!id || !caught(id)) return null; if (ek && !once('exp:' + ek)) return null; var l0 = level(id), e0 = isEvo(id); S.cev[ek ? 'x:' + ek : 'x:' + uid()] = { t: 'x', id: id, n: n, at: Date.now() }; recalc(); emit('exp', { id: id, n: n, ek: ek }); save(); return { up: level(id) > l0, evo: !e0 && isEvo(id), lv: level(id) } }
  function legendId() { return MONS.filter(function (m) { return m[6] === 3 })[0][0] }
  function taskDays() { return Object.keys(S.tasks).filter(function (d) { return S.tasks[d].allDone }).length }
  function pityLeft() { return caught(legendId()) ? 0 : Math.max(0, 20 - taskDays()) }
  function rollMon(guaranteed) {
    if (guaranteed && !caught(legendId()) && taskDays() >= 20) return legendId();
    var boost = 1 + Math.floor(masteredCount() / 25), bag = [];
    MONS.concat((S.mons || []).filter(function (m) { return m.on }).map(function (m) { return [m.id, m.n, m.e, m.t, m.color, m.emoji, m.r || 1] })).forEach(function (m) { var w = m[6] === 1 ? 10 : m[6] === 2 ? 4 : boost; for (var i = 0; i < w; i++) bag.push(m[0]) });
    return bag[Math.floor(Math.random() * bag.length)];
  }
  var CAP = 3;
  function catchesToday() { return S.catches[today()] || 0 }
  // 還能不能有「額外」相遇：每天上限 3 次，含每日任務保證的 1 次（還沒領時保留名額）
  function extraLeft() { var reserved = seen('catch:gc:' + today()) ? 0 : 1; return Math.max(0, CAP - reserved - catchesToday()) }
  function doCatch(id, ek) {
    if (ek && !once('catch:' + ek)) return null;
    var d = today(), e0 = isEvo(id), l0 = level(id), isNew = !caught(id); S.cev[ek ? 'c:' + ek : 'c:' + uid()] = { t: 'c', id: id, d: d, at: Date.now() }; recalc(); if (!S.comp.buddy || !caught(S.comp.buddy)) S.comp.buddy = id;
    emit('catch', { id: id, ek: ek }); save(); return { id: id, isNew: isNew, evo: !isNew && !e0 && isEvo(id), up: !isNew && level(id) > l0 };
  }

  /* ---------- 紀錄、時間 ---------- */
  function hist(n, subj, st, ok, tot) { var tm = new Date(); S.hist.unshift({ d: today(), h: String(tm.getHours()).padStart(2, '0') + ':' + String(tm.getMinutes()).padStart(2, '0'), n: n, s: subj, st: st, ok: ok, tot: tot }); if (S.hist.length > 5000) S.hist.length = 5000; save() }
  var lastAct = Date.now();['pointerdown', 'keydown'].forEach(function (e) { document.addEventListener(e, function () { lastAct = Date.now() }, true) });
  setInterval(function () { if (document.hidden || Date.now() - lastAct > 60000) return; var d = today(); S.tm[d] = (S.tm[d] || 0) + 5; var ks = Object.keys(S.tm); if (ks.length > 60) delete S.tm[ks.sort()[0]]; if (S.tm[d] % 30 === 0) save() }, 5000);
  function minutes(d) { return Math.round((S.tm[d || today()] || 0) / 60) }
  function overTime() { var lim = +S.set.min || 0; return lim > 0 && (S.tm[today()] || 0) >= lim * 60 }

  /* ---------- 考試 ---------- */
  function examsSoon() { var t = dnum(today()); return S.exams.filter(function (e) { if (!e.on || !e.date) return false; var d = dnum(e.date) - t; return d >= 0 && d <= 7 }).map(function (e) { return Object.assign({ days: dnum(e.date) - t }, e) }).sort(function (a, b) { return a.days - b.days }) }

  /* ---------- PIN（本機便利鎖；真正的家長權限要等雲端帳號） ---------- */
  function pinOk(p) { if (!S.set.pinH) return p === '0000'; return h32('aliang-pin:' + p) === S.set.pinH }
  function setPin(p) { S.set.pinH = h32('aliang-pin:' + p); save() }

  /* ---------- 合併兩份存檔（分頁之間、雲端同步共用） ---------- */
  function byId(a, b, key, pick) { var m = {}, order = []; (a || []).concat(b || []).forEach(function (x) { var k = key(x), o = m[k]; if (!o) order.push(k); m[k] = o ? pick(o, x) : x }); return order.map(function (k) { return m[k] }) }
  // 兌換狀態只往前走；「核准」有扣點紀錄，所以比同時發生的「不核准」優先
  var RR = { pending: 0, rejected: 1, failed: 1, approved: 2, delivered: 3, refunded: 4 };
  function iprog(x) { return x.state === 'done' ? 1e6 : x.state === 'doing' ? 1 + (x.i || 0) : 0 }
  function tprog(t) { if (!t || !t.items) return -1; var n = 0; t.items.forEach(function (x) { n += x.state === 'done' ? 1000 : (x.i || 0) }); return n }
  function merge(L, R) {
    if (!R) return L; var O = Object.assign({}, L), cfgR = (R.cfgAt || 0) > (L.cfgAt || 0);
    O.tx = byId(L.tx, R.tx, function (t) { return t.id }, function (a, b) { return a.revBy ? a : b.revBy ? b : a }).sort(function (a, b) { return a.at - b.at });
    var seenEk = {}; O.tx = O.tx.filter(function (t) { if (!t.ek) return true; if (seenEk[t.ek]) return false; seenEk[t.ek] = 1; return true });
    O.ek = Object.assign({}, R.ek, L.ek);
    O.mastery = {}; Object.keys(Object.assign({}, L.mastery, R.mastery)).forEach(function (c) { O.mastery[c] = byId(L.mastery[c], R.mastery[c], function (r) { return r[0] + r[1] }, function (a) { return a }).sort(function (a, b) { return a[0] - b[0] }).slice(-20) });
    // 今日任務保留原本物件（孩子正在答題時不會斷掉）；重設過的（gen 較大）優先，否則進度多的優先
    // 每日任務逐項合併：同一天兩台各做不同項，兩項都保留；重設過的（gen 較大）以重設後為準
    O.tasks = {}; Object.keys(Object.assign({}, L.tasks, R.tasks)).forEach(function (d) { var a = L.tasks[d], b = R.tasks[d]; if (!a || !b) { O.tasks[d] = a || b; return } var ga = a.gen || 0, gb = b.gen || 0; if (ga !== gb) { O.tasks[d] = ga > gb ? a : b; return }
      if (!a.items || !b.items) { O.tasks[d] = a.items ? a : b; return }
      (b.items || []).forEach(function (bi, k) { var ai = a.items[k]; if (!ai || ai.subj !== bi.subj) { if (!ai) a.items[k] = bi; return } if (iprog(bi) > iprog(ai)) a.items[k] = bi });
      a.allDone = a.items.length > 0 && a.items.every(function (x) { return x.state === 'done' }); O.tasks[d] = a });
    O.cev = Object.assign({}, R.cev, L.cev); Object.keys(R.cev || {}).forEach(function (k) { var l = (L.cev || {})[k], r = R.cev[k]; if (l && r.at < l.at) O.cev[k] = r }); // 同一事件兩邊都有：取先發生的那筆，兩台結果一致
    ['stars', 'catches', 'tm'].forEach(function (k) { O[k] = Object.assign({}, R[k], L[k]); Object.keys(R[k] || {}).forEach(function (x) { O[k][x] = Math.max((L[k] || {})[x] || 0, R[k][x]) }) });
    O.enc = Object.assign({}, R.enc, L.enc);
    var LC = L.comp, RC = R.comp || {}, C = O.comp = Object.assign({}, LC); C.evoLock = Object.assign({}, RC.evoLock, LC.evoLock);
    // 基礎值：本機沒有（新裝置）就用對方的；對方是升級前的舊存檔，就把它的 dex／mx 當基礎值
    var Rb = RC.base || (R.cev ? null : { dex: RC.dex || {}, mx: RC.mx || {} }), ne = function (b) { return b && Object.keys(b.dex || {}).length };
    if (!ne(LC.base) && ne(Rb)) C.base = Rb;
    if (cfgR) { C.names = RC.names || {}; C.buddy = RC.buddy; C.camp = RC.camp; C.decor = RC.decor }
    O.red = byId(L.red, R.red, function (r) { return r.id }, function (a, b) { return (RR[b.st] || 0) > (RR[a.st] || 0) ? b : a }).sort(function (a, b) { return a.at - b.at });
    O.notices = trimN(byId(L.notices, R.notices, function (n) { return n.tx }, function (a, b) { return b.seen ? b : a }).sort(function (a, b) { return (a.at || 0) - (b.at || 0) }));
    O.hist = byId(L.hist, R.hist, function (h) { return h.d + h.h + h.n + (h.ok || '') }, function (a) { return a }).sort(function (a, b) { return (b.d + b.h) < (a.d + a.h) ? -1 : 1 }).slice(0, 5000);
    if (cfgR) ['shop', 'tpl', 'exams', 'set', 'packs', 'custom', 'mons', 'cfgAt'].forEach(function (k) { if (R[k] !== undefined) O[k] = R[k] });
    O.migrated = L.migrated || R.migrated; O.lastBk = Math.max(L.lastBk || 0, R.lastBk || 0); O.syncAt = Math.max(L.syncAt || 0, R.syncAt || 0);
    return O;
  }
  // 通知：未讀的全部保留，已讀的只留最近 30 筆
  function trimN(a) { var read = a.filter(function (n) { return n.seen }), keep = {}; read.slice(-30).forEach(function (n) { keep[n.tx] = 1 }); return a.filter(function (n) { return !n.seen || keep[n.tx] }) }
  function apply(O) { Object.keys(O).forEach(function (k) { S[k] = O[k] }); recalc() }

  recalc();
  return { S: S, save: save, merge: merge, apply: apply, recalc: recalc, stockLeft: stockLeft, setStock: setStock, usedOf: usedOf, trimN: trimN, onChange: function (f) { listeners.push(f) }, today: today, dnum: dnum, dayOfTs: dayOfTs, uid: uid, h32: h32, emit: emit,
    balance: balance, post: post, reverse: reverse, once: once, seen: seen,
    recs: recs, status: status, dueIn: dueIn, isDue: isDue, weak: weak, rec: rec, masteredCount: masteredCount,
    caught: caught, exp: exp, level: level, isEvo: isEvo, info: info, shownName: shownName, caughtIds: caughtIds, buddy: buddy, giveExp: giveExp, rollMon: rollMon, pityLeft: pityLeft, taskDays: taskDays, catchesToday: catchesToday, extraLeft: extraLeft, doCatch: doCatch, CAP: CAP, PER: PER, allMons: allMons, MAXLV: MAXLV, maxed: maxed,
    touch: function () { S.cfgAt = Date.now() }, hist: hist, minutes: minutes, overTime: overTime, examsSoon: examsSoon, pinOk: pinOk, setPin: setPin, KEY: KEY };
})();
