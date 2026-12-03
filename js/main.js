/* KANTORKU — main.js: memulai aplikasi */
(function (K) {
  'use strict';
  // Tema yang dipilih pengguna
  var tema = K.store.get('kantorku_tema');
  if (tema === 'dark' || tema === 'light') document.documentElement.setAttribute('data-theme', tema);

  // Lingkaran dekoratif latar
  var dec = document.createElement('div');
  dec.className = 'decor'; dec.setAttribute('aria-hidden', 'true');
  dec.innerHTML = '<span class="d1"></span><span class="d2"></span><span class="d3"></span><span class="d4"></span>';
  document.body.insertBefore(dec, document.body.firstChild);

  K.state.token = K.store.get('kantorku_token');
  try { K.state.user = JSON.parse(K.store.get('kantorku_user') || 'null'); } catch (e) { K.state.user = null; }
  if (!K.state.user) K.state.token = null;
  if (K.state.token) K.muatCacheLokal();

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-tema]');
    if (t) K.gantiTema();
  });
  K.$('#sheet-backdrop').addEventListener('click', K.tutupSheet);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') K.tutupSheet(); });
  window.addEventListener('hashchange', function () { K.riwayatInternal++; K.render(); });
  K.render();

  // Segarkan profil & jumlah notifikasi berkala
  function segarkan() {
    if (!K.state.token || document.hidden) return;
    K.api('notif.list').then(function (d) { K.setUnread(d.belumDibaca); }).catch(function () {});
  }
  if (K.state.token) {
    K.api('me').then(function (d) {
      var lama = K.state.user.role;
      K.setSesi(K.state.token, d.user);
      if (d.user.role !== lama) K.render();
    }).catch(function () {});
  }
  setInterval(segarkan, 120000);
  document.addEventListener('visibilitychange', segarkan);

  // PWA: service worker hanya di aplikasi asli (https)
  if (!K.DEMO && !K.GAS && 'serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})(window.K);
