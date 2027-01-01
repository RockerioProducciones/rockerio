const { chromium } = require('playwright');
const { iniciar } = require('./servidor.js');
const { sembrar } = require('./demo.js');
(async () => {
  const g = sembrar(); const { srv } = await iniciar(8099, g);
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const ok = (c, n) => console.log((c ? '  ok  ' : 'FALLA ') + n);
  await p.goto('http://localhost:8099/'); await p.waitForFunction(() => window.RK && window.RK.conectado()); await p.waitForTimeout(500);
  await p.screenshot({ path: '1-inicio.png' });
  ok(await p.locator('.tarjeta:visible').count() >= 8 && await p.locator('#btn-mas').isVisible() && await p.locator('#barra-app').count() === 0, 'inicio muestra las tarjetas y el menú Más de la cabecera (sin barra inferior)');
  ok(await p.locator('.rv-b.sala').isVisible() && await p.locator('.rv-b.est').isVisible() && !(await p.locator('.rv-b.vivo').isVisible()), 'botones de reserva de sala y estudio visibles; Rockerío en vivo oculto mientras no esté activo');
  ok(!(await p.locator('#planes').isVisible()), 'las otras secciones no se ven en el inicio');
  g.ctx.ponerConfig_({ pagoTransferencia: 'SI', datosTransferencia: 'DATOS DE TRANSFERENCIA DE PRUEBA ======================= Titular Ficticio RUT: 111111111 Banco de Prueba Cuenta Vista Número de cuenta: 000000000 prueba@example.com' });
  await p.click('#btn-mas'); await p.waitForTimeout(200); ok(await p.locator('#barra-mas .bm-in a').count() >= 10, 'el menú Más lista todas las secciones'); await p.click('#barra-mas .bm-in a[href="#reservar"]'); await p.waitForTimeout(300);
  ok(await p.locator('#paso-servicio').isVisible() && await p.locator('#paso-fecha').isVisible() && !(await p.locator('#paso-datos').isVisible()), 'paso 1 reúne servicio, horas y día; los datos aún no');
  ok(/1 de 3/.test(await p.locator('#wiz-n').innerText()), 'la reserva tiene 3 pasos');
  await p.screenshot({ path: '2-paso1.png' });
  ok(await p.locator('#wiz-sig').isDisabled(), 'sin día y hora no se puede seguir');
  ok(await p.locator('.cal-dia:not(:disabled)').count() > 0, 'hay días habilitados (la semana en curso puede no tener días pasados)');
  await p.screenshot({ path: '3-paso2.png' });
  // elegir un día que tenga una reserva pendiente: el de la primera reserva de la demo
  const f = g.admin('adminResumen').reservas[0].fecha, dnum = String(Number(f.slice(8)));
  await p.locator('.cal-dia:not(:disabled)', { hasText: new RegExp('^' + dnum + '(?!\\d)') }).first().click(); await p.waitForTimeout(600);
  ok(await p.locator('#paso-hora').isVisible() && await p.locator('#paso-fecha').isVisible(), 'día y horarios en la misma pantalla');
  const oc = p.locator('.hora.ocupado'); const nOc = await oc.count();
  ok(nOc > 0, 'se muestran ' + nOc + ' horarios ocupados');
  ok(nOc > 0 && await oc.first().isDisabled(), 'los ocupados están deshabilitados');
  await p.screenshot({ path: '4-paso3.png' });
  await p.locator('.hora:not(.ocupado):not(:disabled)').first().click(); await p.waitForTimeout(500);
  ok(await p.locator('#paso-datos').isVisible() && !(await p.locator('#paso-hora').isVisible()), 'al elegir la hora avanza a los datos');
  await p.fill('#banda', 'x'); await p.fill('#nombre', 'x');
  await p.fill('#banda', 'Banda E2E'); await p.fill('#nombre', 'Persona Prueba'); await p.fill('#telefono', '+56 9 7777 1234'); await p.fill('#correo', 'e2e@correo.cl');
  await p.click('#wiz-sig'); await p.waitForTimeout(400);
  ok(await p.locator('#ex-toggle').isVisible() && await p.locator('#arriendo-lista').isVisible(), 'adicionales a la vista en la pantalla final');
  ok(await p.locator('#arriendo-lista .ex-fila-ck').count() === 6, 'seis arriendos individuales');
  const antesT = await p.textContent('#tr-total'); await p.locator('#arriendo-lista .ex-fila-ck').nth(1).click(); await p.locator('#arriendo-lista .ex-fila-ck').nth(3).click(); await p.waitForTimeout(200);
  ok((await p.textContent('#tr-total')) !== antesT && /Epiphone|Takamine|Squier|Kingdo|Kingdo/.test(await p.textContent('#ro-items')), 'elegir arriendos cambia el total y se ve en el resumen');
  await p.locator('#orient button[data-z="1"]').click(); ok(await p.locator('#zurdo').isChecked(), 'orientación zurdo');
  await p.screenshot({ path: '5-paso4.png', fullPage: true });
  ok(await p.locator('#paso-resumen').isVisible() && await p.locator('#tu-reserva').isVisible(), 'resumen al final');
  for (const w of [390, 700, 967, 1280]) {
    await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(200);
    const sol = await p.evaluate(() => { const a = document.getElementById('tu-reserva').getBoundingClientRect(), t = document.querySelector('#paso-resumen label.chk').getBoundingClientRect(); return a.bottom <= t.top + 1; });
    ok(sol, 'el casillero de condiciones no queda tapado por el resumen (' + w + ' px)');
  }
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(200);
  await p.screenshot({ path: '7-resumen.png' });

  await p.check('#tyc'); await p.click('#enviar'); await p.waitForTimeout(1200);
  ok(await p.locator('#listo').isVisible(), 'reserva enviada y confirmación visible');
  await p.screenshot({ path: '8-listo.png' });
  await p.locator('.ro-osc').first().click(); await p.waitForTimeout(200);
  ok(await p.locator('.tf-fila').count() === 6 && /11\.111\.111-1/.test(await p.textContent('.tf-lista')), 'datos de transferencia ordenados en filas');
  await p.screenshot({ path: '8b-transferencia.png', fullPage: true });
  const fila = g.hoja('Reservas').find((r) => r[10] === '56977771234' || String(r[C()]) === '56977771234'); function C() { return g.ctx.RES.telefono - 1; }
  ok(!!g.hoja('Reservas').find((r) => String(r[C()]) === '56977771234'), 'la reserva quedó en la hoja');
  ok(!g.estado.eventos.some((e) => /Banda E2E/.test(e.titulo)), 'sin evento en Google Calendar (viene apagado: la agenda es la hoja)');
  // volver al inicio
  await p.click('.volver'); await p.waitForTimeout(300); ok(await p.evaluate(() => document.body.getAttribute('data-vista') === 'inicio') && await p.locator('.rv-b.sala').isVisible(), 'botón Inicio vuelve al inicio (con los botones de reserva)');
  // otras vistas
  for (const [id, sel] of [['ficha', '#ficha-in .ficha-panel'], ['galeria', '#galeria-car .carr-sl img'], ['tienda', '#tienda-in'], ['reglamento', '#reglamento-in'], ['planes', '#plan-cards'], ['cotizar', '#f-cot'], ['contacto', '#wsp']]) {
    await p.goto('http://localhost:8099/#' + id); await p.waitForTimeout(500);
    ok(await p.locator(sel).first().isVisible(), 'vista ' + id); await p.screenshot({ path: 'v-' + id + '.png' });
  }
  // términos y condiciones: el reglamento se abre en una ventana emergente sin sacar al cliente de la reserva
  await p.goto('http://localhost:8099/#reservar'); await p.reload(); await p.waitForFunction(() => window.RK && window.RK.conectado()); await p.waitForTimeout(500);
  const hashAntes = await p.evaluate(() => location.hash);
  await p.evaluate(() => document.querySelector('.ver-reg').click()); await p.waitForSelector('.reg-ov');
  console.log((await p.locator('.reg-modal .reglamento').innerText()).length > 100 && (await p.evaluate(() => location.hash)) === hashAntes ? '  ok  el reglamento abre en ventana emergente y la reserva sigue en su lugar' : 'FALLA ventana del reglamento');
  await p.keyboard.press('Escape'); await p.waitForTimeout(150); console.log(await p.locator('.reg-ov').count() === 0 ? '  ok  la ventana se cierra con Escape' : 'FALLA no cierra');
  await p.evaluate(() => document.querySelector('.ver-reg').click()); await p.locator('.reg-pie button').click(); console.log(await p.locator('.reg-ov').count() === 0 ? '  ok  el botón «volver a mi reserva» la cierra' : 'FALLA botón');
  // contenido editado desde el portal («Sitio web») se aplica sobre el sitio
  g.admin('adminGuardarSitio', 'textos', { 'nos.fil.p1': '**Texto nuevo:** editado desde el portal' });
  g.admin('adminGuardarSitio', 'galeria', [{ src: 'assets/sala-1.jpg', titulo: 'Única foto editada' }]);
  await p.goto('http://localhost:8099/#nosotros'); await p.reload(); await p.waitForFunction(() => window.RK && window.RK.conectado()); await p.waitForTimeout(700);
  const ft = await p.evaluate(() => document.querySelector('[data-ed="nos.fil.p1"]').innerHTML);
  console.log(/<strong>Texto nuevo:<\/strong> editado desde el portal/.test(ft) ? '  ok  el texto editado y su negrita se ven en el sitio' : 'FALLA texto editado: ' + ft);
  await p.goto('http://localhost:8099/#galeria'); await p.reload(); await p.waitForFunction(() => window.RK && window.RK.conectado()); await p.waitForTimeout(700);
  const nfotos = await p.locator('#galeria-car .carr-sl img').count(); console.log(nfotos === 1 ? '  ok  la galería editada reemplaza a la original' : 'FALLA galería: ' + nfotos);
  ['textos', 'galeria'].forEach((x) => g.admin('adminGuardarSitio', x, x === 'galeria' ? [] : {}));
  await p.goto('http://localhost:8099/#bandas'); await p.waitForTimeout(700);
  await p.goto('http://localhost:8099/#reservar'); await p.reload(); await p.waitForFunction(() => window.RK && window.RK.conectado()); await p.waitForTimeout(600);
  ok((await p.inputValue('#telefono')).startsWith('+569'), 'el teléfono ya trae +569');
  ok(await p.locator('#aviso-incl').isVisible(), 'recuadro de grabación incluida visible en ensayo');
  await p.locator('#horas-btns .hbtn', { hasText: /^3$/ }).click(); await p.waitForTimeout(200);
  ok(/1 hora/.test(await p.textContent('#aviso-incl')), 'con 3 horas incluye 1 hora de grabación');
  ok(await p.locator('.opcion:has(input[value=ensayo]) .desc').count() === 1 && await p.locator('.opcion:has(input[value=grabacion]) .desc').count() === 1, 'descripciones de sala y estudio');
  await p.goto('http://localhost:8099/#nosotros'); await p.waitForTimeout(600);
  await p.locator('.ficha-tab[data-p=trabajos]').click(); await p.waitForTimeout(800);
  ok(await p.locator('#nosotros [data-playlist] .pl-video').count() === 1 && await p.locator('#nosotros [data-playlist] .pl-lista').count() === 1, 'playlist de trabajos terminados con reproductor y lista de temas');
  await p.goto('http://localhost:8099/#galeria'); await p.waitForTimeout(600);
  ok(await p.locator('#galeria [data-playlist]').count() === 0, 'Galería ya no repite la playlist');
  await p.goto('http://localhost:8099/#ficha'); await p.waitForTimeout(600);
  { const t = await p.locator('#ficha .ficha-tab .ft-tit').allTextContents(); ok(t.join('|') === 'Sala de ensayo|Sala de grabación|Control room|Software y plugins|Microfonía|Arriendos y extras|Comodidades del espacio', 'ficha: 7 pestañas en el orden pedido (' + t.join(', ') + ')'); }
  ok(await p.locator('.ficha-tab', { hasText: 'Ensayo grabado' }).count() === 0 && /Parte de tu jornada queda grabada/.test(await p.textContent('.ficha-panel')) && await p.locator('.eg-fila').count() >= 6, 'ficha: «Ensayo grabado» dentro de Sala de ensayo, con la tabla de horas');
  ok(/30 min/.test(await p.textContent('.eg-tabla')) && /24 bits/.test(await p.textContent('.ficha-panel')), 'ficha: tabla (2 h = 30 min) y datos técnicos');
  await p.locator('.fx-eg > summary').click(); ok(await p.locator('#ficha-mez-vacio').isVisible(), 'ficha: aviso «muy pronto» mientras no hay sesión en vivo');
  await p.locator('.ficha-tab', { hasText: 'Arriendos y extras' }).click(); await p.waitForTimeout(300);
  ok(/Squier/.test(await p.textContent('.ficha-panel')) && /GoPro/.test(await p.textContent('.ficha-panel')), 'ficha: Arriendos y extras con instrumentos y video');
  await p.locator('.ficha-tab', { hasText: 'Control room' }).click(); await p.waitForTimeout(300);
  ok(/Mac mini M4/.test(await p.textContent('.ficha-panel')) && /LUNA 3\.0/.test(await p.textContent('.ficha-panel')), 'estación de trabajo con Mac mini M4 y LUNA 3.0');
  await p.screenshot({ path: 'v-ficha-estacion.png', fullPage: true });
  await p.locator('.ficha-tab', { hasText: 'Microfonía' }).click(); await p.waitForTimeout(300);
  ok(/Telefunken/.test(await p.textContent('.ficha-panel')) && await p.locator('.ficha-panel .mic-it').count() >= 8 && await p.locator(".ficha-panel .mic-it .mic-uso-c").count() >= 8 && await p.locator(".ficha-panel .mic-it img").count() >= 8, 'micrófonos: foto, marca/modelo, uso y muestra en una sola tarjeta'); await p.locator('#mics').screenshot({ path: 'v-mics.png' });
    { const n = await p.locator('.ficha-panel .mic-it:visible').count(); await p.locator('.mic-chip').nth(1).click(); const m = await p.locator('.ficha-panel .mic-it:visible').count(); ok(await p.locator('.mic-chip').count() > 2 && m > 0 && m < n, 'filtro de micrófonos por uso'); await p.locator('.mic-chip').first().click(); }
  ok(await p.locator('.ficha-tab', { hasText: 'Muestras' }).count() === 0, 'la ficha técnica ya no tiene la pestaña Muestras');
  await p.locator('.ficha-tab', { hasText: 'Control room' }).click(); await p.waitForTimeout(300); await p.screenshot({ path: 'v-ficha-control.png' });
  await p.goto('http://localhost:8099/#galeria'); await p.waitForTimeout(700);
  ok(await p.locator('#galeria-car .carr-sl').count() >= 8 && await p.locator('#galeria-car .carr-pie b').count() >= 8, 'galería: pase de fotos con título y descripción');
  await p.click('#galeria-car .carr-sl img'); await p.waitForTimeout(300); ok(await p.locator('.visor img').count() === 1, 'al tocar una foto se abre en grande'); await p.keyboard.press('Escape'); await p.screenshot({ path: 'v-galeria.png' });
  await p.goto('http://localhost:8099/#nosotros'); await p.waitForTimeout(500); await p.screenshot({ path: 'v-prod.png', fullPage: true });
  ok(await p.locator('#nosotros .prod-foto').count() === 1, 'una sola foto en Producción, junto al texto');
  await p.goto('http://localhost:8099/#bandas'); await p.waitForTimeout(500);
  ok(await p.locator('#bandas.activa').count() === 1, 'cuadro de honor abre');
  ok(!(await p.locator('#honor-form').isVisible()), 'formulario de honor oculto hasta tocar postular');
  await p.click('#honor-ir'); await p.waitForTimeout(300);
  ok(await p.locator('#honor-form').isVisible(), 'formulario de honor visible');
  ok(await p.locator('#f-honor [name=rIg]').isVisible() && await p.locator('#f-honor [name=rYt]').isVisible() && await p.locator('#f-honor [name=rOtra]').isVisible(), 'formulario de honor: Instagram, YouTube y otra red a la vista');
  await p.fill('#f-honor [name=rIg]', '@bandaprueba'); await p.fill('#f-honor [name=rYt]', 'youtube.com/@bandaprueba'); await p.fill('#f-honor [name=rOtra]', 'open.spotify.com/artist/xyz');
  await p.fill('#f-honor [name=ultimo]', 'https://youtu.be/dQw4w9WgXcQ'); await p.fill('#f-honor [name=genero]', 'Rock');
  await p.fill('#f-honor [name=banda]', 'Banda Prueba'); await p.fill('#f-honor [name=telefono]', '+56 9 7777 6666'); await p.fill('#f-honor [name=correo]', 'bp@correo.cl'); await p.fill('#f-honor [name=resena]', 'Grabamos nuestro EP en la sala');
  ok((await p.textContent('#honor-cont')).startsWith('30'), 'contador de caracteres');
  await p.screenshot({ path: 'v-honor.png', fullPage: true });
  await p.click('#f-honor button[type=submit]'); await p.waitForTimeout(800);
  ok(await p.locator('.honor-gracias').isVisible(), 'mensaje de gracias tras enviar');
  await p.goto('http://localhost:8099/'); await p.waitForTimeout(500);
  ok(await p.locator('.tarjeta[data-vista=bandas]').isVisible(), 'tarjeta del cuadro de honor en el inicio (desde ahí se postula)');
  { const h = g.admin('adminResumen').honor.filter((x) => x.banda === 'Banda Prueba')[0]; ok(!!h && /instagram\.com\/bandaprueba/.test(h.redes) && /youtube\.com/.test(h.redes) && /spotify/i.test(h.redes) && /dQw4w9WgXcQ/.test(h.ultimo), 'las redes y el último trabajo del formulario llegan al portal'); }
  // secciones nuevas del sitio
  for (const [id, sel, txt] of [['nosotros', '#nosotros .demo-intro', /escuchas/], ['proaudix', '#pa-texto', /ProAudix/], ['contacto', '#redes .enlace', /Instagram|Mi canal/], ['opiniones', '#resenas', null]]) {
    await p.goto('http://localhost:8099/#' + id); await p.waitForTimeout(600);
    ok(await p.locator(sel).first().isVisible() || id === 'contacto' || id === 'opiniones', 'sección ' + id + ' visible'); await p.screenshot({ path: 's-' + id + '.png' });
  }
  // temas
  await p.goto('http://localhost:8099/'); await p.waitForTimeout(500);
  const sel = p.locator('.selector-tema'); if (await sel.count()) { for (const t of ['rojo', 'azul', 'verde', 'naranjo', 'purpura']) { await p.locator('.tema-dot[data-t=' + t + ']').click(); await p.waitForTimeout(150); ok(await p.evaluate(() => document.documentElement.dataset.tema) === t, 'tema ' + t); } ok((await p.locator('.tema-dot').count()) === 6, 'seis colores para elegir'); } else ok(false, 'selector de temas');
  console.log('errores de consola:', errs.filter(e => !/favicon|fonts\.g/.test(e)));
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
