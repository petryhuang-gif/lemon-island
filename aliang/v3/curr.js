/* V3 教材層：科目 → 教材包 → 單元 → 概念 → 題目
   教材與存檔分離：換學期只新增或封存教材包，不動孩子的點數、夥伴、紀錄。
   題目統一格式：{ id, subj, concept, type:'choice'|'spell', q, zh, pic, opts:[{t,z,img}], a, say, lang, tag, word } */
var CURR = (function () {
  var S = ST.S;
  var SUBJ = [
    { id: 'en', n: '英文', area: '英文森林', color: '#7cb85a', icon: '🌳' },
    { id: 'zh', n: '國語', area: '國語王國', color: '#e0705f', icon: '🏰' },
    { id: 'math', n: '數學', area: '數學礦山', color: '#4a90c2', icon: '⛏️' },
    { id: 'life', n: '生活', area: '生活探索島', color: '#f0a93b', icon: '🏝️' }];
  function subj(id) { return SUBJ.filter(function (s) { return s.id === id })[0] }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function shuf(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t } return a }

  /* ---------- 英文單字（老師 Quizlet） ---------- */
  var IMG = 'https://o.quizlet.com/', WL = [], BYEN = {};
  Object.keys(window.WORDS || {}).forEach(function (wk) { WORDS[wk].forEach(function (r) { var w = { en: r[0], zh: r[1], img: r[2] ? IMG + r[2] : '', days: r[3] || '', wk: +wk }; WL.push(w); if (!BYEN[w.en]) BYEN[w.en] = w }) });
  var WEEKS = Object.keys(window.WORDS || {}).map(Number).sort(function (a, b) { return a - b });
  function picOf(w) { return w.img ? '<img src="' + esc(w.img) + '" alt="" onerror="this.outerHTML=\'<span class=zhpic>' + esc(w.zh) + '</span>\'">' : '<span class="zhpic">' + esc(w.zh) + '</span>' }
  function cEn(w, t) { return 'en:' + w.en.toLowerCase() + ':' + t }
  function enQ(w, t) {
    var base = { id: 'en:' + w.en + ':' + t, subj: 'en', concept: cEn(w, t), lang: 'en', tag: 'W' + w.wk, word: w.en, wzh: w.zh };
    if (t === 'S') return Object.assign(base, { type: 'spell', q: '把缺的字母補上', zh: w.zh, pic: picOf(w) });
    var same = WL.filter(function (x) { return x.wk === w.wk && x.en !== w.en && x.zh !== w.zh }), more = WL.filter(function (x) { return x.en !== w.en && x.zh !== w.zh });
    var seen = {}, opts = [w]; seen[w.en] = 1; shuf(same).concat(shuf(more)).forEach(function (x) { if (opts.length < 4 && !seen[x.en]) { seen[x.en] = 1; opts.push(x) } });
    opts = shuf(opts);
    if (t === 'L') return Object.assign(base, { type: 'choice', q: '聽一聽，是哪一張圖？', zh: '', pic: '', say: w.en, opts: opts.map(function (o) { return { t: '', z: o.zh, img: picOf(o) } }), a: opts.indexOf(w), pics: true });
    return Object.assign(base, { type: 'choice', q: '這是哪個英文字？', zh: '', pic: picOf(w), say: '', opts: opts.map(function (o) { return { t: o.en, z: '' } }), a: opts.indexOf(w), sayOpt: true });
  }

  /* ---------- 中文期末題庫（exams.js 產生器） ---------- */
  var ZHU = [{ id: 'l0', t: '數字', m: function (g) { return g === '數字' } }];
  ['一起走', '大風吹', '火車過山洞', '請問', '七彩的滑梯', '秋千', '回音'].forEach(function (n, i) { ZHU.push({ id: 'l' + (i + 1), t: '第' + (i + 1) + '課 ' + n, m: function (g) { return g.indexOf('第' + (i + 1) + '課') === 0 } }) });
  ZHU.push({ id: 'mix', t: '句子、標點、照樣寫', m: function (g) { return /句子|標點|照樣寫/.test(g) } });
  var MAU = ['1 10以內的數', '2 比長短', '3 順序與多少', '4 分與合', '5 認識形狀', '6 10以內的加法', '7 10以內的減法', '8 30以內的數', '9 時間', '應用題'].map(function (n, i) { return { id: 'u' + (i + 1), t: n, m: function (g) { return g === n } } });
  var LIU = ['一 我上一年級', '二 走，校園探索去', '三 一起來玩吧', '四 風兒吹過來', '五 聽！那是什麼聲音', '六 過年囉'].map(function (n, i) { return { id: 'u' + (i + 1), t: n, m: function (g) { return g === n } } });

  /* ---------- 教材包登錄 ---------- */
  var PACKS = [
    { id: '115-1-en-vocab', subj: 'en', term: '115-1', name: '學校單字（老師 Quizlet）', publisher: '學校', kind: 'vocab', units: WEEKS.map(function (w) { return { id: 'w' + w, t: 'W' + w, wk: w } }) },
    { id: '115-1-zh', subj: 'zh', term: '115-1', name: '國語 1上第一冊', publisher: '翰林', kind: 'gen', gen: 'zhQs', units: ZHU },
    { id: '115-1-math', subj: 'math', term: '115-1', name: '數學 1上', publisher: '翰林', kind: 'gen', gen: 'mathQs', units: MAU },
    { id: '115-1-life', subj: 'life', term: '115-1', name: '生活 1上（一般練習）', publisher: '康軒', kind: 'gen', gen: 'lifeQs', units: LIU, general: true }];
  function allPacks() { return PACKS.concat((S.custom || []).map(customPack)) }
  function pstatus(p) { return S.packs[p.id] || p.status || 'active' }
  function packs(sid, all) { return allPacks().filter(function (p) { return p.subj === sid && (all || pstatus(p) === 'active') }) }
  function units(sid) { var out = []; packs(sid).forEach(function (p) { p.units.forEach(function (u) { out.push(Object.assign({ pack: p.id, key: p.id + '/' + u.id }, u)) }) }); return out }

  /* ---------- 家長匯入的教材包（JSON，規格 8.2；第一版支援 single_choice） ---------- */
  function customPack(j) {
    var P = j.pack, us = j.units.map(function (u) { return { id: u.unit_id, t: u.title, custom: true } });
    return { id: P.pack_id, subj: P.subject_id, term: (j.term || {}).term_id || '', name: P.name, publisher: P.publisher || '自訂', kind: 'json', units: us, json: j, status: P.status === 'active' ? 'active' : 'draft', version: P.version };
  }
  function jsonQs(p, unitIds) {
    return p.json.questions.filter(function (q) { return q.status !== 'draft' && (!unitIds || unitIds.indexOf(q.unit_id) >= 0) }).map(function (q) {
      var opts = q.options.map(function (o) { return { t: o.text, z: '', oid: o.id } }), a = q.options.map(function (o) { return o.id }).indexOf(q.answer.option_id);
      var u = p.units.filter(function (x) { return x.id === q.unit_id })[0];
      return { id: q.question_id + '@' + q.revision, subj: p.subj, concept: (q.concept_ids || [])[0] || p.subj + ':' + q.unit_id, type: 'choice', q: q.prompt, zh: '', pic: '<span class="zhpic" style="font-size:40px">📝</span>', opts: opts, a: a, say: q.prompt, lang: p.subj === 'en' ? 'en' : 'zh', tag: u ? u.t : '', expl: q.explanation || '' };
    });
  }
  function validate(j) {
    var err = [], warn = [];
    try { if (typeof j === 'string') j = JSON.parse(j) } catch (e) { return { ok: false, err: ['不是正確的 JSON 格式：' + e.message] } }
    if (!j || j.schema_version !== 1) err.push('schema_version 必須是 1');
    var P = j.pack || {}; ['pack_id', 'subject_id', 'name', 'version'].forEach(function (k) { if (P[k] === undefined || P[k] === '') err.push('pack.' + k + ' 缺少') });
    if (P.subject_id && !subj(P.subject_id)) err.push('pack.subject_id 必須是 en、zh、math、life 其中一個');
    if (!Array.isArray(j.units) || !j.units.length) err.push('units 至少要一個單元');
    if (!Array.isArray(j.questions) || !j.questions.length) err.push('questions 至少要一題');
    var uid = {}, qid = {}; (j.units || []).forEach(function (u) { if (!u.unit_id) err.push('有單元缺 unit_id'); else if (uid[u.unit_id]) err.push('單元 ID 重複：' + u.unit_id); uid[u.unit_id] = 1 });
    (j.questions || []).forEach(function (q, i) {
      var n = '第 ' + (i + 1) + ' 題（' + (q.question_id || '無 ID') + '）';
      if (!q.question_id) err.push(n + '缺 question_id'); else if (qid[q.question_id]) err.push('題目 ID 重複：' + q.question_id); qid[q.question_id] = 1;
      if (q.type !== 'single_choice') err.push(n + '題型 ' + q.type + ' 第一版還不支援（目前只支援 single_choice）');
      if (!uid[q.unit_id]) err.push(n + '的 unit_id 不存在');
      if (!q.prompt) err.push(n + '缺題目文字');
      var ids = (q.options || []).map(function (o) { return o.id }); if (ids.length < 2) err.push(n + '選項少於 2 個');
      if (!q.answer || ids.indexOf(q.answer.option_id) < 0) err.push(n + '的答案不在選項裡');
      if (!q.revision) warn.push(n + '沒有 revision，預設為 1');
    });
    var old = (S.custom || []).filter(function (c) { return c.pack.pack_id === P.pack_id })[0], mode = 'new';
    if (old) { if (old.pack.version === P.version) mode = JSON.stringify(old) === JSON.stringify(j) ? 'same' : 'conflict'; else mode = P.version > old.pack.version ? 'upgrade' : 'older' }
    if (mode === 'conflict') err.push('同一版本（version ' + P.version + '）內容不同：請把 version 加 1 再匯入');
    if (mode === 'older') err.push('要匯入的版本比現有的舊');
    return { ok: !err.length, err: err, warn: warn, mode: mode, j: j, nQ: (j.questions || []).length, nU: (j.units || []).length };
  }
  function importPack(j) { var v = validate(j); if (!v.ok || v.mode === 'same') return v; j = v.j; j.pack.status = 'draft'; j.questions.forEach(function (q) { q.revision = q.revision || 1 }); S.custom = (S.custom || []).filter(function (c) { return c.pack.pack_id !== j.pack.pack_id }).concat([j]); S.packs[j.pack.pack_id] = 'draft'; ST.emit('pack', { id: j.pack.pack_id, v: j.pack.version }); ST.save(); return v }

  /* ---------- 出題 ---------- */
  function recent(k) { return (S.recent = S.recent || {})[k] || [] }
  function addRecent(k, ids) { S.recent = S.recent || {}; S.recent[k] = recent(k).concat(ids).slice(-40) }
  function normGen(sid, Q) { var ans = Q.opts[Q.a] ? Q.opts[Q.a].t : ''; return { id: sid + ':' + ST.h32(Q.q + '|' + ans), subj: sid, concept: sid + ':' + (Q.tag || '') + ':' + (Q.zh || ''), type: 'choice', q: Q.q, zh: Q.zh, pic: Q.pic, opts: Q.opts, a: Q.a, say: Q.say || Q.q, lang: 'zh', tag: Q.tag } }
  function genPool(sid, unitKeys, want) {
    var out = [], have = {}, tries = 0;
    packs(sid).forEach(function (p) {
      var us = unitKeys ? p.units.filter(function (u) { return unitKeys.indexOf(p.id + '/' + u.id) >= 0 }) : p.units; if (!us.length) return;
      if (p.kind === 'json') { jsonQs(p, us.map(function (u) { return u.id })).forEach(function (q) { if (!have[q.id]) { have[q.id] = 1; out.push(q) } }); return }
      if (p.kind !== 'gen' || !window.EXZ || !EXZ[p.gen]) return;
      var all = !unitKeys;
      for (tries = 0; tries < 40 && out.length < want; tries++) EXZ[p.gen]().forEach(function (Q) { if (!all && !us.some(function (u) { return u.m(Q.tag || '') })) return; var q = normGen(sid, Q); if (!have[q.id]) { have[q.id] = 1; out.push(q) } });
    });
    return out;
  }
  // 挑題：prefer='weak' 先出還不熟、到期的概念；避開最近 40 題（題庫小時放寬）
  function pick(pool, n, key, prefer) {
    var rc = {}; recent(key).forEach(function (x) { rc[x] = 1 });
    var fresh = pool.filter(function (q) { return !rc[q.id] }); if (fresh.length < n) fresh = fresh.concat(pool.filter(function (q) { return rc[q.id] }));
    var scored = fresh.map(function (q) { return { q: q, s: (prefer === 'weak' ? ST.weak(q.concept) * 2 : 0) + Math.random() * 2 } }).sort(function (a, b) { return b.s - a.s });
    var out = [], seenC = {}, seenQ = {};
    scored.forEach(function (x) { if (out.length < n && !seenQ[x.q.id] && !seenC[x.q.concept + '|' + x.q.q]) { seenQ[x.q.id] = 1; seenC[x.q.concept + '|' + x.q.q] = 1; out.push(x.q) } });
    addRecent(key, out.map(function (q) { return q.id })); return shuf(out);
  }
  // 英文：依週次與熟練度挑字，再分配題型（拼字最多 spellMax 題）
  function enSet(unitKeys, n, prefer, spellMax) {
    var wks = unitKeys ? unitKeys.map(function (k) { return +k.split('/w')[1] }) : null;
    var ws = WL.filter(function (w) { return !wks || wks.indexOf(w.wk) >= 0 }), seen = {}; ws = ws.filter(function (w) { if (seen[w.en]) return false; seen[w.en] = 1; return true });
    if (!packs('en').length) return [];
    var rc = {}; recent('en').forEach(function (x) { rc[x.split(':')[1]] = 1 });
    var sc = ws.map(function (w) { var s = Math.max(ST.weak(cEn(w, 'L')), ST.weak(cEn(w, 'M')), ST.weak(cEn(w, 'S'))); return { w: w, s: (prefer === 'weak' ? s * 2 : 0) + Math.random() * 2 - (rc[w.en] ? 3 : 0) } }).sort(function (a, b) { return b.s - a.s });
    var pickW = sc.slice(0, n).map(function (x) { return x.w });
    var bySpell = pickW.slice().sort(function (a, b) { return ST.weak(cEn(b, 'S')) - ST.weak(cEn(a, 'S')) }).filter(function (w) { return w.en.length <= 10 }).slice(0, spellMax == null ? 3 : spellMax);
    var out = pickW.map(function (w, i) { if (bySpell.indexOf(w) >= 0) return enQ(w, 'S'); return enQ(w, ST.weak(cEn(w, 'L')) >= ST.weak(cEn(w, 'M')) ? 'L' : 'M') });
    addRecent('en', out.map(function (q) { return q.id })); return shuf(out);
  }
  function questions(sid, o) {
    o = o || {}; var n = o.n || 8;
    if (sid === 'en') return enSet(o.units, n, o.prefer, o.spellMax);
    return pick(genPool(sid, o.units, n * 5), n, sid, o.prefer);
  }
  // 弱點：哪一科最需要複習（有到期或答錯過的概念最多）
  function weakestSubj(exclude) {
    var best = 'en', sc = -1; SUBJ.forEach(function (s) { if (exclude && exclude.indexOf(s.id) >= 0) return; if (!packs(s.id).length) return; var n = 0; Object.keys(S.mastery).forEach(function (c) { if (c.indexOf(s.id + ':') === 0 && (ST.status(c) === 'review' || ST.isDue(c))) n++ }); if (n > sc) { sc = n; best = s.id } }); return best }

  return { SUBJ: SUBJ, subj: subj, packs: packs, allPacks: allPacks, pstatus: pstatus, units: units, questions: questions, weakestSubj: weakestSubj, validate: validate, importPack: importPack, jsonQs: jsonQs, WL: WL, BYEN: BYEN, WEEKS: WEEKS, esc: esc, shuf: shuf };
})();
