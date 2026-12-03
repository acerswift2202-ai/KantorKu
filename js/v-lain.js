/* KANTORKU — v-lain.js: Kalender, Notifikasi, Menu, Dashboard, Pengumuman, Dokumen, Laporan */
(function (K) {
  'use strict';
  var esc = K.esc;

  /* ================= Kalender ================= */
  K.views.kalender = { fn: function () {
    if (!K.ui.bulan) K.ui.bulan = K.hariIni().slice(0, 7);
    if (!K.ui.hariPilih) K.ui.hariPilih = K.hariIni();
    K.shell({ judul: 'Kalender', nav: 'kalender' });
    var bulan = K.ui.bulan;
    K.muat('kal:' + bulan, 'kalender', { bulan: bulan }, function (d) { gambarKal(d, bulan); });
  } };

  function gambarKal(d, bulan) {
    var th = Number(bulan.slice(0, 4)), bl = Number(bulan.slice(5, 7));
    var awal = new Date(Date.UTC(th, bl - 1, 1)), jmlHari = new Date(Date.UTC(th, bl, 0)).getUTCDate();
    var mulai = awal.getUTCDay(); // 0 = Minggu
    var libur = {}, dl = {};
    d.libur.forEach(function (h) { (libur[h.tanggal] = libur[h.tanggal] || []).push(h); });
    d.deadline.forEach(function (i) { (dl[i.deadline] = dl[i.deadline] || []).push(i); });
    var hariIni = K.hariIni(), pilih = K.ui.hariPilih;
    var sel = '';
    ['MIN', 'SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB'].forEach(function (h, i) { sel += '<div class="hd' + (i === 0 ? ' min' : '') + '">' + h + '</div>'; });
    var prevLast = new Date(Date.UTC(th, bl - 1, 0)).getUTCDate();
    for (var i = 0; i < mulai; i++) sel += '<button class="hari lain" disabled>' + (prevLast - mulai + i + 1) + '</button>';
    for (var t = 1; t <= jmlHari; t++) {
      var tgl = bulan + '-' + ('0' + t).slice(-2);
      var dow = (mulai + t - 1) % 7;
      var cls = 'hari' + (dow === 0 || libur[tgl] ? ' merah' : '') + (tgl === hariIni ? ' ini' : '') + (tgl === pilih ? ' pilih' : '');
      var titik = (dl[tgl] || []).slice(0, 3).map(function (x) { return '<i class="' + (x.terlambat ? 't' : '') + '"></i>'; }).join('');
      sel += '<button class="' + cls + '" data-tgl="' + tgl + '" aria-label="' + t + ' ' + K.BULAN_PANJANG[bl - 1] + '">' + t + '<span class="titik">' + titik + '</span></button>';
    }
    var sisa = (7 - (mulai + jmlHari) % 7) % 7;
    for (var j = 1; j <= sisa; j++) sel += '<button class="hari lain" disabled>' + j + '</button>';

    var html = '<div class="card glass"><div class="kal-head">' +
      '<button class="icon-btn" id="kal-prev" aria-label="Bulan sebelumnya">' + K.ik('chevKiri') + '</button>' +
      '<h2>' + K.BULAN_PANJANG[bl - 1] + ' ' + th + '</h2>' +
      '<button class="icon-btn" id="kal-next" aria-label="Bulan berikutnya">' + K.ik('chev') + '</button></div>' +
      '<div class="kal">' + sel + '</div>' +
      '<div class="row wrap tiny muted" style="margin-top:12px;gap:14px;justify-content:center">' +
      '<span><b class="telat-teks">Merah</b> = Minggu & libur</span><span>● deadline</span><span><b class="telat-teks">●</b> terlambat</span></div></div>';

    if (pilih && pilih.slice(0, 7) === bulan) {
      var lb = libur[pilih] || [], ds = dl[pilih] || [];
      html += '<div class="card glass"><div class="card-head"><h2>' + K.tgl(pilih) + '</h2>' +
        (K.isManager() ? '<button class="btn kecil lembut" id="btn-libur">' + K.ik('plus') + 'Hari libur</button>' : '') + '</div>' +
        lb.map(function (h) {
          return '<div class="row" style="padding:8px 0"><span class="chip merah">' + esc(h.jenis) + '</span><b style="flex:1">' + esc(h.nama) + '</b>' +
            (K.isManager() ? '<button class="icon-btn" data-hl="' + esc(h.nama) + '" aria-label="Hapus hari libur" style="width:34px;height:34px">' + K.ik('x') + '</button>' : '') + '</div>';
        }).join('') +
        (ds.length ? '<div class="list">' + ds.map(function (x) { return K.baris(x, null); }).join('') + '</div>' :
          (lb.length ? '' : '<div class="kosong">Tidak ada deadline pada tanggal ini.</div>')) + '</div>';
    }
    K.main(html);
    function geser(n) {
      var dt = new Date(Date.UTC(th, bl - 1 + n, 1));
      K.ui.bulan = dt.toISOString().slice(0, 7);
      K.ui.hariPilih = K.ui.bulan === K.hariIni().slice(0, 7) ? K.hariIni() : K.ui.bulan + '-01';
      K.render();
    }
    K.$('#kal-prev').onclick = function () { geser(-1); };
    K.$('#kal-next').onclick = function () { geser(1); };
    K.on('[data-tgl]', 'click', function () { K.ui.hariPilih = this.getAttribute('data-tgl'); gambarKal(d, bulan); });
    var bl2 = K.$('#btn-libur');
    if (bl2) bl2.onclick = function () {
      var s = K.sheet('<h3>Tandai hari libur · ' + K.tgl(pilih) + '</h3><form id="f-lb" class="form" novalidate>' +
        '<div class="field"><label for="lb-nama">Nama</label><input class="input" id="lb-nama" name="nama" placeholder="mis. Cuti bersama"></div>' +
        '<div class="field"><label for="lb-jenis">Jenis</label><select class="input" id="lb-jenis" name="jenis"><option>libur nasional</option><option>cuti bersama</option></select></div>' +
        '<button class="btn primer blok" type="submit">Simpan</button><button class="btn blok" type="button" data-tutup>Batal</button></form>');
      var f = K.$('#f-lb', s);
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        K.denganTombol(f.querySelector('[type=submit]'), K.tulis('libur.simpan', { tanggal: pilih, nama: f.nama.value, jenis: f.jenis.value }))
          .then(function () { K.tutupSheet(); K.toast('Hari libur ditambahkan.'); K.render(); }).catch(function (x) { K.toast(x.message, true); });
      });
    };
    K.on('[data-hl]', 'click', function () {
      var nm = this.getAttribute('data-hl');
      K.denganTombol(this, K.tulis('libur.hapus', { tanggal: pilih, nama: nm })).then(function () { K.toast('Hari libur dihapus.'); K.render(); })
        .catch(function (x) { K.toast(x.message, true); });
    });
  }

  /* ================= Notifikasi ================= */
  var IK_NOTIF = { pic: 'akun', usulan: 'plus', usulan_ok: 'cek', usulan_tolak: 'x', verifikasi: 'jamPasir', done: 'cek', revisi: 'seru',
    komentar: 'kirim', pengumuman: 'toa', deadline: 'jam', h1: 'jam', terlambat: 'seru' };
  var KELAS_NOTIF = { done: 'teks', usulan_ok: 'teks', revisi: 'pdf', terlambat: 'pdf', usulan_tolak: 'pdf', pengumuman: 'lain', verifikasi: 'audio', h1: 'lain' };

  K.views.notif = { fn: function () {
    K.shell({ judul: 'Notifikasi', nav: 'notif' });
    K.muat('notif', 'notif.list', null, function (d) {
      K.setUnread(d.belumDibaca);
      K.main((d.belumDibaca ? '<div class="row"><span class="small muted" style="flex:1">' + d.belumDibaca + ' belum dibaca</span>' +
        '<button class="btn kecil lembut" id="baca-semua">Tandai semua dibaca</button></div>' : '') +
        '<div class="card glass">' + (d.notifikasi.length ? '<div class="list">' + d.notifikasi.map(function (n) {
          return '<button class="li" data-n="' + esc(n.notif_id) + '" data-tipe="' + esc(n.tipe) + '" data-ref="' + esc(n.ref_id) + '" style="align-items:flex-start' + (n.dibaca ? ';opacity:.6' : '') + '">' +
            '<span class="bukti" style="width:auto;padding:0;border:0;background:none"><span class="ik ' + (KELAS_NOTIF[n.tipe] || 'foto') + '">' + K.ik(IK_NOTIF[n.tipe] || 'lonceng') + '</span></span>' +
            '<div class="isi"><div style="font-size:14px;' + (n.dibaca ? '' : 'font-weight:700') + '">' + esc(n.pesan) + '</div>' +
            '<div class="tiny muted" style="margin-top:2px">' + K.waktu(n.timestamp) + '</div></div>' +
            (n.dibaca ? '' : '<span class="dotw" style="background:var(--primary);margin-top:6px"></span>') + '</button>';
        }).join('') + '</div>' : '<div class="kosong">Belum ada notifikasi.</div>') + '</div>');
      var bs = K.$('#baca-semua');
      if (bs) bs.onclick = function () {
        K.denganTombol(bs, K.tulis('notif.baca', { semua: true })).then(function () { K.setUnread(0); K.render(); });
      };
      K.on('[data-n]', 'click', function () {
        var tipe = this.getAttribute('data-tipe'), ref = this.getAttribute('data-ref');
        K.api('notif.baca', { notif_id: this.getAttribute('data-n') }).then(function () { delete K.cache.notif; delete K.cache.beranda; });
        K.go(tipe === 'pengumuman' ? 'pengumuman' : 'i-' + ref);
      });
    });
  } };

  /* ================= Menu ================= */
  K.views.menu = { fn: function () {
    var u = K.state.user, m = K.isManager();
    var tile = function (href, ik, label, kls) {
      return '<a class="tile glass" href="#' + href + '"><span class="ik ' + kls + '">' + K.ik(ik) + '</span>' + label + '</a>';
    };
    K.shell({ judul: 'Menu', nav: 'menu' },
      '<a class="card glass row" href="#akun" style="text-decoration:none;color:inherit">' + K.av(u, 'besar') + '<div style="flex:1;min-width:0"><div style="font-weight:800;font-size:17px">' + esc(u.nama) + '</div>' +
      '<div class="small muted">@' + esc(u.username) + ' · ' + (m ? 'Manager' : 'Staff') + '</div></div>' + K.ik('chev').replace('<svg', '<svg width="18" height="18" style="color:var(--faint)"') + '</a>' +
      '<div class="tiles">' +
      (m ? tile('dashboard', 'chart', 'Dashboard', 'foto') : '') +
      tile('pengumuman', 'toa', 'Pengumuman', 'lain" style="background:var(--orange-soft);color:var(--orange)') +
      tile('dokumen', 'folder', 'Dokumen', 'teks') +
      tile('laporan', 'laporan', 'Laporan', 'pdf') +
      (m ? tile('tim', 'tim', 'Tim', 'audio') : '') +
      tile('akun', 'kunci', 'Akun & PIN', 'lain') + '</div>' +
      '<button class="card glass row" id="m-tema" style="border:1px solid var(--line);cursor:pointer;text-align:left;width:100%">' +
      '<span class="icon-btn" style="box-shadow:none" aria-hidden="true">' + K.ik(K.temaGelap() ? 'matahari' : 'bulan') + '</span><span style="flex:1;font-weight:700">Mode ' + (K.temaGelap() ? 'terang' : 'gelap') + '</span></button>' +
      '<button class="btn bahaya blok" id="m-keluar">' + K.ik('keluar') + 'Keluar</button>' +
      '<p class="tiny muted" style="text-align:center">Kantorku v1.0' + (K.DEMO ? ' · versi demo' : '') + '</p>');
    K.$('#m-tema').onclick = function () { K.gantiTema(); K.render(); };
    K.$('#m-keluar').onclick = function () {
      K.api('logout').catch(function () {});
      K.keluarLokal(); K.go('login');
    };
  } };

  /* ================= Dashboard Manager ================= */
  K.views.dashboard = { manager: true, fn: function () {
    K.shell({ judul: 'Dashboard', nav: 'menu', kembali: 'menu' });
    K.muat('dashboard', 'dashboard', null, function (d) {
      var html = '<div class="grid4">' +
        '<div class="stat glass biru"><b>' + d.projects.length + '</b><span>Project aktif</span></div>' +
        '<div class="stat glass merah"><b>' + d.terlambat.length + '</b><span>Poin terlambat</span></div>' +
        '<div class="stat glass ungu"><b>' + d.verifikasi.length + '</b><span>Menunggu verifikasi</span></div>' +
        '<div class="stat glass oranye"><b>' + d.usulan.length + '</b><span>Usulan sub poin</span></div></div>';
      var antre = function (judul, list, kosong) {
        return '<div class="card glass"><div class="card-head"><h2>' + judul + '</h2><span class="chip">' + list.length + '</span></div>' +
          (list.length ? '<div class="list">' + list.map(function (x) {
            return K.baris(x, d.users, { kanan: K.avs(x.pic, d.users) + '<div style="margin-top:4px">' + K.deadline(x) + '</div>' });
          }).join('') + '</div>' : '<div class="kosong">' + kosong + '</div>') + '</div>';
      };
      html += antre('Antrean verifikasi DONE', d.verifikasi, 'Tidak ada yang menunggu verifikasi.');
      html += antre('Antrean usulan sub poin', d.usulan, 'Tidak ada usulan baru.');
      html += antre('Poin terlambat', d.terlambat, 'Tidak ada poin terlambat.');
      html += '<div class="card glass"><div class="card-head"><h2>Ringkasan per anggota</h2></div><div class="list">' + d.staff.map(function (s) {
        return '<div class="li" style="cursor:default">' + K.av(s) + '<div class="isi"><div class="judul">' + esc(s.nama) + '</div>' +
          '<div class="row wrap" style="gap:6px;margin-top:4px"><span class="chip biru">' + s.tugas + ' tugas</span>' +
          (s.terlambat ? '<span class="chip merah">' + s.terlambat + ' terlambat</span>' : '') +
          (s.menunggu ? '<span class="chip ungu">' + s.menunggu + ' menunggu</span>' : '') +
          '<span class="chip hijau">' + s.selesai + ' selesai</span></div></div></div>';
      }).join('') + '</div></div>';
      html += '<div class="card glass"><div class="card-head"><h2>Progres project</h2></div><div class="list">' + d.projects.map(function (p) {
        return '<a class="li" href="#p-' + esc(p.project_id) + '"><span class="dotw" style="background:' + K.warnaProject(p.warna) + '"></span><div class="isi"><div class="judul">' + esc(p.nama) + '</div>' +
          '<div class="row" style="margin-top:6px">' + K.bar(p.progress, { done: true, telat: p.terlambat, tipis: true }) + '<span class="persen">' + p.progress + '%</span></div></div></a>';
      }).join('') + '</div></div>';
      K.main(html);
    });
  } };

  /* ================= Pengumuman ================= */
  K.views.pengumuman = { fn: function () {
    K.shell({ judul: 'Pengumuman', nav: 'menu', kembali: 'menu',
      kanan: K.isManager() ? '<button class="icon-btn" id="btn-ann" aria-label="Pengumuman baru">' + K.ik('plus') + '</button>' : '' });
    var b = K.$('#btn-ann');
    if (b) b.onclick = formPengumuman;
    K.muat('ann', 'pengumuman.list', null, function (d) {
      var um = K.userMap(d.users);
      K.main(d.pengumuman.length ? d.pengumuman.map(function (a) {
        return '<article class="card glass"><div class="row" style="align-items:flex-start"><span class="bukti" style="width:auto;padding:0;border:0;background:none"><span class="ik" style="background:var(--orange-soft);color:var(--orange)">' + K.ik('toa') + '</span></span>' +
          '<div style="flex:1;min-width:0"><h2 style="font-size:16px">' + esc(a.judul) + '</h2><div class="tiny muted">' + esc(um[a.dibuat_oleh] ? um[a.dibuat_oleh].nama : '') + ' · ' + K.waktu(a.timestamp) + '</div></div></div>' +
          '<p style="white-space:pre-wrap;margin:12px 0 0">' + esc(a.isi) + '</p>' +
          (K.isManager() ? '<button class="btn kecil bahaya" data-hapus-ann="' + esc(a.ann_id) + '" style="margin-top:12px">' + K.ik('hapus') + 'Hapus</button>' : '') + '</article>';
      }).join('') : '<div class="card glass kosong">Belum ada pengumuman.</div>');
      K.$$('[data-hapus-ann]').forEach(function (btn) {
        K.duaKetuk(btn, 'Ketuk lagi untuk menghapus', function () {
          K.denganTombol(btn, K.tulis('pengumuman.hapus', { ann_id: btn.getAttribute('data-hapus-ann') }))
            .then(function () { K.toast('Pengumuman dihapus.'); K.render(); }).catch(function (x) { K.toast(x.message, true); });
        });
      });
    });
  } };

  function formPengumuman() {
    var s = K.sheet('<h3>Pengumuman baru</h3><form id="f-ann" class="form" novalidate>' +
      '<div class="field"><label for="an-judul">Judul</label><input class="input" id="an-judul" name="judul"></div>' +
      '<div class="field"><label for="an-isi">Isi</label><textarea class="input" id="an-isi" name="isi" style="min-height:140px"></textarea></div>' +
      '<p class="hint" style="margin:0">Semua anggota akan menerima notifikasi & email.</p>' +
      '<button class="btn primer blok" type="submit">' + K.ik('toa') + 'Umumkan</button><button class="btn blok" type="button" data-tutup>Batal</button></form>');
    var f = K.$('#f-ann', s);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      K.denganTombol(f.querySelector('[type=submit]'), K.tulis('pengumuman.buat', { judul: f.judul.value, isi: f.isi.value }))
        .then(function () { K.tutupSheet(); K.toast('Pengumuman terkirim.'); K.render(); }).catch(function (x) { K.toast(x.message, true); });
    });
  }

  /* ================= Dokumen (pilih project) ================= */
  K.views.dokumen = { fn: function () {
    K.shell({ judul: 'Dokumen', nav: 'menu', kembali: 'menu' });
    K.muat('projects', 'projects.list', null, function (d) {
      K.main('<p class="small muted" style="margin:0">Setiap project punya folder dokumen sendiri di Google Drive.</p>' +
        '<div class="card glass">' + (d.projects.length ? '<div class="list">' + d.projects.map(function (p) {
          return '<a class="li" href="#p-' + esc(p.project_id) + '" data-dokp="' + esc(p.project_id) + '"><span class="bukti" style="width:auto;padding:0;border:0;background:none"><span class="ik teks">' + K.ik('folder') + '</span></span>' +
            '<div class="isi"><div class="judul">' + esc(p.nama) + '</div><div class="sub">Folder dokumen project</div></div>' + K.ik('chev').replace('<svg', '<svg width="18" height="18" style="color:var(--faint)"') + '</a>';
        }).join('') + '</div>' : '<div class="kosong">Belum ada project.</div>') + '</div>');
      K.on('[data-dokp]', 'click', function () { K.ui.tabProject[this.getAttribute('data-dokp')] = 'dok'; });
    });
  } };

  /* ================= Laporan ================= */
  K.views.laporan = { fn: function () {
    var mode = K.ui.modeLaporan || 'project';
    K.shell({ judul: 'Laporan', nav: 'menu', kembali: 'menu' });
    K.muat('projects', 'projects.list', null, function (d) {
      var m = K.isManager();
      var awalBulan = K.hariIni().slice(0, 8) + '01';
      var akhir = new Date(Date.UTC(Number(awalBulan.slice(0, 4)), Number(awalBulan.slice(5, 7)), 0)).toISOString().slice(0, 10);
      var html = '<div class="seg no-print"><button data-ml="project" class="' + (mode === 'project' ? 'aktif' : '') + '">Per project</button>' +
        '<button data-ml="staff" class="' + (mode === 'staff' ? 'aktif' : '') + '">Per anggota</button></div>' +
        '<form class="card glass form no-print" id="f-lap" novalidate>';
      if (mode === 'project') {
        html += '<div class="field"><label for="lp-p">Project</label><select class="input" id="lp-p" name="project">' + d.projects.map(function (p) {
          return '<option value="' + esc(p.project_id) + '"' + (K.ui.laporanProject === p.project_id ? ' selected' : '') + '>' + esc(p.nama) + '</option>';
        }).join('') + '</select></div>';
      } else {
        html += (m ? '<div class="field"><label for="lp-u">Anggota</label><select class="input" id="lp-u" name="user"></select></div>' : '') +
          '<div class="grid2"><div class="field"><label for="lp-dari">Deadline dari</label><input class="input" type="date" id="lp-dari" name="dari" value="' + (K.ui.lapDari || awalBulan) + '"></div>' +
          '<div class="field"><label for="lp-sampai">sampai</label><input class="input" type="date" id="lp-sampai" name="sampai" value="' + (K.ui.lapSampai || akhir) + '"></div></div>';
      }
      html += '<button class="btn primer blok" type="submit">Tampilkan laporan</button></form><div id="lap-isi"></div>';
      K.main(html);
      K.on('[data-ml]', 'click', function () { K.ui.modeLaporan = this.getAttribute('data-ml'); K.render(); });
      var f = K.$('#f-lap');
      if (mode === 'staff' && m) {
        K.api('beranda').then(function (b) {
          var sel = K.$('#lp-u');
          if (!sel) return;
          sel.innerHTML = b.users.filter(function (u) { return u.aktif; }).map(function (u) {
            return '<option value="' + esc(u.user_id) + '">' + esc(u.nama) + '</option>';
          }).join('');
          if (K.ui.lapUser) sel.value = K.ui.lapUser;
        });
      }
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var btn = f.querySelector('[type=submit]');
        if (mode === 'project') {
          if (!f.project.value) return K.toast('Belum ada project.', true);
          K.ui.laporanProject = f.project.value;
          K.denganTombol(btn, K.api('project.get', { project_id: f.project.value })).then(lapProject).catch(function (x) { K.toast(x.message, true); });
        } else {
          K.ui.lapDari = f.dari.value; K.ui.lapSampai = f.sampai.value; K.ui.lapUser = f.user ? f.user.value : '';
          K.denganTombol(btn, K.api('laporan.staff', { user_id: K.ui.lapUser, dari: f.dari.value, sampai: f.sampai.value }))
            .then(lapStaff).catch(function (x) { K.toast(x.message, true); });
        }
      });
      if (mode === 'project' && K.ui.laporanProject) f.requestSubmit ? f.requestSubmit() : null;
    });
  } };

  function tombolCetak() {
    return '<button class="btn oranye blok no-print" id="btn-cetak">' + K.ik('pdf') + 'Cetak / Simpan PDF</button>';
  }
  function pasangCetak() {
    K.$('#btn-cetak').onclick = function () {
      if (K.DEMO) return K.toast('Di demo tidak bisa mencetak. Di aplikasi asli tombol ini membuka "Simpan sebagai PDF".');
      window.print();
    };
  }

  function lapProject(d) {
    var um = K.userMap(d.users), p = d.project;
    var anak = {};
    d.items.filter(function (i) { return i.status !== 'Ditolak' && i.status !== 'Diajukan'; })
      .forEach(function (i) { (anak[i.parent_id || 'root'] = anak[i.parent_id || 'root'] || []).push(i); });
    Object.keys(anak).forEach(function (k) { anak[k].sort(function (a, b) { return a.prioritas !== b.prioritas ? (a.prioritas ? -1 : 1) : a.urutan - b.urutan; }); });
    var baris = '';
    (function tulis(list) {
      (list || []).forEach(function (i) {
        baris += '<tr class="lv' + i.level + '"><td>' + (i.prioritas ? '★ ' : '') + esc(i.judul) + '</td><td>' + i.pic.map(function (u) { return esc(um[u] ? um[u].inisial : '?'); }).join(', ') + '</td>' +
          '<td' + (i.terlambat ? ' style="color:var(--danger);font-weight:700"' : '') + '>' + K.tgl(i.deadline) + (i.terlambat ? ' !' : '') + '</td><td class="num">' + i.progress + '%</td><td>' + esc(i.status) + '</td></tr>';
        tulis(anak[i.item_id]);
      });
    })(anak.root);
    var aktif = d.items.filter(function (i) { return i.status !== 'Ditolak' && i.status !== 'Diajukan' && !i.punyaAnak; });
    K.$('#lap-isi').innerHTML = '<div class="laporan"><div class="eyebrow">KANTORKU · Laporan project</div><h2>' + esc(p.nama) + '</h2>' +
      '<div class="small muted">Dibuat ' + K.tgl(K.hariIni()) + ' oleh ' + esc(K.state.user.nama) + (p.deadline ? ' · Deadline project ' + K.tgl(p.deadline) : '') + '</div>' +
      '<div class="ringkas"><span>Progres: <b>' + p.progress + '%</b></span><span>Poin kerja: <b>' + aktif.length + '</b></span>' +
      '<span>DONE: <b>' + aktif.filter(function (i) { return i.status === 'DONE'; }).length + '</b></span>' +
      '<span>Terlambat: <b>' + aktif.filter(function (i) { return i.terlambat; }).length + '</b></span></div>' +
      '<table><thead><tr><th>Poin</th><th>PIC</th><th>Deadline</th><th style="text-align:right">Progres</th><th>Status</th></tr></thead><tbody>' +
      (baris || '<tr><td colspan="5">Belum ada poin.</td></tr>') + '</tbody></table></div>' + tombolCetak();
    pasangCetak();
  }

  function lapStaff(d) {
    var selesai = d.items.filter(function (i) { return i.status === 'DONE'; }).length;
    K.$('#lap-isi').innerHTML = '<div class="laporan"><div class="eyebrow">KANTORKU · Laporan anggota</div><h2>' + esc(d.user.nama) + '</h2>' +
      '<div class="small muted">Deadline ' + K.tgl(d.dari) + ' – ' + K.tgl(d.sampai) + ' · dibuat ' + K.tgl(K.hariIni()) + '</div>' +
      '<div class="ringkas"><span>Total poin: <b>' + d.items.length + '</b></span><span>DONE: <b>' + selesai + '</b></span>' +
      '<span>Terlambat: <b>' + d.items.filter(function (i) { return i.terlambat; }).length + '</b></span>' +
      '<span>Menunggu verifikasi: <b>' + d.items.filter(function (i) { return i.status === 'Menunggu verifikasi'; }).length + '</b></span></div>' +
      '<table><thead><tr><th>Poin</th><th>Project</th><th>Deadline</th><th style="text-align:right">Progres</th><th>Status</th></tr></thead><tbody>' +
      (d.items.length ? d.items.map(function (i) {
        return '<tr><td>' + (i.prioritas ? '★ ' : '') + esc(i.judul) + '</td><td>' + esc(i.project_nama) + '</td><td' + (i.terlambat ? ' style="color:var(--danger);font-weight:700"' : '') + '>' +
          K.tgl(i.deadline) + (i.terlambat ? ' !' : '') + '</td><td class="num">' + i.progress + '%</td><td>' + esc(i.status) + '</td></tr>';
      }).join('') : '<tr><td colspan="5">Tidak ada poin dengan deadline di rentang ini.</td></tr>') + '</tbody></table></div>' + tombolCetak();
    pasangCetak();
  }
})(window.K);
