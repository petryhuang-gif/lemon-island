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
  function verify(pw) { var a = auth(); if (!a || !a.email) return Promise.reject(new Error('尚未登入')); return req('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: a.email, password: pw } }).then(function (j) { saveAuth(j); return true }) }

  function payload() { var o = JSON.parse(JSON.stringify(S)); o.outbox = []; o.att = (o.att || []).slice(-800); o.recent = {}; return o }

  /* ---------- 同步 ---------- */
  function sync(force) {
    if (!auth()) { set('off'); return Promise.resolve() } if (busy) return Promise.resolve(); if (!navigator.onLine) { set('wait', '離線中，連上網路後會自動同步'); return Promise.resolve() }
    if (window.PLAYING) return Promise.resolve(); busy = true; set('run'); var tok, tries = 0;
    function round() {
      return req('/rest/v1/saves?profile=eq.' + PROFILE + '&select=data,rev', { tok: tok }).then(function (rows) {
        var row = rows && rows[0]; ST.apply(ST.merge(S, row && row.data));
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
  return { sync: sync, verify: verify, login: login, signup: signup, logout: logout, auth: auth, state: state, on: function (f) { subs.push(f) }, URL: URL0 };
})();
