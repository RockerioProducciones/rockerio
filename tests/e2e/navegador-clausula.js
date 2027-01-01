// Comprueba que el reglamento muestra la cláusula de protección de datos y que se pide aceptarla al reservar. Uso: node tests/e2e/navegador-clausula.js
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..', '..');
const srv = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': /\.js$/.test(f) ? 'text/javascript' : /\.css$/.test(f) ? 'text/css' : /\.json$/.test(f) ? 'application/json' : 'text/html' }); r.end(b); } }); }).listen(8097, async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const ok = (c, n) => console.log((c ? '  ok  ' : 'FALLA ') + n);
  await p.route(/script\.google\.com|googleapis|gstatic|youtube|maps/, (r) => r.abort());
  await p.goto('http://localhost:8097/#reglamento'); await p.waitForTimeout(900);
  await p.waitForFunction(() => /\S/.test((document.querySelector('#reglamento') || {}).innerText || ''), null, { timeout: 5000 }).catch(() => {}); const t = await p.locator('#reglamento').innerText(); 
  ok(/datos personales|protección de tus datos/i.test(t), 'el reglamento incluye una sección de datos personales');
  { const pv = await p.locator('#privacidad').innerText().catch(() => ''); ok(/Tus derechos/.test(pv) && /19\.628|21\.719/.test(pv), 'la sección Privacidad tiene los derechos y la ley chilena'); }
  ok(!/\{negocio\}/.test(t), 'no quedan marcas sin reemplazar');
  const tyc = await p.locator('#tyc-txt').innerText(); ok(/datos personales/.test(tyc), 'la casilla de aceptación menciona el tratamiento de datos');
  await b.close(); srv.close();
});
