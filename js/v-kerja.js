/* KANTORKU — v-kerja.js: Beranda, daftar Project, detail Project (pohon poin & dokumen), form */
(function (K) {
  'use strict';
  var esc = K.esc;

  /* ================= Beranda ================= */
  K.views.beranda = { fn: function () {
    K.shell({ judul: 'Kantorku', nav: 'beranda' });
    K.muat('beranda', 'beranda', null, gambarBeranda);
  } };

  function gambarBeranda(d) {
      K.setSesi(K.state.token, d.user);
      K.setUnread(d.belumDibaca);
      var u = d.user, html = '';

      html += '<div class="card glass row">' + K.av(u, 'besar') + '<div style="min-width:0;flex:1"><div class="muted small">' + K.salam() + ',</div>' +
        '<div style="font-size:20px;font-weight:800;line-height:1.25">' + esc(u.nama) + '</div>' +
        '<div class="tiny muted">' + K.tgl(K.hariIni()) + '</div></div></div>';

      if (d.perluTindakan) {
        var p = d.perluTindakan;
        html += '<div class="grid4" style="grid-template-columns:repeat(3,1fr)">' +
          '<a class="stat glass ungu" href="#dashboard"><b>' + p.verifikasi + '</b><span>Menunggu verifikasi</span></a>' +
          '<a class="stat glass biru" href="#dashboard"><b>' + p.usulan + '</b><span>Usulan sub poin</span></a>' +
          '<a class="stat glass merah" href="#dashboard"><b>' + p.terlambat + '</b><span>Poin terlambat</span></a></div>';
      }

      // Tugas saya
      var f = K.ui.filterTugas;
      var tugas = d.tugas.slice();
      if (f === 'terlambat') tugas = tugas.filter(function (t) { return t.terlambat; });
      if (f === 'terbaru') tugas.sort(function (a, b) { return (b.dibuat_pada || '').localeCompare(a.dibuat_pada || ''); });
      else tugas.sort(function (a, b) {
        if (a.prioritas !== b.prioritas) return a.prioritas ? -1 : 1;
        return (a.deadline || '9').localeCompare(b.deadline || '9');
      });
      var semua = K.ui.tugasSemua;
      html += '<div class="card glass"><div class="card-head"><h2>Tugas saya</h2><span class="chip">' + d.tugas.length + ' aktif</span></div>' +
        '<div class="filters" style="margin-bottom:6px">' + [['terlambat', 'Terlambat'], ['terdekat', 'Deadline terdekat'], ['terbaru', 'Terbaru']].map(function (x) {
          var n = x[0] === 'terlambat' ? ' (' + d.tugas.filter(function (t) { return t.terlambat; }).length + ')' : '';
          return '<button class="filter' + (f === x[0] ? ' aktif' : '') + '" data-ft="' + x[0] + '">' + x[1] + n + '</button>';
        }).join('') + '</div>' +
        (tugas.length ? '<div class="list">' + tugas.slice(0, semua ? 99 : 6).map(function (t) { return K.baris(t, d.users); }).join('') + '</div>' +
          (tugas.length > 6 ? '<button class="btn blok kecil" id="btn-semua" style="margin-top:8px">' + (semua ? 'Tampilkan lebih sedikit' : 'Lihat semua (' + tugas.length + ')') + '</button>' : '')
          : '<div class="kosong">' + (f === 'terlambat' ? 'Tidak ada tugas terlambat. Mantap! 🎉' : 'Belum ada tugas untuk Anda.') + '</div>') +
        '</div>';

      // Project
      html += '<div class="card glass"><div class="card-head"><h2>Project</h2><a class="link-btn" href="#project">Semua</a></div>' +
        (d.projects.length ? '<div class="list">' + d.projects.map(function (p) {
          return '<a class="li" href="#p-' + esc(p.project_id) + '"><span class="dotw" style="background:' + K.warnaProject(p.warna) + '"></span>' +
            '<div class="isi"><div class="judul">' + esc(p.nama) + '</div><div class="row" style="gap:8px;margin-top:6px">' +
            K.bar(p.progress, { done: true, tipis: true }) + '<span class="persen">' + p.progress + '%</span></div></div></a>';
        }).join('') + '</div>' : '<div class="kosong">Belum ada project yang Anda ikuti.</div>') + '</div>';

      // Pengumuman
      html += '<div class="card glass"><div class="card-head"><h2>Pengumuman terbaru</h2><a class="link-btn" href="#pengumuman">Semua</a></div>' +
        (d.pengumuman.length ? '<div class="list">' + d.pengumuman.map(function (a) {
          return '<a class="li" href="#pengumuman"><span class="bukti" style="width:auto;padding:0;border:0;background:none"><span class="ik oranye" style="background:var(--orange-soft);color:var(--orange)">' + K.ik('toa') + '</span></span>' +
            '<div class="isi"><div class="judul">' + esc(a.judul) + '</div><div class="sub">' + esc(a.isi) + '</div></div>' +
            '<div class="kanan tiny">' + K.tglPendek(a.timestamp) + '</div></a>';
        }).join('') + '</div>' : '<div class="kosong">Belum ada pengumuman.</div>') + '</div>';

      K.main(html);
      K.on('[data-ft]', 'click', function () { K.ui.filterTugas = this.getAttribute('data-ft'); gambarBeranda(d); });
      var bs = K.$('#btn-semua');
      if (bs) bs.addEventListener('click', function () { K.ui.tugasSemua = !K.ui.tugasSemua; gambarBeranda(d); });
  }

  /* ================= Daftar project ================= */
  K.views.project = { fn: function () {
    K.shell({ judul: 'Project', nav: 'project',
      kanan: K.isManager() ? '<button class="icon-btn" id="btn-pbaru" aria-label="Project baru">' + K.ik('plus') + '</button>' : '' });
    var b = K.$('#btn-pbaru');
    if (b) b.addEventListener('click', function () { K.formProject(null); });
    K.muat('projects', 'projects.list', null, function (d) {
      if (!d.projects.length) {
        K.main('<div class="card glass kosong">' + (K.isManager() ? 'Belum ada project. Ketuk + untuk membuat project pertama.' :
          'Anda belum ditunjuk sebagai PIC di project mana pun.') + '</div>');
        return;
      }
      K.main(d.projects.map(function (p) {
        return '<a class="card glass" href="#p-' + esc(p.project_id) + '" style="text-decoration:none;color:inherit;display:block">' +
          '<div class="row"><span class="dotw" style="width:12px;height:12px;background:' + K.warnaProject(p.warna) + '"></span>' +
          '<div style="flex:1;min-width:0;font-weight:800;font-size:16px">' + esc(p.nama) + '</div>' +
          (p.terlambat ? '<span class="chip merah">Terlambat</span>' : '') + '</div>' +
          (p.deskripsi ? '<div class="muted small" style="margin-top:4px">' + esc(p.deskripsi) + '</div>' : '') +
          '<div class="row" style="margin-top:12px">' + K.bar(p.progress, { done: true, telat: p.terlambat }) + '<span class="persen">' + p.progress + '%</span></div>' +
          '<div class="row tiny muted" style="margin-top:8px;gap:14px">' +
          '<span>' + p.jmlSelesai + '/' + p.jmlPoin + ' poin utama selesai</span>' +
          (p.deadline ? '<span class="' + (p.terlambat ? 'telat-teks' : '') + '">Deadline ' + K.tglPendek(p.deadline) + '</span>' : '') +
          (p.jmlTugasSaya ? '<span class="chip biru">' + p.jmlTugasSaya + ' tugas saya</span>' : '') + '</div></a>';
      }).join(''));
    });
  } };

  /* ================= Detail project ================= */
  K.views.p = { fn: function (id) {
    var tab = K.ui.tabProject[id] || 'poin';
    K.shell({ judul: 'Project', nav: 'project', kembali: 'project',
      kanan: K.isManager() ? '<button class="icon-btn" id="btn-pmenu" aria-label="Opsi project">' + K.ik('titik3') + '</button>' : '' });
    K.muat('p:' + id, 'project.get', { project_id: id }, function (d) {
      var p = d.project;
      K.$('.topbar h1').textContent = p.nama;
      var pics = {};
      d.items.forEach(function (i) { i.pic.forEach(function (u) { pics[u] = 1; }); });
      var html = '<div class="card glass">' +
        '<div class="row"><span class="dotw" style="width:12px;height:12px;background:' + K.warnaProject(p.warna) + '"></span>' +
        '<div style="flex:1;font-weight:800;font-size:18px;min-width:0">' + esc(p.nama) + '</div></div>' +
        (p.deskripsi ? '<div class="muted small" style="margin-top:4px;white-space:pre-wrap">' + esc(p.deskripsi) + '</div>' : '') +
        '<div class="prog-hero" style="margin-top:14px">' + K.ring(p.progress, 72, { done: p.progress === 100, telat: p.terlambat }) +
        '<div class="stack" style="gap:6px;flex:1;min-width:0"><div class="small"><b>' + p.jmlSelesai + '</b> dari <b>' + p.jmlPoin + '</b> poin utama selesai</div>' +
        (p.deadline ? '<div class="small ' + (p.terlambat ? 'telat-teks' : 'muted') + '">Deadline ' + K.tgl(p.deadline) + ' · ' + K.relatif(p.deadline) + '</div>' : '') +
        '<div>' + K.avs(Object.keys(pics), d.users) + '</div></div></div></div>' +
        '<div class="seg" role="tablist"><button data-tab="poin" class="' + (tab === 'poin' ? 'aktif' : '') + '">Poin</button>' +
        '<button data-tab="dok" class="' + (tab === 'dok' ? 'aktif' : '') + '">Dokumen & File</button></div>' +
        '<div id="tab-isi"></div>';
      K.main(html);
      K.on('[data-tab]', 'click', function () {
        K.ui.tabProject[id] = this.getAttribute('data-tab');
        K.$$('[data-tab]').forEach(function (b) { b.classList.toggle('aktif', b.getAttribute('data-tab') === K.ui.tabProject[id]); });
        isiTab();
      });
      function isiTab() {
        if ((K.ui.tabProject[id] || 'poin') === 'poin') renderPohon(d);
        else K.renderDokumen(p);
      }
      isiTab();
      var pm = K.$('#btn-pmenu');
      if (pm) pm.onclick = function () { menuProject(p); };
    });
  } };

  function menuProject(p) {
    var s = K.sheet('<h3>' + esc(p.nama) + '</h3><div class="stack">' +
      '<button class="btn blok" id="mp-edit">' + K.ik('edit') + 'Ubah project</button>' +
      '<a class="btn blok" href="#laporan" id="mp-lap">' + K.ik('laporan') + 'Laporan project</a>' +
      '<button class="btn bahaya blok" id="mp-hapus">' + K.ik('hapus') + 'Hapus project</button>' +
      '<p class="hint">Project yang dihapus disembunyikan; datanya tetap tersimpan di Google Sheet.</p>' +
      '<button class="btn blok" data-tutup>Tutup</button></div>');
    K.$('#mp-edit', s).onclick = function () { K.formProject(p); };
    K.$('#mp-lap', s).onclick = function () { K.ui.laporanProject = p.project_id; };
    K.duaKetuk(K.$('#mp-hapus', s), 'Ketuk lagi untuk menghapus', function (btn) {
      K.denganTombol(btn, K.tulis('project.delete', { project_id: p.project_id })).then(function () {
        K.tutupSheet(); K.toast('Project dihapus.'); K.go('project');
      }).catch(function (x) { K.toast(x.message, true); });
    });
  }

  /* ---------- Pohon poin ---------- */
  function urutkan(a, b) {
    if (a.prioritas !== b.prioritas) return a.prioritas ? -1 : 1;
    return a.urutan - b.urutan;
  }

  function renderPohon(d) {
    var me = K.state.user.user_id;
    var filter = K.ui.filterPohon || 'semua';
    var anak = {};
    d.items.forEach(function (i) { var k = i.parent_id || 'root'; (anak[k] = anak[k] || []).push(i); });
    Object.keys(anak).forEach(function (k) { anak[k].sort(urutkan); });

    // filter: tampilkan poin yang cocok beserta induknya
    var cocok = null;
    if (filter !== 'semua') {
      cocok = {};
      var map = {}; d.items.forEach(function (i) { map[i.item_id] = i; });
      d.items.forEach(function (i) {
        var ok = filter === 'saya' ? i.pic.indexOf(me) !== -1 :
          filter === 'telat' ? i.terlambat :
            filter === 'tindakan' ? (i.status === 'Diajukan' || i.status === 'Menunggu verifikasi') : true;
        if (!ok) return;
        var x = i;
        while (x) { cocok[x.item_id] = 1; x = map[x.parent_id]; }
      });
    }

    function node(i, lv) {
      var kids = (anak[i.item_id] || []).filter(function (k) { return !cocok || cocok[k.item_id]; });
      var tutup = K.ui.tutup[i.item_id];
      var cls = 'node lv' + lv + (i.prioritas ? ' prio' : '') + (i.status === 'Diajukan' ? ' usulan' : '') + (i.status === 'Ditolak' ? ' ditolak' : '');
      var chip = ['Diajukan', 'Ditolak', 'Menunggu verifikasi', 'Revisi', 'DONE'].indexOf(i.status) !== -1 ? K.chipStatus(i.status) : '';
      return '<div class="' + cls + '" style="--lv:' + (lv - 1) + '">' +
        (kids.length ? '<button class="tog' + (tutup ? '' : ' buka') + '" data-tog="' + esc(i.item_id) + '" aria-label="Buka/tutup">' + K.ik('chev') + '</button>'
          : '<span class="tog kosong"></span>') +
        '<a class="node-main" href="#i-' + esc(i.item_id) + '">' + K.ikonStatus(i) +
        '<div class="node-body"><div class="node-title">' + (i.prioritas ? K.ik('flag', 'flag') + ' ' : '') + esc(i.judul) + '</div>' +
        '<div class="node-meta">' + (i.status !== 'Diajukan' && i.status !== 'Ditolak' ? K.bar(i.progress, { done: true, tipis: true, telat: i.terlambat }) + '<b class="tabular">' + i.progress + '%</b>' : '') +
        K.avs(i.pic, d.users) + K.deadline(i) + chip + '</div></div></a></div>' +
        (kids.length && !tutup ? '<div class="kids">' + kids.map(function (k) { return node(k, lv + 1); }).join('') + '</div>' : '');
    }

    var akar = (anak.root || []).filter(function (k) { return !cocok || cocok[k.item_id]; });
    var hitung = {
      saya: d.items.filter(function (i) { return i.pic.indexOf(me) !== -1 && i.status !== 'DONE'; }).length,
      telat: d.items.filter(function (i) { return i.terlambat; }).length,
      tindakan: d.items.filter(function (i) { return i.status === 'Diajukan' || i.status === 'Menunggu verifikasi'; }).length
    };
    var html = '<div class="filters">' + [['semua', 'Semua'], ['saya', 'Tugas saya'], ['telat', 'Terlambat'], ['tindakan', 'Perlu tindakan']].map(function (x) {
      return '<button class="filter' + (filter === x[0] ? ' aktif' : '') + '" data-fp="' + x[0] + '">' + x[1] + (hitung[x[0]] ? ' (' + hitung[x[0]] + ')' : '') + '</button>';
    }).join('') + '</div>' +
      '<div class="card glass" style="padding:6px 12px 6px 6px"><div class="tree">' +
      (akar.length ? akar.map(function (i) { return node(i, 1); }).join('') :
        '<div class="kosong">' + (filter === 'semua' ? 'Belum ada poin.' + (K.isManager() ? ' Ketuk "Tambah poin utama" di bawah.' : '') : 'Tidak ada poin yang cocok dengan filter ini.') + '</div>') +
      '</div></div>' +
      (K.isManager() ? '<button class="btn primer blok" id="btn-poin-utama">' + K.ik('plus') + 'Tambah poin utama</button>' : '') +
      '<p class="tiny muted" style="text-align:center;margin:0">Poin <span class="prio-teks" style="font-weight:700">oranye</span> = prioritas · tanggal <span class="telat-teks" style="font-weight:700">merah !</span> = terlambat</p>';
    var el = K.$('#tab-isi');
    el.innerHTML = html;
    K.on('[data-tog]', 'click', function () {
      var k = this.getAttribute('data-tog');
      K.ui.tutup[k] = !K.ui.tutup[k];
      renderPohon(d);
    }, el);
    K.on('[data-fp]', 'click', function () { K.ui.filterPohon = this.getAttribute('data-fp'); renderPohon(d); }, el);
    var bu = K.$('#btn-poin-utama', el);
    if (bu) bu.onclick = function () { K.formPoin({ project_id: d.project.project_id, users: d.users }); };
  }

  /* ---------- Dokumen & File ---------- */
  K.renderDokumen = function (p) {
    var el = K.$('#tab-isi');
    el.innerHTML = '<div class="card glass"><div class="memuat"><span class="spinner"></span></div></div>';
    var rid = K.renderId;
    var key = 'dok:' + p.project_id;
    function gambar(d) {
      if (rid !== K.renderId) return;
      var f = K.ui.filterDok || 'semua', q = (K.ui.cariDok || '').toLowerCase();
      var files = d.files.filter(function (x) {
        var j = K.jenisFile(x.mime, x.nama);
        if (f === 'gambar' && j !== 'foto') return false;
        if (f === 'pdf' && j !== 'pdf') return false;
        if (f === 'lain' && (j === 'foto' || j === 'pdf')) return false;
        return !q || x.nama.toLowerCase().indexOf(q) !== -1;
      });
      el.innerHTML = '<div class="filters">' + [['semua', 'Semua'], ['gambar', 'Gambar'], ['pdf', 'PDF'], ['lain', 'Lainnya']].map(function (x) {
        return '<button class="filter' + (f === x[0] ? ' aktif' : '') + '" data-fd="' + x[0] + '">' + x[1] + '</button>';
      }).join('') + '</div>' +
        '<label class="input-ikon">' + K.ik('cari') + '<input class="input" id="cari-dok" placeholder="Cari judul file…" value="' + esc(K.ui.cariDok || '') + '" style="min-height:50px"></label>' +
        (files.length ? '<div class="dok-grid">' + files.map(function (x) {
          var j = K.jenisFile(x.mime, x.nama);
          return '<button class="dok" data-fid="' + esc(x.id) + '"><span class="ik ' + j + '">' + K.ik(K.ikonJenis[j]) + '</span>' +
            '<span class="nm">' + esc(x.nama) + '</span><span class="tiny muted">' + K.ukuran(x.ukuran) + ' · ' + K.tglPendek(x.tanggal) + '</span></button>';
        }).join('') + '</div>' : '<div class="card glass kosong">' + (d.files.length ? 'Tidak ada file yang cocok.' : 'Belum ada dokumen di project ini.') + '</div>') +
        '<button class="btn primer blok" id="btn-unggah-dok">' + K.ik('unggah') + 'Unggah dokumen</button>' +
        '<p class="tiny muted" style="text-align:center;margin:0">Tersimpan di folder Google Drive project ini (maks. 10 MB per file).</p>';
      K.on('[data-fd]', 'click', function () { K.ui.filterDok = this.getAttribute('data-fd'); gambar(d); }, el);
      var c = K.$('#cari-dok', el);
      c.addEventListener('input', function () {
        K.ui.cariDok = c.value; var pos = c.selectionStart; gambar(d);
        var c2 = K.$('#cari-dok'); c2.focus(); c2.setSelectionRange(pos, pos);
      });
      K.on('[data-fid]', 'click', function () {
        var fid = this.getAttribute('data-fid');
        var info = d.files.filter(function (x) { return x.id === fid; })[0];
        K.sheet('<div class="memuat"><span class="spinner"></span></div>');
        K.api('dokumen.ambil', { project_id: p.project_id, file_id: fid }).then(function (r) {
          var s = K.lihatFile(r, info.nama, K.isManager() ? '<button class="btn bahaya blok" id="btn-hapus-dok">' + K.ik('hapus') + 'Hapus file</button>' : '');
          var hb = K.$('#btn-hapus-dok', s);
          if (hb) K.duaKetuk(hb, 'Ketuk lagi untuk menghapus', function (btn) {
            K.denganTombol(btn, K.tulis('dokumen.hapus', { project_id: p.project_id, file_id: fid })).then(function () {
              K.tutupSheet(); K.toast('File dihapus.'); K.renderDokumen(p);
            }).catch(function (x) { K.toast(x.message, true); });
          });
        }).catch(function (x) { K.tutupSheet(); K.toast(x.message, true); });
      }, el);
      K.$('#btn-unggah-dok', el).onclick = function () {
        var btn = this;
        K.pilihFile('*/*').then(function (file) {
          if (!file) return;
          if (file.size > 10 * 1048576) return K.toast('Ukuran file maksimal 10 MB.', true);
          var baca = K.jenisFile(file.type, file.name) === 'foto' && file.type !== 'image/svg+xml' && file.type !== 'image/gif' ? K.kompresFoto(file) : K.bacaFile(file);
          var nama = K.jenisFile(file.type, file.name) === 'foto' && file.type !== 'image/svg+xml' && file.type !== 'image/gif' ? file.name.replace(/\.[^.]+$/, '') + '.jpg' : file.name;
          var mime = nama === file.name ? (file.type || 'application/octet-stream') : 'image/jpeg';
          K.denganTombol(btn, baca.then(function (b64) {
            return K.tulis('dokumen.upload', { project_id: p.project_id, nama: nama, mime: mime, data: b64 });
          })).then(function () { K.toast('Dokumen diunggah.'); K.renderDokumen(p); })
            .catch(function (x) { K.toast(x.message, true); });
        });
      };
    }
    if (K.cache[key]) gambar(K.cache[key].data);
    K.api('dokumen.list', { project_id: p.project_id }).then(function (d) {
      K.cache[key] = { data: d, s: '' };
      gambar(d);
    }).catch(function (x) { if (rid === K.renderId) el.innerHTML = '<div class="card glass"><div class="error-box">' + esc(x.message) + '</div></div>'; });
  };

  /* ================= Form project ================= */
  K.formProject = function (p) {
    var s = K.sheet('<h3>' + (p ? 'Ubah project' : 'Project baru') + '</h3><form id="f-proj" class="form" novalidate>' +
      '<div id="fp-err" class="error-box" hidden></div>' +
      '<div class="field"><label for="fp-nama">Nama project</label><input class="input" id="fp-nama" name="nama" value="' + esc(p ? p.nama : '') + '"></div>' +
      '<div class="field"><label for="fp-desk">Deskripsi</label><textarea class="input" id="fp-desk" name="deskripsi">' + esc(p ? p.deskripsi : '') + '</textarea></div>' +
      '<div class="field"><label for="fp-dl">Deadline project</label><input class="input" type="date" id="fp-dl" name="deadline" value="' + esc(p ? p.deadline : '') + '"></div>' +
      '<button class="btn primer blok" type="submit">' + (p ? 'Simpan perubahan' : 'Buat project') + '</button>' +
      '<button class="btn blok" type="button" data-tutup>Batal</button></form>');
    var f = K.$('#f-proj', s);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      K.denganTombol(f.querySelector('[type=submit]'), K.tulis('project.save', {
        project_id: p ? p.project_id : '', nama: f.nama.value, deskripsi: f.deskripsi.value, deadline: f.deadline.value
      })).then(function (r) {
        K.tutupSheet(); K.toast(p ? 'Project disimpan.' : 'Project dibuat.');
        if (p) K.render(); else K.go('p-' + r.project_id);
      }).catch(function (x) { var er = K.$('#fp-err', s); er.textContent = x.message; er.hidden = false; });
    });
  };

  /* ================= Form poin (baru / ubah) =================
     opsi: { project_id, parent (item) , item (untuk ubah), users } */
  K.formPoin = function (o) {
    var it = o.item, manager = K.isManager();
    var level = it ? it.level : (o.parent ? o.parent.level + 1 : 1);
    var label = level === 1 ? 'poin utama' : level === 2 ? 'sub poin' : 'sub-sub poin';
    var judul = it ? 'Ubah ' + label : (manager ? 'Tambah ' + label : 'Usulkan ' + label);
    var me = K.state.user.user_id;
    var picDipilih = it ? it.pic : (manager ? (o.parent ? o.parent.pic : []) : [me]);
    var users = (o.users || []).filter(function (u) { return u.aktif; });
    var s = K.sheet('<h3>' + judul + '</h3>' +
      (o.parent ? '<p class="small muted" style="margin:-8px 0 14px">di bawah: <b>' + esc(o.parent.judul) + '</b></p>' : '') +
      (!manager && !it ? '<div class="info-box" style="margin-bottom:14px">Usulan Anda akan berstatus <b>Diajukan</b> sampai disetujui Manager.</div>' : '') +
      '<form id="f-poin" class="form" novalidate><div id="fpo-err" class="error-box" hidden></div>' +
      '<div class="field"><label for="fpo-judul">Judul</label><input class="input" id="fpo-judul" name="judul" value="' + esc(it ? it.judul : '') + '"></div>' +
      '<div class="field"><label for="fpo-desk">Deskripsi (opsional)</label><textarea class="input" id="fpo-desk" name="deskripsi">' + esc(it ? it.deskripsi : '') + '</textarea></div>' +
      '<div class="field"><label for="fpo-dl">Deadline</label><input class="input" type="date" id="fpo-dl" name="deadline" value="' + esc(it ? it.deadline : (o.parent ? o.parent.deadline : '')) + '"></div>' +
      '<div class="field"><span class="label">PIC (bisa lebih dari satu)</span><div class="pilih-pic">' + users.map(function (u) {
        return '<label><input type="checkbox" name="pic" value="' + esc(u.user_id) + '"' + (picDipilih.indexOf(u.user_id) !== -1 ? ' checked' : '') + '>' +
          K.av(u, 'kecil') + esc(u.nama.split(' ')[0]) + '</label>';
      }).join('') + '</div></div>' +
      (manager ? '<label class="saklar"><span><b class="prio-teks">' + K.ik('flag', 'flag') + ' Prioritas</b><br><span class="tiny muted">Tampil paling atas & berwarna oranye</span></span>' +
        '<input type="checkbox" name="prioritas"' + (it && it.prioritas ? ' checked' : '') + '></label>' : '') +
      '<button class="btn primer blok" type="submit">' + (it ? 'Simpan perubahan' : (manager ? 'Simpan poin' : 'Kirim usulan')) + '</button>' +
      '<button class="btn blok" type="button" data-tutup>Batal</button></form>');
    var f = K.$('#f-poin', s);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var pic = K.$$('input[name=pic]:checked', f).map(function (x) { return x.value; });
      var data = {
        item_id: it ? it.item_id : '', project_id: o.project_id, parent_id: o.parent ? o.parent.item_id : '',
        judul: f.judul.value, deskripsi: f.deskripsi.value, deadline: f.deadline.value, pic: pic,
        prioritas: f.prioritas ? f.prioritas.checked : false
      };
      K.denganTombol(f.querySelector('[type=submit]'), K.tulis('item.save', data)).then(function (r) {
        K.tutupSheet();
        K.toast(it ? 'Poin disimpan.' : (manager ? 'Poin ditambahkan.' : 'Usulan terkirim ke Manager.'));
        K.render();
      }).catch(function (x) { var er = K.$('#fpo-err', s); er.textContent = x.message; er.hidden = false; s.scrollTop = 0; });
    });
  };
})(window.K);
