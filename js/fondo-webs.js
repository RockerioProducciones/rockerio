/* Fondo muy sutil de la sección «Rockerío Webs»: ventanas de navegador esquemáticas, una por cada sitio hecho.
   Los sitios salen de data/sitios.json: para sumar uno nuevo basta agregar una línea (url, color y tipo: reservas | tienda | catalogo). Solo decoración. */
(function () {
  'use strict';
  var capa = document.createElement('div'); capa.id = 'fondo-webs'; capa.setAttribute('aria-hidden', 'true'); document.body.insertBefore(capa, document.body.firstChild);
  function ventana(s, i) {
    var w = document.createElement('div'); w.className = 'fw-v fw-' + (s.tipo || 'reservas'); w.style.setProperty('--c', s.color || '#FCC631'); w.style.setProperty('--r', ((i % 2 ? 1 : -1) * (2 + (i % 3))) + 'deg');
    var b = document.createElement('div'); b.className = 'fw-b'; b.innerHTML = '<i></i><i></i><i></i><span></span>'; b.lastChild.textContent = s.url;
    var c = document.createElement('div'); c.className = 'fw-c';
    var t = s.tipo === 'tienda' ? 6 : s.tipo === 'catalogo' ? 8 : 4; c.innerHTML = '<div class="fw-h"></div>' + new Array(t + 1).join('<div class="fw-x"></div>');
    w.appendChild(b); w.appendChild(c); return w;
  }
  function pintar(lista) { capa.textContent = ''; lista.forEach(function (s, i) { if (s && typeof s.url === 'string') capa.appendChild(ventana(s, i)); }); }
  fetch('data/sitios.json').then(function (r) { return r.json(); }).then(pintar).catch(function () { pintar([{ url: 'rockerioproducciones.cl', color: '#FCC631', tipo: 'reservas' }, { url: 'rogercarpinteria.cl', color: '#c98a4b', tipo: 'tienda' }]); });
})();
