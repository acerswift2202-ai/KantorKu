/* KANTORKU — v-poin.js: Detail poin (progres, bukti, verifikasi, usulan, sub poin, komentar, riwayat) */
(function (K) {
  'use strict';
  var esc = K.esc;
  var MAKS_REKAM = 5 * 60; // detik

  K.views.i = { fn: function (id) {
    K.shell({ judul: 'Detail poin', nav: 'project', kembali: 'project' });
    K.muat('i:' + id, 'item.get', { item_id: id }, function (d) { gambar(d); });
  } };

  function gambar(d) {
    var it = d.item, iz = d.izin, um = K.userMap(d.users), me = K.state.user.user_id;
    var level = ['', 'Poin utama', 'Sub poin', 'Sub-sub poin'][it.level];
    var kb = K.$('#btn-kembali');
    if (kb) kb.onclick = function () { K.kembali(it.parent_id ? 'i-' + it.parent_id : 'p-' + it.project_id); };
    if (iz.ubah || iz.hapus) {
      var tb = K.$('.topbar');
      if (!K.$('#btn-imenu')) {
        var b = document.createElement('button');
        b.className = 'icon-btn'; b.id = 'btn-imenu'; b.setAttribute('aria-label', 'Opsi poin'); b.innerHTML = K.ik('titik3');
        tb.insertBefore(b, K.$('[data-tema]', tb));
      }
      K.$('#btn-imenu').onclick = function () { menuPoin(d); };
    }

    var html = '';
    /* ---- Kepala ---- */
    html += '<div class="card glass">' +
      '<div class="crumb"><a href="#p-' + esc(d.project.project_id) + '"><span class="dotw" style="display:inline-block;width:8px;height:8px;margin-right:4px;background:' + K.warnaProject(d.project.warna) + '"></span>' + esc(d.project.nama) + '</a>' +
      d.jalur.map(function (j) { return ' › <a href="#i-' + esc(j.item_id) + '">' + esc(j.judul) + '</a>'; }).join('') + '</div>' +
      '<div class="hero-title' + (it.prioritas ? ' prio' : '') + '">' + (it.prioritas ? K.ik('flag', 'flag') + ' ' : '') + esc(it.judul) + '</div>' +
      '<div class="row wrap" style="gap:6px">' + K.chipStatus(it.status) + '<span class="chip">' + level + '</span>' +
      (it.prioritas ? '<span class="chip oranye">' + K.ik('flag') + 'Prioritas</span>' : '') +
      (it.terlambat ? '<span class="chip merah"><span class="seru" style="width:14px;height:14px;font-size:10px">!</span>Terlambat</span>' : '') + '</div>' +
      (it.deskripsi ? '<p style="white-space:pre-wrap;margin:12px 0 0">' + esc(it.deskripsi) + '</p>' : '') +
      '<dl class="meta-grid"><dt>PIC</dt><dd class="row wrap" style="gap:6px">' + (it.pic.length ? it.pic.map(function (u) {
        return '<span class="row" style="gap:6px">' + K.av(um[u], 'kecil') + '<span class="small">' + esc(um[u] ? um[u].nama : '?') + '</span></span>';
      }).join('') : '<span class="muted">—</span>') + '</dd>' +
      '<dt>Deadline</dt><dd class="' + (it.terlambat ? 'telat-teks' : '') + '" style="font-weight:700">' + (it.terlambat ? '<span class="seru">!</span> ' : '') +
      K.tgl(it.deadline) + ' <span class="muted small" style="font-weight:500">· ' + (it.status === 'DONE' ? 'selesai' : K.relatif(it.deadline)) + '</span></dd>' +
      '<dt>Dibuat oleh</dt><dd class="small">' + esc(um[it.dibuat_oleh] ? um[it.dibuat_oleh].nama : '—') + '</dd></dl></div>';

    /* ---- Banner ---- */
    if (d.tolakTerakhir) {
      html += '<div class="warn-box"><b>Perlu revisi.</b> ' + esc(um[d.tolakTerakhir.manager_id] ? um[d.tolakTerakhir.manager_id].nama : 'Manager') +
        ': “' + esc(d.tolakTerakhir.alasan) + '”<div class="tiny muted" style="margin-top:4px">' + K.waktu(d.tolakTerakhir.timestamp) + '</div></div>';
    }
    if (it.status === 'Diajukan') {
      html += '<div class="info-box">Ini adalah <b>usulan</b> dan belum aktif sampai disetujui Manager.</div>';
    }

    /* ---- Usulan (Manager) ---- */
    if (iz.usulan) {
      html += '<div class="card glass stack"><h2>Persetujuan usulan</h2>' +
        '<div class="small muted">Diusulkan oleh ' + esc(um[it.dibuat_oleh] ? um[it.dibuat_oleh].nama : '?') + '.</div>' +
        '<div class="grid2"><button class="btn bahaya" id="u-tolak">' + K.ik('x') + 'Tolak</button><button class="btn sukses" id="u-ok">' + K.ik('cek') + 'Setujui</button></div></div>';
    }

    /* ---- Verifikasi (Manager) ---- */
    if (iz.verifikasi) {
      html += it.punyaAnak
        ? '<div class="card glass stack"><h2>Tandai poin DONE</h2>' +
          '<div class="small muted">Semua sub poin sudah DONE dan poin ini sudah 100%. Bila menurut Anda pekerjaan poin ini sudah tuntas, tandai DONE. Bila masih ada yang kurang, tambahkan sub poin baru.</div>' +
          '<button class="btn sukses blok" id="v-ok">' + K.ik('cek') + 'Tandai DONE</button></div>'
        : '<div class="card glass stack"><h2>Verifikasi penyelesaian</h2>' +
          '<div class="small muted">PIC sudah mengirim 100% dengan ' + d.bukti.length + ' bukti. Periksa bukti di bawah, lalu putuskan.</div>' +
          '<div class="grid2"><button class="btn bahaya" id="v-tolak">' + K.ik('x') + 'Tolak</button><button class="btn sukses" id="v-ok">' + K.ik('cek') + 'Approve DONE</button></div></div>';
    }

    /* ---- Progres ---- */
    var telat = it.terlambat || it.status === 'Revisi';
    html += '<div class="card glass"><div class="card-head"><h2>Progres</h2>' +
      (it.punyaAnak ? '<span class="chip">Otomatis</span>' : '') + '</div>' +
      '<div class="prog-hero">' + K.ring(it.progress, 84, { done: it.status === 'DONE', telat: telat }) +
      '<div class="stack" style="flex:1;min-width:0;gap:4px">' +
      (it.punyaAnak ? '<div class="small muted">Rata-rata progres ' + d.anak.filter(function (a) { return a.status !== 'Diajukan' && a.status !== 'Ditolak'; }).length + ' sub poin. ' + (it.status === 'DONE' ? 'Sudah ditandai DONE oleh Manager.' : it.status === 'Menunggu verifikasi' ? 'Semua sub poin DONE · menunggu Manager menandai DONE.' : 'Bila semua sub poin DONE, poin ini menjadi 100% lalu Manager menandainya DONE.') + '</div>'
        : it.status === 'Menunggu verifikasi' ? '<div class="small muted">Menunggu verifikasi Manager.</div>'
          : it.status === 'DONE' ? '<div class="small" style="color:var(--success);font-weight:700">Selesai & terverifikasi.</div>'
            : iz.progres ? '<div class="small muted">Geser untuk mengisi progres. Saat selesai, kirim 100% dengan bukti.</div>'
              : '<div class="small muted">Hanya PIC yang bisa mengisi progres.</div>') + '</div></div>';
    if (iz.progres) {
      html += '<div class="stack" style="margin-top:14px">' +
        '<div class="row"><input type="range" class="range" id="pr-range" min="0" max="99" step="1" value="' + Math.min(it.progress, 99) + '" aria-label="Progres">' +
        '<b class="tabular" id="pr-nilai" style="min-width:44px;text-align:right">' + Math.min(it.progress, 99) + '%</b></div>' +
        '<div class="row" style="gap:6px">' + [25, 50, 75, 90].map(function (v) { return '<button class="filter" data-pv="' + v + '" style="flex:1">' + v + '%</button>'; }).join('') + '</div>' +
        '<input class="input" id="pr-catatan" placeholder="Catatan singkat (opsional)" maxlength="200">' +
        '<button class="btn blok" id="pr-simpan">Simpan progres</button>' +
        '<button class="btn primer blok" id="pr-selesai">' + K.ik('cek') + 'Selesai 100% · kirim verifikasi</button></div>';
    }
    html += '</div>';

    /* ---- Sub poin ---- */
    if (it.level < 3 && (d.anak.length || iz.tambahSub)) {
      var anak = d.anak.slice().sort(function (a, b) { return a.prioritas !== b.prioritas ? (a.prioritas ? -1 : 1) : a.urutan - b.urutan; });
      html += '<div class="card glass"><div class="card-head"><h2>' + (it.level === 1 ? 'Sub poin' : 'Sub-sub poin') + '</h2><span class="chip">' + anak.length + '</span></div>' +
        (anak.length ? '<div class="list">' + anak.map(function (a) {
          return K.baris(a, d.users, { sub: K.avs(a.pic, d.users) + (a.status === 'Diajukan' ? ' <span class="chip garis">Usulan</span>' : '') });
        }).join('') + '</div>' : '<div class="kosong">Belum ada.</div>') +
        (iz.tambahSub ? '<button class="btn lembut blok" id="btn-sub" style="margin-top:8px">' + K.ik('plus') +
          (K.isManager() ? 'Tambah ' : 'Usulkan ') + (it.level === 1 ? 'sub poin' : 'sub-sub poin') + '</button>' : '') + '</div>';
    }

    /* ---- Bukti ---- */
    html += '<div class="card glass"><div class="card-head"><h2>Bukti</h2><span class="chip">' + d.bukti.length + '</span></div>' +
      (d.bukti.length ? '<div class="stack">' + d.bukti.map(function (b) {
        var nama = b.tipe === 'teks' ? b.teks : (b.tipe === 'foto' ? 'Foto' : b.tipe === 'pdf' ? 'Dokumen PDF' : 'Rekaman suara');
        return '<button class="bukti" data-ev="' + esc(b.evidence_id) + '"><span class="ik ' + b.tipe + '">' + K.ik(K.ikonJenis[b.tipe === 'teks' ? 'teks' : b.tipe]) + '</span>' +
          '<span style="flex:1;min-width:0"><span style="display:block;font-weight:600;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(nama) + '</span>' +
          '<span class="tiny muted">' + esc(um[b.user_id] ? um[b.user_id].inisial : '?') + ' · ' + K.waktu(b.timestamp) + '</span></span>' + K.ik('chev').replace('<svg', '<svg width="16" height="16" style="color:var(--faint)"') + '</button>';
      }).join('') + '</div>' : '<div class="kosong">' + (it.punyaAnak ? 'Bukti opsional untuk poin induk.' : 'Belum ada bukti. Minimal 1 bukti wajib saat mengirim 100%.') + '</div>') +
      (iz.bukti ? '<div class="aksi-bukti" style="margin-top:12px">' +
        '<button data-tb="foto">' + K.ik('kamera') + 'Foto</button><button data-tb="pdf">' + K.ik('pdf') + 'PDF</button>' +
        '<button data-tb="teks">' + K.ik('teks') + 'Teks</button><button data-tb="audio">' + K.ik('mic') + 'Suara</button></div>' : '') + '</div>';

    /* ---- Komentar & riwayat ---- */
    var tab = K.ui.tabPoin || 'komentar';
    html += '<div class="seg"><button data-tp="komentar" class="' + (tab === 'komentar' ? 'aktif' : '') + '">Komentar (' + d.komentar.length + ')</button>' +
      '<button data-tp="riwayat" class="' + (tab === 'riwayat' ? 'aktif' : '') + '">Riwayat</button></div>' +
      '<div class="card glass" id="tp-isi"></div>';

    K.main(html);
    isiTab(d);
    pasang(d);
  }

  function isiTab(d) {
    var el = K.$('#tp-isi'), um = K.userMap(d.users), me = K.state.user.user_id;
    if ((K.ui.tabPoin || 'komentar') === 'komentar') {
      el.innerHTML = '<div class="stack">' + (d.komentar.length ? d.komentar.map(function (c) {
        var u = um[c.user_id];
        return '<div class="komentar' + (c.user_id === me ? ' saya' : '') + '">' + K.av(u, 'kecil') + '<div class="gel"><div class="isi-k">' + esc(c.isi) + '</div>' +
          '<div class="kaki">' + esc(u ? u.nama : '?') + ' · ' + K.waktu(c.timestamp) + '</div></div></div>';
      }).join('') : '<div class="kosong">Belum ada komentar.</div>') +
        '<form class="kirim-k" id="f-kom"><textarea class="input" name="isi" placeholder="Tulis komentar…" rows="1" aria-label="Komentar"></textarea>' +
        '<button class="btn primer" type="submit" aria-label="Kirim" style="padding:0 14px">' + K.ik('kirim') + '</button></form></div>';
      var f = K.$('#f-kom');
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var isi = f.isi.value.trim();
        if (!isi) return;
        K.denganTombol(f.querySelector('button'), K.tulis('komentar.tambah', { item_id: d.item.item_id, isi: isi }))
          .then(function () { K.render(); }).catch(function (x) { K.toast(x.message, true); });
      });
    } else {
      el.innerHTML = d.riwayat.length ? '<div class="timeline">' + d.riwayat.map(function (r) {
        var u = um[r.user_id];
        return '<div class="tl">' + (u ? K.av(u, 'kecil') : '<span class="av kecil" style="background:var(--faint)">⚙</span>') +
          '<div><div class="isi-tl"><b>' + esc(u ? u.nama : 'Sistem') + '</b> ' + teksRiwayat(r, um) + '</div><div class="kaki">' + K.waktu(r.timestamp) + '</div></div></div>';
      }).join('') + '</div>' : '<div class="kosong">Belum ada riwayat.</div>';
    }
  }

  function teksRiwayat(r, um) {
    var d = r.detail || {};
    var nama = function (ids) { return (ids || []).map(function (i) { return um[i] ? um[i].inisial : '?'; }).join(', ') || '—'; };
    switch (r.aksi) {
      case 'buat_poin': return 'membuat poin ini';
      case 'usul_poin': return 'mengusulkan poin ini';
      case 'setujui_usulan': return 'menyetujui usulan';
      case 'tolak_usulan': return 'menolak usulan: “' + esc(d.alasan || '') + '”';
      case 'progres': return 'mengubah progres <b>' + d.dari + '% → ' + d.ke + '%</b>' + (d.catatan ? ' · “' + esc(d.catatan) + '”' : '');
      case 'kirim_verifikasi': return 'mengirim <b>100%</b> untuk verifikasi' + (d.catatan ? ' · “' + esc(d.catatan) + '”' : '');
      case 'verifikasi_done': return 'memverifikasi <b style="color:var(--success)">DONE</b>';
      case 'buka_induk': return 'membuka kembali poin ini karena ada sub poin baru';
      case 'verifikasi_tolak': return 'menolak verifikasi: “' + esc(d.alasan || '') + '”';
      case 'tambah_bukti': return 'menambah bukti (' + esc({ foto: 'foto', pdf: 'PDF', teks: 'teks', audio: 'rekaman suara' }[d.tipe] || d.tipe) + ')';
      case 'hapus_poin': return 'menghapus poin';
      case 'ubah_poin':
        var x = [];
        if (d.judul) x.push('judul → “' + esc(d.judul[1]) + '”');
        if (d.deadline) x.push('deadline ' + K.tglPendek(d.deadline[0]) + ' → ' + K.tglPendek(d.deadline[1]));
        if (d.pic) x.push('PIC ' + nama(d.pic[0]) + ' → ' + nama(d.pic[1]));
        if (d.prioritas !== undefined) x.push(d.prioritas ? 'menandai prioritas' : 'menghapus tanda prioritas');
        if (d.deskripsi) x.push('deskripsi');
        return 'mengubah ' + (x.join(', ') || 'poin');
      default: return esc(r.aksi);
    }
  }

  function pasang(d) {
    var it = d.item;
    K.on('[data-tp]', 'click', function () {
      K.ui.tabPoin = this.getAttribute('data-tp');
      K.$$('[data-tp]').forEach(function (b) { b.classList.toggle('aktif', b.getAttribute('data-tp') === K.ui.tabPoin); });
      isiTab(d);
    });
    var sub = K.$('#btn-sub');
    if (sub) sub.onclick = function () { K.formPoin({ project_id: it.project_id, parent: it, users: d.users }); };

    // progres
    var rg = K.$('#pr-range');
    if (rg) {
      var nilai = K.$('#pr-nilai');
      rg.addEventListener('input', function () { nilai.textContent = rg.value + '%'; });
      K.on('[data-pv]', 'click', function () { rg.value = this.getAttribute('data-pv'); nilai.textContent = rg.value + '%'; });
      K.$('#pr-simpan').onclick = function () {
        K.denganTombol(this, K.tulis('item.progress', { item_id: it.item_id, progress: Number(rg.value), catatan: K.$('#pr-catatan').value }))
          .then(function () { K.toast('Progres disimpan: ' + rg.value + '%'); K.render(); })
          .catch(function (x) { K.toast(x.message, true); });
      };
      K.$('#pr-selesai').onclick = function () { kirimSelesai(d); };
    }

    // bukti
    K.on('[data-ev]', 'click', function () {
      var id = this.getAttribute('data-ev');
      var b = d.bukti.filter(function (x) { return x.evidence_id === id; })[0];
      if (b.tipe === 'teks') { K.lihatFile({ teks: b.teks }, 'Catatan bukti'); return; }
      K.sheet('<div class="memuat"><span class="spinner"></span></div>');
      K.api('bukti.ambil', { evidence_id: id }).then(function (f) {
        K.lihatFile(f, { foto: 'Foto bukti', pdf: 'PDF bukti', audio: 'Rekaman suara' }[b.tipe]);
      }).catch(function (x) { K.tutupSheet(); K.toast(x.message, true); });
    });
    K.on('[data-tb]', 'click', function () { tambahBukti(it, this.getAttribute('data-tb')); });

    // usulan & verifikasi
    var uo = K.$('#u-ok'), ut = K.$('#u-tolak'), vo = K.$('#v-ok'), vt = K.$('#v-tolak');
    if (uo) uo.onclick = function () {
      K.denganTombol(uo, K.tulis('item.usulan', { item_id: it.item_id, hasil: 'approve' }))
        .then(function () { K.toast('Usulan disetujui.'); K.render(); }).catch(function (x) { K.toast(x.message, true); });
    };
    if (ut) ut.onclick = function () { formAlasan('Tolak usulan', 'item.usulan', it, 'Usulan ditolak.'); };
    if (vo) vo.onclick = function () {
      K.denganTombol(vo, K.tulis('item.verifikasi', { item_id: it.item_id, hasil: 'approve' }))
        .then(function () { K.toast('Poin diverifikasi DONE.'); K.render(); }).catch(function (x) { K.toast(x.message, true); });
    };
    if (vt) vt.onclick = function () { formAlasan('Tolak verifikasi', 'item.verifikasi', it, 'Dikembalikan ke PIC untuk revisi.'); };
  }

  function formAlasan(judul, aksi, it, pesanOk) {
    var s = K.sheet('<h3>' + judul + '</h3><form id="f-alasan" class="form" novalidate>' +
      '<div class="field"><label for="al-isi">Alasan (wajib)</label><textarea class="input" id="al-isi" name="alasan" placeholder="Jelaskan apa yang perlu diperbaiki…"></textarea></div>' +
      '<button class="btn bahaya-penuh blok" type="submit">Tolak</button><button class="btn blok" type="button" data-tutup>Batal</button></form>');
    var f = K.$('#f-alasan', s);
    f.alasan.focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.alasan.value.trim()) return K.toast('Alasan wajib diisi.', true);
      K.denganTombol(f.querySelector('[type=submit]'), K.tulis(aksi, { item_id: it.item_id, hasil: 'tolak', alasan: f.alasan.value }))
        .then(function () { K.tutupSheet(); K.toast(pesanOk); K.render(); }).catch(function (x) { K.toast(x.message, true); });
    });
  }

  function kirimSelesai(d) {
    var it = d.item;
    var s = K.sheet('<h3>Kirim 100% untuk verifikasi</h3>' +
      (d.bukti.length ? '<div class="info-box" style="margin-bottom:14px">' + d.bukti.length + ' bukti akan dikirim bersama permintaan verifikasi ke Manager.</div>'
        : '<div class="warn-box" style="margin-bottom:14px"><b>Belum ada bukti.</b> Tambahkan minimal 1 bukti (foto, PDF, teks, atau suara) terlebih dahulu.</div>') +
      '<form id="f-sel" class="form" novalidate><div class="field"><label for="sel-cat">Catatan untuk Manager (opsional)</label><textarea class="input" id="sel-cat" name="catatan"></textarea></div>' +
      (d.bukti.length ? '<button class="btn primer blok" type="submit">' + K.ik('kirim') + 'Kirim verifikasi</button>' : '<button class="btn primer blok" type="button" id="sel-bukti">' + K.ik('plus') + 'Tambah bukti</button>') +
      '<button class="btn blok" type="button" data-tutup>Batal</button></form>');
    var f = K.$('#f-sel', s);
    var sb = K.$('#sel-bukti', s);
    if (sb) sb.onclick = function () { K.tutupSheet(); var c = K.$('.aksi-bukti'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      K.denganTombol(f.querySelector('[type=submit]'), K.tulis('item.ajukanSelesai', { item_id: it.item_id, catatan: f.catatan.value }))
        .then(function () { K.tutupSheet(); K.toast('Terkirim. Menunggu verifikasi Manager.'); K.render(); })
        .catch(function (x) { K.toast(x.message, true); });
    });
  }

  /* ---------- Tambah bukti ---------- */
  function unggah(it, data) {
    return K.tulis('bukti.tambah', Object.assign({ item_id: it.item_id }, data)).then(function () {
      K.tutupSheet(); K.toast('Bukti ditambahkan.'); K.render();
    });
  }

  function tambahBukti(it, tipe) {
    if (tipe === 'teks') {
      var s = K.sheet('<h3>Bukti berupa catatan</h3><form id="f-bt" class="form" novalidate>' +
        '<div class="field"><label for="bt-isi">Catatan</label><textarea class="input" id="bt-isi" name="teks" placeholder="Contoh: Sudah dikirim ke klien via email tgl 28/11, nomor surat 123/ABC."></textarea></div>' +
        '<button class="btn primer blok" type="submit">Simpan bukti</button><button class="btn blok" type="button" data-tutup>Batal</button></form>');
      var f = K.$('#f-bt', s);
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        K.denganTombol(f.querySelector('[type=submit]'), unggah(it, { tipe: 'teks', teks: f.teks.value })).catch(function (x) { K.toast(x.message, true); });
      });
      return;
    }
    if (tipe === 'audio') { return rekamSuara(it); }
    var accept = tipe === 'foto' ? 'image/*' : 'application/pdf';
    K.pilihFile(accept).then(function (file) {
      if (!file) return;
      if (tipe === 'pdf' && file.size > 10 * 1048576) return K.toast('Ukuran PDF maksimal 10 MB.', true);
      K.sheet('<h3>Mengunggah bukti…</h3><div class="memuat"><span class="spinner"></span></div><p class="small muted" style="text-align:center">' +
        (tipe === 'foto' ? 'Foto dikompres otomatis supaya cepat.' : esc(file.name)) + '</p>');
      var baca = tipe === 'foto' ? K.kompresFoto(file) : K.bacaFile(file);
      baca.then(function (b64) {
        return unggah(it, { tipe: tipe, nama: tipe === 'foto' ? 'foto.jpg' : file.name, mime: tipe === 'foto' ? 'image/jpeg' : 'application/pdf', data: b64 });
      }).catch(function (x) { K.tutupSheet(); K.toast(x.message, true); });
    });
  }

  /* ---------- Rekam voice note (maks. 5 menit) ---------- */
  function rekamSuara(it) {
    var s = K.sheet('<h3>Rekam voice note</h3><div class="rekam-waktu" id="rk-waktu">0:00</div>' +
      '<p class="small muted" style="text-align:center;margin-top:-4px">Maksimal 5 menit</p><div class="stack" id="rk-aksi">' +
      '<button class="btn primer blok besar" id="rk-mulai">' + K.ik('mic') + 'Mulai rekam</button>' +
      '<button class="btn blok" id="rk-file">' + K.ik('unggah') + 'Pilih file audio</button>' +
      '<button class="btn blok" data-tutup>Batal</button></div>');
    var rec = null, stream = null, potong = [], mulai = 0, timer = null, blob = null;
    var w = K.$('#rk-waktu', s);
    function fmt(d) { return Math.floor(d / 60) + ':' + ('0' + (d % 60)).slice(-2); }
    function bersih() {
      clearInterval(timer);
      if (rec && rec.state !== 'inactive') { try { rec.stop(); } catch (e) { /* abaikan */ } }
      if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    }
    s.onTutup = bersih;

    K.$('#rk-file', s).onclick = function () {
      K.pilihFile('audio/*').then(function (file) {
        if (!file) return;
        if (file.size > 10 * 1048576) return K.toast('Ukuran audio maksimal 10 MB.', true);
        K.bacaFile(file).then(function (b64) {
          return unggah(it, { tipe: 'audio', nama: file.name, mime: file.type || 'audio/mpeg', data: b64 });
        }).catch(function (x) { K.toast(x.message, true); });
      });
    };

    K.$('#rk-mulai', s).onclick = function () {
      if (!navigator.mediaDevices || !window.MediaRecorder) {
        return K.toast('Perekam suara tidak didukung di browser ini. Gunakan "Pilih file audio".', true);
      }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
        stream = st;
        var tipe = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].filter(function (t) {
          return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t);
        })[0];
        rec = new MediaRecorder(st, tipe ? { mimeType: tipe, audioBitsPerSecond: 32000 } : undefined);
        potong = [];
        rec.ondataavailable = function (e) { if (e.data.size) potong.push(e.data); };
        rec.onstop = function () {
          blob = new Blob(potong, { type: rec.mimeType || 'audio/webm' });
          stream.getTracks().forEach(function (t) { t.stop(); });
          var url = URL.createObjectURL(blob);
          K.$('#rk-aksi', s).innerHTML = '<audio controls style="width:100%" src="' + url + '"></audio>' +
            '<button class="btn primer blok" id="rk-kirim">' + K.ik('unggah') + 'Simpan sebagai bukti</button>' +
            '<button class="btn blok" id="rk-ulang">Rekam ulang</button><button class="btn blok" data-tutup>Batal</button>';
          K.on('[data-tutup]', 'click', K.tutupSheet, s);
          K.$('#rk-ulang', s).onclick = function () { URL.revokeObjectURL(url); K.tutupSheet(); rekamSuara(it); };
          K.$('#rk-kirim', s).onclick = function () {
            var btn = this;
            var ext = /mp4/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm';
            K.denganTombol(btn, K.bacaFile(blob).then(function (b64) {
              return unggah(it, { tipe: 'audio', nama: 'suara.' + ext, mime: blob.type.split(';')[0], data: b64 });
            })).catch(function (x) { K.toast(x.message, true); });
          };
        };
        rec.start(1000);
        mulai = Date.now();
        w.innerHTML = '<span class="rekam-dot"></span>0:00';
        K.$('#rk-aksi', s).innerHTML = '<button class="btn bahaya-penuh blok besar" id="rk-stop">' + K.ik('stop') + 'Berhenti</button>';
        K.$('#rk-stop', s).onclick = function () { clearInterval(timer); rec.stop(); w.textContent = fmt(Math.round((Date.now() - mulai) / 1000)); };
        timer = setInterval(function () {
          var dtk = Math.round((Date.now() - mulai) / 1000);
          w.innerHTML = '<span class="rekam-dot"></span>' + fmt(dtk);
          if (dtk >= MAKS_REKAM) { clearInterval(timer); rec.stop(); w.textContent = fmt(MAKS_REKAM); K.toast('Batas 5 menit tercapai.'); }
        }, 500);
      }).catch(function () {
        K.toast(K.DEMO ? 'Mikrofon tidak tersedia di demo. Gunakan "Pilih file audio".' : 'Izin mikrofon ditolak. Aktifkan izin mikrofon di pengaturan browser.', true);
      });
    };
  }

  /* ---------- Menu edit/hapus ---------- */
  function menuPoin(d) {
    var it = d.item, iz = d.izin;
    var s = K.sheet('<h3>' + esc(it.judul) + '</h3><div class="stack">' +
      (iz.ubah ? '<button class="btn blok" id="mi-edit">' + K.ik('edit') + 'Ubah poin</button>' : '') +
      (iz.hapus ? '<button class="btn bahaya blok" id="mi-hapus">' + K.ik('hapus') + 'Hapus poin' + (it.punyaAnak ? ' & semua sub poinnya' : '') + '</button>' +
        '<p class="hint">Poin yang dihapus disembunyikan; datanya & riwayatnya tetap tersimpan di Google Sheet.</p>' : '') +
      '<button class="btn blok" data-tutup>Tutup</button></div>');
    var e = K.$('#mi-edit', s);
    if (e) e.onclick = function () { K.formPoin({ project_id: it.project_id, item: it, users: d.users }); };
    var h = K.$('#mi-hapus', s);
    if (h) K.duaKetuk(h, 'Ketuk lagi untuk menghapus', function (btn) {
      K.denganTombol(btn, K.tulis('item.delete', { item_id: it.item_id })).then(function (r) {
        K.tutupSheet(); K.toast('Poin dihapus.');
        K.go(r.parent_id ? 'i-' + r.parent_id : 'p-' + r.project_id);
      }).catch(function (x) { K.toast(x.message, true); });
    });
  }
})(window.K);
