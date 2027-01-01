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
  Object.keys(window.WORDS || {}).forEach(function (wk) { WORDS[wk].forEach(function (r) { var w = { en: r[0], zh: r[1], img: r[2] ? IMG + r[2] : '', days: r[3] || '', wk: +wk, grp: '115-1-en-vocab/w' + wk, tag: 'W' + wk }; WL.push(w); if (!BYEN[w.en]) BYEN[w.en] = w }) });
  var WEEKS = Object.keys(window.WORDS || {}).map(Number).sort(function (a, b) { return a - b });
  function picOf(w) { return w.img ? '<img src="' + esc(w.img) + '" alt="" onerror="this.outerHTML=\'<span class=zhpic>' + esc(w.zh) + '</span>\'">' : '<span class="zhpic">' + esc(w.zh) + '</span>' }
  function cEn(w, t) { return 'en:' + w.en.toLowerCase() + ':' + t }
  var POOL = WL;
  function enQ(w, t) {
    var base = { id: 'en:' + w.en + ':' + t, subj: 'en', concept: cEn(w, t), lang: 'en', tag: w.tag || ('W' + w.wk), word: w.en, wzh: w.zh };
    if (t === 'S') return Object.assign(base, { type: 'spell', q: '把缺的字母補上', zh: w.zh, pic: picOf(w) });
    var same = POOL.filter(function (x) { return x.grp === w.grp && x.en !== w.en && x.zh !== w.zh }), more = POOL.filter(function (x) { return x.en !== w.en && x.zh !== w.zh });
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
    { id: '115-1-en-vocab', subj: 'en', term: '115-1', name: '學校單字（老師 Quizlet）', publisher: '學校', kind: 'vocab', words: WL, units: WEEKS.map(function (w) { return { id: 'w' + w, t: 'W' + w, wk: w } }) },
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
    var ws = (j.words || []).map(function (w) { var u = us.filter(function (x) { return x.id === w.unit_id })[0]; return { en: String(w.en).trim(), zh: String(w.zh).trim(), img: w.image_url || '', grp: P.pack_id + '/' + w.unit_id, tag: u ? u.t : '' } });
    return { id: P.pack_id, subj: P.subject_id, term: (j.term || {}).term_id || '', name: P.name, publisher: P.publisher || '自訂', kind: 'json', words: ws.length ? ws : null, units: us, json: j, status: P.status === 'active' ? 'active' : 'draft', version: P.version };
  }
  function jsonQs(p, unitIds) {
    return (p.json.questions || []).filter(function (q) { return q.status !== 'draft' && (!unitIds || unitIds.indexOf(q.unit_id) >= 0) }).map(function (q) {
      var opts = q.options.map(function (o) { return { t: o.text, z: '', oid: o.id } }), a = q.options.map(function (o) { return o.id }).indexOf(q.answer.option_id);
      var u = p.units.filter(function (x) { return x.id === q.unit_id })[0];
      return { id: q.question_id + '@' + q.revision, subj: p.subj, concept: (q.concept_ids || [])[0] || p.subj + ':' + q.unit_id, type: 'choice', q: q.prompt, zh: '', pic: '<span class="zhpic" style="font-size:40px">📝</span>', opts: opts, a: a, say: q.prompt, lang: p.subj === 'en' ? 'en' : 'zh', tag: u ? u.t : '', expl: q.explanation || '' };
    });
  }
  function validate(j) {
    var err = [], warn = [], isStr = function (x) { return typeof x === 'string' && x.trim() !== '' };
    try { if (typeof j === 'string') j = JSON.parse(j) } catch (e) { return { ok: false, err: ['不是正確的 JSON 格式：' + e.message] } }
    if (!j || typeof j !== 'object' || Array.isArray(j)) return { ok: false, err: ['最外層必須是一個物件 { }'] };
    if (j.schema_version !== 1) err.push('schema_version 必須是 1');
    var P = j.pack && typeof j.pack === 'object' ? j.pack : {}; if (!j.pack) err.push('缺少 pack 區塊');
    ['pack_id', 'subject_id', 'name'].forEach(function (k) { if (!isStr(P[k])) err.push('pack.' + k + ' 缺少或不是文字') });
    if (!(Number.isInteger(P.version) && P.version >= 1)) err.push('pack.version 必須是 1 以上的整數');
    if (isStr(P.pack_id) && !/^[A-Za-z0-9_.-]+$/.test(P.pack_id)) err.push('pack.pack_id 只能用英文、數字、- _ .');
    if (PACKS.some(function (x) { return x.id === P.pack_id })) err.push('pack.pack_id「' + P.pack_id + '」和內建教材相同，請換一個');
    if (P.subject_id && !subj(P.subject_id)) err.push('pack.subject_id 必須是 en、zh、math、life 其中一個');
    if (!Array.isArray(j.units) || !j.units.length) err.push('units 至少要一個單元');
    var hasQ = Array.isArray(j.questions) && j.questions.length, hasW = Array.isArray(j.words) && j.words.length;
    if (j.questions !== undefined && !Array.isArray(j.questions)) err.push('questions 必須是陣列');
    if (j.words !== undefined && !Array.isArray(j.words)) err.push('words 必須是陣列');
    if (!hasQ && !hasW) err.push('至少要有 questions（題目）或 words（英文單字）其中一種');
    if (hasW && P.subject_id !== 'en') err.push('words（單字清單）只能用在英文教材（subject_id: en）');
    var uid = {}, qid = {}; (Array.isArray(j.units) ? j.units : []).forEach(function (u, i) { if (!u || !isStr(u.unit_id)) err.push('第 ' + (i + 1) + ' 個單元缺 unit_id'); else if (uid[u.unit_id]) err.push('單元 ID 重複：' + u.unit_id); else uid[u.unit_id] = 1; if (u && !isStr(u.title)) warn.push('單元 ' + (u.unit_id || i + 1) + ' 沒有 title，孩子畫面會顯示空白') });
    var CID = /^(en|zh|math|life):[A-Za-z0-9\u4e00-\u9fff_.\-/]+(:[A-Za-z0-9\u4e00-\u9fff_.\-/]+)*$/, cdef = null;
    if (j.concepts !== undefined) { if (!Array.isArray(j.concepts)) err.push('concepts 必須是陣列'); else { cdef = {}; j.concepts.forEach(function (c, i) { var n = '第 ' + (i + 1) + ' 個概念'; if (!c || !isStr(c.concept_id)) { err.push(n + '缺 concept_id'); return } if (!CID.test(c.concept_id) || c.concept_id.indexOf(P.subject_id + ':') !== 0) err.push(n + '「' + c.concept_id + '」格式不對，要用「' + P.subject_id + ':」開頭、不能有空白'); if (cdef[c.concept_id]) err.push('概念 ID 重複：' + c.concept_id); cdef[c.concept_id] = 1; if (c.replaces !== undefined && (!Array.isArray(c.replaces) || !c.replaces.every(function (x) { return isStr(x) && CID.test(x) }))) err.push(n + '「' + c.concept_id + '」的 replaces 必須是舊概念 ID 的陣列') }) } }
    var other = {}; (S.custom || []).forEach(function (c) { if (c.pack.pack_id === P.pack_id) return; (c.questions || []).forEach(function (q) { other[q.question_id] = c.pack.pack_id }) });
    (hasQ ? j.questions : []).forEach(function (q, i) {
      var n = '第 ' + (i + 1) + ' 題（' + (q && q.question_id || '無 ID') + '）'; if (!q || typeof q !== 'object') { err.push(n + '格式錯誤'); return }
      if (!isStr(q.question_id)) err.push(n + '缺 question_id'); else if (qid[q.question_id]) err.push('題目 ID 重複：' + q.question_id); else { qid[q.question_id] = 1; if (other[q.question_id]) err.push(n + '的 ID 已經用在教材「' + other[q.question_id] + '」，請換一個') }
      if (q.type !== 'single_choice') err.push(n + '題型 ' + q.type + ' 第一版還不支援（目前只支援 single_choice）');
      if (!uid[q.unit_id]) err.push(n + '的 unit_id「' + q.unit_id + '」不在 units 裡');
      if (!isStr(q.prompt)) err.push(n + '缺題目文字 prompt');
      if (!Array.isArray(q.options)) { err.push(n + '缺 options 陣列'); return }
      var oid = {}, otx = {}; q.options.forEach(function (o, k) { if (!o || !isStr(o.id)) err.push(n + '第 ' + (k + 1) + ' 個選項缺 id'); else if (oid[o.id]) err.push(n + '選項 ID 重複：' + o.id); else oid[o.id] = 1; if (!o || !isStr(o.text)) err.push(n + '第 ' + (k + 1) + ' 個選項缺文字'); else { if (otx[o.text]) warn.push(n + '有兩個選項文字一樣：' + o.text); otx[o.text] = 1 } });
      if (q.options.length < 2) err.push(n + '選項少於 2 個'); if (q.options.length > 4) warn.push(n + '選項超過 4 個，畫面會比較擠');
      if (!q.answer || !oid[q.answer.option_id]) err.push(n + '的答案 option_id 不在選項裡');
      if (q.concept_ids !== undefined) { if (!Array.isArray(q.concept_ids) || !q.concept_ids.length || !q.concept_ids.every(isStr)) err.push(n + '的 concept_ids 必須是至少一個的文字陣列'); else q.concept_ids.forEach(function (c) { if (!CID.test(c)) err.push(n + '的概念「' + c + '」格式不對：要像 ' + P.subject_id + ':be-verb（科目代碼＋冒號＋英數字，不能有空白）'); else if (c.indexOf(P.subject_id + ':') !== 0) err.push(n + '的概念「' + c + '」開頭要是「' + P.subject_id + ':」，和教材科目一致'); else if (cdef && !cdef[c]) err.push(n + '的概念「' + c + '」不在 concepts 清單裡') }) }
      else warn.push(n + '沒有 concept_ids，熟練度會以單元計算');
      if (!q.revision) warn.push(n + '沒有 revision，預設為 1');
    });
    var wseen = {}; (hasW ? j.words : []).forEach(function (w, i) { var n = '第 ' + (i + 1) + ' 個單字'; if (!w || !isStr(w.en) || !isStr(w.zh)) { err.push(n + '缺 en 或 zh'); return } if (!uid[w.unit_id]) err.push(n + '「' + w.en + '」的 unit_id 不在 units 裡'); var k = w.en.trim().toLowerCase(); if (wseen[k]) warn.push('單字重複：' + w.en); wseen[k] = 1 });
    var old = (S.custom || []).filter(function (c) { return c.pack.pack_id === P.pack_id })[0], mode = 'new';
    if (old && !err.length) { var a = JSON.parse(JSON.stringify(old)); delete a.pack.status; var b = JSON.parse(JSON.stringify(j)); delete b.pack.status; (a.questions || []).forEach(function (q) { q.revision = q.revision || 1 }); (b.questions || []).forEach(function (q) { q.revision = q.revision || 1 });
      if (old.pack.version === P.version) mode = JSON.stringify(a) === JSON.stringify(b) ? 'same' : 'conflict'; else mode = P.version > old.pack.version ? 'upgrade' : 'older' }
    if (mode === 'conflict') err.push('同一版本（version ' + P.version + '）內容不同：請把 version 加 1 再匯入');
    if (mode === 'older') err.push('要匯入的版本比現有的舊');
    return { ok: !err.length, err: err, warn: warn, mode: mode, j: j, nQ: hasQ ? j.questions.length : 0, nW: hasW ? j.words.length : 0, nU: Array.isArray(j.units) ? j.units.length : 0 };
  }
  // 銜接熟練度：concepts[].replaces 指定的舊概念、以及同一題換了概念 ID 的，把舊紀錄帶到新概念（舊的保留不刪）
  function bridge(j) {
    var map = {}, old = (S.custom || []).filter(function (c) { return c.pack.pack_id === j.pack.pack_id })[0], oq = {};
    (j.concepts || []).forEach(function (c) { (c.replaces || []).forEach(function (o) { map[o] = c.concept_id }) });
    if (old) (old.questions || []).forEach(function (q) { oq[q.question_id] = (q.concept_ids || [])[0] || old.pack.subject_id + ':' + q.unit_id });
    (j.questions || []).forEach(function (q) { var nc = (q.concept_ids || [])[0] || j.pack.subject_id + ':' + q.unit_id, oc = oq[q.question_id]; if (oc && oc !== nc && !map[oc]) map[oc] = nc });
    var done = [];
    Object.keys(map).forEach(function (o) { var nc = map[o], a = S.mastery[o]; if (!a || !a.length) return; var b = S.mastery[nc] || [], seen = {}; b.concat(a).forEach(function (r) { seen[r[0] + r[1]] = r }); S.mastery[nc] = Object.keys(seen).map(function (k) { return seen[k] }).sort(function (x, y) { return x[0] - y[0] }).slice(-20); done.push(o + ' → ' + nc) });
    return done;
  }
  function importPack(j) { var v = validate(j); if (!v.ok || v.mode === 'same') return v; j = v.j; v.bridged = bridge(j); j.pack.status = 'draft'; (j.questions || []).forEach(function (q) { q.revision = q.revision || 1 }); S.custom = (S.custom || []).filter(function (c) { return c.pack.pack_id !== j.pack.pack_id }).concat([j]); S.packs[j.pack.pack_id] = 'draft'; ST.emit('pack', { id: j.pack.pack_id, v: j.pack.version }); ST.save(); return v }

  /* ---------- 出題 ---------- */
  function recent(k) { return (S.recent = S.recent || {})[k] || [] }
  function addRecent(k, ids) { S.recent = S.recent || {}; S.recent[k] = recent(k).concat(ids).slice(-40) }
  // 概念：國語以「能力＋單一國字」追蹤（同一課不同字分開）；沒有單字目標的題（閱讀、標點、生活判斷）以題目本身追蹤
  var ZAB = [[/圈出正確的注音|認讀字/, 'py'], [/看注音選國字/, 'zi'], [/部首/, 'rad'], [/造詞/, 'ci'], [/課文填空|填入正確的字/, 'fill']];
  function conceptOf(sid, Q, ans) {
    if (sid === 'zh') { for (var i = 0; i < ZAB.length; i++) if (ZAB[i][0].test(Q.zh || '')) { var m = /「(.)」/.exec(Q.q), ch = ZAB[i][1] === 'zi' || ZAB[i][1] === 'fill' ? ans : (m ? m[1] : ans); if (ch && ch.length === 1) return 'zh:' + ZAB[i][1] + ':' + ch } return 'zh:q:' + ST.h32(Q.q) }
    if (sid === 'math') return 'math:' + (Q.tag || '') + ':' + (Q.zh || '');
    return sid + ':q:' + ST.h32(Q.q);
  }
  function normGen(sid, Q) { var ans = Q.opts[Q.a] ? Q.opts[Q.a].t : ''; return { id: sid + ':' + ST.h32(Q.q + '|' + ans), subj: sid, concept: conceptOf(sid, Q, ans), type: 'choice', q: Q.q, zh: Q.zh, pic: Q.pic, opts: Q.opts, a: Q.a, say: Q.say || Q.q, lang: 'zh', tag: Q.tag } }
  function genPool(sid, unitKeys, want) {
    var out = [], have = {}, tries = 0;
    packs(sid).forEach(function (p) {
      var us = unitKeys ? p.units.filter(function (u) { return unitKeys.indexOf(p.id + '/' + u.id) >= 0 }) : p.units; if (!us.length) return;
      if (p.kind === 'json' && (p.json.questions || []).length) { jsonQs(p, us.map(function (u) { return u.id })).forEach(function (q) { if (!have[q.id]) { have[q.id] = 1; out.push(q) } }); return }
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
    // 間隔複習保留名額：已精熟且到期的概念，每輪至少留 2 成，不會被新題和弱點題擠掉
    if (prefer === 'weak') { var quota = Math.max(1, Math.round(n * 0.2)); scored.filter(function (x) { return ST.status(x.q.concept) === 'mastered' && ST.isDue(x.q.concept) }).forEach(function (x) { if (quota > 0 && !seenQ[x.q.id]) { quota--; seenQ[x.q.id] = 1; seenC[x.q.concept + '|' + x.q.q] = 1; out.push(x.q) } }) }
    scored.forEach(function (x) { if (out.length < n && !seenQ[x.q.id] && !seenC[x.q.concept + '|' + x.q.q]) { seenQ[x.q.id] = 1; seenC[x.q.concept + '|' + x.q.q] = 1; out.push(x.q) } });
    addRecent(key, out.map(function (q) { return q.id })); return shuf(out);
  }
  // 英文：從所有「使用中」的單字教材包挑字（內建 Quizlet 單字＋家長匯入的單字包），封存的教材不出題
  function activeWords(unitKeys) {
    var all = [], seen = {}; packs('en').forEach(function (p) { (p.words || []).forEach(function (w) { if (unitKeys && unitKeys.indexOf(w.grp) < 0) return; var k = w.en.toLowerCase(); if (seen[k]) return; seen[k] = 1; all.push(w) }) }); return all;
  }
  function enSet(unitKeys, n, prefer, spellMax) {
    var ws = activeWords(unitKeys); POOL = activeWords(null); /* 干擾選項也只用使用中的教材，封存的不會出現 */
    var jq = genPool('en', unitKeys, n * 5);
    var nj = !ws.length ? n : !jq.length ? 0 : Math.round(n * jq.length / (jq.length + ws.length * 2));
    var out = nj ? pick(jq, nj, 'en-q', prefer) : [];
    if (ws.length && out.length < n) {
      var rc = {}, m = n - out.length; recent('en').forEach(function (x) { rc[x.split(':')[1]] = 1 });
      var sc = ws.map(function (w) { var s = Math.max(ST.weak(cEn(w, 'L')), ST.weak(cEn(w, 'M')), ST.weak(cEn(w, 'S'))); return { w: w, s: (prefer === 'weak' ? s * 2 : 0) + Math.random() * 2 - (rc[w.en] ? 3 : 0) } }).sort(function (a, b) { return b.s - a.s });
      var dueM = function (w) { return ['L', 'M', 'S'].some(function (t) { var c = cEn(w, t); return ST.status(c) === 'mastered' && ST.isDue(c) }) }, quota = prefer === 'weak' ? Math.max(1, Math.round(m * 0.2)) : 0;
      var pickW = sc.filter(function (x) { return dueM(x.w) }).slice(0, quota).map(function (x) { return x.w }); sc.forEach(function (x) { if (pickW.length < m && pickW.indexOf(x.w) < 0) pickW.push(x.w) });
      var bySpell = pickW.slice().sort(function (a, b) { return ST.weak(cEn(b, 'S')) - ST.weak(cEn(a, 'S')) }).filter(function (w) { return /^[a-z '-]+$/i.test(w.en) && w.en.length <= 10 }).slice(0, spellMax == null ? 3 : spellMax);
      var vq = pickW.map(function (w) { if (bySpell.indexOf(w) >= 0 || POOL.length < 2) return enQ(w, 'S'); return enQ(w, !w.img || ST.weak(cEn(w, 'L')) < ST.weak(cEn(w, 'M')) ? 'M' : 'L') });
      addRecent('en', vq.map(function (q) { return q.id })); out = out.concat(vq);
    }
    return shuf(out);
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
