/* Collage de fondo: de 1 a 10 fotos en Ensayo grabado; sin fotos queda el fondo liso; sin desbordes en móvil, tablet y escritorio. */
const { chromium } = require('playwright'); const fs = require('fs');
const { iniciar } = require('./servidor.js'); const { sembrar } = require('./demo.js');
(async () => {
  const g = sembrar(); const { srv } = await iniciar(8097, g); const b = await chromium.launch(); let fallas = 0;
  const ok = (c, n) => { console.log((c ? '  ok  ' : 'FALLA ') + n); if (!c) fallas++; };
  const loc = ['control-consola', 'control-panoramica', 'bateria-azul-1', 'bateria-azul-2', 'bateria-azul-3', 'microfono-amplificador'];
  const url = (i) => 'https://fotos.test/f' + i + '.jpg';
  g.admin('adminGuardarMezclador', { titulo: 'Sesión · Jackmosis - callejero hernan', descripcion: 'Ensayo grabado', pistas: { 'Batería|En bruto': 'https://example.com/a.mp3', 'Bajo|En bruto': 'https://example.com/b.mp3', 'Batería|Mezcla': 'https://example.com/c.mp3', 'Bajo|Mezcla': 'https://example.com/d.mp3' } });
  const poner = (n) => { const o = {}; for (let i = 0; i < n; i++) o[i ? 'ensayo-grabado-' + (i + 1) : 'ensayo-grabado'] = url(i); g.admin('adminGuardarSitio', 'fotos', JSON.stringify(o)); };
  for (const [n, vp] of [[0, [1280, 800]], [1, [1280, 800]], [3, [1280, 800]], [10, [1280, 800]], [10, [390, 844]], [5, [820, 1100]]]) {
    poner(n);
    const ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, isMobile: vp[0] < 500, hasTouch: vp[0] < 900 }); const p = await ctx.newPage();
    await p.route(/fotos\.test/, (r) => r.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync('assets/fotos/' + loc[Number(r.request().url().match(/f(\d+)/)[1]) % loc.length] + '.jpg') }));
    await p.goto('http://localhost:8097/#ficha'); await p.waitForFunction(() => window.RK && window.RK.conectado(), null, { timeout: 15000 }); await p.waitForSelector('.ficha-hero', { timeout: 15000 }); await p.waitForTimeout(900);
    const c = await p.locator('.ficha-panel.rk-escena > .rk-collage').count(), tiles = await p.locator('.ficha-panel > .rk-collage .rk-c-t').count();
    ok(n === 0 ? c === 0 : c === 1 && (n === 1 ? await p.locator('.ficha-panel > .rk-collage .rk-c-uno').count() === 1 : tiles === n), `Ensayo grabado con ${n} foto(s) a ${vp[0]}px: ${n ? 'collage correcto' : 'sin collage (fondo liso)'}`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `  sin scroll horizontal a ${vp[0]}px`);
    ok(/parte de tu jornada/i.test(await p.locator('.ficha-hero').innerText()) && await p.locator('.ficha-hero .eg-kick').isVisible(), '  el texto sigue visible sobre las fotos');
    ok(await p.locator('.eg-main #ficha-mez').count() === 1 && await p.locator('.eg-side .eg-tabla').count() === 1 && await p.locator('.ficha-hero').count() === 1, '  reproductor al centro; descripción y horas al costado');
    { const bm = await p.locator('.eg-main').boundingBox(), bs = await p.locator('.eg-side').boundingBox(); ok(vp[0] >= 900 ? (bm.x < bs.x && bm.width > bs.width) : bs.y > bm.y, '  distribución correcta a ' + vp[0] + 'px (' + (vp[0] >= 900 ? 'lado a lado' : 'reproductor primero') + ')'); }
    if (n === 10 || n === 3) { await p.evaluate(() => document.querySelector('.ficha-tabs').scrollIntoView()); await p.waitForTimeout(500); await p.screenshot({ path: `collage-${n}-${vp[0]}-a.png` }); await p.mouse.wheel(0, 700); await p.waitForTimeout(600); await p.screenshot({ path: `collage-${n}-${vp[0]}-b.png` });
      if (n) { const bb = await p.locator('.ficha-panel > .rk-collage').boundingBox(); console.log('  collage bb', JSON.stringify(bb), 'imgs', await p.locator('.ficha-panel > .rk-collage .rk-c-t').evaluateAll((a) => a.map((i) => { const r = i.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }))); ok(bb && bb.y < vp[1] * 0.5 && bb.y + bb.height > vp[1] * 0.4, '  el fondo acompaña al bajar (fijo)'); } }
    await ctx.close();
  }
  /* Fondo de collage en todas las secciones (0 a 10 fotos) */
  { const o = {}; for (const id of ['reservar', 'planes', 'nosotros', 'galeria', 'tienda', 'contacto', 'reglamento', 'opiniones']) for (let i = 0; i < 4; i++) o[i ? `fondo-${id}-${i + 1}` : `fondo-${id}`] = url(i); g.admin('adminGuardarSitio', 'fotos', JSON.stringify(o));
    for (const vp of [[1280, 800], [390, 844]]) {
      const ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, isMobile: vp[0] < 500, hasTouch: vp[0] < 900 }); const p = await ctx.newPage();
      await p.route(/fotos\.test/, (r) => r.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync('assets/fotos/' + loc[Number(r.request().url().match(/f(\d+)/)[1]) % loc.length] + '.jpg') }));
      for (const id of ['reservar', 'planes', 'nosotros', 'galeria', 'tienda', 'contacto', 'reglamento', 'opiniones']) {
        await p.goto('http://localhost:8097/#' + id); await p.waitForFunction(() => window.RK && window.RK.conectado(), null, { timeout: 15000 }); await p.waitForTimeout(900);
        const n4 = await p.locator('#' + id + ' > .rk-collage .rk-c-t').count();
        ok(n4 === 4 && await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `Sección ${id} a ${vp[0]}px: collage de 4 fotos y sin scroll horizontal`);
        if (id === 'nosotros' || id === 'planes') await p.screenshot({ path: `sec-${id}-${vp[0]}.png` });
      }
      await ctx.close(); }
  }
  g.admin('adminGuardarSitio', 'fotos', '{}');
  await b.close(); srv.close(); process.exit(fallas ? 1 : 0);
})();
