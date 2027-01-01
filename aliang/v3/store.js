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
    return { schema: 3, profile: { id: 'aliang', name: '阿兩' }, created: Date.now(),
      tx: [], ek: {}, mastery: {}, att: [], tasks: {}, stars: {}, catches: {}, enc: {},
      comp: { dex: {}, mx: {}, evoLock: {}, names: {}, buddy: '', camp: [], decor: ['tree', 'bench'] },
      shop: null, red: [], tpl: null, exams: null, set: {}, packs: {}, custom: [], auto: {},
      notice: null, hist: [], tm: {}, migrated: null, outbox: [], lastBk: 0 };
  }
  var S = ld(KEY) || fresh();
  var F = fresh(); Object.keys(F).forEach(function (k) { if (S[k] === undefined) S[k] = F[k] });
  ['dex', 'mx', 'evoLock', 'names'].forEach(function (k) { if (!S.comp[k]) S.comp[k] = {} });
  if (!S.shop) S.shop = SHOP_DEFAULT.map(function (x, i) { return { id: 'r' + i, n: x[0], c: x[1], on: true, qty: null } });
  if (!S.tpl) S.tpl = TPL_DEFAULT.map(function (x, i) { return { id: 't' + i, cat: x[0], label: x[2], d: x[3], on: true } });
  if (!S.exams) S.exams = [{ id: 'e-zh', subj: 'zh', date: '2027-01-12', on: true, scope: '第一冊全冊' }, { id: 'e-life', subj: 'life', date: '2027-01-12', on: true, scope: '全冊' }, { id: 'e-math', subj: 'math', date: '2027-01-13', on: true, scope: '全冊' }];
  var SET0 = { plan: { 1: ['en', 'zh'], 2: ['en', 'math'], 3: ['en', 'zh'], 4: ['en', 'life'], 5: ['en', 'review'], 6: ['en', 'review'], 0: ['en', 'review'] }, perTask: 6, spellMax: 3, min: 15, allowMore: true, snd: 1, voice: '', pinH: '' };
  Object.keys(SET0).forEach(function (k) { if (S.set[k] === undefined) S.set[k] = SET0[k] });

  var listeners = [];
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) {} listeners.forEach(function (f) { try { f() } catch (e) {} }) }
  function emit(type, data) { S.outbox.push({ id: uid(), type: type, data: data, at: Date.now() }); if (S.outbox.length > 500) S.outbox.splice(0, S.outbox.length - 500) }

  /* ---------- 點數交易帳 ---------- */
  function balance() { var b = 0; S.tx.forEach(function (t) { b += t.amt }); return b }
  // post：ek 相同只記一次；扣點不足時實扣到 0，保留申請額
  function post(o) {
    if (o.ek && S.ek[o.ek]) return null;
    var req = o.req, bal = balance(), amt = req < 0 ? -Math.min(-req, bal) : req;
    var t = { id: uid(), ek: o.ek || '', src: o.src, cat: o.cat || o.src, reason: o.reason || '', req: req, amt: amt, at: Date.now(), d: today(), actor: o.actor || 'system', rev: o.rev || '' };
    S.tx.push(t); if (t.ek) S.ek[t.ek] = t.id; emit('tx', t); save(); return t;
  }
  function reverse(id, actor) {
    var t = S.tx.filter(function (x) { return x.id === id })[0]; if (!t || t.revBy || t.src === 'reversal') return null;
    var r = post({ ek: 'rev:' + id, src: 'reversal', cat: t.cat, reason: '撤銷：' + t.reason, req: -t.amt, actor: actor || 'parent', rev: id });
    if (r) { t.revBy = r.id; if (S.notice && S.notice.tx === id) S.notice.seen = true; save() } return r;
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
  function isDue(c) { var s = status(c), d = dueIn(c); return s === 'review' || (s === 'practice' && d !== null && d <= 0) }
  function weak(c) { var s = status(c); return s === 'review' ? 3 : s === 'new' ? 1.5 : isDue(c) ? 2 : s === 'practice' ? 1 : 0 }
  function rec(c, r, qid, subj) {
    if (!c) return; var a = S.mastery[c] = S.mastery[c] || []; var st0 = status(c); a.push([Date.now(), r]); if (a.length > 20) a.splice(0, a.length - 20);
    S.att.push({ q: qid || '', c: c, s: subj || '', r: r, at: Date.now() }); if (S.att.length > 3000) S.att.splice(0, S.att.length - 3000);
    emit('att', { c: c, r: r, q: qid });
    if (st0 !== 'mastered' && status(c) === 'mastered') return 'mastered';
  }
  function masteredCount(prefix) { var n = 0; Object.keys(S.mastery).forEach(function (c) { if ((!prefix || c.indexOf(prefix) === 0) && status(c) === 'mastered') n++ }); return n }

  /* ---------- 夥伴 ---------- */
  var PER = 25;
  function mon(id) { for (var i = 0; i < MONS.length; i++) if (MONS[i][0] === id) return MONS[i] }
  function caught(id) { return S.comp.dex[id] || 0 }
  function exp(id) { var n = caught(id); return n ? (n - 1) * PER + (S.comp.mx[id] || 0) : 0 }
  function level(id) { return caught(id) ? Math.min(10, 1 + Math.floor(exp(id) / PER)) : 0 }
  function isEvo(id) { return !!S.comp.evoLock[id] || level(id) >= 5 }
  function info(id) { var m = mon(id), c = S.comp.names[id] || {}, cu = !!(c.n || c.e); return { id: id, n: c.n || m[1], e: c.e || c.n || m[2], t: c.t || (cu ? '' : m[3]), d: c.d || '', color: m[4], emoji: m[5], r: m[6], rare: RARE[m[6]] } }
  function shownName(id) { var i = info(id); return isEvo(id) ? i.e : i.n }
  function caughtIds() { return Object.keys(S.comp.dex).filter(function (k) { return S.comp.dex[k] > 0 }).sort(function (a, b) { return S.comp.dex[b] - S.comp.dex[a] || (a < b ? -1 : 1) }) }
  function buddy() { if (S.comp.buddy && caught(S.comp.buddy)) return S.comp.buddy; return caughtIds()[0] || '' }
  function giveExp(id, n, ek) { if (!id || !caught(id)) return null; if (ek && !once('exp:' + ek)) return null; var l0 = level(id), e0 = isEvo(id); S.comp.mx[id] = (S.comp.mx[id] || 0) + n; emit('exp', { id: id, n: n, ek: ek }); save(); return { up: level(id) > l0, evo: !e0 && isEvo(id), lv: level(id) } }
  function legendId() { return MONS.filter(function (m) { return m[6] === 3 })[0][0] }
  function taskDays() { return Object.keys(S.tasks).filter(function (d) { return S.tasks[d].allDone }).length }
  function pityLeft() { return caught(legendId()) ? 0 : Math.max(0, 20 - taskDays()) }
  function rollMon(guaranteed) {
    if (guaranteed && !caught(legendId()) && taskDays() >= 20) return legendId();
    var boost = 1 + Math.floor(masteredCount() / 25), bag = [];
    MONS.forEach(function (m) { var w = m[6] === 1 ? 10 : m[6] === 2 ? 4 : boost; for (var i = 0; i < w; i++) bag.push(m[0]) });
    return bag[Math.floor(Math.random() * bag.length)];
  }
  var CAP = 3;
  function catchesToday() { return S.catches[today()] || 0 }
  // 還能不能有「額外」相遇：每天上限 3 次，含每日任務保證的 1 次（還沒領時保留名額）
  function extraLeft() { var reserved = seen('catch:gc:' + today()) ? 0 : 1; return Math.max(0, CAP - reserved - catchesToday()) }
  function doCatch(id, ek) {
    if (ek && !once('catch:' + ek)) return null;
    var d = today(); Object.keys(S.catches).forEach(function (k) { if (k !== d) delete S.catches[k] }); S.catches[d] = (S.catches[d] || 0) + 1;
    var e0 = isEvo(id), l0 = level(id), isNew = !caught(id); S.comp.dex[id] = caught(id) + 1; if (!S.comp.buddy || !caught(S.comp.buddy)) S.comp.buddy = id;
    emit('catch', { id: id, ek: ek }); save(); return { id: id, isNew: isNew, evo: !isNew && !e0 && isEvo(id), up: !isNew && level(id) > l0 };
  }

  /* ---------- 紀錄、時間 ---------- */
  function hist(n, subj, st, ok, tot) { var tm = new Date(); S.hist.unshift({ d: today(), h: String(tm.getHours()).padStart(2, '0') + ':' + String(tm.getMinutes()).padStart(2, '0'), n: n, s: subj, st: st, ok: ok, tot: tot }); if (S.hist.length > 600) S.hist.length = 600; save() }
  var lastAct = Date.now();['pointerdown', 'keydown'].forEach(function (e) { document.addEventListener(e, function () { lastAct = Date.now() }, true) });
  setInterval(function () { if (document.hidden || Date.now() - lastAct > 60000) return; var d = today(); S.tm[d] = (S.tm[d] || 0) + 5; var ks = Object.keys(S.tm); if (ks.length > 60) delete S.tm[ks.sort()[0]]; if (S.tm[d] % 30 === 0) save() }, 5000);
  function minutes(d) { return Math.round((S.tm[d || today()] || 0) / 60) }
  function overTime() { var lim = +S.set.min || 0; return lim > 0 && (S.tm[today()] || 0) >= lim * 60 }

  /* ---------- 考試 ---------- */
  function examsSoon() { var t = dnum(today()); return S.exams.filter(function (e) { if (!e.on || !e.date) return false; var d = dnum(e.date) - t; return d >= 0 && d <= 7 }).map(function (e) { return Object.assign({ days: dnum(e.date) - t }, e) }).sort(function (a, b) { return a.days - b.days }) }

  /* ---------- PIN（本機便利鎖；真正的家長權限要等雲端帳號） ---------- */
  function pinOk(p) { if (!S.set.pinH) return p === '0000'; return h32('aliang-pin:' + p) === S.set.pinH }
  function setPin(p) { S.set.pinH = h32('aliang-pin:' + p); save() }

  return { S: S, save: save, onChange: function (f) { listeners.push(f) }, today: today, dnum: dnum, dayOfTs: dayOfTs, uid: uid, h32: h32, emit: emit,
    balance: balance, post: post, reverse: reverse, once: once, seen: seen,
    recs: recs, status: status, dueIn: dueIn, isDue: isDue, weak: weak, rec: rec, masteredCount: masteredCount,
    caught: caught, exp: exp, level: level, isEvo: isEvo, info: info, shownName: shownName, caughtIds: caughtIds, buddy: buddy, giveExp: giveExp, rollMon: rollMon, pityLeft: pityLeft, taskDays: taskDays, catchesToday: catchesToday, extraLeft: extraLeft, doCatch: doCatch, CAP: CAP, PER: PER,
    touch: function () { S.cfgAt = Date.now() }, hist: hist, minutes: minutes, overTime: overTime, examsSoon: examsSoon, pinOk: pinOk, setPin: setPin, KEY: KEY };
})();
