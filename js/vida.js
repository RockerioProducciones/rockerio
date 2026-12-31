/* Capa visual de Rockerío Webs (acompaña a css/vida.css) — SOLO ESTÉTICA. Tarjetas que siguen el mouse; solo en computador. */
(function () {
  'use strict';
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  var sel = '.tarjeta, .svi-shot';
  document.addEventListener('pointermove', function (e) {
    var c = e.target.closest && e.target.closest(sel); if (!c) return;
    var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    c.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg');
    c.style.setProperty('--mx', (x * 100).toFixed(0) + '%'); c.style.setProperty('--my', (y * 100).toFixed(0) + '%');
  }, { passive: true });
  document.addEventListener('pointerout', function (e) { var c = e.target.closest && e.target.closest(sel); if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); } });
})();
