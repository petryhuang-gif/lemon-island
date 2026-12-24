/* 阿兩的英文冒險 V2.0 預覽：共用資料層
   - 只「讀」現行遊戲的紀錄（localStorage aliang-rocket-v1）與本機自訂圖片（IndexedDB aliang-mon）
   - V2 自己的設定（營地夥伴、裝飾擺放、預覽選項）另存 aliang-v2，不動到現行遊戲資料 */
var Q2 = (function () {
  var KEY = 'aliang-rocket-v1', V2KEY = 'aliang-v2';
  function ld(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d } catch (e) { return d } }
  var S = ld(KEY, {}), V = ld(V2KEY, {});
  function saveV() { try { localStorage.setItem(V2KEY, JSON.stringify(V)) } catch (e) {} }

  // id, 預設名, 預設進化名, 屬性, 顏色, 備用表情, 稀有度 1常見 2稀有 3傳說
  var MONS = [['01','焰尾龍','爆焰龍','火','#ff6b35','🔥',1],['02','閃電狼','雷霆狼','電','#ffd23f','⚡',1],['03','岩石龍','巨岩霸龍','岩','#a0845c','🦖',1],['04','水泡鯊','海嘯鯊','水','#4cc9f0','🦈',1],['05','葉刺蝟','森林甲獸','草','#3ddc84','🦔',1],['06','冰晶狐','極光狐','冰','#a5f3fc','🦊',1],['07','旋風鷹','颶風鷹','風','#94d2bd','🦅',1],['08','影子貓','夜影豹','暗','#7d4cdb','🐈',1],['09','鋼甲蟲','鋼鐵甲蟲王','鋼','#9aa7b8','🪲',2],['10','軟糖怪','彩虹軟糖王','甜','#ff8fab','🍬',2],['11','星星兔','銀河兔','光','#fff3b0','🐰',2],['12','火箭龍','星際火箭龍','傳說','#ff4d6d','🐉',3]];
  var RARE = ['', '常見', '稀有', '傳說'];
  var RANK = [['新手冒險家', 0], ['初級冒險家', 20], ['菁英冒險家', 45], ['大師冒險家', 80], ['傳說冒險家', 115]];
  var REGIONS = [
    { w: 9, n: '晨光草原', x: 55, y: 91 }, { w: 10, n: '蘑菇森林', x: 37, y: 79 }, { w: 11, n: '清澈湖畔', x: 62, y: 71 },
    { w: 12, n: '向日葵田', x: 38, y: 62 }, { w: 13, n: '微風山丘', x: 63, y: 52 }, { w: 14, n: '沙沙海灘', x: 36, y: 45 },
    { w: 15, n: '雪花山谷', x: 58, y: 37 }, { w: 16, n: '星光營火', x: 32, y: 28 }, { w: 19, n: '彩虹溪谷', x: 56, y: 18 },
    { w: 20, n: '雲朵高原', x: 50, y: 6 }];
  // 裝飾：預覽期間用星星數與收服數判定；V2 正式版改成熟練度與任務成就
  var DECOR = [
    { id: 'tent', n: '小帳篷', f: 'decor_tent', need: 0, how: '一開始就有' },
    { id: 'tree', n: '果樹', f: 'decor_tree', need: 0, how: '一開始就有' },
    { id: 'bench', n: '木長椅', f: 'decor_bench', need: 0, how: '一開始就有' },
    { id: 'flowers', n: '小花圃', f: 'decor_flowers', need: 20, how: '收集 20 顆星' },
    { id: 'lamp', n: '星星燈', f: 'decor_lamp', need: 45, how: '收集 45 顆星', lamp: true },
    { id: 'picnic', n: '野餐墊', f: 'decor_picnic', mons: 5, how: '收服 5 種夥伴' },
    { id: 'pond', n: '小水池', f: 'decor_pond', need: 80, how: '收集 80 顆星' },
    { id: 'house', n: '夥伴小屋', f: 'decor_house', need: 115, how: '收集 115 顆星' },
    { id: 'statue', n: '冒險家石像', f: 'decor_statue', mons: 12, how: '12 種夥伴全收服' }];
  // 營地裡的裝飾擺放點（場景寬高 %，y 為底部位置）與寬度（場景寬度比例）
  var SLOT = { tent: [70, 47, .2], tree: [10, 50, .26], bench: [20, 58, .16], flowers: [82, 62, .15], lamp: [91, 48, .10], picnic: [52, 52, .2], pond: [72, 53, .22], house: [30, 44, .2], statue: [62, 45, .12] };
  var FX = { '火': 'fx_fire', '水': 'fx_water', '草': 'fx_leaf', '冰': 'fx_ice', '電': 'fx_bolt', '光': 'fx_star', '甜': 'fx_star', '風': 'fx_leaf', '暗': 'fx_bolt', '鋼': 'fx_star', '岩': 'fx_star', '傳說': 'fx_star' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] }) }
  function mon(id) { for (var i = 0; i < MONS.length; i++) if (MONS[i][0] === id) return MONS[i] }
  var dex = S.dex || {}, names = S.names || {};
  function caught(id) { return dex[id] || 0 }
  function isEvo(id) { return caught(id) >= 3 }
  // 與現行遊戲相同的規則：自訂名字優先；改過名字的夥伴，原本的屬性改用自訂屬性
  function info(id) {
    var m = mon(id), c = names[id] || {}, cu = !!(c.n || c.e);
    return { id: id, n: c.n || m[1], e: c.e || c.n || m[2], t: c.t || (cu ? '' : m[3]), color: m[4], emoji: m[5], r: m[6], rare: RARE[m[6]] };
  }
  function shownName(id) { var i = info(id); return isEvo(id) ? i.e : i.n }
  // 依 V2 開發計畫的舊資料轉換規則換算等級（預覽用）：收服 1 次 = Lv.1，每多 1 次 +1 級；已進化至少 Lv.5
  function level(id) { var n = caught(id); if (!n) return 0; return isEvo(id) ? Math.max(5, n + 2) : n }
  function sum(o) { var t = 0; if (!o) return 0; Object.keys(o).forEach(function (k) { var v = o[k]; t += typeof v === 'number' ? v : sum(v) }); return t }
  var stars = sum(S.st) + sum(S.bonus);
  function weekStars(w) { var t = 0;['listen', 'memory', 'boss', 'fill'].forEach(function (m) { t += (S.st || {})[w + m] || 0 }); return t }
  function rank() { var ri = 0; RANK.forEach(function (r, i) { if (stars >= r[1]) ri = i }); return { i: ri, n: RANK[ri][0], next: RANK[ri + 1] ? RANK[ri + 1][1] - stars : 0 } }
  var caughtIds = Object.keys(dex).filter(function (k) { return dex[k] > 0 }).sort(function (a, b) { return dex[b] - dex[a] });
  function owned(d) { return d.mons ? caughtIds.length >= d.mons : stars >= d.need }
  function campIds() {
    var ids = (V.camp || []).filter(function (id) { return caught(id) });
    if (!ids.length) { ids = caughtIds.slice(); if (S.buddy && ids.indexOf(S.buddy) >= 0) { ids.splice(ids.indexOf(S.buddy), 1); ids.unshift(S.buddy) } ids = ids.slice(0, 3) }
    return ids;
  }
  function campDecor() { var on = V.decor || ['tree', 'bench']; return DECOR.filter(function (d) { return on.indexOf(d.id) >= 0 && owned(d) }) }
  function fxOf(id) { return FX[info(id).t] || 'fx_star' }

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
  // 夥伴圖：有本機圖用本機圖，沒有就用彩色圓＋表情
  function picHTML(id, opts) {
    opts = opts || {}; var i = info(id), src = imgSrc(id, opts.evo), sil = opts.sil ? ' sil' : '';
    return src ? '<img class="mon-img' + sil + '" src="' + src + '" alt="' + esc(opts.alt || '') + '">' :
      '<span class="mon-fb' + sil + '" style="background:' + i.color + '" role="img" aria-label="' + esc(opts.alt || '') + '">' + (opts.sil ? '' : i.emoji) + '</span>';
  }
  // 量出去背圖下方的透明留白，讓名牌與影子貼齊腳下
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
  // 播放一次特效（圖片疊在目標上方，結束後移除）
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function playFx(host, f, size, ms) {
    var el = document.createElement('img'); el.src = '../art/' + f + '.webp'; el.alt = ''; el.className = 'fx' + (reduce ? ' still' : '');
    el.style.width = el.style.height = (size || 160) + 'px'; host.appendChild(el);
    setTimeout(function () { el.remove() }, ms || 1100);
  }
  return { S: S, V: V, saveV: saveV, MONS: MONS, REGIONS: REGIONS, DECOR: DECOR, SLOT: SLOT, esc: esc, info: info, shownName: shownName, caught: caught, isEvo: isEvo, level: level, stars: stars, weekStars: weekStars, rank: rank, caughtIds: caughtIds, owned: owned, campIds: campIds, campDecor: campDecor, fxOf: fxOf, loadLocal: loadLocal, LOCAL: LOCAL, imgSrc: imgSrc, picHTML: picHTML, fitFeet: fitFeet, timeSlot: timeSlot, playFx: playFx };
})();
