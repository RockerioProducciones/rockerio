/* Inicio más directo: (1) los botones de reserva de la portada abren la reserva con el servicio ya elegido;
   (2) menú «Más» de la cabecera con todas las secciones. No cambia datos ni reglas. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  /* 1 · Atajo: tocar «Ensayo $…» o «Estudio $…» abre la reserva con ese servicio y pasa al día */
  function atajo(valor) {
    var r = document.querySelector('input[name="servicio"][value="' + valor + '"]');
    if (!r) { location.hash = '#reservar'; return; }
    location.hash = '#reservar';
    setTimeout(function () {
      r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true }));
      var s = $('paso-servicio'), sig = $('wiz-sig');
      if (s && sig && s.offsetParent !== null) sig.click();
    }, 180);
  }
  [].forEach.call(document.querySelectorAll('.rv-b[data-srv]'), function (e) {
    e.addEventListener('click', function (ev) { ev.preventDefault(); atajo(e.getAttribute('data-srv')); });
  });

  /* 2 · Menú «Más» de la cabecera: hoja con todas las secciones (la portada y la cabecera son la navegación; no hay barra inferior) */
  var mas = $('btn-mas');
  var hoja = document.createElement('div'); hoja.id = 'barra-mas'; hoja.hidden = true; hoja.setAttribute('role', 'dialog'); hoja.setAttribute('aria-label', 'Todas las secciones');
  var cuerpo = document.createElement('div'); cuerpo.className = 'bm-in'; hoja.appendChild(cuerpo); document.body.appendChild(hoja);
  function cerrar() { hoja.hidden = true; if (mas) mas.setAttribute('aria-expanded', 'false'); }
  function abrir() {
    cuerpo.textContent = '';
    var h = document.createElement('b'); h.textContent = 'Todas las secciones'; cuerpo.appendChild(h);
    var inicio = document.createElement('a'); inicio.href = '#inicio'; var ii = document.createElement('i'); ii.textContent = '🏠'; inicio.appendChild(ii); inicio.appendChild(document.createTextNode('Inicio')); inicio.addEventListener('click', cerrar); cuerpo.appendChild(inicio);
    [].forEach.call(document.querySelectorAll('#menu .tarjeta[data-vista]'), function (t) {
      var v = t.getAttribute('data-vista'); if (t.hidden && v !== 'reservar') return;
      var a = document.createElement('a'); a.href = '#' + v; a.style.cssText = t.getAttribute('style') || '';
      var ic = document.createElement('i'); ic.textContent = t.getAttribute('data-ico') || '•'; a.appendChild(ic);
      var tx = t.querySelector('b'); a.appendChild(document.createTextNode(tx ? tx.textContent : v));
      a.addEventListener('click', cerrar); cuerpo.appendChild(a);
    });
    hoja.hidden = false; if (mas) mas.setAttribute('aria-expanded', 'true');
  }
  if (mas) mas.addEventListener('click', function () { hoja.hidden ? abrir() : cerrar(); });
  hoja.addEventListener('click', function (e) { if (e.target === hoja) cerrar(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });
  window.addEventListener('hashchange', cerrar);
  var tEsc = 0;
  document.addEventListener('focusin', function (e) { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'radio' && e.target.type !== 'checkbox') { clearTimeout(tEsc); document.body.classList.add('escribiendo'); } });
  /* se espera un instante al salir del campo para no mover el botón justo antes de soltar el dedo (el toque se perdería) */
  document.addEventListener('focusout', function () { clearTimeout(tEsc); tEsc = setTimeout(function () { document.body.classList.remove('escribiendo'); }, 450); });

  /* 3 · «Reservar de nuevo»: los datos de contacto se recuerdan SOLO en el dispositivo del cliente (no se envían a ningún lado) */
  (function () {
    var CAMPOS = ['banda', 'nombre', 'telefono', 'correo'], K = 'rk-datos', form = $('form'); if (!form) return;
    function leer() { try { var d = JSON.parse(localStorage.getItem(K) || 'null'); return d && typeof d === 'object' ? d : null; } catch (e) { return null; } }
    function poner(id, v) { var e = $(id); if (!e || typeof v !== 'string' || !v) return; e.value = v.slice(0, 80); e.dispatchEvent(new Event('input', { bubbles: true })); }
    var d = leer();
    if (d) {
      CAMPOS.forEach(function (c) { var e = $(c); if (e && (!e.value || /^\+569\s*$/.test(e.value))) poner(c, d[c]); });
      var aviso = document.createElement('p'); aviso.className = 'datos-guardados'; aviso.style.cssText = 'font-size:.78rem;color:#a8a39a;margin:.4rem 0 0';
      aviso.appendChild(document.createTextNode('Usamos los datos de tu última reserva en este dispositivo. '));
      var b = document.createElement('button'); b.type = 'button'; b.textContent = 'Borrar'; b.style.cssText = 'background:none;border:0;color:var(--oro,#f5b82e);text-decoration:underline;padding:0;font:inherit;cursor:pointer';
      b.addEventListener('click', function () { try { localStorage.removeItem(K); } catch (e) { /* nada */ } CAMPOS.forEach(function (c) { var e = $(c); if (e) { e.value = c === 'telefono' ? '+569 ' : ''; e.dispatchEvent(new Event('input', { bubbles: true })); } }); aviso.remove(); });
      aviso.appendChild(b); var fs = $('paso-datos'); if (fs) fs.appendChild(aviso);
    }
    form.addEventListener('submit', function () {
      var o = {}; CAMPOS.forEach(function (c) { var e = $(c); if (e && e.value) o[c] = e.value; });
      if (o.banda && o.nombre && o.telefono && o.correo) { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } }
    }, true);
  })();
})();
