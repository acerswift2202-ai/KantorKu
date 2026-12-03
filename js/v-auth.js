/* KANTORKU — v-auth.js: Login, Akun, Tim */
(function (K) {
  'use strict';
  var esc = K.esc;

  /* ================= Login ================= */
  K.views.login = { fn: function () {
    var ingat = K.store.get('kantorku_ingat') !== '0';
    K.$('#app').innerHTML =
      '<div class="login">' + K.tombolTema('tema-pojok') +
      '  <div class="login-judul">' +
      '    <div class="logo-tile"><img src="' + K.LOGO + '" alt=""></div>' +
      '    <h1 class="wordmark">Kantor<b>Ku</b></h1>' +
      '    <p class="sapa">Selamat datang</p><p>Masuk untuk melanjutkan</p>' +
      '  </div>' +
      '  <form id="f-login" class="form" novalidate>' +
      '    <div id="login-err" class="error-box" hidden></div>' +
      '    <label class="input-ikon">' + K.ik('akun') +
      '      <input class="input" id="l-user" name="username" placeholder="Username" autocomplete="username" autocapitalize="none" spellcheck="false" aria-label="Username"></label>' +
      '    <label class="input-ikon">' + K.ik('kunci') +
      '      <input class="input" id="l-pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" placeholder="PIN 6 angka" autocomplete="current-password" aria-label="PIN">' +
      '      <button type="button" class="mata" id="l-mata" aria-label="Tampilkan PIN">' + K.ik('mataTutup') + '</button></label>' +
      '    <div class="opsi"><label class="cek"><input type="checkbox" id="l-ingat"' + (ingat ? ' checked' : '') + '> Ingat saya</label>' +
      '      <button type="button" class="link-btn" id="l-lupa">Lupa PIN?</button></div>' +
      '    <button class="btn primer blok besar" type="submit">Masuk<span class="panah">' + K.ik('panah') + '</span></button>' +
      '  </form>' +
      '  <div class="login-kaki">KERJAKAN &nbsp;•&nbsp; LAPORKAN &nbsp;•&nbsp; SELESAI</div>' +
      '</div>';

    var f = K.$('#f-login'), err = K.$('#login-err'), pin = K.$('#l-pin');
    K.$('#l-mata').addEventListener('click', function () {
      var lihat = pin.type === 'password';
      pin.type = lihat ? 'text' : 'password';
      this.innerHTML = K.ik(lihat ? 'mata' : 'mataTutup');
    });
    K.$('#l-lupa').addEventListener('click', function () {
      err.hidden = true;
      K.toast('Hubungi Manager untuk mereset PIN Anda.');
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      err.hidden = true;
      var u = f.username.value.trim(), p = f.pin.value.trim();
      if (!u || !/^\d{6}$/.test(p)) { err.textContent = 'Isi username dan PIN 6 angka.'; err.hidden = false; return; }
      K.denganTombol(f.querySelector('[type=submit]'), K.api('login', { username: u, pin: p })).then(function (d) {
        K.setSesi(d.token, d.user, K.$('#l-ingat').checked);
        K.cache = {};
        K.go('beranda');
      }).catch(function (x) {
        err.textContent = x.message; err.hidden = false; pin.value = ''; pin.focus();
      });
    });
  } };

  /* ================= Akun ================= */
  K.views.akun = { fn: function () {
    var u = K.state.user;
    K.shell({ judul: 'Akun', nav: 'menu', kembali: 'menu' },
      '<div class="card glass row">' + K.av(u, 'besar') + '<div style="min-width:0">' +
      '<div style="font-size:18px;font-weight:800">' + esc(u.nama) + '</div>' +
      '<div class="muted small">@' + esc(u.username) + ' · ' + (u.role === 'manager' ? 'Manager' : 'Staff') + '</div>' +
      (u.email ? '<div class="muted small">' + esc(u.email) + '</div>' : '') + '</div></div>' +
      '<form class="card glass form" id="f-pin" novalidate><h2>Ganti PIN</h2>' +
      '<div class="field"><label for="p-lama">PIN lama</label><input class="input pin" id="p-lama" name="lama" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password"></div>' +
      '<div class="field"><label for="p-baru">PIN baru</label><input class="input pin" id="p-baru" name="baru" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div>' +
      '<div class="field"><label for="p-ulang">Ulangi PIN baru</label><input class="input pin" id="p-ulang" name="ulang" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password"></div>' +
      '<button class="btn primer blok" type="submit">Simpan PIN baru</button></form>');
    var f = K.$('#f-pin');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = f.lama.value.trim(), b = f.baru.value.trim(), c = f.ulang.value.trim();
      if (!/^\d{6}$/.test(a) || !/^\d{6}$/.test(b)) return K.toast('PIN harus 6 angka.', true);
      if (b !== c) return K.toast('Pengulangan PIN baru tidak sama.', true);
      K.denganTombol(f.querySelector('button'), K.api('pin.ganti', { pinLama: a, pinBaru: b }))
        .then(function () { f.reset(); K.toast('PIN berhasil diganti.'); })
        .catch(function (x) { K.toast(x.message, true); });
    });
  } };

  /* ================= Tim (Manager) ================= */
  var dataTim = [];
  K.views.tim = { manager: true, fn: function () {
    K.shell({ judul: 'Tim', nav: 'menu', kembali: 'menu',
      kanan: '<button class="icon-btn" id="btn-tambah" aria-label="Tambah anggota">' + K.ik('plus') + '</button>' });
    K.$('#btn-tambah').addEventListener('click', function () { formUser(null); });
    K.muat('tim', 'users.list', null, function (d) {
      dataTim = d.users;
      var aktif = d.users.filter(function (u) { return u.aktif; }).length;
      K.main('<div class="card glass"><div class="card-head"><h2>Anggota tim</h2><span class="chip biru">' + aktif + ' aktif</span></div>' +
        '<div class="list">' + d.users.map(function (u) {
          var chips = '<span class="chip ' + (u.role === 'manager' ? 'biru' : '') + '">' + (u.role === 'manager' ? 'Manager' : 'Staff') + '</span>';
          if (!u.aktif) chips += ' <span class="chip">Nonaktif</span>';
          if (u.terkunci) chips += ' <span class="chip merah">Terkunci</span>';
          return '<button class="li' + (u.aktif ? '' : ' redup') + '" data-id="' + esc(u.user_id) + '">' + K.av(u) +
            '<div class="isi"><div class="judul">' + esc(u.nama) + (u.user_id === K.state.user.user_id ? ' (Anda)' : '') + '</div>' +
            '<div class="sub">@' + esc(u.username) + (u.email ? ' · ' + esc(u.email) : '') + '</div>' +
            '<div class="row" style="gap:6px;margin-top:6px">' + chips + '</div></div>' + K.ik('chev').replace('<svg', '<svg width="18" height="18" style="color:var(--faint)"') + '</button>';
        }).join('') + '</div></div>');
      K.on('.li[data-id]', 'click', function () {
        var id = this.getAttribute('data-id');
        formUser(dataTim.filter(function (u) { return u.user_id === id; })[0]);
      });
    });
  } };

  function formUser(u) {
    var baru = !u, diri = u && u.user_id === K.state.user.user_id;
    var html = '<h3>' + (baru ? 'Tambah anggota' : 'Ubah data anggota') + '</h3>' +
      '<form id="f-user" class="form" novalidate><div id="fu-err" class="error-box" hidden></div>' +
      '<div class="field"><label for="fu-nama">Nama lengkap</label><input class="input" id="fu-nama" name="nama" value="' + esc(u ? u.nama : '') + '"></div>' +
      '<div class="grid2"><div class="field"><label for="fu-inisial">Inisial</label><input class="input" id="fu-inisial" name="inisial" maxlength="3" style="text-transform:uppercase" value="' + esc(u ? u.inisial : '') + '"><span class="hint">Kosongkan = otomatis</span></div>' +
      '<div class="field"><label for="fu-role">Peran</label><select class="input" id="fu-role" name="role"' + (diri ? ' disabled' : '') + '>' +
      '<option value="staff"' + (!u || u.role === 'staff' ? ' selected' : '') + '>Staff</option><option value="manager"' + (u && u.role === 'manager' ? ' selected' : '') + '>Manager</option></select></div></div>' +
      (baru ? '<div class="field"><label for="fu-username">Username</label><input class="input" id="fu-username" name="username" autocapitalize="none" spellcheck="false"><span class="hint">Huruf kecil/angka tanpa spasi. Tidak bisa diubah nanti.</span></div>'
        : '<div class="field"><span class="label">Username</span><div>@' + esc(u.username) + '</div></div>') +
      '<div class="field"><label for="fu-email">Email</label><input class="input" id="fu-email" name="email" type="email" autocapitalize="none" value="' + esc(u ? u.email : '') + '"><span class="hint">Untuk notifikasi email.</span></div>' +
      (baru ? '<div class="field"><label for="fu-pin">PIN awal (6 angka)</label><input class="input pin" id="fu-pin" name="pin" inputmode="numeric" maxlength="6" autocomplete="off"><span class="hint">Beritahukan ke anggota; ia bisa menggantinya sendiri.</span></div>' : '') +
      '<button class="btn primer blok" type="submit">' + (baru ? 'Simpan anggota' : 'Simpan perubahan') + '</button>' +
      '<button class="btn blok" type="button" data-tutup>Batal</button></form>';
    if (!baru) {
      html += '<div class="divider" style="height:1px;background:var(--line);margin:18px 0"></div>' +
        '<form id="f-reset" class="form" novalidate><div class="field"><label for="fr-pin">Reset PIN</label>' +
        '<input class="input pin" id="fr-pin" name="pin" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="PIN baru">' +
        '<span class="hint">Membuka kunci akun dan mengeluarkan semua sesi login lama.</span></div>' +
        '<button class="btn blok" type="submit">Reset PIN</button></form>' +
        (diri ? '' : '<div style="height:12px"></div><button class="btn ' + (u.aktif ? 'bahaya' : '') + ' blok" id="btn-aktif">' +
          (u.aktif ? 'Nonaktifkan akun' : 'Aktifkan kembali') + '</button><p class="hint">' +
          (u.aktif ? 'Akun nonaktif tidak bisa login. Data & riwayatnya tetap tersimpan.' : 'Anggota bisa login lagi dengan PIN terakhirnya.') + '</p>');
    }
    var s = K.sheet(html);
    var f = K.$('#f-user', s), err = K.$('#fu-err', s);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); err.hidden = true;
      var d = { nama: f.nama.value.trim(), inisial: f.inisial.value.trim().toUpperCase(), email: f.email.value.trim(), role: f.role.value };
      var aksi = 'users.update';
      if (baru) { d.username = f.username.value.trim().toLowerCase(); d.pin = f.pin.value.trim(); aksi = 'users.create'; }
      else { d.user_id = u.user_id; if (diri) delete d.role; }
      K.denganTombol(f.querySelector('[type=submit]'), K.tulis(aksi, d)).then(function (r) {
        if (diri) K.setSesi(K.state.token, r.user);
        K.tutupSheet(); K.toast(baru ? 'Anggota ditambahkan.' : 'Perubahan disimpan.'); K.render();
      }).catch(function (x) { err.textContent = x.message; err.hidden = false; s.scrollTop = 0; });
    });
    if (baru) return;
    var fr = K.$('#f-reset', s);
    fr.addEventListener('submit', function (e) {
      e.preventDefault();
      var p = fr.pin.value.trim();
      if (!/^\d{6}$/.test(p)) return K.toast('PIN baru harus 6 angka.', true);
      K.denganTombol(fr.querySelector('button'), K.tulis('users.resetPin', { user_id: u.user_id, pinBaru: p }))
        .then(function () { K.tutupSheet(); K.toast('PIN ' + u.nama + ' berhasil direset.'); K.render(); })
        .catch(function (x) { K.toast(x.message, true); });
    });
    var ba = K.$('#btn-aktif', s);
    if (!ba) return;
    var jalankan = function (btn) {
      K.denganTombol(btn, K.tulis('users.setAktif', { user_id: u.user_id, aktif: !u.aktif })).then(function () {
        K.tutupSheet(); K.toast(u.aktif ? 'Akun dinonaktifkan.' : 'Akun diaktifkan kembali.'); K.render();
      }).catch(function (x) { K.toast(x.message, true); });
    };
    if (u.aktif) K.duaKetuk(ba, 'Ketuk sekali lagi untuk menonaktifkan', jalankan);
    else ba.addEventListener('click', function () { jalankan(ba); });
  }
})(window.K);
