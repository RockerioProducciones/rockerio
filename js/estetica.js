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

  /* Reserva: bajo la fila de servicios se muestra solo la descripción del servicio elegido. */
  (function () {
    var cont = document.getElementById('servicios'); if (!cont) return;
    var p = document.createElement('p'); p.id = 'srv-desc'; p.className = 'srv-desc'; p.setAttribute('aria-live', 'polite');
    cont.parentNode.insertBefore(p, cont.nextSibling);
    function poner() {
      var r = cont.querySelector('input:checked'), d = r && r.closest('label') && r.closest('label').querySelector('.desc');
      var t = d ? d.textContent : ''; if (p.textContent !== t) p.textContent = t; p.hidden = !t;
    }
    ['change', 'click'].forEach(function (e) { cont.addEventListener(e, function () { setTimeout(poner, 0); }); });
    /* Las horas (parten en 2) van antes del aviso de grabación incluida, para elegirlas sin bajar la pantalla. */
    var hb = document.getElementById('horas-btns'), av = document.getElementById('aviso-incl');
    if (hb && av && hb.parentNode && hb.parentNode.parentNode === av.parentNode) hb.parentNode.parentNode.insertBefore(av, hb.parentNode.nextSibling);
    poner(); setInterval(poner, 800);
  })();
})();
