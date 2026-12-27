/* Portada: fotos en disolución (sala y estudio), medidor LED estéreo, VU analógicos, multitrack que se dibuja y faders en movimiento.
   Todo es decoración: no lee audio ni toca datos. Se detiene fuera de pantalla y con «reducir movimiento». */
(function () {
  'use strict';
  var reducir = matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* 1 · Disolución cruzada de fotos: fotos de la sala y del estudio (carpeta Fotos Rockerío), en orden distinto en cada visita.
     La primera va fija (carga al instante); las demás se cargan justo antes de que les toque aparecer. */
  var FOTOS = {
    sala: [['assets/drive/sala-escenario.webp', 'Sala de ensayo'], ['assets/drive/sala-vista.webp', 'Batería Pearl Export'], ['assets/drive/sala-bombo.webp', 'Bombo Rockerío'], ['assets/drive/sala-marshall.webp', 'Marshall y Orange'],
      ['assets/drive/sala-bombo-akg.webp', 'Bombo con micrófono'], ['assets/drive/sala-parlante.webp', 'Monitoreo en sala'], ['assets/drive/sala-fender.webp', 'Amplificador Fender'], ['assets/drive/sala-radial.webp', 'Radial X-Amp'], ['assets/drive/sala-di.webp', 'Cajas directas']],
    est: [['assets/drive/est-control.webp', 'Control room'], ['assets/drive/est-ssl-six.webp', 'SSL SiX'], ['assets/drive/est-gretsch.webp', 'Batería Gretsch'], ['assets/drive/est-telefunken.webp', 'Micrófono Telefunken'],
      ['assets/drive/est-amp.webp', 'Amplificador y micrófonos'], ['assets/drive/est-channel.webp', 'Channel strips SSL'], ['assets/drive/est-compresores.webp', 'Compresores'], ['assets/drive/est-oh.webp', 'Overheads Telefunken'], ['assets/drive/est-beta91.webp', 'Beta 91 en el bombo'], ['assets/drive/est-stage-2.webp', 'Entradas de la consola']]
  };
  function mezclar(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var zonas = [].slice.call(document.querySelectorAll('.zona .dz'));
  zonas.forEach(function (dz) {
    var z = dz.parentNode.getAttribute('data-zona'), primera = dz.firstElementChild;
    mezclar((FOTOS[z] || []).slice()).forEach(function (f) { var i = document.createElement('i'); i.setAttribute('data-f', f[0]); i.setAttribute('data-t', f[1]); dz.appendChild(i); });
    var fs = [].slice.call(dz.children), n = fs.length, SLOT = 4600, D = n * SLOT, slot = 1 / n;
    fs.forEach(function (el, k) {
      var u = 'url("' + el.getAttribute('data-f') + '")';
      var t = el.getAttribute('data-t'); if (t) { var e = document.createElement('em'); e.textContent = t; el.appendChild(e); }
      var poner = function () { el.style.backgroundImage = u; };
      if (k === 0) poner(); else addEventListener('load', function () { setTimeout(poner, Math.max(500, (k * SLOT) - 2200)); });
      if (reducir || !el.animate) { el.style.opacity = k === 0 ? 1 : 0; return; }
      el.animate([
        { opacity: 0, transform: 'scale(1)', offset: 0 },
        { opacity: 1, offset: slot * .25 }, { opacity: 1, offset: slot },
        { opacity: 0, transform: 'scale(1.09)', offset: slot * 1.35 },
        { opacity: 0, transform: 'scale(1.09)', offset: 1 }
      ], { duration: D, iterations: Infinity, delay: -((n - k) % n) * slot * D, easing: 'linear' });
    });
  });

  /* 2 · Medidores y multitrack */
  var led = document.getElementById('led'), cv = document.getElementById('mt'), fad = document.getElementById('fad'), tc = document.getElementById('tc');
  var vus = [].slice.call(document.querySelectorAll('.vu'));
  if (!led && !cv && !vus.length) return;

  var N = 26, TOPE = N - 4; /* el LED nunca pasa del último amarillo: suena fuerte, jamás clipea */
  var rows = [], lv = [0, 0], pk = [0, 0], pkT = [0, 0], vu = [0, 0], vv = [0, 0], seed = [0, 0], bpm = 104;
  if (led) [].forEach.call(led.querySelectorAll('span'), function (sp) { var a = []; for (var i = 0; i < N; i++) { var s = document.createElement('s'); s.className = i >= N - 3 ? 'r' : i >= N - 8 ? 'y' : 'g'; sp.appendChild(s); a.push(s); } rows.push(a); });

  /* VU: cara oscura retroiluminada, escala fina, aguja naranja (se mueve alrededor del 0) */
  var VU = '<svg viewBox="0 0 92 56"><defs><radialGradient id="gvu" cx="50%" cy="100%" r="110%"><stop offset="0" stop-color="#5a4020"/><stop offset=".6" stop-color="#1c140b"/><stop offset="1" stop-color="#0a0807"/></radialGradient></defs><rect width="92" height="56" fill="url(#gvu)"/>' +
    escala() +
    '<text x="46" y="53" text-anchor="middle" fill="#e8dcc0" style="font:600 6.5px Oswald,sans-serif;letter-spacing:.15em">VU</text>' +
    '<line class="nd" x1="46" y1="60" x2="46" y2="13" stroke="#ff8a1f" stroke-width="1.3" stroke-linecap="round" style="transform-origin:46px 60px;filter:drop-shadow(0 0 2px #ff8a1f)"/><circle cx="46" cy="60" r="4" fill="#15110d" stroke="#3a3530"/><path d="M0 0H92V16Q46 24 0 16Z" fill="#fff" opacity=".07"/></svg>';
  function pt(a, r) { var t = (a - 90) * Math.PI / 180; return [46 + r * Math.cos(t), 60 + r * Math.sin(t)]; }
  function escala() {
    var s = '', i, a, p1, p2;
    var arc = function (a0, a1, r, c, w) { var x = pt(a0, r), y = pt(a1, r); return '<path d="M' + x[0].toFixed(1) + ' ' + x[1].toFixed(1) + 'A' + r + ' ' + r + ' 0 0 1 ' + y[0].toFixed(1) + ' ' + y[1].toFixed(1) + '" fill="none" stroke="' + c + '" stroke-width="' + w + '"/>'; };
    s += arc(-48, 48, 45, '#e8dcc0', .7) + arc(24, 48, 43, '#ff4d3d', 2.2);
    for (i = 0, a = -48; a <= 48; a += 12, i++) { p1 = pt(a, 44); p2 = pt(a, 44 - (i % 2 ? 3.5 : 6)); s += '<line x1="' + p1[0].toFixed(1) + '" y1="' + p1[1].toFixed(1) + '" x2="' + p2[0].toFixed(1) + '" y2="' + p2[1].toFixed(1) + '" stroke="' + (a >= 24 ? '#ff4d3d' : '#e8dcc0') + '" stroke-width="1"/>'; }
    [[-48, '-20', '#e8dcc0'], [24, '0', '#e8dcc0'], [48, '+3', '#ff4d3d']].forEach(function (l) { var p = pt(l[0], l[0] === 48 ? 33 : 34); s += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 2).toFixed(1) + '" text-anchor="middle" fill="' + l[2] + '" style="font:600 6.5px Oswald,sans-serif">' + l[1] + '</text>'; });
    return s;
  }
  vus.forEach(function (e) { e.innerHTML = VU; });
  var nd = vus.map(function (e) { return e.querySelector('.nd'); });

  /* Multitrack + mezclador (estilo estación de trabajo moderna: pistas con clips, regla de compases y canales con medidor, fader y paneo) */
  var cols = ['#ff5a4d', '#4d9bff', '#34d17a', '#f5b400', '#b57cff'], nom = ['BATERÍA', 'BAJO', 'GUITARRA', 'TECLADOS', 'VOZ'], DUR = 24, W = 0, H = 0, dpr = Math.min(2, devicePixelRatio || 1), cx = cv && cv.getContext ? cv.getContext('2d') : null;
  var FV = [.74, .68, .71, .64, .78, .76], PAN = [0, 0, -.45, .45, 0, 0], chs = [], nivel = [0, 0, 0, 0, 0], pico = [0, 0, 0, 0, 0];
  function hs(n) { var s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function dbTxt(v) { var d = v > .75 ? (v - .75) * 24 : -(1 - v / .75) * 60; return (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(1); }
  if (fad) {
    for (var i = 0; i < 6; i++) {
      var m = i === 5, c = document.createElement('div'); c.className = 'ch' + (m ? ' ms-master' : ''); c.style.setProperty('--c', m ? '#e9e4dc' : cols[i]);
      c.innerHTML = '<div class="pn"><i style="transform:rotate(' + (PAN[i] * 130) + 'deg)"></i></div><div class="bt"><b>' + (m ? '' : 'M') + '</b><b>' + (m ? '' : 'S') + '</b></div>' +
        '<div class="fm"><div class="mt"><u></u>' + (m ? '<u></u>' : '') + '</div><div class="fd"><i style="top:' + ((1 - FV[i]) * 100) + '%"></i></div></div><span class="db">' + dbTxt(FV[i]) + '</span><span class="nm">' + (m ? 'MASTER' : nom[i]) + '</span>';
      fad.appendChild(c); chs.push({ u: [].slice.call(c.querySelectorAll('.mt u')) });
    }
  }
  function medir() { if (!cv) return; var r = cv.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; if (cx) cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function amp(i, t) { /* forma de onda de cada instrumento, fija en el tiempo */
    var b = 60 / bpm, ph = (t % b) / b, beat = Math.floor(t / b), e, j = .72 + .28 * hs(Math.floor(t * 520) + i * 9);
    if (i === 0) { var h8 = (t % (b / 2)) / (b / 2); e = Math.max(Math.exp(-ph * 5.5) * .95, beat % 2 ? Math.exp(-ph * 6) * .8 : 0, .3 * Math.exp(-h8 * 6)); }
    else if (i === 1) { e = (.42 + .3 * hs(beat * 1.9 + Math.floor(beat / 4))) * (.65 + .35 * Math.exp(-ph * 1.6)); }
    else if (i === 2) { var p2 = (t % (b * 2)) / (b * 2); e = (.28 + .6 * Math.exp(-p2 * 2.2)) * (hs(Math.floor(t / (b / 2)) * 3.3) > .25 ? 1 : .55); }
    else if (i === 3) { var p4 = (t % (b * 4)) / (b * 4); e = (.3 + .35 * hs(Math.floor(t / (b * 4)) * 2.3)) * (.55 + .45 * Math.sin(Math.PI * Math.min(1, p4 * 1.1))) * (.85 + .15 * Math.sin(t * 5.2)); }
    else { var fr = (t / (b * 2)) % 1, fr2 = Math.floor(t / (b * 2)); e = hs(fr2 * 1.7) > .38 ? Math.sin(Math.PI * Math.min(1, fr * 1.25)) * (.4 + .45 * hs(Math.floor(t * 7) + 5)) : .03; }
    return Math.min(1, e * j);
  }
  function sig(t, c) { /* señal tipo música: bombo en cada pulso, caja a contratiempo, ruido */
    var b = 60 / bpm, ph = (t % b) / b, kk = Math.exp(-ph * 7), bar = Math.floor(t / b) % 4, sn = (bar % 2 === 1) ? Math.exp(-ph * 9) * .55 : 0;
    var sw = .5 + .5 * Math.sin(t * .35 + c);
    seed[c] += (Math.random() - .5) * .5; seed[c] *= .8;
    return Math.min(1.05, (.30 + .45 * kk + sn + .18 * Math.abs(seed[c]) * 2 + .06 * Math.sin(t * 9 + c * 2)) * (.7 + .3 * sw) * (c ? .96 : 1));
  }
  function pica(i, t) { var m = 0; for (var k = 0; k < 4; k++) m = Math.max(m, amp(i, t - k * .012)); return m; }

  var t0 = performance.now(), last = t0, vivo = true, raf = 0;
  function dibujaMulti(t) {
    if (!cx || !W) return;
    var p = t / DUR, RH = 18, HW = W < 420 ? 66 : 92, lh = (H - RH) / 5, aw = W - HW, i, j, n, y, mid, a, px = HW + aw * p, x0 = HW + 3, step = 1.7, bar = 60 / bpm * 4;
    cx.clearRect(0, 0, W, H);
    cx.fillStyle = '#0c0b0a'; cx.fillRect(0, 0, W, H);
    /* regla de compases */
    cx.fillStyle = '#16130f'; cx.fillRect(0, 0, W, RH);
    cx.font = '600 9px Inter,sans-serif'; cx.textBaseline = 'middle';
    for (j = 0; j * bar < DUR; j++) { var xx = HW + aw * (j * bar / DUR); cx.fillStyle = 'rgba(255,255,255,.07)'; cx.fillRect(xx, RH, 1, H - RH); cx.fillStyle = '#9a9288'; cx.fillRect(xx, 8, 1, 10); cx.fillText(String(j + 1), xx + 4, 8); for (var q = 1; q < 4; q++) { cx.fillStyle = 'rgba(255,255,255,.035)'; cx.fillRect(xx + aw * bar / DUR * q / 4, RH, 1, H - RH); cx.fillStyle = '#5c564e'; cx.fillRect(xx + aw * bar / DUR * q / 4, 14, 1, 4); } }
    for (i = 0; i < 5; i++) {
      y = RH + i * lh; mid = y + 6 + (lh - 6) / 2;
      cx.fillStyle = i % 2 ? '#100e0c' : '#13110e'; cx.fillRect(HW, y, aw, lh);
      /* cabecera de pista */
      cx.fillStyle = '#1b1814'; cx.fillRect(0, y, HW, lh); cx.fillStyle = cols[i]; cx.fillRect(0, y, 3, lh);
      cx.fillStyle = '#e8e2d8'; cx.font = '700 9.5px Oswald,sans-serif'; cx.textBaseline = 'alphabetic'; cx.fillText(nom[i], 9, y + 13);
      cx.fillStyle = '#ef4444'; cx.beginPath(); cx.arc(HW - 9, y + 9, 3, 0, 6.3); cx.fill();
      cx.fillStyle = '#3a342d'; cx.fillRect(9, y + lh - 9, HW - 20, 3); cx.fillStyle = cols[i]; cx.fillRect(9, y + lh - 9, (HW - 20) * Math.min(1, nivel[i] * .9 + .08), 3);
      cx.fillStyle = 'rgba(0,0,0,.45)'; cx.fillRect(0, y + lh - 1, W, 1);
      /* clip que se está grabando */
      var cw = Math.max(0, px - x0);
      if (cw > 4) {
        cx.fillStyle = cols[i] + '2e'; cx.fillRect(x0, y + 2, cw, lh - 4);
        cx.fillStyle = cols[i]; cx.fillRect(x0, y + 2, cw, 9);
        cx.fillStyle = '#14110d'; cx.font = '700 7.5px Inter,sans-serif'; cx.save(); cx.beginPath(); cx.rect(x0, y + 2, cw, 9); cx.clip(); cx.fillText(nom[i] + ' · toma 3', x0 + 4, y + 9.5); cx.restore();
        cx.fillStyle = cols[i]; cx.globalAlpha = .9; cx.beginPath(); n = Math.floor(cw / step); var hh = (lh - 16) / 2;
        for (j = 0; j <= n; j++) { a = Math.max(.6, amp(i, (j * step / aw) * DUR) * hh * (.55 + FV[i] * .6)); if (!j) cx.moveTo(x0, mid - a); else cx.lineTo(x0 + j * step, mid - a); }
        for (j = n; j >= 0; j--) { a = Math.max(.6, amp(i, (j * step / aw) * DUR) * hh * (.55 + FV[i] * .6)); cx.lineTo(x0 + j * step, mid + a); }
        cx.closePath(); cx.fill(); cx.globalAlpha = 1;
        cx.fillStyle = 'rgba(255,255,255,.13)'; cx.fillRect(x0, mid, cw, 1);
      }
    }
    cx.fillStyle = '#fff'; cx.fillRect(px - .5, RH - 2, 1.4, H - RH + 2);
    cx.fillStyle = '#ef4444'; cx.beginPath(); cx.moveTo(px - 5, 0); cx.lineTo(px + 5, 0); cx.lineTo(px, 9); cx.fill();
    if (tc) { var mm = Math.floor(t / 60), ss = t - mm * 60; tc.textContent = '0' + mm + ':' + (ss < 10 ? '0' : '') + ss.toFixed(1); }
  }
  function mezcla(t, dt) {
    var i, v, m = [0, 0], g;
    for (i = 0; i < 5; i++) {
      g = pica(i, t) * (.55 + FV[i] * .6); g = Math.min(.97, g);
      nivel[i] = g > nivel[i] ? g : Math.max(g, nivel[i] - dt * .9);
      if (nivel[i] >= pico[i]) pico[i] = nivel[i]; else pico[i] = Math.max(0, pico[i] - dt * .25);
      if (chs[i]) chs[i].u[0].style.setProperty('--h', ((1 - nivel[i]) * 100).toFixed(1) + '%');
      m[0] += nivel[i] * nivel[i] * (1 - Math.max(0, PAN[i])); m[1] += nivel[i] * nivel[i] * (1 - Math.max(0, -PAN[i]));
    }
    if (chs[5]) for (i = 0; i < 2; i++) { v = Math.min(.95, Math.sqrt(m[i]) * .55 * (.5 + FV[5] * .6)); chs[5].u[i].style.setProperty('--h', ((1 - v) * 100).toFixed(1) + '%'); }
  }
  function cuadro(now) {
    raf = 0; if (!vivo) return;
    var dt = Math.min(.05, (now - last) / 1000); last = now; var t = (now - t0) / 1000, c;
    for (c = 0; c < 2; c++) {
      var x = sig(t, c);
      lv[c] = x > lv[c] ? x : Math.max(x, lv[c] - dt * 1.3); /* pico: ataque instantáneo, caída ~20 dB/s */
      var acc = (x * .8 - vu[c]) * 70 - vv[c] * 13; vv[c] += acc * dt; vu[c] += vv[c] * dt; if (vu[c] < 0) { vu[c] = 0; vv[c] = 0; } /* VU: ~300 ms con leve rebasamiento */
      var n = Math.min(TOPE, Math.round(Math.min(1, lv[c]) * N));
      if (n >= pk[c]) { pk[c] = n; pkT[c] = now; } else if (now - pkT[c] > 1200) { pk[c] = Math.max(n, pk[c] - 1); pkT[c] = now - 1100; }
      if (rows[c]) for (var i = 0; i < N; i++) { var s = rows[c][i], on = i < n, p = (i === pk[c] - 1 && pk[c] > 0); s.classList.toggle('on', on); s.classList.toggle('pk', p && !on); }
      var fr = Math.min(.86, .5 + vu[c] * .5); if (nd[c]) nd[c].style.transform = 'rotate(' + (-48 + fr * 96) + 'deg)';
    }
    mezcla(t % DUR, dt);
    dibujaMulti(t % DUR);
    raf = requestAnimationFrame(cuadro);
  }
  function arrancar() { if (reducir || raf || !vivo) return; last = performance.now(); raf = requestAnimationFrame(cuadro); }
  medir(); addEventListener('resize', medir);
  if (reducir) { lv = [.6, .55]; if (rows[0]) rows.forEach(function (r, c) { for (var i = 0; i < 17; i++) r[i].classList.add('on'); }); nd.forEach(function (n) { if (n) n.style.transform = 'rotate(24deg)'; }); medir(); mezcla(DUR * .6, 0); dibujaMulti(DUR * .6); return; }
  var visibles = 0, vigila = function (e) { e.forEach(function (x) { x.target._v = x.isIntersecting; }); vivo = !document.hidden && [led, cv].some(function (z) { return z && z._v; }); if (vivo) { medir(); arrancar(); } };
  if ('IntersectionObserver' in window) { var io = new IntersectionObserver(vigila, { rootMargin: '80px' }); [led, cv].forEach(function (z) { if (z) io.observe(z); }); } else arrancar();
  document.addEventListener('visibilitychange', function () { vivo = !document.hidden; if (vivo) arrancar(); });
  arrancar();
})();
