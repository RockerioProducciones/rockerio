/* «Mi reserva»: el cliente cambia la fecha de su reserva con su código y WhatsApp.
   Las reglas (cambios máximos, meses a futuro, 24 h) las valida el servidor; aquí solo se muestran. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var R = window.Reglas, RK, rsv = null, tel = '', agenda = null, fecha = null, elegido = null, ocupado = false;
  var COL = { ensayo: '#f5b400', grabacion: '#ef4444', vivo: '#06b6d4' };

  function api() { return RK.api; }
  function enviar(cuerpo) { return RK.pedir(api(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(cuerpo) }); }
  function msg(t, ok) { var m = $('mr-msg'); m.textContent = t || ''; m.className = 'mr-msg' + (ok === true ? ' ok' : ok === false ? ' mal' : ''); m.hidden = !t; }
  function color() { return rsv.plan ? '#3b82f6' : (COL[rsv.servicio] || COL.ensayo); }
  function nombre(s) { return s === 'grabacion' ? 'Estudio de grabación' : s === 'vivo' ? 'Rockerío en vivo' : 'Sala de ensayo'; }
  function fh(f, i, fin) { return R.fechaLarga(f) + ', de ' + R.horaTxt(i) + ' a ' + R.horaTxt(fin); }

  function fichaHtml() {
    var c = $('mr-ficha'); c.textContent = ''; c.style.setProperty('--srv', color());
    var h = RK.el('p', 'mr-tit', (rsv.plan ? 'Sesión de plan mensual' : nombre(rsv.servicio)) + ' · ' + rsv.codigo); c.appendChild(h);
    c.appendChild(RK.el('p', '', fh(rsv.fecha, +String(rsv.inicio).slice(0, 2), +String(rsv.fin).slice(0, 2))));
    c.appendChild(RK.el('p', 'nota', 'Cambios usados: ' + rsv.usados + ' de ' + rsv.max + '. Puedes mover tu reserva hasta ' + rsv.meses + ' meses a futuro, con al menos 24 horas de anticipación.'));
  }

  function noPuede() {
    var b = $('mr-nuevo'); b.hidden = false; b.textContent = '';
    b.appendChild(RK.el('p', '', rsv.motivo));
    b.appendChild(RK.el('p', 'nota', rsv.sugerencia));
    var a = RK.el('a', 'btn', 'Hacer una reserva nueva'); a.href = '#reservar'; b.appendChild(a);
    var w = RK.el('a', 'btn sec-btn', 'Escribirnos por WhatsApp'); w.target = '_blank'; w.rel = 'noopener';
    w.href = RK.wsp('Hola 👋 Quiero cambiar mi reserva ' + rsv.codigo + ' pero ya no está dentro del plazo.'); b.appendChild(w);
  }

  function pintar() {
    var cal = $('mr-cal'), hs = $('mr-horas'), ok = $('mr-ok'), tope = rsv.hasta;
    var dias = {}; Object.keys(agenda.dias).forEach(function (f) { if (f <= tope && f > agenda.hoy) dias[f] = agenda.dias[f]; });
    RK.calendario({ cont: cal, hoy: agenda.hoy, dias: dias, horas: function () { return rsv.horas; }, elegida: function () { return fecha; },
      alElegir: function (f) { fecha = f; elegido = null; ok.hidden = true; pintar(); } });
    hs.textContent = '';
    if (fecha) RK.bloques(hs, dias[fecha].libres, rsv.horas, function (ini) { elegido = ini; pintar(); }, elegido, dias[fecha].abiertas);
    else hs.appendChild(RK.el('p', 'nota', 'Elige el día nuevo para ver los horarios libres.'));
    ok.hidden = elegido === null;
    if (elegido !== null) $('mr-resumen').textContent = 'Nueva fecha: ' + fh(fecha, elegido, elegido + rsv.horas) + '.';
  }

  function mostrar(r) {
    rsv = r; fecha = elegido = null;
    $('mr-form').hidden = true; $('mr-panel').hidden = false; $('mr-hecho').hidden = true; msg('');
    fichaHtml(); $('mr-nuevo').hidden = true; $('mr-cambiar').hidden = true;
    if (!r.puede) { noPuede(); return; }
    $('mr-cambiar').hidden = false; $('mr-cal').textContent = 'Cargando días libres…';
    RK.pedir(api() + '?accion=agenda&dias=65&rg=1').then(function (d) { if (!d.ok) throw 0; agenda = d; pintar(); })
      .catch(function () { $('mr-cal').textContent = ''; msg('No pudimos cargar los horarios. Intenta de nuevo en un momento.', false); });
  }

  function buscar(ev) {
    ev.preventDefault(); if (ocupado) return;
    var c = $('mr-codigo').value.trim(), t = $('mr-tel').value.trim();
    if (!c || !t) { msg('Escribe tu código y tu WhatsApp.', false); return; }
    ocupado = true; msg('Buscando…'); tel = t;
    enviar({ accion: 'mireserva', codigo: c, telefono: t }).then(function (d) { ocupado = false; if (d.ok) mostrar(d.reserva); else msg(d.error || 'No pudimos buscar tu reserva.', false); })
      .catch(function () { ocupado = false; msg('Sin conexión. Intenta de nuevo.', false); });
  }

  function confirmar() {
    if (ocupado || elegido === null) return; ocupado = true; $('mr-confirmar').disabled = true;
    enviar({ accion: 'reagendar_cliente', codigo: rsv.codigo, telefono: tel, fecha: fecha, inicio: elegido }).then(function (d) {
      ocupado = false; $('mr-confirmar').disabled = false;
      if (d.ok) {
        var r = d.reserva; $('mr-panel').hidden = true; $('mr-hecho').hidden = false;
        $('mr-hecho-t').textContent = 'Listo, cambiamos tu reserva ' + r.codigo + '. Nueva fecha: ' + fh(r.fecha, +String(r.inicio).slice(0, 2), +String(r.fin).slice(0, 2)) + '. Tu abono se mantiene. Te quedan ' + Math.max(0, r.max - r.usados) + ' cambios.';
        return;
      }
      if (d.sugerencia) { rsv.motivo = d.error; rsv.sugerencia = d.sugerencia; $('mr-cambiar').hidden = true; noPuede(); return; }
      msg(d.error || 'No se pudo cambiar.', false);
      if (d.codigo === 'OCUPADO') { RK.pedir(api() + '?accion=agenda&dias=65&rg=1').then(function (a) { if (a.ok) { agenda = a; elegido = null; pintar(); } }); }
    }).catch(function () { ocupado = false; $('mr-confirmar').disabled = false; msg('Sin conexión. Intenta de nuevo.', false); });
  }

  function volver() { $('mr-form').hidden = false; $('mr-panel').hidden = true; $('mr-hecho').hidden = true; msg(''); }

  document.addEventListener('DOMContentLoaded', function () {
    if (!$('mi-reserva')) return;
    window.RK.listo.then(function () {
      RK = window.RK;
      function relleno() { try { var c = sessionStorage.getItem('rk_codigo'); if (c && !$('mr-codigo').value) $('mr-codigo').value = c; } catch (e) { /* sin almacenamiento */ } }
      relleno(); window.addEventListener('hashchange', relleno);
      $('mr-form').addEventListener('submit', buscar); $('mr-confirmar').addEventListener('click', confirmar);
      [].forEach.call(document.querySelectorAll('.mr-otra'), function (b) { b.addEventListener('click', volver); });
    });
  });
})();
