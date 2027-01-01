/* Arma el sitio para Cloudflare en dist/: node scripts/armar-cloudflare.mjs
   - Copia solo lo que se publica (sin apps-script, pruebas, instalación, documentos ni capturas).
   - Pone a cada estilo y script un ?v= con la huella de su contenido: si cambia, el navegador lo baja de nuevo.
   - Junta las hojas de estilo de la portada en una sola (css/todo.css), en el mismo orden, sin comentarios ni espacios de más.
   - No cambia textos, programas ni funcionamiento: el repositorio se sigue editando igual que siempre.
   Cloudflare lo corre en cada publicación (wrangler.jsonc) y comprime todo solo. */
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), dist = path.join(raiz, 'dist');
const FUERA = new Set(['.git', '.github', 'apps-script', 'tests', 'instalacion', 'docs', 'scripts', 'node_modules', 'dist', '.wrangler', 'admin']);
const fuera = (rel) => /\.(md|zip|gs)$/i.test(rel) || /^[^/]+\.png$/.test(rel) || ['CNAME', 'wrangler.jsonc', 'package.json', 'package-lock.json', '.gitignore', '.DS_Store', '.clasp.json', '.nojekyll'].includes(rel);

// Guardia: los enlaces ya compartidos deben seguir existiendo. Si falta uno, no se publica (el sitio en vivo queda como estaba).
const guardia = JSON.parse(fs.readFileSync(path.join(raiz, 'scripts/enlaces-compartidos.json'), 'utf8'));
const portada = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const redirige = fs.existsSync(path.join(raiz, '_redirects')) ? fs.readFileSync(path.join(raiz, '_redirects'), 'utf8') : '';
const faltan = [...guardia.paginas.filter((f) => !fs.existsSync(path.join(raiz, f)) && !redirige.includes('/' + f.replace(/index\.html$/, ''))),
  ...guardia.secciones.filter((id) => !portada.includes('id="' + id + '"')).map((id) => 'sección #' + id)];
if (faltan.length) { console.error('No se publica: dejarían de funcionar enlaces ya compartidos: ' + faltan.join(', ') + '. Ver scripts/enlaces-compartidos.json.'); process.exit(1); }

fs.rmSync(dist, { recursive: true, force: true });
(function copiar(dir) {
  for (const e of fs.readdirSync(path.join(raiz, dir), { withFileTypes: true })) {
    const rel = dir ? dir + '/' + e.name : e.name;
    if (!dir && FUERA.has(e.name)) continue;
    if (e.isDirectory()) { copiar(rel); continue; }
    if (fuera(rel)) continue;
    fs.mkdirSync(path.join(dist, dir), { recursive: true }); fs.copyFileSync(path.join(raiz, rel), path.join(dist, rel));
  }
})('');

// Estilos de la portada: una sola hoja, en el orden en que estaban
const archivo = path.join(dist, 'index.html'); let html = fs.readFileSync(archivo, 'utf8');
const cabeza = html.slice(0, html.indexOf('</head>'));
const enlaces = [...cabeza.matchAll(/<link rel="stylesheet" href="(css\/[a-z0-9-]+\.css)(\?v=[0-9]+)?">/g)];
const limpiar = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '\n').replace(/\n{2,}/g, '\n').trim();
let todo = '', imports = '';
for (const [, href] of enlaces) {
  let css = limpiar(fs.readFileSync(path.join(dist, href), 'utf8'));
  // Los @import deben ir al comienzo de la hoja final
  css = css.replace(/@import[^;]+;/g, (m) => { imports += m + '\n'; return ''; });
  todo += '/* ' + href + ' */\n' + css + '\n';
}
fs.writeFileSync(path.join(dist, 'css/todo.css'), imports + todo);
const version = huella(path.join(dist, 'css/todo.css'));
let primero = true;
html = html.replace(/<link rel="stylesheet" href="css\/[a-z0-9-]+\.css(\?v=[0-9]+)?">\n?/g, (m) => {
  if (!enlaces.some(([e]) => e === m.trim())) return m;
  if (primero) { primero = false; return `<link rel="stylesheet" href="css/todo.css?v=${version}">\n`; }
  return '';
});
fs.writeFileSync(archivo, html);

// Cada estilo y script lleva ?v= con la huella de su contenido: si cambia, el navegador lo baja de nuevo (si no, guarda la copia un día).
function huella(f) { return crypto.createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 10); }
const paginas = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? paginas(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
for (const pag of paginas(dist)) {
  const antes = fs.readFileSync(pag, 'utf8');
  const despues = antes.replace(/((?:href|src)=")((?:\.\.\/|\/)*(?:css|js)\/[A-Za-z0-9_.\/-]+\.(?:css|js))(?:\?v=\w+)?"/g, (m, a, ruta) => {
    const f = [ruta.startsWith('/') ? path.join(dist, ruta) : path.join(path.dirname(pag), ruta), path.join(dist, ruta)].find((x) => x.startsWith(dist) && fs.existsSync(x));
    return f ? `${a}${ruta}?v=${huella(f)}"` : m;
  });
  if (despues !== antes) fs.writeFileSync(pag, despues);
}

const kb = (f) => Math.round(fs.statSync(f).size / 1024);
console.log(`dist listo: ${enlaces.length} hojas de estilo de la portada en css/todo.css (${kb(path.join(dist, 'css/todo.css'))} KB)`);
