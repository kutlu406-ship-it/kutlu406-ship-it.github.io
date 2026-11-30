/* Telefondaki Android köprüsünün iPhone ve iPad karşılığı: sayfa kodu değişmez. */
(function () {
  var parts = [], watch = null, pendingBlob = null, pendingName = '';
  var TR = { 'Ğ': 0xd0, 'İ': 0xdd, 'Ş': 0xde, 'ğ': 0xf0, 'ı': 0xfd, 'ş': 0xfe };
  // NetCAD Türkçe karakterleri Windows-1254 olarak okur.
  function cp1254(t) {
    var b = new Uint8Array(t.length);
    for (var i = 0; i < t.length; i++) {
      var ch = t[i], c = t.charCodeAt(i);
      b[i] = TR[ch] || (c < 256 ? c : 63);
    }
    return b;
  }
  function mime(name) {
    return /\.pdf$/i.test(name) ? 'application/pdf' : 'application/octet-stream';
  }
  function take(name) {
    pendingBlob = new Blob(parts, { type: mime(name) });
    pendingName = name;
    parts = [];
  }
  function bar() {
    var el = document.getElementById('iosSave');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'iosSave';
    el.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:60;display:flex;gap:8px;padding:10px;border-radius:12px;background:#1b2428;color:#fff;box-shadow:0 2px 12px rgba(0,0,0,.6);font:600 14px system-ui';
    el.innerHTML = '<span id="iosSaveName" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;align-self:center"></span><button id="iosSaveGo" type="button" style="border:0;border-radius:8px;padding:9px 14px;background:#0a84ff;color:#fff;font:700 14px system-ui">Kaydet</button><button id="iosSaveNo" type="button" style="border:0;border-radius:8px;padding:9px 12px;background:#3a4448;color:#fff;font:700 14px system-ui">✕</button>';
    document.body.appendChild(el);
    document.getElementById('iosSaveNo').addEventListener('click', function () { el.remove(); pendingBlob = null; });
    document.getElementById('iosSaveGo').addEventListener('click', function () {
      var blob = pendingBlob, name = pendingName;
      el.remove();
      pendingBlob = null;
      deliver(blob, name);
    });
    return el;
  }
  // iOS paylaşım sayfası yalnız dokunuşla açılır: dosya hazır olunca kullanıcıya düğme gösterilir.
  function deliver(blob, name) {
    var file = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: name }).catch(function (e) {
        if (e && e.name !== 'AbortError') download(blob, name);
      });
    } else download(blob, name);
  }
  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
  }
  function offer(name) {
    take(name);
    var el = bar();
    document.getElementById('iosSaveName').textContent = name;
    return el;
  }
  window.Android = {
    share: function (t) {
      if (navigator.share) navigator.share({ text: t }).catch(function () {});
      else this.copy(t);
    },
    copy: function (t) { if (navigator.clipboard) navigator.clipboard.writeText(t).catch(function () {}); },
    setBars: function (top) {
      var m = document.querySelector('meta[name="theme-color"]');
      if (m) m.content = top;
    },
    setTextZoom: function (p) { document.documentElement.style.webkitTextSizeAdjust = p + '%'; },
    isNight: function () { return matchMedia('(prefers-color-scheme: dark)').matches; },
    pickFile: function () { document.getElementById('fileInp').click(); },
    saveBegin: function () { parts = []; },
    saveChunk: function (t) { parts.push(cp1254(t)); },
    saveBytes: function (b64) {
      var s = atob(b64), b = new Uint8Array(s.length);
      for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
      parts.push(b);
    },
    saveEnd: function (name) {
      offer(name);
      if (window.onSavedAs) window.onSavedAs('ios:' + name, name);
    },
    saveEndTo: function (uri) {
      offer(String(uri).replace(/^ios:/, ''));
      if (window.onSaveDone) window.onSaveDone(true, '');
    },
    readFileWhole: function () { window.onFileError('Dosya okunamadı.'); },
    startLocation: function () {
      if (!navigator.geolocation) return window.onLocError('Bu cihazda konum yok.');
      window.onLocMode(true, true);
      if (watch != null) return;
      watch = navigator.geolocation.watchPosition(function (p) {
        var c = p.coords;
        window.onLoc(c.latitude, c.longitude, c.altitude == null ? null : c.altitude, c.accuracy == null ? null : c.accuracy, 'GPS', p.timestamp, 0);
      }, function (e) {
        watch = null;
        window.onLocError(e.code === 1 ? 'Konum izni verilmedi.' : 'Konum alınamadı.');
      }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
    },
    stopLocation: function () {
      if (watch != null) navigator.geolocation.clearWatch(watch);
      watch = null;
    },
    openMap: function (lat, lon, label) { window.open('https://maps.apple.com/?ll=' + lat + ',' + lon + '&q=' + encodeURIComponent(label || 'Nokta')); },
    pdfPages: function () { return 0; },
    pdfPage: function () { return ''; }
  };
  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  /* Yeraltında internet yok: projeler ve ayarlar cihazdan silinmesin diye kalıcı depolama istenir. */
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) { }
})();
