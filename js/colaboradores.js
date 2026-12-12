/* Colaboradores: músicos y profesionales que Rockerío recomienda. La sección está oculta hasta activarla en Configuración;
   con el enlace de vista previa (?previaColab=clave) se puede revisar antes de publicarla. */
(function () {
  'use strict';
  var RK = window.RK, $ = function (id) { return document.getElementById(id); }, el = RK.el;

  function digitos(t) { return String(t || '').replace(/\D/g, ''); }
  function tarjeta(c) {
    var k = el('div', 'card honor-card colab-card'), cab = el('div', 'colab-cab');
    var ini = (c.nombre || '?').charAt(0).toUpperCase();
    if (/^https:\/\//.test(c.foto)) {
      var im = el('img', 'colab-foto'); im.src = c.foto; im.alt = 'Foto de ' + c.nombre; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer';
      im.addEventListener('error', function () { var f = el('div', 'colab-foto', ini); im.replaceWith(f); }); cab.appendChild(im);
    } else cab.appendChild(el('div', 'colab-foto', ini));
    var t = el('div'); t.appendChild(el('h3', '', c.nombre)); if (c.rol) t.appendChild(el('span', 'colab-rol', c.rol)); cab.appendChild(t); k.appendChild(cab);
    if (c.descripcion) k.appendChild(el('p', 'colab-desc', c.descripcion));
    if (c.audios && c.audios.length) {
      var au = el('div', 'colab-audios');
      c.audios.forEach(function (a) {
        var d = el('div', 'colab-audio muestra'); if (a.t) d.appendChild(el('div', 'et', a.t));
        var b = el('button', 'btn chico', '▶ Escuchar'); b.type = 'button';
        b.addEventListener('click', function () { d.replaceChild(RK.reproductor(a.u), b); });
        d.appendChild(b); au.appendChild(d);
      });
      k.appendChild(au);
    }
    var vid = /v=([\w-]{11})$/.exec(c.video || '');
    if (vid) {
      var v = el('div', 'muestra'), bv = el('button', 'btn chico', '▶ Ver video'); bv.type = 'button';
      bv.addEventListener('click', function () { var f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + vid[1]; f.className = 'yt'; f.loading = 'lazy'; f.allow = 'autoplay; encrypted-media'; f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin'); f.allowFullscreen = true; v.replaceChild(f, bv); });
      v.appendChild(bv); k.appendChild(v);
    } else if (/^https:\/\/\S+$/.test(c.video || '')) { var lv = el('a', 'btn chico', '▶ Ver video'); lv.href = c.video; lv.target = '_blank'; lv.rel = 'noopener nofollow'; k.appendChild(lv); }
    if (c.redes && c.redes.length) {
      var r = el('p', 'redes');
      c.redes.forEach(function (x) { if (/^https:\/\//.test(x.u)) { var a = el('a', 'chip-red', x.r); a.href = x.u; a.target = '_blank'; a.rel = 'noopener nofollow'; r.appendChild(a); } });
      if (r.firstChild) k.appendChild(r);
    }
    if (c.telefono || c.correo) {
      var ct = el('div', 'colab-contacto');
      if (c.telefono) { var w = el('a', 'btn chico', '💬 WhatsApp'); w.href = 'https://wa.me/' + digitos(c.telefono) + '?text=' + encodeURIComponent('Hola ' + c.nombre + ', te escribo desde Rockerío Producciones. Vi tu perfil en la sección de colaboradores.'); w.target = '_blank'; w.rel = 'noopener'; ct.appendChild(w); }
      if (c.correo && /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(c.correo)) { var m = el('a', 'btn chico', '✉️ Correo'); m.href = 'mailto:' + c.correo; ct.appendChild(m); }
      k.appendChild(ct);
    }
    return k;
  }
  function pintar(d) {
    var box = $('colab-lista'), vac = $('colab-vacio'); if (!box) return;
    box.textContent = ''; (d.lista || []).forEach(function (c) { box.appendChild(tarjeta(c)); });
    if (vac) vac.hidden = !!(d.lista && d.lista.length);
  }
  document.addEventListener('DOMContentLoaded', function () {
    RK.listo.then(function () {
      var K = RK.cfg(); if (!K.verColaboradores && !RK.previaColab) return null;
      return RK.pedir(RK.api + '?accion=colaboradores' + (RK.previaColab ? '&previa=' + encodeURIComponent(RK.previaColab) : ''));
    }).then(function (d) { if (d && d.ok && d.activo) pintar(d); }).catch(function () { /* sin colaboradores */ });
  });
})();
