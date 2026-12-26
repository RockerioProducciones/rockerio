/* Fondo de fotos que circulan en bucle, según lo que se está visitando (micrófonos, control room, sala, estudio…).
   Una capa fija detrás de todo: pasa todas las fotos de su tema una tras otra y, al terminar, vuelve a empezar.
   Es solo decoración: no toca datos y se detiene con la pestaña oculta. */
(function () {
  'use strict';
  var D = 'assets/drive/', F = 'assets/fotos/', P = 'assets/portada/';
  var d = function (a) { return a.map(function (x) { return D + x + '.jpg'; }); };
  var SALA = d(['sala-escenario', 'sala-vista', 'sala-bombo', 'sala-marshall', 'sala-bombo-akg', 'sala-parlante', 'sala-fender', 'sala-radial', 'sala-di']).concat(['assets/sala-1.webp', 'assets/sala-2.webp', F + 'bateria-azul-1.jpg', F + 'bateria-azul-2.jpg', F + 'bateria-azul-3.jpg', 'assets/amplificadores.webp', 'assets/bateria.webp', 'assets/bateria-2.webp', P + 'sala-toms.jpg']);
  var MICS = d(['mic-tf39-4', 'mic-tf39-1', 'mic-bombo-m82', 'mic-guitarra', 'mic-caja', 'mic-sm57', 'mic-toms', 'mic-bombo', 'mic-tf39', 'mic-caja-2', 'est-telefunken', 'est-oh', 'est-beta91', 'est-amp', 'sala-bombo-akg']).concat([P + 'est-microfono.jpg', F + 'microfono-amplificador.jpg']);
  var CONTROL = d(['est-control', 'est-consola', 'est-consola-2', 'est-ssl-six', 'est-stage-2']).concat([F + 'control-panoramica.jpg', F + 'control-consola.jpg', 'assets/control-room.webp', 'assets/control-room-2.webp', P + 'est-midas.jpg', P + 'est-ssl-six.jpg']);
  var GRAB = d(['est-gretsch', 'est-amp', 'est-oh', 'est-beta91', 'mic-toms', 'mic-bombo', 'mic-caja-2', 'mic-sm57', 'est-telefunken', 'mic-tf39-1']).concat(['assets/portada-estudio.webp', F + 'microfono-amplificador.jpg']);
  var DAW = d(['est-channel', 'est-compresores', 'est-consola', 'est-consola-2']).concat([P + 'est-software.jpg', 'assets/control-room.webp']);
  var COMOD = ['assets/sala-patio.webp', 'assets/sala-2.webp'];
  var TIENDA = ['alice-1', 'alice-2', 'alice-3', 'alice-4', 'alice-5', 'alice-6', 'baquetas-madera', 'baquetas-neon', 'correas-fender', 'cuerdas-alice', 'ernie-hybrid', 'ernie-power', 'ernie-super', 'unetas-alice-fotos', 'unetas-fender-fotos', 'unetas-gibson-fotos'].map(function (x) { return 'assets/tienda/' + x + '.jpg'; });
  var GENERAL = [SALA[0], CONTROL[0], SALA[2], GRAB[0], CONTROL[3], SALA[3], MICS[0], SALA[1], CONTROL[1], GRAB[1], SALA[6], MICS[5]];
  var EXTRAS = ['platos', 'squier', 'bajo', 'takamine', 'pedalera-guitarra', 'pedalera-bajo'].map(function (x) { return 'assets/extras/' + x + '.jpg'; });
  var PROD = d(['sala-escenario', 'est-gretsch', 'est-oh', 'est-control', 'est-consola', 'est-ssl-six', 'est-channel', 'est-compresores', 'est-stage-2', 'mic-tf39-1']); PROD.azar = true; /* Producción: 10 fotos del proceso, en orden aleatorio */
  var FICHA = { ensayo: SALA, grabacion: GRAB, microfonos: MICS, control: CONTROL.concat(DAW), software: DAW, arriendos: EXTRAS, comodidades: COMOD };
  var VISTA = { tienda: TIENDA, nosotros: PROD };
  var propios = {}; /* fotos elegidas por la dueña en «Sitio web»: mandan sobre las de arriba */
  var body = document.body, capa = document.createElement('div'), A = document.createElement('i'), B = document.createElement('i');
  capa.id = 'fondo-ciclo'; capa.setAttribute('aria-hidden', 'true'); capa.appendChild(A); capa.appendChild(B);
  body.insertBefore(capa, body.firstChild); body.classList.add('con-fondo');
  var clave = '', fotos = [], pos = 0, ver = A, timer = null, SLOT = 6500, reducir = matchMedia('(prefers-reduced-motion:reduce)').matches;

  function elegir() {
    var v = body.getAttribute('data-vista') || 'inicio', k = v === 'ficha' ? 'ficha-' + (body.getAttribute('data-ficha') || 'ensayo') : v;
    var lista = propios[k] || propios[v] || (v === 'ficha' ? FICHA[body.getAttribute('data-ficha') || 'ensayo'] : VISTA[v]) || GENERAL;
    return { k: k, lista: lista };
  }
  function poner(url, listo) {
    var im = new Image(); im.onload = im.onerror = function () { listo(im.width ? url : null); }; im.src = url;
  }
  function mostrar() {
    if (!fotos.length) return;
    var url = fotos[pos % fotos.length], otra = ver === A ? B : A;
    poner(url, function (ok) {
      if (ok) { otra.style.backgroundImage = 'url("' + url + '")'; otra.className = 'on'; ver.className = ''; ver = otra; }
      pos++;
    });
  }
  function arrancar() {
    clearInterval(timer); timer = null;
    if (!fotos.length || body.getAttribute('data-vista') === 'inicio') return;
    mostrar();
    if (fotos.length > 1) timer = setInterval(function () { if (!document.hidden) mostrar(); }, SLOT);
  }
  function revisar() {
    var e = elegir(); if (e.k === clave && (timer !== null || body.getAttribute('data-vista') === 'inicio')) return;
    clave = e.k; fotos = e.lista.filter(function (u, i, a) { return a.indexOf(u) === i; }); if (e.lista.azar) fotos.sort(function () { return Math.random() - .5; }); pos = Math.floor(Math.random() * fotos.length); /* empieza en una foto al azar y recorre todas en orden */
    arrancar();
  }
  new MutationObserver(revisar).observe(body, { attributes: true, attributeFilter: ['data-vista', 'data-ficha'] });
  window.RKFondos = {
    revisar: revisar,
    personal: function (k, urls) {
      urls = (urls || []).filter(function (u) { return typeof u === 'string' && /^(https:\/\/|assets\/)/.test(u) && !/["'()\\\s]/.test(u); });
      if (urls.length) propios[k] = urls; else delete propios[k];
      clave = ''; revisar();
    }
  };
  revisar();
})();
