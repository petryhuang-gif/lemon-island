/* 夥伴圖片匯入（家長專區用）：圖片只存在這台裝置的瀏覽器（IndexedDB aliang-mon），不上傳
   - 可選 ZIP、或從「照片」「檔案」多選圖片（PNG／JPG／WebP）
   - 檔名是 01.png、01e.png 這種的會自動對應；其他檔名（例如照片的 IMG_1234）可以手動選編號 */
var IMGIMP = (function () {
  var KEYS = []; for (var i = 1; i <= 12; i++) { var k = ('0' + i).slice(-2); KEYS.push(k, k + 'e') }
  var NAMERE = /^(0?[1-9]|1[0-2])(e?)\.(png|jpe?g|webp)$/i, items = [];
  function label(k) { return k.slice(0, 2) + (k.length > 2 ? ' 進化型' : ' 基本型') }
  function kind(u8) {
    if (u8[0] === 0x89 && u8[1] === 0x50) return 'image/png';
    if (u8[0] === 0xFF && u8[1] === 0xD8) return 'image/jpeg';
    if (u8[0] === 0x52 && u8[1] === 0x49 && u8[8] === 0x57 && u8[9] === 0x45) return 'image/webp';
    return '';
  }
  function guess(name) { var m = String(name).split('/').pop().match(NAMERE); return m ? ('0' + (+m[1])).slice(-2) + m[2].toLowerCase() : '' }
  async function unzip(buf) {
    var v = new DataView(buf), u8 = new Uint8Array(buf), out = [], e = -1;
    for (var i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break }
    if (e < 0) throw new Error('不是有效的 ZIP 檔');
    var n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true), td = new TextDecoder();
    while (n--) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error('ZIP 結構錯誤');
      var meth = v.getUint16(p + 10, true), csz = v.getUint32(p + 20, true), fl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
      var name = td.decode(u8.subarray(p + 46, p + 46 + fl)); p += 46 + fl + xl + cl;
      var base = name.split('/').pop(); if (!base || name.indexOf('__MACOSX') >= 0 || base[0] === '.' || !/\.(png|jpe?g|webp)$/i.test(base)) continue;
      var ds = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), raw = u8.slice(ds, ds + csz), data;
      if (meth === 0) data = raw;
      else if (meth === 8) { if (!window.DecompressionStream) throw new Error('這個瀏覽器無法解壓 ZIP，請改成直接多選圖片'); data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) }
      else continue;
      out.push({ name: base, data: data });
    }
    return out;
  }
  async function add(files) {
    var got = [];
    for (var i = 0; i < files.length; i++) {
      var f = files[i], buf = await f.arrayBuffer(), u8 = new Uint8Array(buf);
      if (/\.zip$/i.test(f.name) || (u8[0] === 0x50 && u8[1] === 0x4B)) (await unzip(buf)).forEach(function (x) { got.push(x) });
      else got.push({ name: f.name || ('圖片' + (i + 1)), data: u8 });
    }
    var used = {}; items.forEach(function (it) { if (it.key) used[it.key] = 1 });
    got.forEach(function (x) {
      var t = kind(x.data); if (!t || x.data.length > 12e6) { items.push({ name: x.name, bad: true }); return }
      var k = guess(x.name); if (k && used[k]) k = ''; if (k) used[k] = 1;
      var blob = new Blob([x.data], { type: t }); items.push({ name: x.name, blob: blob, url: URL.createObjectURL(blob), key: k });
    });
  }
  function db() { return new Promise(function (ok, no) { if (!window.indexedDB) return no(new Error('這個瀏覽器不能存圖片（如果是 Safari 的「私密瀏覽」，請改用一般分頁）')); var r = indexedDB.open('aliang-mon', 1); r.onupgradeneeded = function () { r.result.createObjectStore('img') }; r.onsuccess = function () { ok(r.result) }; r.onerror = function () { no(r.error || new Error('無法開啟本機儲存')) } }) }
  function tx(mode, fn) { return db().then(function (d) { return new Promise(function (ok, no) { var t = d.transaction('img', mode), out = fn(t.objectStore('img')); t.oncomplete = function () { d.close(); ok(out && out.result !== undefined ? out.result : out) }; t.onerror = function () { d.close(); no(t.error || new Error('寫入失敗')) } }) }) }
  function count() { return tx('readonly', function (s) { return s.count() }).catch(function () { return -1 }) }
  function keysStored() { return tx('readonly', function (s) { return s.getAllKeys ? s.getAllKeys() : null }).catch(function () { return [] }) }
  function save() { var ok = items.filter(function (it) { return it.key && it.blob }); if (!ok.length) return Promise.reject(new Error('還沒有指定任何一張圖的編號')); return tx('readwrite', function (s) { ok.forEach(function (it) { s.put(it.blob, it.key) }) }).then(function () { return ok.length }) }
  function clear() { return tx('readwrite', function (s) { s.clear() }) }
  function reset() { items.forEach(function (it) { if (it.url) URL.revokeObjectURL(it.url) }); items = [] }
  return { KEYS: KEYS, label: label, add: add, save: save, clear: clear, count: count, keysStored: keysStored, reset: reset, get items() { return items } };
})();
