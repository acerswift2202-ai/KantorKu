/* KANTORKU — core.js: utilitas, API, router, komponen bersama */
(function () {
  'use strict';
  var K = window.K = {};
  K.CFG = window.KANTORKU_CONFIG || {};
  K.DEMO = !!window.DEMO;
  K.state = { token: null, user: null, unread: 0 };
  K.cache = {};
  K.ui = { tabProject: {}, tutup: {}, filterTugas: 'terdekat' };

  /* ================= Utilitas ================= */
  K.esc = function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };
  K.$ = function (sel, root) { return (root || document).querySelector(sel); };
  K.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  K.on = function (sel, ev, fn, root) { K.$$(sel, root).forEach(function (el) { el.addEventListener(ev, fn); }); };

  var store = {
    get: function (k) { try { return localStorage.getItem(k) || sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v, sesiSaja) {
      try {
        localStorage.removeItem(k); sessionStorage.removeItem(k);
        if (v != null) (sesiSaja ? sessionStorage : localStorage).setItem(k, v);
      } catch (e) { /* abaikan */ }
    }
  };
  K.store = store;

  var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  K.BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  K.hariIni = function () {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date()); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  };
  /** Ubah nilai tanggal apa pun menjadi "yyyy-MM-dd HH:mm:ss" (atau "" bila tidak dikenali). */
  K.normalTgl = function (s) {
    if (!s) return '';
    s = String(s);
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s;
    var d = new Date(s);
    if (isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(d).replace('T', ' ');
    } catch (e) { return d.toISOString().slice(0, 19).replace('T', ' '); }
  };
  K.tgl = function (s, denganTahun) {
    s = K.normalTgl(s);
    if (!s) return '—';
    var p = s.slice(0, 10).split('-');
    var t = Number(p[2]) + ' ' + BULAN[Number(p[1]) - 1];
    return denganTahun === false ? t : t + ' ' + p[0];
  };
  K.tglPendek = function (s) {
    s = K.normalTgl(s);
    if (!s) return '—';
    var tahunIni = K.hariIni().slice(0, 4);
    return K.tgl(s, String(s).slice(0, 4) !== tahunIni);
  };
  K.waktu = function (ts) { // "2026-11-28 14:30:00" → "28 Nov 2026 14.30"
    ts = K.normalTgl(ts);
    if (!ts) return '';
    var jam = ts.slice(11, 16);
    return K.tgl(ts) + (jam ? ' ' + jam.replace(':', '.') : '');
  };
  K.selisihHari = function (tgl) {
    var a = new Date(K.hariIni() + 'T00:00:00Z'), b = new Date(String(tgl).slice(0, 10) + 'T00:00:00Z');
    return Math.round((b - a) / 864e5);
  };
  K.relatif = function (tgl) {
    var d = K.selisihHari(tgl);
    if (d === 0) return 'hari ini';
    if (d === 1) return 'besok';
    if (d === -1) return 'kemarin';
    return d > 0 ? d + ' hari lagi' : 'lewat ' + (-d) + ' hari';
  };
  K.ukuran = function (b) {
    b = Number(b || 0);
    if (b < 1024) return b + ' B';
    if (b < 1048576) return Math.round(b / 1024) + ' KB';
    return (b / 1048576).toFixed(1).replace('.', ',') + ' MB';
  };
  K.salam = function () {
    var j = new Date().getHours();
    return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam';
  };

  /* ================= Ikon (garis, 24px) ================= */
  var IK = {
    beranda: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    project: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/>',
    kalender: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    lonceng: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
    menu: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    tim: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 14.2c3 .2 5.5 2.3 5.5 5.8"/>',
    akun: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
    kunci: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.3"/>',
    mata: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    mataTutup: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    bulan: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    matahari: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    panah: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    kembali: '<path d="M15 5l-7 7 7 7"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    chevKiri: '<path d="M15 6l-6 6 6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    titik3: '<circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    cek: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    jam: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    kamera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.5"/>',
    pdf: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    teks: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    gambar: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    unggah: '<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>',
    toa: '<path d="M3 10v4a1 1 0 0 0 1 1h3l6 4V5L7 9H4a1 1 0 0 0-1 1z"/><path d="M17 9a4 4 0 0 1 0 6"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    laporan: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    keluar: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>',
    hapus: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    kirim: '<path d="M4 12l16-8-6 16-3-6z"/>',
    jamPasir: '<path d="M7 3h10M7 21h10M8 3c0 5 8 6 8 9s-8 4-8 9M16 3c0 5-8 6-8 9s8 4 8 9"/>',
    seru: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    cari: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    play: '<path d="M8 5v14l11-7z"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>'
  };
  K.ik = function (n, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IK[n] || '') + '</svg>';
  };

  /* ================= Warna ================= */
  K.LOGO = window.KANTORKU_LOGO || 'img/logo-k.png';
  K.WARNA = ['#0A5BA8', '#FF7F0F', '#12A150', '#7C5CF5', '#DC3A3F', '#0EA5C6', '#C246D9', '#64748B'];
  K.warnaProject = function (i) { return K.WARNA[Number(i || 0) % K.WARNA.length]; };
  K.warnaUser = function (id) {
    var h = 0; String(id).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; });
    return ['#0A5BA8', '#12A150', '#7C5CF5', '#0EA5C6', '#C246D9', '#E06A00', '#475569', '#B4235A'][h % 8];
  };

  /* ================= API ================= */
  // Mode "gas": tampilan disajikan langsung oleh Apps Script → panggil server lewat google.script.run.
  K.GAS = !!(window.google && google.script && google.script.run);

  function kirim(body) {
    if (K.GAS) {
      return new Promise(function (ok, gagal) {
        google.script.run
          .withSuccessHandler(function (teks) { ok(JSON.parse(teks)); })
          .withFailureHandler(function (e) { gagal(new Error('Server error: ' + (e && e.message ? e.message : e))); })
          .apiRun(JSON.stringify(body));
      });
    }
    if (!K.CFG.API_URL || K.CFG.API_URL.indexOf('http') !== 0) {
      return Promise.reject(new Error('URL API belum diisi di js/config.js.'));
    }
    // Content-Type text/plain agar browser tidak mengirim preflight CORS (Apps Script tidak mendukungnya).
    return fetch(K.CFG.API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body), redirect: 'follow'
    }).then(function (r) {
      if (!r.ok) throw new Error('Server tidak merespons (' + r.status + ').');
      return r.json();
    }, function () {
      throw new Error('Tidak bisa terhubung. Periksa koneksi internet.');
    });
  }

  K.api = function (action, data) {
    var body = Object.assign({ action: action, token: K.state.token }, data || {});
    return kirim(body).then(function (res) {
      if (res.ok) return res.data;
      if (res.error && res.error.code === 'AUTH' && action !== 'login' && action !== 'logout') {
        K.keluarLokal();
        K.go('login');
      }
      var err = new Error(res.error ? res.error.message : 'Terjadi kesalahan.');
      err.code = res.error && res.error.code;
      throw err;
    });
  };

  /** Tulis data: kosongkan cache agar semua layar memuat data terbaru. */
  K.tulis = function (action, data) {
    return K.api(action, data).then(function (d) { K.cache = {}; K._prefetch = false; K.simpanCacheLokal(); return d; });
  };

  /* Data terakhir disimpan di HP → saat aplikasi dibuka lagi layar langsung tampil, lalu disegarkan. */
  var KUNCI_CACHE = 'kantorku_cache_v1', tSimpan = null;
  K.simpanCacheLokal = function () {
    clearTimeout(tSimpan);
    tSimpan = setTimeout(function () {
      if (!K.state.user) return;
      var isi = {};
      Object.keys(K.cache).forEach(function (k) { if (K.cache[k].s) isi[k] = K.cache[k].data; });
      var teks = JSON.stringify({ u: K.state.user.user_id, t: Date.now(), c: isi });
      if (teks.length < 1500000) store.set(KUNCI_CACHE, teks, store.get('kantorku_ingat') === '0');
    }, 400);
  };
  K.muatCacheLokal = function () {
    try {
      var o = JSON.parse(store.get(KUNCI_CACHE) || 'null');
      if (!o || !K.state.user || o.u !== K.state.user.user_id || Date.now() - o.t > 7 * 864e5) return;
      Object.keys(o.c).forEach(function (k) { if (!K.cache[k]) K.cache[k] = { data: o.c[k], s: JSON.stringify(o.c[k]) }; });
    } catch (e) { /* abaikan */ }
  };
  K.hapusCacheLokal = function () { clearTimeout(tSimpan); store.set(KUNCI_CACHE, null); };

  /** Muat layar utama lain di belakang layar agar saat dibuka langsung tampil. */
  K.prefetch = function () {
    if (K._prefetch || !K.state.token) return;
    K._prefetch = true;
    var bulan = K.hariIni().slice(0, 7);
    var daftar = [['projects', 'projects.list'], ['notif', 'notif.list'], ['kal:' + bulan, 'kalender', { bulan: bulan }]];
    if (K.isManager()) daftar.push(['dashboard', 'dashboard']);
    daftar.forEach(function (x, i) {
      setTimeout(function () {
        K.api(x[1], x[2]).then(function (d) {
          if (!K.state.token) return;
          K.cache[x[0]] = { data: d, s: JSON.stringify(d) };
          if (x[0] === 'notif') K.setUnread(d.belumDibaca);
          K.simpanCacheLokal();
        }).catch(function () {});
      }, 300 * i);
    });
  };

  /**
   * Memuat data dengan cache: tampilkan data lama dulu (bila ada), lalu segarkan.
   * render(data) dipanggil ulang hanya bila data berubah.
   */
  K.muat = function (key, action, data, render) {
    var rid = K.renderId;
    var lama = K.cache[key];
    if (lama) render(lama.data);
    return K.api(action, data).then(function (d) {
      if (rid !== K.renderId) return;
      var s = JSON.stringify(d);
      K.cache[key] = { data: d, s: s };
      K.simpanCacheLokal();
      if (!lama || lama.s !== s) render(d);
      if (key === 'beranda') setTimeout(K.prefetch, 400);
    }).catch(function (err) {
      if (rid !== K.renderId) return;
      if (!lama) K.main('<div class="card glass"><div class="error-box">' + K.esc(err.message) + '</div>' +
        '<button class="btn blok" style="margin-top:12px" onclick="K.render()">Coba lagi</button></div>');
      else K.toast(err.message, true);
    });
  };

  K.denganTombol = function (btn, janji) {
    if (!btn) return janji;
    var asli = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>';
    return janji.finally(function () { btn.disabled = false; btn.innerHTML = asli; });
  };

  /* ================= Sesi & tema ================= */
  K.setSesi = function (token, user, ingat) {
    K.state.token = token; K.state.user = user;
    var sesiSaja = ingat === undefined ? store.get('kantorku_ingat') === '0' : !ingat;
    if (ingat !== undefined) store.set('kantorku_ingat', ingat ? '1' : '0');
    store.set('kantorku_token', token, sesiSaja);
    store.set('kantorku_user', user ? JSON.stringify(user) : null, sesiSaja);
  };
  K.keluarLokal = function () {
    K.state.token = null; K.state.user = null; K.cache = {}; K._prefetch = false;
    K.hapusCacheLokal();
    store.set('kantorku_token', null); store.set('kantorku_user', null);
  };
  K.isManager = function () { return K.state.user && K.state.user.role === 'manager'; };

  K.temaGelap = function () {
    var t = document.documentElement.getAttribute('data-theme');
    if (t) return t === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  };
  K.gantiTema = function () {
    var gelap = !K.temaGelap();
    document.documentElement.setAttribute('data-theme', gelap ? 'dark' : 'light');
    store.set('kantorku_tema', gelap ? 'dark' : 'light');
    K.$$('[data-tema]').forEach(function (b) { b.innerHTML = K.ik(gelap ? 'matahari' : 'bulan'); });
  };
  K.tombolTema = function (cls) {
    return '<button class="icon-btn ' + (cls || '') + '" data-tema aria-label="Ganti tema terang/gelap">' +
      K.ik(K.temaGelap() ? 'matahari' : 'bulan') + '</button>';
  };

  /* ================= Toast, sheet, konfirmasi ================= */
  var tToast;
  K.toast = function (pesan, gagal) {
    var t = K.$('#toast');
    t.textContent = pesan;
    t.className = 'tampil' + (gagal ? ' gagal' : '');
    clearTimeout(tToast);
    tToast = setTimeout(function () { t.className = ''; }, gagal ? 4500 : 2600);
  };

  K.sheet = function (html) {
    var s = K.$('#sheet');
    s.innerHTML = '<div class="grip"></div>' + html;
    s.hidden = false;
    K.$('#sheet-backdrop').hidden = false;
    s.scrollTop = 0;
    K.on('[data-tutup]', 'click', K.tutupSheet, s);
    return s;
  };
  K.tutupSheet = function () {
    var s = K.$('#sheet');
    if (s.onTutup) { try { s.onTutup(); } catch (e) { /* abaikan */ } s.onTutup = null; }
    s.hidden = true; s.innerHTML = '';
    K.$('#sheet-backdrop').hidden = true;
  };

  /** Tombol yang perlu diketuk 2x untuk aksi berisiko (tanpa pop-up browser). */
  K.duaKetuk = function (btn, labelKonfirmasi, aksi) {
    var siap = false, t, asli = btn.innerHTML;
    btn.addEventListener('click', function () {
      if (!siap) {
        siap = true; btn.textContent = labelKonfirmasi; btn.classList.add('bahaya-penuh');
        clearTimeout(t);
        t = setTimeout(function () { siap = false; btn.innerHTML = asli; btn.classList.remove('bahaya-penuh'); }, 4000);
        return;
      }
      clearTimeout(t); siap = false; btn.classList.remove('bahaya-penuh'); btn.innerHTML = asli;
      aksi(btn);
    });
  };

  /* ================= Komponen ================= */
  K.av = function (user, ukuran) {
    if (!user) return '';
    return '<span class="av ' + (ukuran || '') + '" style="background:' + K.warnaUser(user.user_id) + '" title="' +
      K.esc(user.nama) + '">' + K.esc(user.inisial) + '</span>';
  };
  K.avs = function (ids, users, ukuran) {
    var map = K.userMap(users);
    return '<span class="avs">' + (ids || []).map(function (id) { return K.av(map[id], ukuran || 'kecil'); }).join('') + '</span>';
  };
  K.userMap = function (users) {
    var m = {}; (users || []).forEach(function (u) { m[u.user_id] = u; }); return m;
  };
  K.bar = function (p, opsi) {
    opsi = opsi || {};
    var cls = p >= 100 && opsi.done ? ' selesai' : (opsi.telat ? ' telat' : '');
    return '<span class="bar' + cls + (opsi.tipis ? ' tipis' : '') + '"><i style="width:' + Math.max(0, Math.min(100, p)) + '%"></i></span>';
  };
  K.ring = function (p, ukuran, opsi) {
    opsi = opsi || {};
    var s = ukuran || 64, sw = Math.max(3, Math.round(s / 11)), r = (s - sw) / 2, c = 2 * Math.PI * r;
    var cls = opsi.done ? ' selesai' : (opsi.telat ? ' telat' : '');
    var inner = opsi.ikon ? '' : '<text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" font-size="' + Math.round(s / 4) + '">' + p + '%</text>';
    return '<svg class="ring' + cls + '" width="' + s + '" height="' + s + '" viewBox="0 0 ' + s + ' ' + s + '">' +
      '<circle class="trk" cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke-width="' + sw + '"/>' +
      '<circle class="val" cx="' + s / 2 + '" cy="' + s / 2 + '" r="' + r + '" fill="none" stroke-width="' + sw + '" stroke-linecap="round" ' +
      'stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + (c * (1 - p / 100)).toFixed(2) + '" transform="rotate(-90 ' + s / 2 + ' ' + s / 2 + ')"/>' +
      inner + '</svg>';
  };

  var CHIP_STATUS = {
    'Diajukan': ['garis', 'Usulan'], 'Ditolak': ['merah', 'Usulan ditolak'], 'Belum mulai': ['', 'Belum mulai'],
    'Dikerjakan': ['biru', 'Dikerjakan'], 'Menunggu verifikasi': ['ungu', 'Menunggu verifikasi'],
    'DONE': ['hijau', 'DONE'], 'Revisi': ['merah', 'Revisi']
  };
  K.chipStatus = function (status) {
    var c = CHIP_STATUS[status] || ['', status];
    var ik = status === 'DONE' ? K.ik('cek') : status === 'Menunggu verifikasi' ? K.ik('jamPasir') : '';
    return '<span class="chip ' + c[0] + '">' + ik + K.esc(c[1]) + '</span>';
  };
  K.deadline = function (item) {
    if (!item.deadline) return '';
    return '<span class="deadline' + (item.terlambat ? ' telat' : '') + '">' +
      (item.terlambat ? '<span class="seru">!</span>' : K.ik('jam').replace('<svg', '<svg width="13" height="13"')) +
      K.tglPendek(item.deadline) + '</span>';
  };

  /** Ikon status kecil di depan poin. */
  K.ikonStatus = function (it) {
    if (it.status === 'Diajukan' || it.status === 'Ditolak') {
      return '<span style="flex:none;width:26px;height:26px;border-radius:50%;border:2px dashed var(--line-strong);margin-top:1px"></span>';
    }
    if (it.status === 'DONE') {
      return '<span style="flex:none;width:26px;height:26px;border-radius:50%;background:var(--success);color:#fff;display:grid;place-items:center;margin-top:1px">' +
        K.ik('cek').replace('<svg', '<svg width="15" height="15" stroke-width="3"') + '</span>';
    }
    if (it.status === 'Menunggu verifikasi') {
      return '<span style="flex:none;width:26px;height:26px;border-radius:50%;background:var(--violet);color:#fff;display:grid;place-items:center;margin-top:1px">' +
        K.ik('jamPasir').replace('<svg', '<svg width="15" height="15" stroke-width="2.4"') + '</span>';
    }
    return '<span style="margin-top:1px;display:flex">' + K.ring(it.progress, 26, { ikon: true, telat: it.terlambat || it.status === 'Revisi' }) + '</span>';
  };

  /** Baris poin ringkas (dipakai di beranda, dashboard, sub poin). */
  /** Teks kecil di kanan baris poin: persen, atau nama status bila sudah tahap akhir. */
  K.labelStatus = function (it) {
    var lbl = { 'Menunggu verifikasi': ['violet', 'Menunggu verifikasi'], 'DONE': ['success', 'DONE'], 'Revisi': ['danger', 'Revisi · ' + it.progress + '%'],
      'Diajukan': ['muted', 'Usulan'], 'Ditolak': ['danger', 'Ditolak'] }[it.status];
    if (!lbl) return '<div class="tiny muted tabular">' + it.progress + '%</div>';
    return '<div class="tiny tabular" style="font-weight:700;color:var(--' + lbl[0] + ')">' + lbl[1] + '</div>';
  };
  K.baris = function (it, users, opsi) {
    opsi = opsi || {};
    var sub = opsi.sub != null ? opsi.sub :
      (it.project_nama ? '<span class="dotw" style="display:inline-block;width:8px;height:8px;margin-right:6px;background:' + K.warnaProject(it.project_warna) + '"></span>' + K.esc(it.project_nama) : '');
    return '<a class="li" href="#i-' + K.esc(it.item_id) + '">' + K.ikonStatus(it) +
      '<div class="isi"><div class="judul' + (it.prioritas ? ' prio-teks' : '') + '">' +
      (it.prioritas ? K.ik('flag', 'flag') + ' ' : '') + K.esc(it.judul) + '</div>' +
      '<div class="sub">' + sub + '</div></div>' +
      '<div class="kanan">' + (opsi.kanan != null ? opsi.kanan : K.deadline(it) + K.labelStatus(it)) + '</div></a>';
  };

  K.memuatHtml = '<div class="skel"></div><div class="skel" style="height:160px"></div><div class="skel"></div>';

  /* ================= File ================= */
  K.bacaFile = function (file) {
    return new Promise(function (ok, gagal) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result).split(',')[1] || ''); };
      r.onerror = function () { gagal(new Error('File tidak bisa dibaca.')); };
      r.readAsDataURL(file);
    });
  };
  /** Foto dikompres (sisi terpanjang 1600 px, JPEG 75%) sebelum diunggah. */
  K.kompresFoto = function (file) {
    return new Promise(function (ok, gagal) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var maks = K.DEMO ? 1000 : 1600;
        var sk = Math.min(1, maks / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * sk); c.height = Math.round(img.height * sk);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        ok(c.toDataURL('image/jpeg', K.DEMO ? 0.6 : 0.75).split(',')[1]);
      };
      img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak bisa dibaca.')); };
      img.src = url;
    });
  };
  K.pilihFile = function (accept, capture) {
    return new Promise(function (ok) {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = accept;
      if (capture) inp.setAttribute('capture', capture);
      inp.style.display = 'none';
      inp.addEventListener('change', function () { ok(inp.files && inp.files[0]); inp.remove(); });
      document.body.appendChild(inp);
      inp.click();
    });
  };
  K.jenisFile = function (mime, nama) {
    mime = String(mime || ''); nama = String(nama || '').toLowerCase();
    if (mime.indexOf('image/') === 0) return 'foto';
    if (mime === 'application/pdf' || /\.pdf$/.test(nama)) return 'pdf';
    if (mime.indexOf('audio/') === 0) return 'audio';
    if (mime.indexOf('text/') === 0) return 'teks';
    return 'lain';
  };
  K.ikonJenis = { foto: 'gambar', pdf: 'pdf', audio: 'mic', teks: 'teks', lain: 'file' };

  /** Menampilkan file (gambar/suara/teks/PDF) di bottom sheet. */
  K.lihatFile = function (f, judul, aksiTambahan) {
    var jenis = f.teks != null && !f.data ? 'teks' : K.jenisFile(f.mime, f.nama);
    var html = '<h3>' + K.esc(judul || f.nama || 'Bukti') + '</h3><div class="viewer stack">';
    var src = f.data ? 'data:' + f.mime + ';base64,' + f.data : '';
    if (jenis === 'foto') html += '<img alt="' + K.esc(f.nama) + '" src="' + src + '">';
    else if (jenis === 'audio') html += '<audio controls style="width:100%" src="' + src + '"></audio>';
    else if (jenis === 'teks') {
      var t = f.teks != null ? f.teks : '';
      if (!t && f.data) { try { t = decodeURIComponent(escape(atob(f.data))); } catch (e) { t = ''; } }
      html += '<pre>' + K.esc(t) + '</pre>';
    } else {
      html += '<div class="info-box">' + K.ik('file').replace('<svg', '<svg width="18" height="18" style="vertical-align:-4px"') + ' ' +
        K.esc(f.nama || 'File') + '</div>';
    }
    if (f.data) {
      if (K.DEMO) html += '<p class="tiny muted">Di versi demo file tidak bisa diunduh. Di aplikasi asli tersedia tombol Buka/Unduh.</p>';
      else html += '<a class="btn blok" id="btn-unduh" target="_blank" rel="noopener">' + K.ik('unggah').replace('<svg', '<svg style="transform:rotate(180deg)"') + 'Buka / unduh</a>';
    }
    html += (aksiTambahan || '') + '<button class="btn blok" data-tutup>Tutup</button></div>';
    var s = K.sheet(html);
    var a = K.$('#btn-unduh', s);
    if (a && f.data) {
      var bin = atob(f.data), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([arr], { type: f.mime }));
      a.href = url; a.download = f.nama || 'file';
      s.onTutup = function () { URL.revokeObjectURL(url); };
    }
    return s;
  };

  /* ================= Router & kerangka ================= */
  K.views = {};
  K.renderId = 0;
  K.go = function (nama) {
    if (location.hash !== '#' + nama) location.hash = '#' + nama;
    else K.render();
  };
  K.kembali = function (cadangan) {
    if (K.riwayatInternal > 1) history.back();
    else K.go(cadangan || 'beranda');
  };
  K.riwayatInternal = 0;

  K.render = function () {
    K.tutupSheet();
    K.renderId++;
    var h = location.hash.replace(/^#\/?/, '');
    var m = h.match(/^([a-z]+)(?:-(.+))?$/);
    var nama = m ? m[1] : '', param = m && m[2] ? decodeURIComponent(m[2]) : null;
    if (!K.state.token) { nama = 'login'; param = null; }
    else if (nama === 'login' || !K.views[nama]) { nama = 'beranda'; param = null; }
    var v = K.views[nama];
    if (v.manager && !K.isManager()) { nama = 'beranda'; v = K.views.beranda; param = null; }
    var target = '#' + nama + (param ? '-' + param : '');
    if (location.hash !== target) history.replaceState(null, '', target);
    K.halaman = nama;
    v.fn(param);
    window.scrollTo(0, 0);
  };

  var NAV = [['beranda', 'Beranda', 'beranda'], ['project', 'Project', 'project'], ['kalender', 'Kalender', 'kalender'],
    ['notif', 'Notifikasi', 'lonceng'], ['menu', 'Menu', 'grid']];

  /**
   * Kerangka halaman. opsi: { judul, nav, kembali (route cadangan), kanan (html tombol kanan) }
   */
  K.shell = function (opsi, isi) {
    var kiri = opsi.kembali
      ? '<button class="icon-btn" id="btn-kembali" aria-label="Kembali">' + K.ik('kembali') + '</button>'
      : '<img class="logo-sm" src="' + K.LOGO + '" alt="">';
    var nav = NAV.map(function (n) {
      var dot = n[0] === 'notif' && K.state.unread ? '<span class="dot">' + (K.state.unread > 9 ? '9+' : K.state.unread) + '</span>' : '';
      return '<a href="#' + n[0] + '" class="' + (n[0] === opsi.nav ? 'aktif' : '') + '">' + K.ik(n[2]) + '<span>' + n[1] + '</span>' + dot + '</a>';
    }).join('');
    K.$('#app').innerHTML =
      '<header class="topbar">' + kiri + '<h1>' + (opsi.judul === 'Kantorku' ? 'Kantor<b class="ku">Ku</b>' : K.esc(opsi.judul)) + '</h1>' + (opsi.kanan || '') + K.tombolTema() + '</header>' +
      '<main class="page" id="main">' + (isi == null ? K.memuatHtml : isi) + '</main>' +
      '<nav class="bottomnav glass" aria-label="Navigasi utama">' + nav + '</nav>';
    var kb = K.$('#btn-kembali');
    if (kb) kb.addEventListener('click', function () { K.kembali(opsi.kembali); });
  };
  K.main = function (html) {
    var m = K.$('#main');
    if (m) m.innerHTML = html;
    return m;
  };
  K.setUnread = function (n) {
    K.state.unread = Number(n || 0);
    var a = K.$('.bottomnav a[href="#notif"]');
    if (!a) return;
    var d = a.querySelector('.dot');
    if (!K.state.unread) { if (d) d.remove(); return; }
    if (!d) { d = document.createElement('span'); d.className = 'dot'; a.appendChild(d); }
    d.textContent = K.state.unread > 9 ? '9+' : K.state.unread;
  };
})();
