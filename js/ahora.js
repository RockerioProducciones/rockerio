/* Barra de la hora actual (Chile) en los calendarios de los portales: mes, semana y tarjeta «Hoy».
   Solo añade elementos visuales; no modifica ninguna función ni dato. */
(function () {
  function ahora() { try { var p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Santiago', hour12: false, hour: '2-digit', minute: '2-digit' }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; }); return Number(p.hour) % 24 * 60 + Number(p.minute); } catch (e) { var d = new Date(Date.now() - 3 * 36e5); return d.getUTCHours() * 60 + d.getUTCMinutes(); } }
  function hm(m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }
  var busy = false, obs = null, tm = null;
  function barra(host) { var p = el('div', 'ah-p'), i = el('i'); p.appendChild(i); host.appendChild(p); host.appendChild(el('span', 'ah-h', hm(ahora()))); i.style.width = (ahora() / 14.4) + '%'; }
  function dibujar() {
    if (busy) return; busy = true; if (obs) obs.disconnect();
    try {
      document.querySelectorAll('.ah-l,.ah-pasado,.ah-p,.ah-h').forEach(function (e) { e.remove(); });
      var n = ahora(), dh = document.querySelector('.ag-dia.hoy'); if (dh) barra(dh);
      var tc = document.querySelector('.dp-hoy .dp-card'); if (tc) { tc.classList.add('ah-c'); barra(tc); }
      var col = document.querySelector('.sm-d.hoy');
      if (col) { var lb = document.querySelectorAll('.sm-hr div'); if (lb.length) { var ini = parseInt(lb[0].textContent, 10), sh = col.offsetHeight / lb.length, y = (n / 60 - ini) * sh;
        if (y >= 0) { var pa = el('div', 'ah-pasado'); pa.style.height = Math.min(y, col.offsetHeight) + 'px'; col.appendChild(pa); }
        if (y >= 0 && y <= col.offsetHeight) { var l = el('div', 'ah-l'); l.style.top = y + 'px'; l.appendChild(el('b', '', hm(n))); col.appendChild(l); } } }
    } catch (e) { /* decorativo */ }
    busy = false; if (obs) obs.observe(document.body, { childList: true, subtree: true });
  }
  function iniciar() { obs = new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(dibujar, 80); }); obs.observe(document.body, { childList: true, subtree: true }); dibujar(); setInterval(dibujar, 30000); document.addEventListener('visibilitychange', function () { if (!document.hidden) dibujar(); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
