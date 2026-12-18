/* Modo «editar viendo el sitio»: solo se activa dentro del portal admin (?editor=1 y dentro de un marco).
   Los textos con data-ed se editan haciendo clic; las fotos con data-ed-foto piden la foto nueva al portal.
   No guarda nada por sí mismo: avisa los cambios al portal, que los guarda con su función de siempre. */
(function () {
  'use strict';
  var P = window.parent;
  if (!P || P === window) return;
  var raiz = document.documentElement, activo = null;
  raiz.classList.add('rk-editor');
  var st = document.createElement('style');
  st.textContent = '.rk-editor [data-ed]{cursor:text;outline:1px dashed rgba(245,180,0,.35);outline-offset:2px;border-radius:3px}' +
    '.rk-editor [data-ed]:hover{outline:2px solid #f5b400;background:rgba(245,180,0,.1)}' +
    '.rk-editor [data-ed][contenteditable]{outline:2px solid #22c55e;background:rgba(34,197,94,.12);cursor:text;user-select:text;-webkit-user-select:text}' +
    '.rk-editor [data-ed-foto]{cursor:pointer;outline:2px dashed rgba(245,180,0,.6);outline-offset:2px}' +
    '.rk-editor [data-ed-foto]:hover{outline-color:#f5b400;filter:brightness(1.15)}' +
    '.rk-editor .rk-ed-cam{position:fixed;z-index:99999;pointer-events:none;background:#f5b400;color:#1b1300;font:700 12px/1 Inter,sans-serif;padding:6px 9px;border-radius:999px;box-shadow:0 3px 10px rgba(0,0,0,.5)}' +
    '.rk-editor #franja-concurso{display:none}';
  document.head.appendChild(st);
  function env(m) { m.rk = 'editor'; P.postMessage(m, '*'); }
  function crudo(e) { /* el texto como se escribe: lo en negrita va entre ** ** */
    var c = e.cloneNode(true);
    [].forEach.call(c.querySelectorAll('b,strong'), function (b) { b.textContent = '**' + b.textContent + '**'; });
    return c.textContent.replace(/\s+/g, ' ').trim();
  }
  function pintar(e, t) { /* igual que el sitio: **así** queda en negrita */
    e.textContent = '';
    String(t).split(/\*\*(.+?)\*\*/g).forEach(function (p, i) { if (!p) return; if (i % 2) { var s = document.createElement('strong'); s.textContent = p; e.appendChild(s); } else e.appendChild(document.createTextNode(p)); });
  }
  function terminar(e, cancelar) {
    if (!e || activo !== e) return;
    activo = null; e.removeAttribute('contenteditable');
    var nuevo = e.textContent.replace(/\s+/g, ' ').trim(), antes = e.getAttribute('data-rk-antes') || '';
    e.removeAttribute('data-rk-antes');
    if (cancelar || !nuevo || nuevo === antes) { pintar(e, antes); return; }
    pintar(e, nuevo);
    env({ t: 'texto', clave: e.getAttribute('data-ed'), valor: nuevo });
  }
  document.addEventListener('click', function (ev) {
    var f = ev.target.closest && ev.target.closest('[data-ed-foto]');
    if (f) { ev.preventDefault(); ev.stopPropagation(); env({ t: 'foto', clave: f.getAttribute('data-ed-foto') }); return; }
    var x = ev.target.closest && ev.target.closest('[data-ed]');
    if (x) {
      if (activo === x) return;
      ev.preventDefault(); ev.stopPropagation();
      if (activo) terminar(activo, false);
      activo = x; var t = crudo(x); x.setAttribute('data-rk-antes', t); x.textContent = t;
      x.setAttribute('contenteditable', 'plaintext-only'); if (x.contentEditable !== 'plaintext-only') x.setAttribute('contenteditable', 'true');
      x.focus(); try { var r = document.createRange(); r.selectNodeContents(x); var s = getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) { /* queda el cursor */ }
      return;
    }
    if (activo) terminar(activo, false);
    var a = ev.target.closest && ev.target.closest('a[href]');
    if (a && !/^#/.test(a.getAttribute('href'))) { ev.preventDefault(); env({ t: 'enlace', url: a.href }); }
  }, true);
  document.addEventListener('keydown', function (ev) {
    if (!activo) return;
    if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); terminar(activo, false); }
    else if (ev.key === 'Escape') { ev.preventDefault(); terminar(activo, true); }
  }, true);
  document.addEventListener('focusout', function (ev) { if (activo && ev.target === activo) terminar(activo, false); }, true);
  window.addEventListener('message', function (ev) {
    if (ev.source !== P || !ev.data || ev.data.rk !== 'portal') return;
    var d = ev.data;
    if (d.t === 'foto' && typeof d.url === 'string' && /^(https:\/\/|assets\/)/.test(d.url)) { [].forEach.call(document.querySelectorAll('[data-ed-foto="' + String(d.clave).replace(/[^\w.-]/g, '') + '"]'), function (e) { e.src = d.url; }); }
    else if (d.t === 'ir' && /^[\w-]{1,30}$/.test(String(d.hash))) { location.hash = d.hash; }
  });
  env({ t: 'listo' });
})();
