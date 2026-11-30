/**
 * Colaboradores: músicos y profesionales de confianza que Rockerío recomienda (baterista de sesión, locución, arreglos…).
 * Es solo una red de contactos: no hay cobros ni intermediación. La sección pública queda OCULTA hasta que se active en Configuración
 * («Mostrar Colaboradores»). Para revisar cómo queda antes de publicarla hay un enlace de vista previa privado (clave secreta).
 */
var HOJA_COLAB = 'Colaboradores';
var COLAB_ENC = ['Creado', 'Visible', 'Nombre', 'Rol', 'Descripción', 'Foto (URL)', 'Teléfono', 'Correo', 'Redes (JSON)', 'Video (YouTube)', 'Audios (JSON)', 'Orden', 'Mostrar contacto'];

function hojaColab_() {
  var ss = abrirBd_();
  prepararSimple_(ss, HOJA_COLAB, COLAB_ENC, [], { 7: '@' });
  return ss.getSheetByName(HOJA_COLAB);
}

function colabDeFila_(r, i) {
  var redes = [], audios = [];
  try { redes = JSON.parse(String(r[8] || '[]')); } catch (e) { redes = []; }
  try { audios = JSON.parse(String(r[10] || '[]')); } catch (e2) { audios = []; }
  return {
    fila: i + 2, visible: Reglas.aBool(r[1], true), nombre: String(r[2] || ''), rol: String(r[3] || ''), descripcion: String(r[4] || ''),
    foto: String(r[5] || ''), telefono: String(r[6] || ''), correo: String(r[7] || ''), redes: Array.isArray(redes) ? redes : [],
    video: String(r[9] || ''), audios: Array.isArray(audios) ? audios : [], orden: Number(r[11]) || 0, mostrarContacto: Reglas.aBool(r[12], true)
  };
}

function leerColaboradores_() {
  var sh = hojaColab_(), n = sh.getLastRow(), out = [];
  if (n < 2) return out;
  sh.getRange(2, 1, n - 1, COLAB_ENC.length).getValues().forEach(function (r, i) { if (r[2]) out.push(colabDeFila_(r, i)); });
  out.sort(function (a, b) { return (a.orden - b.orden) || (a.fila - b.fila); });
  return out;
}

/** Clave secreta de la vista previa (se crea sola la primera vez). */
function clavePreviaColab_() {
  var pr = PropertiesService.getScriptProperties(), k = pr.getProperty('COLAB_PREVIA');
  if (!k) { k = Utilities.getUuid().replace(/-/g, '').slice(0, 24); pr.setProperty('COLAB_PREVIA', k); }
  return k;
}

/** Lo único que ve el público de cada colaborador. Nunca incluye datos ocultos. */
function colabPublico_(c) {
  return {
    nombre: c.nombre, rol: c.rol, descripcion: c.descripcion, foto: c.foto, redes: c.redes, video: c.video, audios: c.audios,
    telefono: c.mostrarContacto ? c.telefono : '', correo: c.mostrarContacto ? c.correo : ''
  };
}

function colaboradoresPublico_(clave) {
  var cfg = getCfg_(), previa = !!clave && String(clave) === clavePreviaColab_();
  if (!cfg.verColaboradores && !previa) return { ok: true, activo: false, lista: [] };
  var cache = CacheService.getScriptCache(), c = previa ? null : cache.get('colab');
  if (c) return JSON.parse(c);
  var lista = leerColaboradores_().filter(function (x) { return x.visible; }).map(colabPublico_);
  var out = { ok: true, activo: true, previa: previa, lista: lista };
  if (!previa) { try { cache.put('colab', JSON.stringify(out), 120); } catch (e) { /* sin caché */ } }
  return out;
}

function limpiarCacheColab_() { CacheService.getScriptCache().remove('colab'); }

/** d = {fila?, nombre, rol, descripcion, telefono, correo, foto, redes:[{r,u}], video, audios:[{t,u}], visible, orden, mostrarContacto} */
function adminGuardarColaborador(d) {
  exigirAdmin_();
  d = d || {};
  var nombre = limpiar_(d.nombre, 80), rol = limpiar_(d.rol, 60), desc = limpiar_(d.descripcion, 500);
  if (!nombre) throw new Error('Escribe el nombre del colaborador.');
  if (!rol) throw new Error('Escribe su rol (por ejemplo: baterista de sesión).');
  var tel = '', correo = limpiar_(d.correo, 120).toLowerCase();
  if (String(d.telefono || '').trim()) { tel = Reglas.normalizarTelefono(String(d.telefono)); if (!Reglas.telefonoValido(tel)) throw new Error('Revisa el teléfono. Ejemplo: +56 9 1234 5678.'); }
  if (correo && !Reglas.correoValido(correo)) throw new Error('Revisa el correo.');
  var foto = String(d.foto || '').trim(); if (foto && !urlHttps_(foto)) throw new Error('La foto debe ser un enlace https:// o una imagen subida.');
  var rd = redesHonor_(d.redes || []); if (rd.error) throw new Error(rd.error);
  var video = String(d.video || '').trim(); if (video) { video = ytUrl_(video); if (!video) throw new Error('El enlace de YouTube no es válido.'); }
  var audios = [], arr = Array.isArray(d.audios) ? d.audios : [];
  for (var i = 0; i < arr.length; i++) {
    var t = limpiar_((arr[i] || {}).t, 60), u = String((arr[i] || {}).u || '').trim();
    if (!u) continue;
    if (audios.length >= 3) throw new Error('Máximo 3 audios por colaborador.');
    if (!enlaceAudioValido_(u)) throw new Error('El enlace del audio «' + (t || (i + 1)) + '» debe empezar con https://.');
    audios.push({ t: t, u: u });
  }
  var fila = d.fila ? Number(d.fila) : 0, orden = Math.max(0, Math.min(999, Math.floor(Number(d.orden) || 0)));
  return conBloqueo_(function () {
    var sh = hojaColab_(), f = fila;
    if (f) f = filaProducto_(sh, f); else f = sh.getLastRow() + 1;
    var creado = fila ? sh.getRange(f, 1).getValue() : new Date();
    try { sh.getRange(f, 7).setNumberFormat('@'); } catch (e) { /* sigue */ }
    sh.getRange(f, 1, 1, COLAB_ENC.length).setValues([[creado, d.visible === false ? 'NO' : 'SI', textoSeguro_(nombre), textoSeguro_(rol), textoSeguro_(desc), foto, tel, textoSeguro_(correo), JSON.stringify(rd.lista), video, JSON.stringify(audios), orden, d.mostrarContacto === false ? 'NO' : 'SI']]);
    limpiarCacheColab_();
    return adminResumen();
  });
}

function adminEliminarColaborador(fila) {
  exigirAdmin_();
  return conBloqueo_(function () {
    var sh = hojaColab_(); sh.deleteRow(filaProducto_(sh, fila));
    limpiarCacheColab_();
    return adminResumen();
  });
}

/** Sube la foto de un colaborador (PNG/JPG/WebP, hasta 400 KB) y devuelve su enlace. */
function adminSubirFotoColab(p) {
  exigirAdmin_();
  return guardarLogo_(p && p.b64, 'colab-' + limpiar_(p && p.nombre, 30));
}

/** Para el panel: lista completa + clave de la vista previa. */
function colabAdmin_() {
  return { lista: leerColaboradores_(), previa: clavePreviaColab_(), activo: !!getCfg_().verColaboradores };
}
