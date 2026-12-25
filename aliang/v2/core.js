/* 阿兩的英文冒險 V2.0：共用資料層
   - 與現行遊戲共用同一份紀錄 localStorage「aliang-rocket-v1」（星星、點數、夥伴、名字、兌換、作答紀錄），只新增欄位，不改舊欄位的意義
   - 第一次以 V2 寫入前，先把舊紀錄完整另存「aliang-rocket-v1-before-v2」
   - 本機自訂夥伴圖片沿用 IndexedDB「aliang-mon」，只讀
   - V2 介面偏好（預覽時段、營地夥伴、裝飾）存「aliang-v2」 */
var Q2 = (function () {
  var KEY = 'aliang-rocket-v1', V2KEY = 'aliang-v2', BAK = 'aliang-rocket-v1-before-v2';
  function ld(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } }
  var S = ld(KEY, null);
  if (!S || typeof S !== 'object' || !S.st) S = { st: {}, bonus: {}, wr: {}, wc: {}, qwk: 12, pin: '0000', log: [], dc: {} };
  ['st', 'bonus', 'wr', 'wc', 'dex', 'names', 'ab', 'mx', 'mxd', 'f3', 'cc', 'tm', 'auto', 'exam', 'gc', 'xd', 'fe', 'cfg'].forEach(function (k) { if (!S[k] || typeof S[k] !== 'object') S[k] = {} });
  if (!Array.isArray(S.log)) S.log = []; if (!Array.isArray(S.hist)) S.hist = [];
  if (typeof S.pts !== 'number') S.pts = 0; if (!S.pin) S.pin = '0000';
  var V = ld(V2KEY, {});
  var backedUp = false;
  function save() {
    try {
      if (!backedUp && !localStorage.getItem(BAK)) { var old = localStorage.getItem(KEY); if (old) localStorage.setItem(BAK, old) }
      backedUp = true; localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {}
  }
  function saveV() { try { localStorage.setItem(V2KEY, JSON.stringify(V)) } catch (e) {} }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() }
  function dayOf(ts) { var d = new Date(ts); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate() }
  function dnum(ts) { var d = new Date(ts); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5) }
  var TODAYN = dnum(Date.now());
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t } return a }

  /* ---------- 單字 ---------- */
  var IMGBASE = 'https://o.quizlet.com/';
  var ALL = [], BYEN = {};
  Object.keys(window.WORDS || {}).forEach(function (wk) {
    WORDS[wk].forEach(function (r) { var w = { en: r[0], zh: r[1], img: r[2] ? IMGBASE + r[2] : '', days: r[3] || '', wk: +wk }; ALL.push(w); if (!BYEN[w.en]) BYEN[w.en] = w });
  });
  function weekWords(wk) { return ALL.filter(function (w) { return w.wk === +wk }) }
  function quizDay() { var c = S.cfg.day; if (c && c !== 'auto') return +c; var g = new Date().getDay(); return g >= 1 && g <= 5 ? g : 1 }
  // 本週小考週次：預設依日期自動推算（11/23 那週考 W12，之後每週 +1，最多到 W16）；家長可在設定改成手動
  var ANCHOR = Date.UTC(2026, 10, 23) / 864e5;
  function autoWeek() { var d = new Date(), mon = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) - ((d.getDay() + 6) % 7); return 12 + Math.floor((mon - ANCHOR) / 7) }
  function quizWeek() { if (S.cfg.wkAuto === false) return +(S.qwk || 12); var w = autoWeek(); return Math.max(9, Math.min(16, w)) }
  if (S.cfg.wkAuto !== false) S.qwk = quizWeek();
  function todayWords() { var q = quizDay(); return weekWords(quizWeek()).filter(function (w) { return String(w.days).indexOf(String(q)) >= 0 }) }
  // 期末複習期間：家長設定的單字考試日（沒設定就用期末考週 12/28–12/31）前 7 天到考完
  var FINAL = { start: '2026-12-28', end: '2026-12-31' };
  function examPeriod() {
    var e = S.exam.vocab || {}, st = e.date || FINAL.start, en = e.date || FINAL.end;
    var t = dnum(Date.now()), a = dnum(Date.parse(st + 'T12:00:00')), b = dnum(Date.parse(en + 'T12:00:00'));
    return { on: t >= a - 7 && t <= b, days: a - t, left: Math.max(1, a - t + 1), from: a - 7, scope: e.scope || 'W9–W16' };
  }
  function examPool() { var seen = {}; return ALL.filter(function (w) { if (w.wk > 16 || seen[w.en]) return false; seen[w.en] = 1; return true }) }
  // 期末範圍「已練過」：複習期開始後，這個字有任一能力自己答對過，或拼字已熟練
  function covered(w, from) { if (status(w, 'S') === 'mastered') return true; return ['L', 'M', 'S'].some(function (ab) { return recs(w, ab).some(function (r) { return r[1] === 'i' && dnum(r[0]) >= from }) }) }
  function examCoverage() { var ep = examPeriod(), P = examPool(), n = 0; P.forEach(function (w) { if (covered(w.en, ep.from)) n++ }); return { done: n, total: P.length } }
  function practicedSince(w, from) { return ['L', 'M', 'S'].some(function (ab) { return recs(w, ab).some(function (r) { return dnum(r[0]) >= from }) }) }
  // 每日任務的字：期末複習期間從 W9–W16 挑 10 個最需要練的；平常是今天要考的字，不足 6 個時補到期複習的字
  function taskWords() {
    var ep = examPeriod();
    if (ep.on) {
      // 不假設每天都玩：先排到期該複習的字（最多 4 個），其餘從「還沒練過」的字補；
      // 題數依「剩下沒練的字 ÷ 離考試剩幾天」調整，10～12 個；漏玩幾天，之後每次會多一點
      var pool = examPool(), due = pool.filter(function (w) { return isDue(w.en) }).sort(function (a, b) { return weakScore(b.en) - weakScore(a.en) });
      var unc = shuf(pool.filter(function (w) { return !isDue(w.en) && !covered(w.en, ep.from) })).sort(function (a, b) { return (S.wr[b.en] || 0) - (S.wr[a.en] || 0) });
      var size = Math.max(6, Math.min(8, Math.ceil(unc.length / ep.left))), out = due.slice(0, 3), have = {};
      out.forEach(function (w) { have[w.en] = 1 });
      unc.concat(due.slice(4), shuf(pool)).forEach(function (w) { if (out.length < size && !have[w.en]) { have[w.en] = 1; out.push(w) } });
      return out;
    }
    // 平常：今天要考的字，加上這週前幾天漏練的字（這週一以來完全沒練過的），最多 10 個
    var d0 = new Date(), mon = dnum(Date.now()) - ((d0.getDay() + 6) % 7), q = quizDay();
    var tw = todayWords().slice(), have = {}; tw.forEach(function (w) { have[w.en] = 1 });
    weekWords(quizWeek()).filter(function (w) { return !have[w.en] && String(w.days).split('').some(function (c) { return +c < q }) && !practicedSince(w.en, mon) }).forEach(function (w) { if (tw.length < 8) { have[w.en] = 1; tw.push(w) } });
    tw = tw.slice(0, 8);
    if (tw.length < 6) ALL.filter(function (w) { return !have[w.en] && isDue(w.en) }).sort(function (a, b) { return weakScore(b.en) - weakScore(a.en) }).forEach(function (w) { if (tw.length < 6 && !have[w.en]) { have[w.en] = 1; tw.push(w) } });
    if (tw.length < 6) shuf(weekWords(quizWeek())).forEach(function (w) { if (tw.length < 6 && !have[w.en]) { have[w.en] = 1; tw.push(w) } });
    return tw;
  }

  /* ---------- 熟練度：聽 L、認 M、拼 S ----------
     紀錄格式與現行遊戲相同：S.ab[字][能力] = [[時間, 'i' 獨立答對 | 'h' 提示後答對 | 'x' 看答案]]
     已熟練 = 最後連續獨立答對橫跨至少 2 個不同日期；同一天重複答對只算一天 */
  var AB = { L: '聽', M: '認', S: '拼' };
  function recs(w, ab) { return ((S.ab[w] || {})[ab]) || [] }
  function streakDays(w, ab) {
    var r = recs(w, ab), days = {}, n = 0;
    for (var i = r.length - 1; i >= 0; i--) { if (r[i][1] !== 'i') break; var k = dnum(r[i][0]); if (!days[k]) { days[k] = 1; n++ } }
    return n;
  }
  function status(w, ab) {
    var r = recs(w, ab); if (!r.length) return 'new';
    if (r[r.length - 1][1] !== 'i') return 'review';
    return streakDays(w, ab) >= 2 ? 'mastered' : 'practice';
  }
  var GAP = [0, 1, 3, 7, 14];
  function dueIn(w, ab) { // 距離下次複習的天數；<=0 代表該複習了；未學過回傳 null
    var r = recs(w, ab); if (!r.length) return null;
    var last = r[r.length - 1]; if (last[1] !== 'i') return 0;
    var k = Math.min(streakDays(w, ab), 4); return dnum(last[0]) + GAP[k] - TODAYN;
  }
  function rec(w, ab, r) {
    var a = S.ab[w] = S.ab[w] || {}; (a[ab] = a[ab] || []).push([Date.now(), r]);
    if (a[ab].length > 20) a[ab].splice(0, a[ab].length - 20);
    if (r !== 'i') S.wr[w] = (S.wr[w] || 0) + (r === 'x' ? 2 : 1); else S.wc[w] = (S.wc[w] || 0) + 1;
  }
  function weakScore(w) { // 越大越需要複習
    var s = 0;['L', 'M', 'S'].forEach(function (ab) { var st = status(w, ab), d = dueIn(w, ab); if (st === 'review') s += 3; else if (st === 'practice' && d !== null && d <= 0) s += 2; else if (st === 'new') s += .5 });
    return s + Math.min(3, (S.wr[w] || 0) * .3) - Math.min(2, (S.wc[w] || 0) * .1);
  }
  // 有任何能力已到期該複習（需要複習，或練習中且到了間隔日）
  function isDue(w) { return ['L', 'M', 'S'].some(function (ab) { var st = status(w, ab), d = dueIn(w, ab); return st === 'review' || (st === 'practice' && d !== null && d <= 0) }) }
  function weakestAb(w) { var best = 'S', sc = -1;['L', 'M', 'S'].forEach(function (ab) { var st = status(w, ab), v = st === 'review' ? 3 : st === 'new' ? 1 : st === 'practice' ? 2 : 0; if (v > sc) { sc = v; best = ab } }); return best }
  function examSoon() { var out = [], t = Date.now(); Object.keys(S.exam).forEach(function (k) { var e = S.exam[k]; if (e && e.date) { var d = Math.ceil((Date.parse(e.date + 'T23:59:59') - t) / 864e5); if (d >= 0 && d <= 14) out.push({ k: k, days: d, scope: e.scope || '' }) } }); return out }
  // 剛變成「已熟練」的能力，各給一次 EXP（同一字同一能力只給一次）
  function newlyMastered() {
    var got = []; ALL.forEach(function (w) {
      ['L', 'M', 'S'].forEach(function (ab) { var k = w.en + '|' + ab; if (!S.mxd[k] && status(w.en, ab) === 'mastered') { S.mxd[k] = today(); got.push(k) } });
    }); return got;
  }

  /* ---------- 夥伴 ---------- */
  var MONS = [['01','焰尾龍','爆焰龍','火','#ff6b35','🔥',1],['02','閃電狼','雷霆狼','電','#ffd23f','⚡',1],['03','岩石龍','巨岩霸龍','岩','#a0845c','🦖',1],['04','水泡鯊','海嘯鯊','水','#4cc9f0','🦈',1],['05','葉刺蝟','森林甲獸','草','#3ddc84','🦔',1],['06','冰晶狐','極光狐','冰','#a5f3fc','🦊',1],['07','旋風鷹','颶風鷹','風','#94d2bd','🦅',1],['08','影子貓','夜影豹','暗','#7d4cdb','🐈',1],['09','鋼甲蟲','鋼鐵甲蟲王','鋼','#9aa7b8','🪲',2],['10','軟糖怪','彩虹軟糖王','甜','#ff8fab','🍬',2],['11','星星兔','銀河兔','光','#fff3b0','🐰',2],['12','火箭龍','星際火箭龍','傳說','#ff4d6d','🐉',3]];
  var RARE = ['', '常見', '稀有', '傳說'];
  var RANK = [['新手冒險家', 0], ['初級冒險家', 20], ['菁英冒險家', 45], ['大師冒險家', 80], ['傳說冒險家', 115]];
  var REGIONS = [
    { w: 9, n: '晨光草原', x: 55, y: 91 }, { w: 10, n: '蘑菇森林', x: 37, y: 79 }, { w: 11, n: '清澈湖畔', x: 62, y: 71 },
    { w: 12, n: '向日葵田', x: 38, y: 62 }, { w: 13, n: '微風山丘', x: 63, y: 52 }, { w: 14, n: '沙沙海灘', x: 36, y: 45 },
    { w: 15, n: '雪花山谷', x: 58, y: 37 }, { w: 16, n: '星光營火', x: 32, y: 28 }, { w: 19, n: '彩虹溪谷', x: 56, y: 18 },
    { w: 20, n: '雲朵高原', x: 50, y: 6 }];
  var DECOR = [
    { id: 'tent', n: '小帳篷', f: 'decor_tent', need: 0, how: '一開始就有' },
    { id: 'tree', n: '果樹', f: 'decor_tree', need: 0, how: '一開始就有' },
    { id: 'bench', n: '木長椅', f: 'decor_bench', need: 0, how: '一開始就有' },
    { id: 'flowers', n: '小花圃', f: 'decor_flowers', mw: 10, how: '熟練 10 個單字' },
    { id: 'lamp', n: '星星燈', f: 'decor_lamp', task: 5, how: '完成 5 天每日任務', lamp: true },
    { id: 'picnic', n: '野餐墊', f: 'decor_picnic', mock: 1, how: '完成第一次單字模擬考' },
    { id: 'house', n: '夥伴小屋', f: 'decor_house', evo: 1, how: '第一隻夥伴進化' },
    { id: 'pond', n: '小水池', f: 'decor_pond', clear: 1, how: '第一個區域完整通關（12 顆星）' },
    { id: 'statue', n: '冒險家石像', f: 'decor_statue', mw: 50, how: '熟練 50 個單字' }];
  var SLOT = { tent: [70, 47, .2], tree: [10, 50, .26], bench: [20, 58, .16], flowers: [82, 62, .15], lamp: [91, 48, .10], picnic: [52, 52, .2], pond: [72, 53, .22], house: [30, 44, .2], statue: [62, 45, .12] };
  var FX = [['電', 'fx_bolt'], ['火', 'fx_fire'], ['龍', 'fx_fire'], ['水', 'fx_water'], ['冰', 'fx_ice'], ['草', 'fx_leaf'], ['飛', 'fx_leaf'], ['風', 'fx_leaf'], ['毒', 'fx_leaf'], ['惡', 'fx_bolt'], ['暗', 'fx_bolt'], ['光', 'fx_star'], ['妖精', 'fx_star'], ['格鬥', 'fx_star'], ['鋼', 'fx_star'], ['地面', 'fx_star'], ['岩', 'fx_star'], ['一般', 'fx_star']];
  function mon(id) { for (var i = 0; i < MONS.length; i++) if (MONS[i][0] === id) return MONS[i] }
  function caught(id) { return S.dex && S.dex[id] || 0 }
  // EXP = 每多收服一次 25 + 學習得到的 EXP（S.mx）；每 25 EXP 升 1 級，最高 Lv.10；Lv.5 進化
  // 舊版「收服 3 次進化」的夥伴維持已進化，不會退化
  var PER = 25;
  function exp(id) { var n = caught(id); if (!n) return 0; return (n - 1) * PER + (S.mx[id] || 0) }
  function level(id) { if (!caught(id)) return 0; return Math.min(10, 1 + Math.floor(exp(id) / PER)) }
  function isEvo(id) { return caught(id) >= 3 || level(id) >= 5 }
  function info(id) {
    var m = mon(id), c = S.names[id] || {}, cu = !!(c.n || c.e);
    return { id: id, n: c.n || m[1], e: c.e || c.n || m[2], t: c.t || (cu ? '' : m[3]), d: c.d || '', color: m[4], emoji: m[5], r: m[6], rare: RARE[m[6]] };
  }
  function shownName(id) { var i = info(id); return isEvo(id) ? i.e : i.n }
  function caughtIds() { return Object.keys(S.dex).filter(function (k) { return S.dex[k] > 0 }).sort(function (a, b) { return S.dex[b] - S.dex[a] || (a < b ? -1 : 1) }) }
  function buddy() { if (S.buddy && caught(S.buddy)) return S.buddy; var c = caughtIds(); return c[0] || '' }
  // 給 EXP，回傳是否升級／進化
  function giveExp(id, n) { if (!id || !caught(id)) return null; var l0 = level(id), e0 = isEvo(id); S.mx[id] = (S.mx[id] || 0) + n; return { up: level(id) > l0, evo: !e0 && isEvo(id), lv: level(id) } }
  var PITY = 20;
  function legendId() { return MONS.filter(function (m) { return m[6] === 3 })[0][0] }
  function pityLeft() { return caught(legendId()) ? 0 : Math.max(0, PITY - taskDays()) }
  function legendBoost() { return 1 + Math.floor(masteredWords() / 25) }
  function rollMon(guaranteed) {
    if (guaranteed && !caught(legendId()) && taskDays() >= PITY) return legendId();
    var bag = []; MONS.forEach(function (m) { var w = m[6] === 1 ? 10 : m[6] === 2 ? 4 : legendBoost(); for (var i = 0; i < w; i++) bag.push(m[0]) }); return bag[Math.floor(Math.random() * bag.length)] }
  // 收服：新夥伴收服數 1；重複收服＝收服數 +1（等於 +25 EXP）
  function doCatch(id) { var e0 = isEvo(id), l0 = level(id), isNew = !caught(id); S.dex[id] = caught(id) + 1; if (!S.buddy || !caught(S.buddy)) S.buddy = id; return { id: id, isNew: isNew, evo: !isNew && !e0 && isEvo(id), up: !isNew && level(id) > l0 } }
  function catchesToday() { return S.cc[today()] || 0 }
  function noteCatch() { var d = today(); for (var k in S.cc) if (k !== d) delete S.cc[k]; S.cc[d] = (S.cc[d] || 0) + 1 }

  function sum(o) { var t = 0; if (!o) return 0; Object.keys(o).forEach(function (k) { var v = o[k]; t += typeof v === 'number' ? v : sum(v) }); return t }
  function stars() { return sum(S.st) + sum(S.bonus) }
  function weekStars(w) { var t = 0;['listen', 'memory', 'boss', 'fill'].forEach(function (m) { t += S.st[w + m] || 0 }); return t }
  function rank() { var s = stars(), ri = 0; RANK.forEach(function (r, i) { if (s >= r[1]) ri = i }); return { i: ri, n: RANK[ri][0], next: RANK[ri + 1] ? RANK[ri + 1][1] - s : 0 } }
  function masteredWords() { var n = 0; ALL.forEach(function (w) { if (status(w.en, 'S') === 'mastered' || (status(w.en, 'L') === 'mastered' && status(w.en, 'M') === 'mastered')) n++ }); return n }
  function taskDays() { var n = 0, seen = {}; (S.hist || []).forEach(function (h) { if (h.n === '每日任務' && !seen[h.d]) { seen[h.d] = 1; n++ } }); return n }
  function owned(d) {
    if (d.mons) return caughtIds().length >= d.mons; if (d.mw) return masteredWords() >= d.mw; if (d.task) return taskDays() >= d.task;
    if (d.mock) return (S.hist || []).some(function (h) { return h.n === '單字模擬考' });
    if (d.evo) return caughtIds().some(function (id) { return isEvo(id) });
    if (d.clear) return REGIONS.some(function (r) { return weekStars(r.w) >= 12 });
    return true }
  function campIds() {
    var ids = (V.camp || []).filter(function (id) { return caught(id) });
    if (!ids.length) { ids = caughtIds(); var b = buddy(); if (b) { ids.splice(ids.indexOf(b), 1); ids.unshift(b) } ids = ids.slice(0, 3) }
    return ids;
  }
  function campDecor() { var on = V.decor || ['tree', 'bench']; return DECOR.filter(function (d) { return on.indexOf(d.id) >= 0 && owned(d) }) }
  function typeNow(id) { var t = info(id).t || '', p = t.split(/→|->/); return (isEvo(id) ? p[p.length - 1] : p[0]).trim() }
  function fxOf(id) { var t = typeNow(id); for (var i = 0; i < FX.length; i++) if (t.indexOf(FX[i][0]) >= 0) return FX[i][1]; return 'fx_star' }

  /* ---------- 點數與紀錄 ---------- */
  function pd() { if (!S.pd || S.pd.d !== today()) S.pd = { d: today() }; return S.pd }
  function hist(n, st, gain, ok, tot) { var tm = new Date(); S.hist = [{ d: today(), h: String(tm.getHours()).padStart(2, '0') + ':' + String(tm.getMinutes()).padStart(2, '0'), n: n, st: st, g: gain, ok: ok, tot: tot }].concat(S.hist || []).slice(0, 400) }

  /* ---------- 本機圖片 ---------- */
  var LOCAL = {};
  function loadLocal(cb) {
    if (!window.indexedDB) return cb();
    var r; try { r = indexedDB.open('aliang-mon', 1) } catch (e) { return cb() }
    r.onupgradeneeded = function () { r.result.createObjectStore('img') };
    r.onerror = function () { cb() };
    r.onsuccess = function () {
      var db = r.result; try {
        var tx = db.transaction('img', 'readonly'), c = tx.objectStore('img').openCursor();
        c.onsuccess = function () { var cur = c.result; if (cur) { LOCAL[cur.key] = URL.createObjectURL(cur.value); cur.continue() } };
        tx.oncomplete = function () { db.close(); cb() }; tx.onerror = function () { db.close(); cb() };
      } catch (e) { db.close(); cb() }
    };
  }
  function imgSrc(id, evo) { if (evo === undefined) evo = isEvo(id); return (evo ? LOCAL[id + 'e'] : '') || LOCAL[id] || '' }
  function picHTML(id, opts) {
    opts = opts || {}; var i = info(id), src = imgSrc(id, opts.evo), sil = opts.sil ? ' sil' : '';
    return src ? '<img class="mon-img' + sil + '" src="' + src + '" alt="' + esc(opts.alt || '') + '">' :
      '<span class="mon-fb' + sil + '" style="background:' + i.color + '" role="img" aria-label="' + esc(opts.alt || '') + '">' + (opts.sil ? '' : i.emoji) + '</span>';
  }
  var CUT = {};
  function trim(im, set) {
    var k = im.src; if (CUT[k] !== undefined) return set(CUT[k]);
    try {
      var n = 64, c = document.createElement('canvas'); c.width = c.height = n; var x = c.getContext('2d'); x.drawImage(im, 0, 0, n, n);
      var d = x.getImageData(0, 0, n, n).data, b = -1;
      for (var y = n - 1; y >= 0 && b < 0; y--) for (var i = 0; i < n; i++) if (d[(y * n + i) * 4 + 3] > 24) { b = y; break }
      CUT[k] = b < 0 ? 0 : Math.max(0, (n - 1 - b) / n);
    } catch (e) { CUT[k] = 0 }
    set(CUT[k]);
  }
  function fitFeet(root) {
    root.querySelectorAll('.pal img').forEach(function (im) {
      var go = function () { trim(im, function (v) { var p = im.closest('.pal'); if (p) p.style.setProperty('--cut', v.toFixed(3)) }) };
      if (im.complete) go(); else im.onload = go;
    });
  }
  function timeSlot(force) { if (force && force !== 'auto') return force; var d = new Date(), h = d.getHours() + d.getMinutes() / 60; return h >= 6 && h < 16.5 ? 'day' : h < 18.5 && h >= 16.5 ? 'dusk' : 'night' }
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function playFx(host, f, size, ms) {
    var el = document.createElement('img'); el.src = '../art/' + f + '.webp'; el.alt = ''; el.className = 'fx' + (reduce ? ' still' : '');
    el.style.width = el.style.height = (size || 160) + 'px'; host.appendChild(el);
    setTimeout(function () { el.remove() }, ms || 1100);
  }

  /* ---------- 聲音 ---------- */
  var AC = null;
  function beep(ok) {
    if (S.cfg.snd === 0) return;
    try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); var t = AC.currentTime;
      (ok ? [523, 659, 784] : [330, 262]).forEach(function (f, i) { var o = AC.createOscillator(), g = AC.createGain(); o.type = ok ? 'triangle' : 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t + i * .09); g.gain.exponentialRampToValueAtTime(.18, t + i * .09 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .09 + .22); o.connect(g); g.connect(AC.destination); o.start(t + i * .09); o.stop(t + i * .09 + .25) });
    } catch (e) {}
  }
  var AUD_OK = false; try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) {}
  function unlockAud() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== 'running') AC.resume() } catch (e) {} if (AUD_OK) return; AUD_OK = true; try { var u = new SpeechSynthesisUtterance('a'); u.volume = 0.01; u.lang = 'en-US'; speechSynthesis.speak(u) } catch (e) {} }
  ['touchend', 'click'].forEach(function (ev) { document.addEventListener(ev, unlockAud, { capture: true, passive: true }) });
  function voices() { try { return speechSynthesis.getVoices().filter(function (v) { return /^en/i.test(v.lang) }) } catch (e) { return [] } }
  function say(t, slow) {
    try { var sp = speechSynthesis; if (sp.speaking || sp.pending) sp.cancel(); if (sp.resume) sp.resume(); var u = new SpeechSynthesisUtterance(String(t).replace(/-/g, ' , ')); u.lang = 'en-US'; u.rate = slow ? .6 : .8;
      var vs = voices(), v = vs.filter(function (v) { return v.name === S.cfg.voice })[0] || vs.filter(function (v) { return /en[-_]US/.test(v.lang) && /Samantha|Google|Aaron|Nicky/.test(v.name) })[0] || vs.filter(function (v) { return /en[-_]US/.test(v.lang) })[0];
      if (v) u.voice = v; sp.speak(u) } catch (e) {}
  }

  /* ---------- 使用時間（畫面開著、最近 60 秒內有操作才計時） ---------- */
  var lastAct = Date.now(), restShown = false;
  ['pointerdown', 'keydown'].forEach(function (e) { document.addEventListener(e, function () { lastAct = Date.now() }, true) });
  setInterval(function () {
    if (document.hidden || Date.now() - lastAct > 60000) return;
    var d = today(), ks = Object.keys(S.tm); if (ks.length > 40) delete S.tm[ks[0]];
    S.tm[d] = (S.tm[d] || 0) + 5; if (S.tm[d] % 30 === 0) save();
  }, 5000);
  function minutesToday() { return Math.round((S.tm[today()] || 0) / 60) }
  function overTime() { var lim = +(S.cfg.min || 10); return lim > 0 && (S.tm[today()] || 0) >= lim * 60 }
  function restOnce() { if (restShown || !overTime()) return false; restShown = true; return true }

  return { S: S, V: V, save: save, saveV: saveV, today: today, dayOf: dayOf, dnum: dnum, esc: esc, shuf: shuf,
    ALL: ALL, BYEN: BYEN, weekWords: weekWords, todayWords: todayWords, taskWords: taskWords, examPeriod: examPeriod, examCoverage: examCoverage, examPool: examPool, covered: covered, quizWeek: quizWeek, autoWeek: autoWeek, quizDay: quizDay, AB: AB, status: status, dueIn: dueIn, rec: rec, recs: recs, weakScore: weakScore, weakestAb: weakestAb, newlyMastered: newlyMastered, examSoon: examSoon,
    MONS: MONS, REGIONS: REGIONS, DECOR: DECOR, SLOT: SLOT, RANK: RANK, info: info, shownName: shownName, caught: caught, isEvo: isEvo, level: level, exp: exp, PER: PER, giveExp: giveExp, rollMon: rollMon, pityLeft: pityLeft, legendBoost: legendBoost, PITY: PITY, isDue: isDue, doCatch: doCatch, catchesToday: catchesToday, noteCatch: noteCatch, buddy: buddy,
    stars: stars, weekStars: weekStars, rank: rank, caughtIds: caughtIds, typeNow: typeNow, owned: owned, campIds: campIds, campDecor: campDecor, fxOf: fxOf, masteredWords: masteredWords, taskDays: taskDays,
    pd: pd, hist: hist, loadLocal: loadLocal, LOCAL: LOCAL, imgSrc: imgSrc, picHTML: picHTML, fitFeet: fitFeet, timeSlot: timeSlot, playFx: playFx, beep: beep, say: say, voices: voices,
    minutesToday: minutesToday, overTime: overTime, restOnce: restOnce };
})();
