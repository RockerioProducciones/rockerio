/* Apariencia: las imágenes que no están en la portada cargan al acercarse (más rápido en el móvil). No cambia contenido ni funciones. */
(function () {
  function afinar(img) {
    if (!img || img.dataset.rkAfin) return; img.dataset.rkAfin = '1';
    if (!img.hasAttribute('decoding')) img.decoding = 'async';
    if (img.hasAttribute('loading')) return;
    if (img.closest('.hero,header,.hero-marca,.marca-t,nav,.barra')) return;
    img.loading = 'lazy';
  }
  function barrer(r) { [].forEach.call((r || document).querySelectorAll('img'), afinar); }
  try {
    barrer();
    new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType !== 1) return; if (n.tagName === 'IMG') afinar(n); else barrer(n); }); }); }).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) { /* sin soporte: las imágenes cargan como siempre */ }
})();
