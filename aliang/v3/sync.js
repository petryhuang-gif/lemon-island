/* V3 雲端同步（Supabase）
   - 只用 publishable key（公開金鑰）；資料靠家長帳號登入＋資料表 RLS 保護，只有登入的家長讀寫得到自己的存檔
   - 一個家長帳號 × 一個孩子 = saves 表的一列（整份存檔 JSON），用 rev 做樂觀鎖；衝突時先合併再寫
   - 合併規則：點數交易、兌換、練習紀錄、熟練度依 ID 聯集（不會重複加點、不會弄丟）；設定類取最後修改的那份 */
var SY = (function () {
  var URL0 = 'https://qzwoqzhddxgwdbovdprv.supabase.co', KEY = 'sb_publishable_v6FWnsDgIlVBNFa_nS0IEA_6I3ec-I4', AK = 'aliang-v3-auth', PROFILE = 'aliang';
  var S = ST.S, busy = false, timer = null, state = { st: 'off', msg: '', at: 0 }, subs = [];
  function set(st, msg) { state.st = st; state.msg = msg || ''; if (st === 'ok') state.at = Date.now(); subs.forEach(function (f) { try { f(state) } catch (e) {} }) }
  function auth() { try { return JSON.parse(localStorage.getItem(AK)) } catch (e) { return null } }
  function saveAuth(a) { if (a) localStorage.setItem(AK, JSON.stringify({ at: a.access_token, rt: a.refresh_token, exp: Date.now() + (a.expires_in || 3600) * 1000 - 60000, email: (a.user || {}).email || (auth() || {}).email })); else localStorage.removeItem(AK) }
  function req(path, o) {
    o = o || {}; var h = { apikey: KEY, 'Content-Type': 'application/json' }; if (o.tok) h.Authorization = 'Bearer ' + o.tok; if (o.prefer) h.Prefer = o.prefer;
    return fetch(URL0 + path, { method: o.method || 'GET', headers: h, body: o.body ? JSON.stringify(o.body) : undefined }).then(function (r) { return r.text().then(function (t) { var j = null; try { j = t ? JSON.parse(t) : null } catch (e) {} if (!r.ok) { var m = j && (j.msg || j.message || j.error_description || j.error) || ('HTTP ' + r.status); var er = new Error(m); er.status = r.status; throw er } return j }) });
  }
  function token() {
    var a = auth(); if (!a) return Promise.reject(new Error('尚未登入'));
    if (Date.now() < a.exp) return Promise.resolve(a.at);
    return req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: a.rt } }).then(function (j) { saveAuth(j); return j.access_token }, function (e) { if (e.status === 400 || e.status === 401) saveAuth(null); throw e });
  }
  function login(email, pw) { return req('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: email, password: pw } }).then(function (j) { saveAuth(j); return sync(true) }) }
  function signup(email, pw) { return req('/auth/v1/signup', { method: 'POST', body: { email: email, password: pw } }).then(function (j) { if (j && j.access_token) { saveAuth(j); return sync(true).then(function () { return 'in' }) } return 'confirm' }) }
  function logout() { saveAuth(null); set('off') }

  /* ---------- 合併 ---------- */
  function byId(a, b, key, pick) { var m = {}; (a || []).concat(b || []).forEach(function (x) { var k = key(x), o = m[k]; m[k] = o ? pick(o, x) : x }); return Object.keys(m).map(function (k) { return m[k] }) }
  var RR = { pending: 0, approved: 1, rejected: 2, failed: 2, delivered: 3 };
  function tprog(t) { if (!t || !t.items) return -1; var n = 0; t.items.forEach(function (x) { n += x.state === 'done' ? 1000 : (x.i || 0) }); return n }
  function merge(L, R) {
    if (!R) return L; var O = JSON.parse(JSON.stringify(L)), cfgR = (R.cfgAt || 0) > (L.cfgAt || 0);
    O.tx = byId(L.tx, R.tx, function (t) { return t.id }, function (a, b) { return a.revBy ? a : b.revBy ? b : a }).sort(function (a, b) { return a.at - b.at });
    var seenEk = {}; O.tx = O.tx.filter(function (t) { if (!t.ek) return true; if (seenEk[t.ek]) return false; seenEk[t.ek] = 1; return true }); // 兩台同時領同一個獎勵只算一次
    O.ek = Object.assign({}, R.ek, L.ek);
    O.mastery = {}; Object.keys(Object.assign({}, L.mastery, R.mastery)).forEach(function (c) { O.mastery[c] = byId(L.mastery[c], R.mastery[c], function (r) { return r[0] + r[1] }, function (a) { return a }).sort(function (a, b) { return a[0] - b[0] }).slice(-20) });
    O.tasks = {}; Object.keys(Object.assign({}, L.tasks, R.tasks)).forEach(function (d) { var a = L.tasks[d], b = R.tasks[d]; if (!a || !b) { O.tasks[d] = a || b; return } var ga = a.gen || 0, gb = b.gen || 0; O.tasks[d] = ga !== gb ? (ga > gb ? a : b) : (tprog(b) > tprog(a) ? b : a); });
    ['stars', 'catches', 'tm'].forEach(function (k) { O[k] = Object.assign({}, R[k], L[k]); Object.keys(R[k] || {}).forEach(function (x) { O[k][x] = Math.max((L[k] || {})[x] || 0, R[k][x]) }) });
    O.enc = Object.assign({}, R.enc, L.enc);
    var C = O.comp, LC = L.comp, RC = R.comp || {}; ['dex', 'mx'].forEach(function (k) { Object.keys(RC[k] || {}).forEach(function (x) { C[k][x] = Math.max(LC[k][x] || 0, RC[k][x]) }) }); C.evoLock = Object.assign({}, RC.evoLock, LC.evoLock);
    if (cfgR) { C.names = RC.names || {}; C.buddy = RC.buddy; C.camp = RC.camp; C.decor = RC.decor }
    O.red = byId(L.red, R.red, function (r) { return r.id }, function (a, b) { return (RR[b.st] || 0) > (RR[a.st] || 0) ? b : a }).sort(function (a, b) { return a.at - b.at });
    O.hist = byId(L.hist, R.hist, function (h) { return h.d + h.h + h.n + (h.ok || '') }, function (a) { return a }).sort(function (a, b) { return (b.d + b.h) < (a.d + a.h) ? -1 : 1 }).slice(0, 600);
    if (cfgR) ['shop', 'tpl', 'exams', 'set', 'packs', 'custom', 'cfgAt'].forEach(function (k) { if (R[k] !== undefined) O[k] = R[k] });
    if (R.notice && (!L.notice || (R.notice.at || 0) > (L.notice.at || 0))) O.notice = R.notice; else if (R.notice && L.notice && R.notice.tx === L.notice.tx) O.notice.seen = L.notice.seen || R.notice.seen;
    O.migrated = L.migrated || R.migrated; O.lastBk = Math.max(L.lastBk || 0, R.lastBk || 0);
    return O;
  }
  function apply(O) { Object.keys(O).forEach(function (k) { S[k] = O[k] }) }
  function payload() { var o = JSON.parse(JSON.stringify(S)); o.outbox = []; o.att = (o.att || []).slice(-800); o.recent = {}; return o }

  /* ---------- 同步 ---------- */
  function sync(force) {
    if (!auth()) { set('off'); return Promise.resolve() } if (busy) return Promise.resolve(); if (!navigator.onLine) { set('wait', '離線中，連上網路後會自動同步'); return Promise.resolve() }
    if (window.PLAYING) return Promise.resolve(); busy = true; set('run'); var tok, tries = 0;
    function round() {
      return req('/rest/v1/saves?profile=eq.' + PROFILE + '&select=data,rev', { tok: tok }).then(function (rows) {
        var row = rows && rows[0], O = merge(S, row && row.data); apply(O);
        var body = { data: payload(), rev: row ? row.rev + 1 : 1, updated_at: new Date().toISOString(), device: (navigator.userAgent.match(/iPad|iPhone|Mac|Android|Windows/) || ['?'])[0] };
        var w = row ? req('/rest/v1/saves?profile=eq.' + PROFILE + '&rev=eq.' + row.rev, { tok: tok, method: 'PATCH', prefer: 'return=representation', body: body }) : req('/rest/v1/saves', { tok: tok, method: 'POST', prefer: 'return=representation', body: Object.assign({ profile: PROFILE }, body) });
        return w.then(function (res) { if (!res || !res.length) { if (++tries > 3) throw new Error('同時有別台在改，稍後再試'); return round() } S.outbox = []; S.syncAt = Date.now(); localStorage.setItem(ST.KEY, JSON.stringify(S)) }, function (e) { if (e.status === 409 && ++tries <= 3) return round(); throw e });
      });
    }
    return token().then(function (t) { tok = t; return round() }).then(function () { busy = false; set('ok'); if (window.onSynced) window.onSynced() }, function (e) { busy = false; set('err', /JWT|尚未登入/.test(e.message) ? '登入過期，請到家長區重新登入' : /relation|does not exist|schema cache/.test(e.message) ? '雲端資料表還沒建立（請執行設定 SQL）' : e.message) });
  }
  function later() { if (!auth()) return; clearTimeout(timer); timer = setTimeout(sync, 4000) }
  ST.onChange(later);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); else if (auth() && S.outbox.length) sync() });
  window.addEventListener('online', function () { sync() });
  if (auth()) setTimeout(sync, 300);
  return { sync: sync, login: login, signup: signup, logout: logout, auth: auth, state: state, on: function (f) { subs.push(f) }, merge: merge, URL: URL0 };
})();
