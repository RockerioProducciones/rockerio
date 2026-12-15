/* Trabajos terminados: playlist oficial de YouTube con reproductor y lista de temas (se toca cualquiera).
   El reproductor se carga solo cuando la sección se ve; los temas nuevos de la lista aparecen solos. */
(function () {
  'use strict';
  var ID = '', MUSICA = '', TITULO = '', TEXTO = '';
  var box = document.querySelector('.prod-panel [data-playlist]');
  var player = null, ids = [], items = [], cargado = false;

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }

  function armar() {
    box.hidden = false;
    var vacio = document.getElementById('trabajos-vacio'); if (vacio) vacio.hidden = true;
    var top = el('div', 'pl-top'); top.appendChild(el('b', '', '🎵 ' + (TITULO || 'Playlist oficial')));
    var a = el('a', '', 'Abrir en YouTube Music'); a.href = MUSICA; a.target = '_blank'; a.rel = 'noopener'; top.appendChild(a);
    var cuerpo = el('div', 'pl-cuerpo'), v = el('div', 'pl-video'), d = el('div'); d.id = 'pl-player'; v.appendChild(d);
    var ol = el('ol', 'pl-lista'); ol.appendChild(el('li', 'pl-carga', 'Cargando temas…'));
    cuerpo.appendChild(v); cuerpo.appendChild(ol); box.appendChild(top); if (TEXTO) box.appendChild(el('p', 'sub', TEXTO)); box.appendChild(cuerpo);
    return ol;
  }

  function pintarLista(ol) {
    ol.textContent = ''; items = [];
    ids.forEach(function (id, i) {
      var li = el('li'), b = el('button', 'pl-tema'); b.type = 'button';
      var img = el('img'); img.alt = ''; img.loading = 'lazy'; img.src = 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg';
      var t = el('span', 'pl-nom', 'Tema ' + (i + 1)), n = el('span', 'pl-n', String(i + 1));
      b.appendChild(n); b.appendChild(img); b.appendChild(t);
      b.addEventListener('click', function () { if (player && player.playVideoAt) player.playVideoAt(i); });
      li.appendChild(b); ol.appendChild(li); items.push({ li: li, b: b, t: t });
      titulo(id, t);
    });
  }

  function titulo(id, t) {
    try {
      fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id))
        .then(function (r) { return r.json(); }).then(function (j) { if (j && j.title) t.textContent = j.title; }).catch(function () { /* queda «Tema n» */ });
    } catch (e) { /* sin título */ }
  }

  function marcar() {
    if (!player || !player.getPlaylistIndex) return;
    var k = player.getPlaylistIndex();
    items.forEach(function (x, i) { x.li.classList.toggle('on', i === k); });
    try { var vd = player.getVideoData(); if (vd && vd.title && items[k] && /^Tema \d+$/.test(items[k].t.textContent)) items[k].t.textContent = vd.title; } catch (e) { /* nada */ }
    if (items[k]) { var l = items[k].li.parentNode; if (l && l.scrollHeight > l.clientHeight) l.scrollTop = Math.max(0, items[k].li.offsetTop - 8); }
  }

  function error(ol) {
    ol.textContent = '';
    var li = el('li', 'pl-carga', 'No pudimos cargar la playlist aquí. '), a = el('a', '', 'Escúchala en YouTube Music'); a.href = MUSICA; a.target = '_blank'; a.rel = 'noopener';
    li.appendChild(a); ol.appendChild(li);
  }

  function iniciar() {
    if (cargado) return; cargado = true;
    var ol = armar();
    var listo = function () {
      player = new YT.Player('pl-player', {
        width: '100%', height: '100%',
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1, origin: location.origin },
        events: {
          onReady: function () { player.cuePlaylist({ listType: 'playlist', list: ID, index: 0 }); },
          onStateChange: function (e) {
            if (!ids.length && player.getPlaylist) { var l = player.getPlaylist(); if (l && l.length) { ids = l; pintarLista(ol); marcar(); } }
            if (e.data === 1 || e.data === 5) marcar();
          },
          onError: function () { if (!ids.length) error(ol); }
        }
      });
    };
    if (window.YT && window.YT.Player) { listo(); return; }
    var previo = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (previo) previo(); listo(); };
    var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true; s.onerror = function () { error(ol); };
    document.head.appendChild(s);
    setTimeout(function () { if (!ids.length && !(window.YT && window.YT.Player)) error(ol); }, 15000);
  }

  function ver() {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es.some(function (x) { return x.isIntersecting; })) { io.disconnect(); iniciar(); } }, { rootMargin: '200px' });
      /* el contenedor empieza oculto: se observa un marcador visible cuando se abre la pestaña */
      var p = box.parentNode; var mo = new MutationObserver(function () { if (!p.hidden) { mo.disconnect(); box.hidden = false; io.observe(box); } });
      if (!p.hidden) { box.hidden = false; io.observe(box); } else mo.observe(p, { attributes: true, attributeFilter: ['hidden'] });
    } else iniciar();
  }
  /* app.js entrega aquí la lista que está en data/playlist.json (o la que cambies desde el portal) */
  window.RK = window.RK || {};
  window.RK.montarPlaylist = function (id, d) {
    if (!box) return false;
    if (cargado && id === ID) return true;
    ID = id; MUSICA = (d && d.url) || ('https://music.youtube.com/playlist?list=' + id); TITULO = (d && d.titulo) || ''; TEXTO = (d && d.texto) || '';
    if (!cargado) ver();
    return true;
  };
})();
