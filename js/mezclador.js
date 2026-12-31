/* Mezclador de pistas (mini DAW): una canción de ~20 s en pistas sueltas, en tres etapas (en bruto, mezcla y master).
   El visitante silencia o solea instrumentos y alterna la etapa; todo suena sincronizado con Web Audio. */
(function () {
  'use strict';
  var RK = window.RK, $ = function (id) { return document.getElementById(id); }, el = RK.el, API = RK.api;
  var INST = ['Batería', 'Bajo', 'Guitarras', 'Voces', 'Otros'];
  var ICO = { 'Batería': '🥁', 'Bajo': '🎸', 'Guitarras': '🎸', 'Voces': '🎤', 'Otros': '🎹', 'Completa': '🎵' };
  var FULL = 'Completa', ALIAS_FULL = /^(canci[oó]n( completa)?|completa|tema( completo)?|mezcla completa|full)$/i;
  var ETAPAS = [
    ['En bruto', 'EN BRUTO', 'Sin procesar: tal como entra al micrófono.'],
    ['Mezcla', 'MIX', 'Cada pista con su EQ, compresión, panning y efectos.'],
    ['Master', 'MASTER', 'Con la cadena de master: pegada, brillo y volumen comercial.']
  ];
  var activo = null; // mezclador que está sonando (solo uno a la vez)

  function parsear(g) {
    var pistas = {}, etapas = {};
    g.items.forEach(function (it) {
      var p = String(it.etiqueta || '').split(/\s*·\s*/); if (p.length < 2) return;
      if (ALIAS_FULL.test(p[0].trim())) p[0] = FULL;
      var i = p[0] === FULL ? 0 : INST.indexOf(p[0]), e = ETAPAS.map(function (x) { return x[0]; }).indexOf(p[1]); if (i < 0 || e < 0) return;
      (pistas[p[0]] = pistas[p[0]] || {})[p[1]] = it.enlace; etapas[p[1]] = true;
    });
    return { pistas: pistas, etapas: ETAPAS.filter(function (e) { return etapas[e[0]]; }), inst: INST.filter(function (i) { return pistas[i]; }), completa: !!pistas[FULL] };
  }
  function b64ab(b64) { var bin = atob(b64), n = bin.length, u = new Uint8Array(n); for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  function bajar(url) {
    var m = /^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/.exec(url);
    if (m) return RK.pedir(API + '?accion=audiomix&id=' + m[1]).then(function (d) { if (!d || !d.ok) throw new Error((d && d.error) || 'No se pudo cargar el audio.'); return b64ab(d.b64); });
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('No se pudo cargar el audio.'); return r.arrayBuffer(); });
  }
  function decodificar(ctx, ab) {
    return new Promise(function (ok, mal) { var r = ctx.decodeAudioData(ab, ok, mal); if (r && r.then) r.then(ok, mal); });
  }

  var TXT_ETAPA = {
    'En bruto': 'EN BRUTO · Así entra al micrófono: sin EQ, sin compresión, sin efectos. Es la materia prima.',
    'Mezcla': 'MIX · La mezcla da forma: el EQ limpia, la compresión controla la dinámica, el panning ubica cada pista y los efectos dan espacio.',
    'Master': 'MASTER · El pulido final: cohesión, brillo y volumen comercial para que suene bien en cualquier parlante o plataforma.'
  };
  var TXT_INST = {
    'Batería': 'revisa la pegada del bombo y la caja, y cómo respiran los platillos.',
    'Bajo': 'es la base: mira cómo se acopla al bombo y sostiene la armonía.',
    'Guitarras': 'llenan el espectro; el panning las abre a los lados para dejar espacio.',
    'Voces': 'van al frente: compresión para que se entienda cada palabra y espacio para que respire.',
    'Otros': 'escúchala aislada para notar qué aporta al conjunto.'
  };
  var TXT_ETAPA_CORTA = { 'En bruto': 'Sin procesar', 'Mezcla': 'Con mezcla', 'Master': 'Con master' };
  var COLOR = { 'Completa': '#f5c542', 'Batería': '#ff8a3d', 'Bajo': '#a78bfa', 'Guitarras': '#4ea8ff', 'Voces': '#ff5fa2', 'Otros': '#3ddc84' };
  function picos(buf, n) {
    var out = new Float32Array(n), canales = [], c, k, i;
    for (c = 0; c < buf.numberOfChannels; c++) canales.push(buf.getChannelData(c));
    var paso = Math.max(1, Math.floor(buf.length / n));
    for (i = 0; i < n; i++) { var m = 0, ini = i * paso, fin = Math.min(buf.length, ini + paso); for (c = 0; c < canales.length; c++) { var d = canales[c]; for (k = ini; k < fin; k += 8) { var v = d[k] < 0 ? -d[k] : d[k]; if (v > m) m = v; } } out[i] = m; }
    return out;
  }
  /* Mezcla un color #rrggbb con blanco (k de 0 a 1). */
  function claro(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return 'rgb(' + Math.round(r + (255 - r) * k) + ',' + Math.round(g + (255 - g) * k) + ',' + Math.round(b + (255 - b) * k) + ')'; }
  /* Forma de onda al estilo de un DAW (LUNA): clip de color con la onda llena, clara y simétrica. */
  function dibujar(cv, pk, color) {
    var dpr = window.devicePixelRatio || 1, cw = cv.clientWidth, ch = cv.clientHeight;
    if (!cw || !ch) return; /* sección oculta: se vuelve a dibujar al mostrarse */
    var w = Math.round(cw * dpr), h = Math.round(ch * dpr);
    if (cv.width !== w) cv.width = w; if (cv.height !== h) cv.height = h;
    var g = cv.getContext('2d'); g.clearRect(0, 0, w, h);
    var m = Math.round(3 * dpr), r = Math.round(4 * dpr), x0 = 0, y0 = m, cwid = w, chei = h - 2 * m, mid = h / 2;
    g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + cwid, y0, x0 + cwid, y0 + chei, r); g.arcTo(x0 + cwid, y0 + chei, x0, y0 + chei, r); g.arcTo(x0, y0 + chei, x0, y0, r); g.arcTo(x0, y0, x0 + cwid, y0, r); g.closePath();
    g.save(); g.clip();
    g.fillStyle = color; g.globalAlpha = .34; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, mid - dpr / 2, w, Math.max(1, dpr));
    if (pk) {
      var max = 0.001, a, x; for (a = 0; a < pk.length; a++) if (pk[a] > max) max = pk[a];
      var amp = (chei / 2) - 3 * dpr, paso = Math.max(1, Math.round(dpr)), n = pk.length;
      g.fillStyle = claro(color, .82);
      g.beginPath(); g.moveTo(0, mid);
      for (x = 0; x <= w; x += paso) { var i0 = Math.floor(x / w * n), i1 = Math.min(n - 1, Math.max(i0, Math.floor((x + paso) / w * n))), v = 0, k; for (k = i0; k <= i1; k++) if (pk[k] > v) v = pk[k]; g.lineTo(x, mid - Math.max(dpr * .6, Math.pow(v / max, .8) * amp)); }
      for (x = w; x >= 0; x -= paso) { var j0 = Math.floor(x / w * n), j1 = Math.min(n - 1, Math.max(j0, Math.floor((x + paso) / w * n))), u = 0, q; for (q = j0; q <= j1; q++) if (pk[q] > u) u = pk[q]; g.lineTo(x, mid + Math.max(dpr * .6, Math.pow(u / max, .8) * amp)); }
      g.closePath(); g.fill();
    }
    g.restore();
    g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + cwid, y0, x0 + cwid, y0 + chei, r); g.arcTo(x0 + cwid, y0 + chei, x0, y0 + chei, r); g.arcTo(x0, y0 + chei, x0, y0, r); g.arcTo(x0, y0, x0 + cwid, y0, r); g.closePath();
    g.strokeStyle = color; g.globalAlpha = .75; g.lineWidth = Math.max(1, dpr); g.stroke(); g.globalAlpha = 1;
  }

  function montar(cont, g, auto) {
    var P = parsear(g); if ((P.inst.length < 1 && !P.completa) || !P.etapas.length) return;
    var FILAS = P.inst.concat(P.completa ? [FULL] : []);
    cont.textContent = '';
    if (g.descripcion) cont.appendChild(el('p', 'nota', g.descripcion));
    var Ctx = window.AudioContext || window.webkitAudioContext;
    var cargar = el('button', 'btn', '▶ Cargar mezclador'); cargar.type = 'button';
    var estado = el('p', 'nota mz-estado', 'Carga unos 20 segundos de audio en pistas. Con datos móviles, mejor con Wi‑Fi.');
    cont.appendChild(cargar); cont.appendChild(estado);
    if (!Ctx) { cargar.disabled = true; estado.textContent = 'Tu navegador no admite el mezclador. Prueba con Chrome, Safari o Firefox actualizados.'; return; }
    var ctx, buffers = {}, pk = {}, gains = {}, fuentes = [], etapa = P.etapas[0][0];
    var pend = {}, modo = P.inst.length ? 'pistas' : 'completa', mute = {}, solo = {}, dur = 0, t0 = 0, desde = 0, sonando = false, raf = 0, ui = {};

    function audible(i) { if (i === FULL) return modo === 'completa'; if (modo === 'completa') return false; var haySolo = P.inst.some(function (x) { return solo[x]; }); return !mute[i] && (haySolo ? !!solo[i] : true); }
    function pintarOndas() {
      FILAS.forEach(function (i) { if (ui.filas[i].row.hidden) return; dibujar(ui.filas[i].cv, pk[i + '|' + etapa], COLOR[i]); });
    }
    function aplicar(redibujar) {
      FILAS.forEach(function (i) { P.etapas.forEach(function (e) {
        var gn = gains[i + '|' + e[0]]; if (!gn) return;
        gn.gain.setTargetAtTime(e[0] === etapa && audible(i) ? 1 : 0, ctx.currentTime, 0.012);
      }); });
      var faltan = [];
      FILAS.forEach(function (i) {
        var f = ui.filas[i], hay = !!buffers[i + '|' + etapa];
        f.row.hidden = (i === FULL) !== (modo === 'completa');
        f.m.setAttribute('aria-pressed', mute[i] ? 'true' : 'false'); f.s.setAttribute('aria-pressed', solo[i] ? 'true' : 'false');
        f.row.classList.toggle('apagada', !hay || !audible(i)); f.row.classList.toggle('sin-pista', !hay); if (!hay && !f.row.hidden) faltan.push(i);
      });
      if (ui.modo) [].forEach.call(ui.modo.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-m') === modo ? 'true' : 'false'); });
      [].forEach.call(ui.et.children, function (b) { var e = b.getAttribute('data-e'), on = e === etapa, lista = !pend[e]; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.disabled = !lista; b.classList.toggle('cargando', !lista); });
      aplicar.faltan = faltan;
      if (redibujar !== false) pintarOndas();
    }
    var tglobo = 0;
    function globo(t) { if (!ui.globo) return; ui.globo.textContent = t; ui.globo.classList.add('ver'); clearTimeout(tglobo); tglobo = setTimeout(function () { ui.globo.classList.remove('ver'); }, 7000); }
    function pos() { return sonando ? ((ctx.currentTime - t0) % dur) : desde; }
    function detener() { fuentes.forEach(function (s) { try { s.stop(); } catch (x) { /* ya detenida */ } try { s.disconnect(); } catch (x) { /* sin conexión */ } }); fuentes = []; }
    function iniciar(off) {
      detener(); desde = off; t0 = ctx.currentTime - off;
      Object.keys(buffers).forEach(function (k) { var s = ctx.createBufferSource(); s.buffer = buffers[k]; s.loop = true; s.loopStart = 0; s.loopEnd = dur; s.connect(gains[k]); s.start(0, off); fuentes.push(s); });
    }
    function hora(t) { var m = Math.floor(t / 60), s = t - m * 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); }
    function mostrarPos() { var p = pos(), f = dur ? p / dur : 0; ui.tiempo.textContent = hora(p); ui.lanes.setAttribute('aria-valuenow', String(Math.round(f * 100))); FILAS.forEach(function (i) { ui.filas[i].prog.style.left = (f * 100).toFixed(2) + '%'; }); }
    function bucle() { mostrarPos(); if (sonando) raf = requestAnimationFrame(bucle); }
    function reproducir() { if (activo && activo !== api) activo.pausar(); ctx.resume(); iniciar(desde); sonando = true; activo = api; ui.play.textContent = '⏸'; ui.play.setAttribute('aria-label', 'Pausa'); ui.play.setAttribute('aria-pressed', 'true'); bucle(); }
    function pausar() { if (!sonando) return; desde = pos(); sonando = false; detener(); ui.play.textContent = '▶'; ui.play.setAttribute('aria-label', 'Reproducir'); ui.play.setAttribute('aria-pressed', 'false'); cancelAnimationFrame(raf); mostrarPos(); }
    function ir(frac) { frac = Math.max(0, Math.min(0.999, frac)); desde = frac * dur; if (sonando) iniciar(desde); mostrarPos(); }
    var api = { pausar: pausar };

    function construir() {
      cont.textContent = '';
      if (g.descripcion) cont.appendChild(el('p', 'nota', g.descripcion));
      var daw = el('div', 'mz-daw');
      // barra superior (transporte y etapa)
      var top = el('div', 'mz-top');
      ui.play = el('button', 'mz-play', '▶'); ui.play.type = 'button'; ui.play.setAttribute('aria-label', 'Reproducir'); ui.play.setAttribute('aria-pressed', 'false');
      ui.play.addEventListener('click', function () { if (sonando) pausar(); else reproducir(); });
      var rel = el('div', 'mz-reloj'); ui.tiempo = el('b', '', hora(0)); rel.appendChild(ui.tiempo); rel.appendChild(el('small', '', '/ ' + hora(dur)));
      var tit = el('div', 'mz-sesion'); tit.appendChild(el('small', '', 'SESIÓN')); tit.appendChild(el('b', '', g.grupo));
      ui.et = el('div', 'mz-etapas'); ui.et.setAttribute('role', 'group'); ui.et.setAttribute('aria-label', 'Etapa del sonido');
      P.etapas.forEach(function (e) {
        var b = el('button', 'mz-et'); b.type = 'button'; b.setAttribute('data-e', e[0]); b.setAttribute('aria-pressed', 'false');
        b.appendChild(el('i', 'mz-led')); b.appendChild(el('span', '', e[1])); b.title = TXT_ETAPA_CORTA[e[0]]; b.addEventListener('click', function () { etapa = e[0]; aplicar(); var f = aplicar.faltan || []; globo(TXT_ETAPA[e[0]] + (f.length ? ' (Sin pista separada de: ' + f.join(', ') + '; viene como conjunto.)' : '')); }); ui.et.appendChild(b);
      });
      if (P.inst.length && P.completa) {
        ui.modo = el('div', 'mz-etapas mz-modo'); ui.modo.setAttribute('role', 'group'); ui.modo.setAttribute('aria-label', 'Qué escuchar');
        [['pistas', 'PISTAS', 'Cada instrumento por separado: solo, silencio y mezcla.'], ['completa', 'CANCIÓN COMPLETA', 'La canción entera, sin separar los instrumentos.']].forEach(function (m) {
          var b = el('button', 'mz-et'); b.type = 'button'; b.setAttribute('data-m', m[0]); b.setAttribute('aria-pressed', 'false'); b.title = m[2];
          b.appendChild(el('i', 'mz-led')); b.appendChild(el('span', '', m[1]));
          b.addEventListener('click', function () { modo = m[0]; aplicar(); globo(m[0] === 'completa' ? 'CANCIÓN COMPLETA · Suena la versión entera; cambia entre EN BRUTO, MIX y MASTER para comparar.' : 'PISTAS · Cada instrumento por separado: usa S para solo y M para silenciar.'); }); ui.modo.appendChild(b);
        });
      }
      top.appendChild(ui.play); top.appendChild(rel); top.appendChild(tit); if (ui.modo) top.appendChild(ui.modo); top.appendChild(ui.et); daw.appendChild(top);
      // pistas con forma de onda
      ui.lanes = el('div', 'mz-pistas'); ui.lanes.tabIndex = 0; ui.lanes.setAttribute('role', 'slider'); ui.lanes.setAttribute('aria-label', 'Posición de la canción'); ui.lanes.setAttribute('aria-valuemin', '0'); ui.lanes.setAttribute('aria-valuemax', '100'); ui.lanes.setAttribute('aria-valuenow', '0');
      ui.lanes.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowRight') { ir((pos() + 1) / dur); ev.preventDefault(); } else if (ev.key === 'ArrowLeft') { ir((pos() - 1) / dur); ev.preventDefault(); } else if (ev.key === ' ') { if (sonando) pausar(); else reproducir(); ev.preventDefault(); }
      });
      var reg = el('div', 'mz-regla'); reg.appendChild(el('span', 'mz-regla-t', 'TRACKS')); var rr = el('div', 'mz-regla-m'); reg.appendChild(rr);
      var cada = dur > 90 ? 15 : dur > 40 ? 10 : 5; for (var tk = 0; tk < dur; tk += cada) { var mk = el('span', 'mz-tick', Math.floor(tk / 60) + ':' + (tk % 60 < 10 ? '0' : '') + (tk % 60)); mk.style.left = (tk / dur * 100) + '%'; rr.appendChild(mk); }
      ui.lanes.appendChild(reg);
      ui.filas = {};
      FILAS.forEach(function (i) {
        var row = el('div', 'mz-pista'); row.style.setProperty('--c', COLOR[i]);
        var cab = el('div', 'mz-cab'); cab.appendChild(el('span', 'mz-ico', ICO[i])); cab.appendChild(el('b', 'mz-nom', i));
        var bt = el('div', 'mz-bts'), m = el('button', 'mz-b', 'M'), s = el('button', 'mz-b', 'S'); m.type = s.type = 'button';
        m.title = 'Silenciar ' + i; s.title = 'Solo ' + i; m.setAttribute('aria-label', 'Silenciar ' + i); s.setAttribute('aria-label', 'Solo ' + i); m.setAttribute('aria-pressed', 'false'); s.setAttribute('aria-pressed', 'false');
        m.addEventListener('click', function () { mute[i] = !mute[i]; aplicar(false); globo(mute[i] ? 'Silenciaste ' + i + ': escucha cómo suena el resto sin ella; así se nota lo que aporta.' : i + ' vuelve a sonar.'); }); s.addEventListener('click', function () { solo[i] = !solo[i]; aplicar(false); globo(solo[i] ? 'SOLO · ' + i + ': ' + TXT_INST[i] : 'Salió del solo.'); });
        bt.appendChild(s); bt.appendChild(m); if (i !== FULL) cab.appendChild(bt);
        var onda = el('div', 'mz-onda'), cv = document.createElement('canvas'), prog = el('div', 'mz-prog'); cv.setAttribute('aria-hidden', 'true');
        onda.appendChild(cv); onda.appendChild(prog); onda.appendChild(el('span', 'mz-nopista', 'sin pista en esta etapa'));
        var arrastra = false;
        function desdeEvento(ev) { var r = onda.getBoundingClientRect(); ir((ev.clientX - r.left) / r.width); }
        onda.addEventListener('pointerdown', function (ev) { arrastra = true; try { onda.setPointerCapture(ev.pointerId); } catch (x) { /* sin captura */ } desdeEvento(ev); });
        onda.addEventListener('pointermove', function (ev) { if (arrastra) desdeEvento(ev); });
        onda.addEventListener('pointerup', function () { arrastra = false; }); onda.addEventListener('pointercancel', function () { arrastra = false; });
        row.appendChild(cab); row.appendChild(onda); ui.lanes.appendChild(row); ui.filas[i] = { row: row, m: m, s: s, cv: cv, prog: prog };
      });
      ui.globo = el('div', 'mz-globo'); ui.globo.setAttribute('role', 'status'); ui.globo.setAttribute('aria-live', 'polite');
      var cuerpoPistas = el('div', 'mz-cuerpo-p'); cuerpoPistas.appendChild(ui.lanes); cuerpoPistas.appendChild(ui.globo); daw.appendChild(cuerpoPistas);
      var pie = el('div', 'mz-pie'); var rs = el('button', 'btn chico sec-b', 'Reiniciar pistas'); rs.type = 'button';
      rs.addEventListener('click', function () { mute = {}; solo = {}; aplicar(false); globo('Todas las pistas activas: así suena el conjunto.'); }); pie.appendChild(rs);
      pie.appendChild(el('small', 'nota', 'S = solo · M = silenciar · toca la onda para saltar.'));
      daw.appendChild(pie); cont.appendChild(daw);
      aplicar(); mostrarPos(); globo('Toca ▶ y cambia entre EN BRUTO, MIX y MASTER mientras suena. Con S escuchas una pista sola.');
      var tmr = 0; window.addEventListener('resize', function () { clearTimeout(tmr); tmr = setTimeout(pintarOndas, 150); });
      if (window.ResizeObserver) { var ro = new ResizeObserver(function () { clearTimeout(tmr); tmr = setTimeout(pintarOndas, 60); }); ro.observe(ui.lanes); }
    }

    if (auto && Ctx) { /* precarga en segundo plano: cuando el visitante llega a Demostración técnica ya está listo */
      var c = navigator.connection || {}; var lenta = c.saveData || /(^|-)2g$|^3g$/.test(c.effectiveType || '');
      if (!lenta) {
        var lanzar = function () { if (!cargar.disabled) { estado.textContent = 'Preparando el mezclador…'; cargar.click(); } };
        var tarde = function () { setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(lanzar, { timeout: 4000 }); else lanzar(); }, 1200); };
        if (document.readyState === 'complete') tarde(); else window.addEventListener('load', tarde);
      }
    }
    cargar.addEventListener('click', function () {
      cargar.disabled = true; ctx = new Ctx(); try { ctx.resume(); } catch (x) { /* se reanuda al reproducir */ }
      var lista = []; P.etapas.forEach(function (e) { FILAS.forEach(function (i) { var u = P.pistas[i] && P.pistas[i][e[0]]; if (u) { lista.push([i, e[0], u]); pend[e[0]] = (pend[e[0]] || 0) + 1; } }); });
      var hechos = 0, sig = 0, listo = false, primera = P.etapas[0][0];
      estado.textContent = 'Cargando pistas 0/' + lista.length + '…';
      function nueva(k) { // pista que llega con el mezclador ya abierto: entra sincronizada
        var gn = ctx.createGain(); gn.gain.value = 0; gn.connect(ctx.destination); gains[k] = gn;
        if (sonando) { var s = ctx.createBufferSource(); s.buffer = buffers[k]; s.loop = true; s.loopStart = 0; s.loopEnd = dur; s.connect(gn); s.start(0, pos()); fuentes.push(s); }
      }
      function uno() {
        if (sig >= lista.length) return Promise.resolve();
        var it = lista[sig++], k = it[0] + '|' + it[1];
        return bajar(it[2]).then(function (ab) { return decodificar(ctx, ab); }).then(function (b) {
          buffers[k] = b; pk[k] = picos(b, 480); pend[it[1]]--; if (!pend[it[1]]) delete pend[it[1]]; ++hechos;
          if (!listo) estado.textContent = 'Cargando pistas ' + hechos + '/' + lista.length + '…';
          if (listo) { nueva(k); aplicar(); }
          else if (!pend[primera]) { // primera etapa completa: ya se puede usar
            listo = true; dur = Math.min.apply(null, Object.keys(buffers).map(function (x) { return buffers[x].duration; }));
            Object.keys(buffers).forEach(function (x) { var gn = ctx.createGain(); gn.gain.value = 0; gn.connect(ctx.destination); gains[x] = gn; });
            construir(); globo('Ya puedes escuchar. Las otras etapas (MIX y MASTER) siguen cargando en segundo plano.');
          }
        }).then(uno);
      }
      Promise.all([uno(), uno(), uno(), uno()]).then(function () {
        if (!listo) { dur = Math.min.apply(null, Object.keys(buffers).map(function (k) { return buffers[k].duration; })); Object.keys(buffers).forEach(function (k) { var gn = ctx.createGain(); gn.gain.value = 0; gn.connect(ctx.destination); gains[k] = gn; }); construir(); }
        else aplicar();
      }).catch(function (er) {
        if (listo) { globo('No se pudo cargar una etapa. Recarga la página para intentarlo de nuevo.'); return; }
        try { ctx.close(); } catch (x) { /* ya cerrado */ }
        estado.textContent = 'No se pudo cargar el mezclador' + (er && er.message ? ' (' + er.message + ')' : '') + '. Intenta de nuevo.'; cargar.disabled = false;
      });
    });
  }

  /* idCont/idVac/txt permiten montar una segunda copia (p. ej. en la ficha técnica) con otros títulos. */
  function mezclador(grupos, idCont, idVac, txt) {
    var cont = $(idCont || 'mezclador'), vac = $(idCont ? idVac : 'mezclador-vacio'); if (!cont) return; txt = txt || {};
    var validos = grupos.filter(function (g) { var p = parsear(g); return (p.inst.length || p.completa) && p.etapas.length; });
    cont.textContent = ''; cont.hidden = !validos.length; if (vac) vac.hidden = !!validos.length; if (!validos.length) return;
    cont.appendChild(el('div', 'comp-kick', txt.kick || 'Mini DAW · Prueba tú mismo'));
    cont.appendChild(el('h3', 'comp-tit', txt.tit || 'Mezclador de pistas'));
    cont.appendChild(el('p', 'comp-sub', txt.sub || 'Un tramo de una canción grabada aquí, pista por pista. Escucha cada instrumento solo o sin él, y alterna entre el sonido en bruto, la mezcla y el master para notar qué aporta cada etapa.'));
    var sel = el('div', 'comp-canciones'), cuerpo = el('div', 'mz-cuerpo'); cont.appendChild(sel); cont.appendChild(cuerpo);
    var primera = true;
    function ver(g, b) {
      if (activo) activo.pausar();
      [].forEach.call(sel.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      montar(cuerpo, g, primera); primera = false;
    }
    if (validos.length > 1) validos.forEach(function (g) { var b = el('button', 'btn chico sec-b', g.grupo); b.type = 'button'; b.addEventListener('click', function () { ver(g, b); }); sel.appendChild(b); });
    else cont.insertBefore(el('div', 'comp-cancion', '🎵 ' + validos[0].grupo), sel);
    ver(validos[0], validos.length > 1 ? sel.firstChild : null);
  }
  RK.mezclador = mezclador;
  RK.mezPausar = function () { if (activo) activo.pausar(); };
  document.addEventListener('visibilitychange', function () { if (document.hidden && activo) activo.pausar(); });
})();
