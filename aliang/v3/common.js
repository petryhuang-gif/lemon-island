/* V3 共用：聲音、語音、本機夥伴圖片、工具 */
var $ = function (id) { return document.getElementById(id) };
var esc = CURR.esc, shuf = CURR.shuf;
var AC = null, AUD = false;
function beep(ok) { if (!ST.S.set.snd) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); var t = AC.currentTime;
  (ok ? [523, 659, 784] : [330, 262]).forEach(function (f, i) { var o = AC.createOscillator(), g = AC.createGain(); o.type = ok ? 'triangle' : 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t + i * .09); g.gain.exponentialRampToValueAtTime(.18, t + i * .09 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .09 + .22); o.connect(g); g.connect(AC.destination); o.start(t + i * .09); o.stop(t + i * .09 + .25) }) } catch (e) {} }
try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) {}
['touchend', 'click'].forEach(function (ev) { document.addEventListener(ev, function () { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== 'running') AC.resume() } catch (e) {} if (AUD) return; AUD = true; try { var u = new SpeechSynthesisUtterance('a'); u.volume = .01; speechSynthesis.speak(u) } catch (e) {} }, { capture: true, passive: true }) });
function say(t, lang, slow) {
  try { var sp = speechSynthesis; if (sp.speaking || sp.pending) sp.cancel(); if (sp.resume) sp.resume(); var zh = lang === 'zh';
    var u = new SpeechSynthesisUtterance(zh ? t : String(t).replace(/-/g, ' , ')); u.lang = zh ? 'zh-TW' : 'en-US'; u.rate = slow ? .6 : zh ? .85 : .8;
    var V = sp.getVoices(), v = zh ? (V.filter(function (v) { return /zh[-_]TW/.test(v.lang) })[0] || V.filter(function (v) { return /zh/.test(v.lang) })[0]) : (V.filter(function (v) { return v.name === ST.S.set.voice })[0] || V.filter(function (v) { return /en[-_]US/.test(v.lang) && /Samantha|Google|Aaron|Nicky/.test(v.name) })[0] || V.filter(function (v) { return /en[-_]US/.test(v.lang) })[0]);
    if (v) u.voice = v; sp.speak(u) } catch (e) {}
}
/* 本機夥伴圖片：沿用 V2 匯入的 IndexedDB「aliang-mon」（唯讀） */
var LOCAL = {};
function loadLocal(cb) {
  if (!window.indexedDB) return cb(); var r; try { r = indexedDB.open('aliang-mon', 1) } catch (e) { return cb() }
  r.onupgradeneeded = function () { r.result.createObjectStore('img') }; r.onerror = function () { cb() };
  r.onsuccess = function () { var db = r.result; try { var tx = db.transaction('img', 'readonly'), c = tx.objectStore('img').openCursor();
    c.onsuccess = function () { var cur = c.result; if (cur) { LOCAL[cur.key] = URL.createObjectURL(cur.value); cur.continue() } };
    tx.oncomplete = function () { db.close(); cb() }; tx.onerror = function () { db.close(); cb() } } catch (e) { db.close(); cb() } };
}
// 家長在 V3 換圖、新增夥伴：存在這台裝置（IndexedDB），先縮到最長 512px，不上傳
function putLocal(key, file) {
  return new Promise(function (ok, no) { var url = URL.createObjectURL(file), im = new Image(); im.onload = function () { var k = Math.min(1, 512 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(function (b) { if (!b) return no(new Error('圖片轉換失敗')); ok(b) }, 'image/png') }; im.onerror = function () { no(new Error('讀不到這張圖片')) }; im.src = url })
  .then(function (blob) { return new Promise(function (ok, no) { if (!window.indexedDB) return no(new Error('這個瀏覽器不能存圖片（私密瀏覽請改用一般分頁）')); var r = indexedDB.open('aliang-mon', 1); r.onupgradeneeded = function () { r.result.createObjectStore('img') }; r.onerror = function () { no(new Error('無法開啟圖片資料庫')) };
    r.onsuccess = function () { var db = r.result, tx = db.transaction('img', 'readwrite'); tx.objectStore('img').put(blob, key); tx.oncomplete = function () { db.close(); if (LOCAL[key]) URL.revokeObjectURL(LOCAL[key]); LOCAL[key] = URL.createObjectURL(blob); ok() }; tx.onerror = function () { db.close(); no(new Error('存圖片失敗')) } } }) });
}
function monPic(id, o) {
  o = o || {}; var i = ST.info(id), evo = o.evo === undefined ? ST.isEvo(id) : o.evo, src = (evo ? LOCAL[id + 'e'] : '') || LOCAL[id] || '', sil = o.sil ? ' sil' : '';
  return src ? '<img class="mon-img' + sil + '" src="' + src + '" alt="">' : '<span class="mon-fb' + sil + '" style="background:' + i.color + '">' + (o.sil ? '' : i.emoji) + '</span>';
}
function timeSlot() { var h = new Date().getHours() + new Date().getMinutes() / 60; return h >= 6 && h < 16.5 ? 'day' : h >= 16.5 && h < 18.5 ? 'dusk' : 'night' }
function playFx(host, f, size, ms) { var el = document.createElement('img'); el.src = '../art/' + f + '.webp'; el.alt = ''; el.className = 'fx'; el.style.width = el.style.height = (size || 160) + 'px'; host.appendChild(el); setTimeout(function () { el.remove() }, ms || 1100) }
function fxOf(id) { var t = ST.info(id).t || '', p = t.split(/→|->/); t = (ST.isEvo(id) ? p[p.length - 1] : p[0]).trim(); for (var i = 0; i < FX.length; i++) if (t.indexOf(FX[i][0]) >= 0) return FX[i][1]; return 'fx_star' }
function sheet(html, onClose) {
  var d = document.createElement('div'); d.className = 'sheet-bg'; d.innerHTML = '<div class="sheet" role="dialog"><button class="x" aria-label="關閉">✕</button>' + html + '</div>';
  d.addEventListener('click', function (e) { if (e.target === d || e.target.classList.contains('x')) { d.remove(); if (onClose) onClose() } });
  document.body.appendChild(d); return d;
}
function fmtTs(ts) { var d = new Date(ts); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }
