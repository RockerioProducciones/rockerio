/* Efectos de entrada suaves: los bloques aparecen al llegar a la pantalla. Solo estética; si algo falla, todo queda visible. */
(function () {
  'use strict';
  if (!('IntersectionObserver' in window) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  var SEL = '.sec .caja,.sec .card,.sec .prod-bloque,.sec .pa-bloque,.sec .info-st,.sec .eg-card,.sec .honor-card,.sec .prod,.sec .mic-it,.sec .cs-paso,.sec .reglamento,.sec .fo-it,.sec .plan-card,.pg .rk-card,.pg .dia,.pg .prod,.pg .ag-det,.dp-card';
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }); }, { threshold: .08, rootMargin: '0px 0px -6% 0px' });
  var t = null;
  function revisar() {
    var n = 0;
    [].forEach.call(document.querySelectorAll(SEL), function (el) {
      if (el.__fx || el.closest('[hidden]') || el.offsetParent === null) return;
      el.__fx = 1; el.style.setProperty('--fd', Math.min(n++ % 6, 5) * 55 + 'ms'); el.classList.add('fx'); io.observe(el);
    });
  }
  function pronto() { clearTimeout(t); t = setTimeout(revisar, 120); }
  window.addEventListener('hashchange', function () { setTimeout(revisar, 150); setTimeout(revisar, 900); });
  if (window.MutationObserver) new MutationObserver(pronto).observe(document.body, { childList: true, subtree: true });
  setTimeout(revisar, 600);
  /* red de seguridad: lo que siga oculto tras unos segundos se muestra igual */
  setInterval(function () { [].forEach.call(document.querySelectorAll('.fx:not(.on)'), function (el) { var r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('on'); }); }, 1500);
})();
