/* Planes mensuales: el cliente elige sus 4 sesiones, las envía y paga por adelantado. */
(function () {
  'use strict';
  var RK = window.RK, R = window.Reglas, el = RK.el, $ = function (id) { return document.getElementById(id); };
  var plan = null, sel = [], agenda = null, fecha = null, hoy = null, enviando = false;

  function tarjetas() {
    var cfg = RK.cfg(), cont = $('plan-cards'); cont.textContent = '';
    ['plan8', 'plan12'].forEach(function (tipo) {
      var p = R.planInfo(cfg, tipo); if (!p || !p.precio) return;
      var c = el('div', 'card plan-card ' + (tipo === 'plan8' ? 'plan-azul' : 'plan-morado'));
      c.appendChild(el('span', 'plan-badge', tipo === 'plan8' ? 'Ideal para empezar' : 'Para bandas en producción'));
      c.appendChild(el('h3', '', p.nombre)); c.appendChild(el('p', 'tr-monto', R.clp(p.precio)));
      var g = R.grabacionIncluidaMin(cfg, 'ensayo', p.horasPorSesion), normal = p.sesiones * p.horasPorSesion * cfg.precioEnsayoHora, ul = el('ul', 'plan-lista-b');
      [p.sesiones + ' ensayos de ' + p.horasPorSesion + ' horas, ' + (p.sesiones * p.horasPorSesion) + ' horas en total',
        g ? 'En cada ensayo de ' + p.horasPorSesion + ' horas, ' + R.minutosTxt(g) + ' se graban y mezclan (dentro del mismo tiempo)' : '',
        'Sala acondicionada con backline completo',
        'Úsalas este mes o el siguiente; cambios hasta ' + cfg.horasAnulacion + ' h antes',
        normal > p.precio ? 'Ahorras ' + R.clp(normal - p.precio) + ' frente a reservar suelto' : ''
      ].forEach(function (t) { if (t) ul.appendChild(el('li', '', t)); });
      c.appendChild(ul); c.appendChild(el('p', 'nota', R.clp(p.porSesion) + ' por ensayo'));
      var usaWeb = RK.conectado() && cfg.reservasActivas, b;
      var op = $('op-' + tipo); if (op && usaWeb) { op.hidden = false; $('p-' + tipo).textContent = R.clp(p.precio) + ' · ' + p.sesiones + ' ensayos de ' + p.horasPorSesion + ' h'; $('d-' + tipo).textContent = 'Pago único. Eliges tus ' + p.sesiones + ' fechas de una vez.'; }
      if (usaWeb) { b = el('a', 'btn', 'Elegir mis sesiones'); b.href = '#reservar'; b.addEventListener('click', function (ev) { ev.preventDefault(); elegir(tipo); }); }
      else { b = el('a', 'btn', 'Consultar por WhatsApp'); b.href = RK.wsp('Hola, quiero el ' + p.nombre.toLowerCase() + ' (' + R.clp(p.precio) + ').'); b.target = '_blank'; b.rel = 'noopener'; }
      c.appendChild(b); cont.appendChild(c);
    });
  }

  function elegir(tipo) {
    var rb = document.querySelector('input[name=servicio][value=' + tipo + ']'); if (!rb) return;
    rb.checked = true; rb.dispatchEvent(new Event('change', { bubbles: true }));
    if (location.hash !== '#reservar') location.hash = '#reservar'; else { var r = $('reservar'); if (r && r.scrollIntoView) r.scrollIntoView({ block: 'start' }); }
  }
  function alElegir(ev) {
    var v = ev.target && ev.target.name === 'servicio' ? ev.target.value : '';
    if (!v) return;
    if (v === 'plan8' || v === 'plan12') abrir(v); else { $('plan-wiz').hidden = true; $('plan-listo').hidden = true; if (RK.dibujarPasos) RK.dibujarPasos(); }
  }
  function abrir(tipo) {
    plan = R.planInfo(RK.cfg(), tipo); sel = []; fecha = null;
    $('plan-wiz').classList.toggle('p12', tipo === 'plan12'); $('plan-wiz').hidden = false; $('plan-listo').hidden = true; $('f-plan').hidden = true;
    $('plan-tit').textContent = plan.nombre + ' · ' + R.clp(plan.precio);
    aviso(); barra(false); RK.traerAgenda(R.diasPlan(RK.ahora().fecha) + 1, true).then(function (d) { agenda = d.dias; hoy = d.hoy; pintar(); });
  }

  RK.planBarra = function () { var w = $('plan-wiz'); return !!(w && !w.hidden && plan); };
  function aviso() {
    var a = $('plan-aviso'), cfg = RK.cfg(), g = R.grabacionIncluidaMin(cfg, 'ensayo', plan.horasPorSesion);
    if (!a) { a = el('div', 'aviso-incl eg-aviso', ''); a.id = 'plan-aviso'; var p = $('plan-prog').parentNode; p.parentNode.insertBefore(a, p); }
    a.textContent = ''; a.hidden = !g; if (!g) return;
    a.appendChild(el('b', '', '🎙️ Dentro de cada ensayo de ' + plan.horasPorSesion + ' horas: ' + R.minutosTxt(plan.horasPorSesion * 60 - g) + ' de ensayo + ' + R.minutosTxt(g) + (g === 60 ? ' grabada y mezclada.' : ' grabados y mezclados.')));
    a.appendChild(el('span', '', ' Está incluido en tu plan y es parte del mismo tiempo, no se suma. WAV 24 bits / 48 kHz, micrófonos profesionales.'));
  }
  function barra(completo) {
    var T = ['Elige tus sesiones', 'Tus datos y pago'], i = completo ? 1 : 0;
    $('wiz-titulo').textContent = T[i]; $('wiz-titulo').setAttribute('data-n', i + 1); $('wiz-n').textContent = (i + 1) + ' de 2';
    var pr = $('wiz-prog'); pr.textContent = '';
    T.forEach(function (t, k) { var d = el('i', k < i ? 'hecho' : k === i ? 'actual' : ''), u = el('u', '', k < i ? '✓' : String(k + 1)); d.appendChild(u); d.appendChild(el('em', '', t)); pr.appendChild(d); });
    $('wiz-chip').hidden = true;
  }

  function pintar() {
    var completo = sel.length === plan.sesiones; barra(completo);
    $('plan-prog').textContent = sel.length + ' de ' + plan.sesiones;
    $('plan-cal').hidden = $('plan-horas').hidden = completo; $('f-plan').hidden = !completo;
    if (!completo) {
      RK.calendario({ cont: $('plan-cal'), hoy: hoy, dias: agenda, horas: function () { return plan.horasPorSesion; }, elegida: function () { return fecha; },
        deshabilitada: function (f) { return sel.some(function (s) { return s.fecha === f; }); }, alElegir: function (f) { fecha = f; pintar(); } });
      var h = $('plan-horas'); h.textContent = '';
      if (fecha) RK.bloques(h, agenda[fecha].libres, plan.horasPorSesion, function (ini) { sel.push({ fecha: fecha, inicio: ini }); sel.sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; }); fecha = null; $('plan-cal')._sem = undefined; pintar(); (sel.length === plan.sesiones ? $('f-plan') : $('plan-cal')).scrollIntoView({ behavior: 'smooth', block: 'start' }); }, null, agenda[fecha].abiertas);
      else h.appendChild(el('p', 'nota', 'Elige un día para ver los horarios de la sesión ' + (sel.length + 1) + '.'));
    }
    var ul = $('plan-lista'); ul.textContent = '';
    sel.forEach(function (s, i) {
      var li = el('li', '', 'Sesión ' + (i + 1) + ': ' + R.fechaLarga(s.fecha) + ', ' + R.horaTxt(s.inicio) + ' a ' + R.horaTxt(s.inicio + plan.horasPorSesion) + ' ');
      var q = el('button', 'btn chico', 'Quitar'); q.type = 'button'; q.addEventListener('click', function () { sel.splice(i, 1); $('plan-cal')._sem = undefined; pintar(); }); li.appendChild(q); ul.appendChild(li);
    });
  }

  function enviar(ev) {
    ev.preventDefault(); if (enviando) return;
    var f = $('f-plan'), err = f.querySelector('.error'), btn = f.querySelector('button[type=submit]'), d = {};
    new FormData(f).forEach(function (v, k) { d[k] = v; }); d.tyc = !!f.tyc.checked;
    d.tipo = plan.tipo; d.sesiones = sel; err.hidden = true;
    var v = R.validarPlan(RK.cfg(), RK.ahora(), d, {});
    if (!v.ok) { err.textContent = v.error; err.hidden = false; return; }
    d.accion = 'plan'; enviando = true; btn.disabled = true; btn.textContent = 'Enviando…';
    RK.pedir(RK.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) })
      .then(function (r) {
        if (!r.ok) { err.textContent = r.error || 'No se pudo registrar el plan.'; err.hidden = false; return; }
        $('plan-wiz').hidden = true;
        RK.mostrarPago({ box: $('plan-listo'), titulo: '¡Plan registrado! Código #' + r.codigo.replace('PL-', ''),
          lineas: r.sesiones.map(function (s, i) { return 'Sesión ' + (i + 1) + ': ' + R.fechaLarga(s.fecha) + ', ' + R.horaTxt(s.inicio) + ' a ' + R.horaTxt(s.fin); }).concat(['Total del plan: ' + R.clp(r.plan.precio) + ' (se paga completo).']),
          monto: r.plan.precio, pago: r.pago, whatsapp: r.whatsapp });
      })
      .catch(function () { err.textContent = 'No pudimos confirmar el envío. Escríbenos por WhatsApp antes de reintentar.'; err.hidden = false; })
      .finally(function () { enviando = false; btn.disabled = false; btn.textContent = 'Solicitar plan'; });
  }

  RK.listo.then(function () { tarjetas(); $('f-plan').addEventListener('submit', enviar); $('servicios').addEventListener('change', alElegir); var q = new URLSearchParams(location.search).get('plan'); if (q === 'plan8' || q === 'plan12') elegir(q); });
})();
