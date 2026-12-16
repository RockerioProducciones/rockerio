/* Franja del concurso: se muestra solo entre «desde» y «hasta» (hora de Chile) y se puede cerrar. Datos en data/concurso.json. */
(function () {
  'use strict';
  fetch('data/concurso.json?v=' + Date.now()).then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
    if (!c || !c.activo || !c.texto || !/^https:\/\/(www\.)?instagram\.com\//.test(c.enlace || '')) return;
    var ahora = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).replace(',', '');
    if ((c.desde && ahora < c.desde) || (c.hasta && ahora > c.hasta)) return;
    var clave = 'rk-concurso-' + (c.hasta || '');
    try { if (localStorage.getItem(clave)) return; } catch (e) {}
    var f = document.createElement('div'); f.id = 'franja-concurso'; f.setAttribute('role', 'region'); f.setAttribute('aria-label', 'Concurso');
    var a = document.createElement('a'); a.className = 'fc-txt'; a.href = c.enlace; a.target = '_blank'; a.rel = 'noopener';
    var t = document.createElement('span'); t.textContent = c.texto; var v = document.createElement('b'); v.textContent = 'Ver el reel ›'; a.appendChild(t); a.appendChild(v); f.appendChild(a);
    if (c.bases) { var b = document.createElement('a'); b.className = 'fc-bases'; b.href = c.bases; b.textContent = 'Bases'; f.appendChild(b); }
    var x = document.createElement('button'); x.type = 'button'; x.className = 'fc-x'; x.setAttribute('aria-label', 'Cerrar aviso'); x.textContent = '×';
    x.addEventListener('click', function () { f.remove(); document.body.classList.remove('con-franja'); try { localStorage.setItem(clave, '1'); } catch (e) {} }); f.appendChild(x);
    document.body.insertBefore(f, document.body.firstChild); document.body.classList.add('con-franja');
    var med = function () { document.documentElement.style.setProperty('--fc', f.offsetHeight + 'px'); }; med(); window.addEventListener('resize', med); if (window.ResizeObserver) new ResizeObserver(med).observe(f);
  }).catch(function () {});
})();
