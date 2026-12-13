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

  /* Reglamento: cada título se despliega al tocarlo (el texto completo sigue ahí; solo se evita el scroll larguísimo). */
  (function () {
    var rg = document.getElementById('reglamento-in'); if (!rg) return;
    function armar() {
      if (rg.querySelector('.rg-cuerpo')) return;
      var hs = [].slice.call(rg.querySelectorAll(':scope > h3')); if (hs.length < 2) return;
      hs.forEach(function (h, k) {
        var c = document.createElement('div'); c.className = 'rg-cuerpo';
        while (h.nextSibling && h.nextSibling.tagName !== 'H3') c.appendChild(h.nextSibling);
        h.parentNode.insertBefore(c, h.nextSibling); h.classList.add('rg-t'); if (k === 0) h.classList.add('abierto');
        h.setAttribute('role', 'button'); h.setAttribute('tabindex', '0'); h.setAttribute('aria-expanded', k === 0 ? 'true' : 'false');
      });
    }
    function alt(e) { var h = e.target.closest && e.target.closest('h3.rg-t'); if (!h) return; if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); h.setAttribute('aria-expanded', h.classList.toggle('abierto') ? 'true' : 'false'); }
    document.addEventListener('click', alt); document.addEventListener('keydown', alt);
    try { new MutationObserver(armar).observe(rg, { childList: true }); } catch (e) { /* sin soporte: se ve todo abierto */ }
    armar();
  })();

  /* Ficha técnica (celular): cada lista se despliega al tocar su título; Producción: toca un párrafo para leerlo completo. */
  (function () {
    var fi = document.getElementById('ficha-in');
    function corto(t) { t = t.replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim(); var w = t.split(' '); var r = w[0]; if (w[1] && (r + ' ' + w[1]).length <= 16) r += ' ' + w[1]; return r.replace(/[,.:;]+$/, ''); }
    function armar() {
      if (!fi) return;
      /* Hoja técnica: «Equipo: detalle» se muestra como fila de ficha (equipo a la izquierda, detalle a la derecha). */
      [].forEach.call(fi.querySelectorAll('.grid>.card li:not(.sp-f)'), function (li) {
        li.classList.add('sp-f'); if (li.children.length) return;
        var m = /^([^:]{2,30}):\s+([\s\S]+)$/.exec(li.textContent);
        if (m) { li.textContent = ''; var a = document.createElement('span'), b = document.createElement('span'); a.className = 'sp-l'; b.className = 'sp-v'; a.textContent = m[1]; b.textContent = m[2]; li.appendChild(a); li.appendChild(b); li.classList.add('sp-r'); }
      });
      /* Subpestañas: una sola sección a la vez en el celular (en escritorio se ven todas). */
      [].forEach.call(fi.querySelectorAll('.grid'), function (g) {
        if (g.getAttribute('data-sp')) return;
        var cs = [].filter.call(g.children, function (c) { return c.classList && c.classList.contains('card') && c.firstElementChild && c.firstElementChild.tagName === 'H3'; });
        if (cs.length < 2) return;
        g.setAttribute('data-sp', '1');
        var bar = document.createElement('div'); bar.className = 'sp-tabs'; bar.setAttribute('role', 'tablist');
        cs.forEach(function (c, k) {
          c.classList.add('sp-c'); var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'sp-t'; bt.textContent = corto(c.firstElementChild.textContent); bt.setAttribute('role', 'tab');
          function on() { [].forEach.call(bar.children, function (x, j) { x.classList.toggle('on', j === k); x.setAttribute('aria-selected', j === k ? 'true' : 'false'); cs[j].classList.toggle('sp-on', j === k); }); }
          bt.addEventListener('click', on); bar.appendChild(bt); if (k === 0) on();
        });
        g.parentNode.insertBefore(bar, g);
      });
    }
    if (fi) { try { new MutationObserver(armar).observe(fi, { childList: true, subtree: true }); } catch (e) { /* sin soporte */ } armar(); }
    function alt(e) {
      if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target; if (!t.closest) return;
            var p = t.closest('.prod-bloque>p, #ficha .eg-card .nota, #ficha .mic-desc'); if (p && e.type === 'click' && !t.closest('a,button')) p.classList.toggle('exp');
    }
    document.addEventListener('click', alt); document.addEventListener('keydown', alt);
  })();
})();
