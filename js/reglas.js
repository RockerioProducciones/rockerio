/*
 * Reglas de negocio de Rockerío Producciones.
 *
 * Este archivo se usa en DOS lugares y debe ser idéntico en ambos:
 *   - js/reglas.js              (el navegador, para mostrar precios y horarios)
 *   - apps-script/Reglas.gs     (el servidor, que tiene la última palabra)
 * Para comprobarlo:  sh scripts/verificar.sh
 *
 * No depende de nada externo. Todas las fechas viajan como texto AAAA-MM-DD y las
 * horas como números enteros (19 = 19:00), siempre en hora de Chile.
 */
var Reglas = (function () {
  'use strict';

  var TZ = 'America/Santiago';
  var SERVICIOS = { ensayo: 'Sala de ensayo', grabacion: 'Estudio de grabación', vivo: 'Rockerío en vivo' };
  var VIVO_DIAS = { 'Viernes y sábado': [5, 6], 'Solo viernes': [5], 'Solo sábado': [6], 'Jueves a sábado': [4, 5, 6], 'Viernes a domingo': [5, 6, 0] };
  var DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

  /* Valores iniciales. En producción mandan los de la hoja "Configuracion". */
  var CONFIG_POR_DEFECTO = {
    nombreNegocio: 'Rockerío Producciones',
    whatsapp: '56963402567',
    direccion: 'José Joaquín Pérez #4547, Quinta Normal, Santiago',
    correoAdmin: '',
    reservasActivas: true,
    avisoBanner: '',
    // Reparto de la utilidad (porcentajes; cada par suma 100). Lo usa la hoja Balance.
    repartoSalaJC: 50,            // sala de ensayo: % de Juan Carlos
    repartoSalaJaime: 50,         // sala de ensayo: % de Jaime
    repartoEstudioJC: 40,         // estudio de grabación: % de Juan Carlos
    repartoEstudioEstudio: 60,    // estudio de grabación: % que queda para el estudio
    repartoArriendoEstudioJC: 40, // arriendos de equipos del estudio: % de Juan Carlos (el resto es del estudio)
    aporteLuzProAudix: 10000,     // lo que ProAudix pone cada mes de la boleta de luz
    cajaChicaMensual: 20000,      // caja chica que se aparta cada mes antes de repartir
    // Tarifa conveniente: precio por hora más bajo de lunes a viernes dentro de una franja (por defecto 09:00 a 14:00)
    tarifaConveniente: false,     // SI = se aplica. Confirma el valor antes de activarla
    precioEnsayoConveniente: 12000,    // $ por hora de ensayo dentro de la franja (solo se aplica si es menor al precio normal)
    precioGrabacionConveniente: 0,     // $ por hora de grabación dentro de la franja (0 = sin tarifa conveniente en el estudio)
    convenienteDesde: 9,          // hora de inicio de la franja
    convenienteHasta: 14,         // hora de término de la franja (no incluida)
    // Mensajes de WhatsApp (plantillas). {nombre} {banda} {servicio} {fecha} {hora} {fin} {codigo} {total} {abono} {saldo} {direccion} {negocio} {sitio} {horasAnulacion} {enlaceDescarga} {enlaceResena} {enlaceHonor}
    msgRecordatorio: "Hola {nombre} 👋 Te escribimos para recordarte tu reserva en {negocio} 🎸🔥\n\n🎚️ {servicio}\n📅 {fecha}\n⏰ De {hora} a {fin}\n📍 {direccion}\n\nSi puedes llegar 5 a 10 minutos antes, aprovechamos al máximo tu tiempo en sala 🥁 Y si algo cambia, avísanos con {horasAnulacion} horas de anticipación: así podemos ofrecer ese espacio a otra banda y mantener la agenda ordenada para todos.\n\n¡Gracias, nos vemos pronto! 🤘🎶",
    msgConfirmacion: "Hola {nombre} 🤘 ¡Gracias por tu abono! Tu reserva #{codigo} quedó confirmada ✅\n\n🎚️ {servicio}\n📅 {fecha}\n⏰ De {hora} a {fin}\n📍 {direccion}\n💵 Saldo a pagar en el estudio: {saldo}\n\nSi surge cualquier cambio, escríbenos por aquí con tiempo; así podemos reorganizar la agenda y darle espacio a otras bandas. ¡Nos vemos pronto! 🎸🎶",
    msgCobroAbono: "Hola {nombre} 😊 Te dejamos guardado el horario de tu reserva #{codigo} 🎸\n\n🎚️ {servicio}\n📅 {fecha}\n⏰ De {hora} a {fin}\n\nPara dejarla confirmada solo falta el abono de {abono} 💳 Cuando lo hagas, mándanos el comprobante por aquí y listo. Y si cambiaron tus planes, no te preocupes: avísanos y liberamos el horario para otra banda. ¡Gracias! 🤘",
    msgGracias: "Hola {nombre} 🎸 ¡Gracias por venir a {negocio}! Esperamos que la sesión haya estado genial 🔥 Cuando quieran volver, reservar con un poco de anticipación nos ayuda a mantener la agenda fluida y a tener espacio para todas las bandas. Y si te das un minuto para dejarnos una reseña, nos ayuda un mundo ⭐ {sitio} 🤘",
    msgResena: "Hola {nombre} 🤘 ¡Qué bueno haber tenido a {banda} en {negocio}! Si tienes un minutito, cuéntanos cómo les fue: tu opinión ayuda a otras bandas a decidirse y a nosotros a mejorar. Puedes dejarla aquí: {enlaceResena} ¡Mil gracias! 🙌",
    msgDescarga: "Hola {nombre} 🎧 ¡Ya está listo el material de {banda}! Lo puedes descargar aquí: {enlaceDescarga} Si algo no abre o necesitas otro formato, escríbenos y lo resolvemos. ¡Ojalá lo disfruten harto! 🤘",
    msgPlan: "Hola {nombre} 🤘 ¡Gracias por abonar tu {plan} de {banda}! Tu plan quedó confirmado. Este es el detalle de tus 4 jornadas:\n{fechas}\nCada fecha se puede mover hasta con {horasAnulacion} horas de anticipación, para respetar y favorecer el funcionamiento de la agenda. Estamos en {direccion}. Más información (ficha técnica, planes y términos y condiciones) en {sitio}. Para cualquier duda o consulta, escríbenos por este WhatsApp. ¡Nos vemos pronto! 🎶",
    msgHonor: "Hola {nombre} 🤘 ¡Nos encantó tener a {banda} en {negocio}! Nos gustaría que formaran parte de nuestro Cuadro de Honor, un espacio para mostrar a las bandas que pasan por aquí. Si se animan, es un formulario cortito: {enlaceHonor} ¡Gracias por la buena onda!",
    waAutoActivo: false,          // SI = el recordatorio del día anterior se envía solo por la API de WhatsApp Business (requiere cuenta Meta)
    waPhoneId: '',                // ID del número de WhatsApp Business (no es el teléfono)
    waPlantillaRecordatorio: '',  // nombre de la plantilla de recordatorio aprobada por Meta
    waIdioma: 'es',               // código de idioma de la plantilla (es, es_CL…)
    waVersion: 'v23.0',           // versión de la API Graph de Meta
    reagendoMeses: 2,             // hasta cuántos meses a futuro puede mover su reserva el cliente
    reagendoSemanas: 2,           // plazo máximo para reagendar una reserva (semanas). Se muestra en el reglamento
    reagendoCambios: 2,           // máximo de cambios por reserva. Se muestra en el reglamento
    reglamento: "Para cuidar la agenda, los equipos, tu música y a todas las bandas, estas son nuestras condiciones de servicio. Al reservar las aceptas.\n\n## 📅 Cómo se confirma tu reserva\n- El abono ({abonoPorHora} por hora) confirma la fecha y hora en nuestra agenda. La diferencia se paga al terminar la sesión.\n- Al reservar, el horario queda tomado {minutosReserva} minutos mientras haces el abono; si no llega, se libera solo.\n- Si ya hiciste la transferencia y marcaste que enviaste el comprobante, guardamos tu horario hasta {horasComprobante} horas mientras lo validamos.\n- Puedes reservar con al menos {anticipacionMinHoras} horas de anticipación y hasta {anticipacionMaxDias} días hacia adelante.\n- Nunca se confirman dos reservas en el mismo horario: lo que ves disponible en el sitio es lo que está libre.\n\n## 💳 Precios y pagos\n- Los precios y el total se muestran antes de confirmar. Los extras (arriendo de equipos, video, material en bruto) y los consumos se suman aparte.\n- Si la sesión se alarga y hay disponibilidad, las horas adicionales se cobran al valor de la hora y los equipos arrendados solo por las horas que realmente se usaron.\n- El saldo se paga al terminar la sesión, por transferencia o en efectivo.\n\n## 🔁 Cambios y anulaciones\n- Puedes reagendar o anular con al menos {horasAnulacion} horas de anticipación.\n- Reagendar: hasta {reagendoCambios} cambios por reserva, a una fecha de hasta {reagendoMeses} meses a futuro y con {horasAnulacion} horas o más de anticipación. Hazlo tú mismo en «Mi reserva». Fuera de plazo, haz una reserva nueva con su abono.\n- Anulación a tiempo: devolvemos {devolucionPorHora} por cada hora reservada, por transferencia (el abono de {abonoPorHora} menos {retencionPorHora} por hora, que corresponde a la comisión de la plataforma de pago).\n- Anulación con menos de {horasAnulacion} horas de anticipación: el abono no se devuelve.\n- Si vas a llegar tarde o no puedes asistir, avísanos con tiempo y buscamos una solución dentro de lo posible.\n- Si somos nosotros quienes debemos suspender o mover tu sesión (corte de luz, falla técnica, emergencia u otra causa de fuerza mayor), la reprogramamos sin costo o devolvemos íntegro lo pagado por las horas no realizadas.\n\n## ⚠️ Si no asistes\n- Si no asistes y no avisas, se retienen {noAsisteCobroPorHora} por cada hora reservada (el abono) y la reserva se cierra. Es por la seriedad y el mantenimiento de la agenda.\n\n## 🤘 Bandas de la casa\n- Las bandas que reservan con nosotros de forma regular (por ejemplo, semanalmente) pueden coordinar con nosotros flexibilidad de horario y de agenda.\n- Para quienes reservan una sola vez o de vez en cuando, el abono es obligatorio para confirmar la reserva.\n\n## 🎙️ Grabación incluida\n- Desde 2 horas, parte de tu jornada se graba y se mezcla (por ejemplo, en 2 horas: 1 h 30 min de ensayo + 30 min grabados). Va dentro de las horas que reservas, no se suma.\n- Te entregamos el WAV mezclado al terminar la jornada, por Google Drive.\n\n## 🎛️ Producción y avances de tu proyecto\n- Al terminar cada jornada de grabación recibes el material o el avance de esa sesión, completo o por partes, para que lo escuches y lo uses de guía.\n- Si grabas por etapas (por ejemplo, la batería un día y la semana siguiente el bajo y las guitarras), después de cada sesión te entregamos un nuevo avance con lo que se ha ido sumando.\n- Así, la próxima vez que nos juntemos en el estudio ya tienes una referencia para corregir, ajustar o agregar nuevas capas.\n\n## ⚡ Extras de tu sesión\n- Al reservar puedes sumar arriendo de equipos (platos, bajo, guitarras y pedaleras), video GoPro y material en bruto multitrack. Se agregan al total y los ves en el resumen antes de confirmar.\n- Cada equipo se cobra por las horas que lo uses, que pueden ser menos que las de la sesión. Si necesitas cambiarlos, escríbenos con anticipación.\n- Los equipos del estudio se usan con cuidado y según las indicaciones del equipo técnico.\n\n## 💾 Entrega y almacenamiento del material\n- Cada banda tiene su carpeta en nuestro Google Drive, donde queda disponible tu material para descargarlo cuando quieras.\n- Conservamos tus sesiones por 60 días desde la entrega, porque el espacio de nuestros discos es limitado.\n- Pasado ese plazo te consultamos por WhatsApp o correo si ya descargaste todo. Con tu confirmación eliminamos los archivos de audio de la sesión para dar espacio a nuevos proyectos.\n- Si no logramos contactarte, te avisamos antes de eliminar. Si necesitas que guardemos tu material por más tiempo, pídelo con anticipación.\n- Descargar y respaldar tu material es responsabilidad de la banda: una vez eliminado no podemos recuperarlo.\n\n## 🎵 Propiedad de tu música\n- Tus canciones, composiciones y grabaciones son tuyas. No reclamamos derechos sobre ellas.\n- La banda declara que tiene los derechos de lo que ensaya o graba. Si es versión de otra obra, la responsabilidad del uso es de la banda.\n- Solo publicamos fragmentos, fotos o videos de tu sesión (redes, sitio) con tu autorización, y puedes pedirnos retirarlos cuando quieras.\n\n## 🎟️ Planes mensuales\n- Un plan es un pack de 4 reservas: opción de 8 horas (4 ensayos de 2 horas) u opción de 12 horas (4 ensayos de 3 horas).\n- Al validar tu pago se ingresan tus 4 reservas, dentro del mes en curso o del siguiente.\n- Cambios: igual que en ensayo y grabación, con al menos {horasAnulacion} horas de anticipación. Si no avisas a tiempo, nos quedamos con el abono de {abonoPorHora} por cada hora solicitada.\n\n## ⏰ Horarios y puntualidad\n- Llegada: recomendamos llegar 5 a 10 minutos antes para preparar lo técnico antes de tocar.\n- Salida: solicitamos desocupar la sala 5 minutos antes de terminar el bloque, en respeto a la banda siguiente.\n- Si llegas tarde, la sesión termina en el horario reservado, para no afectar a la banda siguiente.\n\n## 🚫 Normas dentro de la sala\n- Prohibido fumar y consumir líquidos dentro de la sala (para proteger los equipos y la higiene). Disponemos de espacio en el patio para compartir.\n- No se permite el ingreso bajo los efectos de alcohol o drogas, ni consumirlas en el local.\n- Mantener la puerta cerrada mientras estén tocando, para cuidar el entorno y la acústica.\n- No conectes ni muevas equipos del local sin avisar al equipo técnico.\n- Pedimos un trato respetuoso hacia el equipo y las demás bandas. No se tolera la violencia, el acoso ni la discriminación; ante una falta grave podemos terminar la sesión sin devolución.\n- Menores de edad: deben venir acompañados por un adulto responsable o con su autorización.\n- Cuida tu audición: recomendamos usar protección auditiva y mantener un volumen razonable.\n\n## 🛠️ Cuidado de equipos y daños\n- Los equipos e instalaciones del local deben usarse con cuidado. Si por mal uso o descuido se daña algo, la banda se hace cargo de la reparación o reposición.\n- Los instrumentos y equipos que traes son de tu responsabilidad.\n- Repórtanos cualquier falla o problema apenas ocurra, para resolverlo a tiempo.\n\n## 🎒 Cuidado de pertenencias y espacios\n- Antes de desocupar la sala o el estudio, revisa que no queden equipos, cables, accesorios ni objetos de tu banda, para evitar pérdidas.\n- No nos hacemos responsables por pérdidas u objetos olvidados. Si dejas algo, avísanos pronto y coordinamos su retiro.\n- Mantenemos el orden y aseo constante en salas, estudio de grabación y áreas comunes. Te pedimos dejar el espacio ordenado.\n- Contamos con estacionamiento exterior (sujeto a disponibilidad).\n\n## 🔒 Protección de tus datos\n- Tus datos personales y tu material de sesión son confidenciales: no se exponen, no se comparten con terceros y no se venden.\n- Tu carpeta de Drive se comparte solo con las personas que tu banda nos indique.\n- Los usamos únicamente para gestionar tus reservas, cobros y la entrega de tu material. El detalle (qué guardamos, por cuánto tiempo y tus derechos) está en la sección Privacidad de este sitio.\n\n## 📣 Reclamos y cambios a este reglamento\n- Si algo no salió como esperabas, escríbenos por WhatsApp o correo y lo resolvemos a la brevedad. Tus derechos como consumidor se mantienen según la ley chilena (Ley N° 19.496).\n- Podemos actualizar este reglamento; rige la versión vigente al momento de tu reserva.\n\nNuestra misión es entregarte la mejor experiencia para ti y tu banda. ¡Mantengamos siempre un ambiente de respeto y buena onda entre todos, así disfrutamos de la música! 🤘🔥",   // texto del reglamento; ## = título, - = viñeta; {horasAnulacion} etc. se reemplazan solos
    contabilidadFormal: false,    // SI = activa la contabilidad formal (IVA, PPM, impuesto simulado, compras)
    regimen: '14D3',              // 14D3 (Pro Pyme general) o 14D8 (Pro Pyme transparente)
    sitioUrl: '',                 // dirección pública del sitio (para armar los enlaces de socios)
    temaAdmin: 'rockerio',        // tema del portal de administración
    tema: 'rockerio',             // tema visual por defecto (ver js/tema.js)
    presentacionTitulo: 'Mi enfoque',
    presentacion: '',             // vacío = la sección Producción muestra un texto base
    // Textos de la portada y secciones visibles del sitio
    heroTitulo: 'Tu banda suena aquí', heroTexto: 'Sala de ensayo y estudio de grabación en Quinta Normal, Santiago.',
    verProduccion: true, verFicha: true, verPlanes: true, verGaleria: true, verEvaluaciones: true, visitasActivo: true, verProaudix: true, verContacto: true, verTienda: true, verHonor: true, verCotizar: true, verReglamento: true, verVivo: false, verColaboradores: false,
    // Rockerío en vivo: presentaciones de bloque fijo (días y horario configurables) con cobro fijo
    vivoPrecio: 100000, vivoDias: 'Viernes y sábado', vivoDesde: 19, vivoHasta: 23,
    // Colores de los servicios en el calendario del portal
    colorEnsayo: '#f5b400', colorEstudio: '#ef4444', colorPlan8: '#3b82f6', colorPlan12: '#a855f7', colorVivo: '#06b6d4', colorBloqueo: '#8a8581',
    // Contacto y redes (enlaces https://; vacío = no se muestra)
    sitioWeb: '', redInstagram: 'https://instagram.com/rockerio_producciones', redFacebook: '', redYoutube: '', redTiktok: '', redSpotify: '', redYoutubeMusic: 'https://music.youtube.com/playlist?list=PLVvxu7INRfmo', redTwitch: '', redLinktree: '', correoContacto: 'rockerioestudio@gmail.com', mapsUrl: '',
    enlacesExtra: '',             // una línea por enlace: «Texto | https://…»
    // Apartado ProAudix (colega audiovisual)
    proaudixTexto: 'ProAudix es el espacio matriz de Rockerío Producciones: la infraestructura donde operamos. La tienda de insumos y los bebestibles del estudio los atiende ProAudix.',
    proaudixWeb: '', proaudixInstagram: '', proaudixFacebook: '', proaudixYoutube: '', proaudixWhatsapp: '', proaudixEnlaces: '',

    precioEnsayoHora: 15000,
    precioGrabacionHora: 30000,
    precioExtraEquipo: 3000,
    extraModo: 'hora',            // 'hora' = por cada hora, 'sesion' = una vez por sesión
    precioVideo: 20000,
    precioRaw: 10000,
    abonoPorHora: 5000,
    plan8: 112000,
    plan12: 168000,

    ensayoMinHoras: 1,
    ensayoMaxHoras: 5,
    grabacionMinHoras: 1,
    grabacionMaxHoras: 5,
    addonsMinHoras: 2,            // video y material en bruto desde estas horas

    anticipacionMinHoras: 4,
    anticipacionMaxDias: 21,      // se puede reservar desde hoy hasta 21 días después
    planMaxDias: 35,              // los planes mensuales pueden agendar sus 4 sesiones hasta 35 días adelante
    permitirExtranjeros: false,   // NO: solo celulares de Chile (+569). SI: también se aceptan números de otros países
    usarCalendario: false,        // false = la agenda vive solo en la hoja de Reservas (sin eventos en Google Calendar)
    liberarSolo: false,           // NO: el horario sin abono queda guardado hasta que lo confirmes o anules; SI: se libera solo tras minutosReserva
    minutosReserva: 20,           // minutos que el horario queda tomado esperando el abono; luego se libera solo (5 a 180)
    horasAnulacion: 24,
    retencionPorHora: 1000,
    noAsisteCobroPorHora: 5000,   // «No asiste»: se cobra por CADA hora reservada, haya abono o no

    escalaGrabacion: '2:30,3:60,4:120,5:180',   // horas:minutos de grabación incluida en el ensayo
    pagoTransferencia: true,      // SI = se muestran los datos de transferencia al terminar la reserva
    datosTransferencia: '',       // texto público con los datos para transferir (vacío = se envían por WhatsApp)
    anulacionTardiaRetiene: true, // anular con menos de horasAnulacion: se retiene todo el abono (como no asistir)
    pagoOnline: false,            // SI = se ofrece el botón de pago online (Mercado Pago) con linkPago
    linkPago: '',
    mpActivo: false,              // SI = el cliente puede pagar el abono con Mercado Pago y la reserva se confirma sola (requiere el token en las propiedades del script)
    mpComisionPct: 3.5,           // % estimado de comisión de Mercado Pago (solo se usa si Mercado Pago no informa la comisión real)
    instruccionesPago: 'Te enviaremos los datos de transferencia por WhatsApp para confirmar tu reserva.',
    correoCliente: true,

    horarios: {
      0: [[11, 22]],
      1: [[9, 14], [17, 23]],
      2: [[9, 14], [17, 23]],
      3: [[9, 14], [17, 23]],
      4: [[9, 14], [17, 22]],
      5: [[9, 14], [17, 23]],
      6: [[10, 22]]
    },
    diasInhabiles: []
  };

  /* ---------- utilidades ---------- */

  function aNumero(v, def) {
    if (typeof v === 'number' && isFinite(v)) return v;
    if (v === null || v === undefined || v === '') return def;
    var s = String(v).replace(/[^\d-]/g, '');
    if (s === '' || s === '-') return def;
    var n = parseInt(s, 10);
    return isFinite(n) ? n : def;
  }

  function aBool(v, def) {
    if (typeof v === 'boolean') return v;
    if (v === null || v === undefined || v === '') return def;
    var s = String(v).trim().toLowerCase();
    if (s === 'si' || s === 'sí' || s === 'true' || s === '1' || s === 'x') return true;
    if (s === 'no' || s === 'false' || s === '0') return false;
    return def;
  }

  /** Huella del texto (sin saltos de línea de Windows ni espacios en los bordes): sirve para saber si el reglamento guardado sigue siendo uno de los recomendados anteriores. */
  function huellaTexto(t) { t = String(t || '').replace(/\r\n/g, '\n').trim(); var x = 5381; for (var i = 0; i < t.length; i++) x = ((x * 33) ^ t.charCodeAt(i)) >>> 0; return x; }
  var REGLAMENTOS_ANTERIORES = [745734682, 1453215722, 1464098489, 2257818662, 2862672297, 3063514776, 3332839653, 4168231517];
  function aTexto(v, def) {
    if (v === null || v === undefined) return def;
    return String(v).trim();
  }

  function clp(n) {
    var s = String(Math.round(Number(n) || 0));
    return '$' + s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function horaTxt(h) { return dos(h) + ':00'; }

  function fechaValida(iso) {
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
    var p = iso.split('-');
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    return d.getUTCFullYear() === +p[0] && d.getUTCMonth() === +p[1] - 1 && d.getUTCDate() === +p[2];
  }

  function diaSemana(iso) {
    var p = iso.split('-');
    return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay();
  }

  function naivo(iso, hora) {
    var p = iso.split('-');
    return Date.UTC(+p[0], +p[1] - 1, +p[2], hora || 0, 0, 0);
  }

  function diasEntre(desde, hasta) {
    return Math.round((naivo(hasta, 0) - naivo(desde, 0)) / 86400000);
  }

  function sumarDias(iso, n) {
    var d = new Date(naivo(iso, 0) + n * 86400000);
    return d.getUTCFullYear() + '-' + dos(d.getUTCMonth() + 1) + '-' + dos(d.getUTCDate());
  }

  function fechaLarga(iso) {
    var p = iso.split('-');
    var meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    return DIAS[diaSemana(iso)] + ' ' + p[2] + '/' + p[1] + '/' + p[0]; /* día/mes/año */
  }

  /** "09:00-14:00", "9 a 14" -> [9, 14]. Los minutos se ignoran: la agenda trabaja por hora. */
  function parseBloque(texto) {
    var m = /^\s*(\d{1,2})(?::\d{2})?\s*(?:-|–|a|hasta)\s*(\d{1,2})(?::\d{2})?\s*$/i.exec(String(texto || ''));
    if (!m) return null;
    var a = +m[1], b = +m[2];
    if (a < 0 || b > 24 || a >= b) return null;
    return [a, b];
  }

  function parseEscala(texto) {
    var out = {};
    String(texto || '').split(',').forEach(function (par) {
      var m = /^\s*(\d+)\s*:\s*(\d+)\s*$/.exec(par);
      if (m) out[+m[1]] = +m[2];
    });
    return out;
  }

  /** Convierte los valores crudos de la hoja en una configuración tipada y completa. */
  function normalizarConfig(raw) {
    raw = raw || {};
    var d = CONFIG_POR_DEFECTO;
    var c = {};
    c.nombreNegocio = aTexto(raw.nombreNegocio, d.nombreNegocio) || d.nombreNegocio;
    c.whatsapp = String(aTexto(raw.whatsapp, d.whatsapp)).replace(/\D/g, '') || d.whatsapp;
    c.direccion = aTexto(raw.direccion, d.direccion);
    c.correoAdmin = aTexto(raw.correoAdmin, d.correoAdmin);
    c.reservasActivas = aBool(raw.reservasActivas, d.reservasActivas);
    c.avisoBanner = aTexto(raw.avisoBanner, d.avisoBanner);
    c.tarifaConveniente = aBool(raw.tarifaConveniente, d.tarifaConveniente);
    ['msgRecordatorio', 'msgConfirmacion', 'msgCobroAbono', 'msgGracias', 'msgResena', 'msgDescarga', 'msgHonor', 'msgPlan'].forEach(function (k) { c[k] = aTexto(raw[k], d[k]) || d[k]; });
    c.waAutoActivo = aBool(raw.waAutoActivo, d.waAutoActivo);
    ['waPhoneId', 'waPlantillaRecordatorio', 'waIdioma', 'waVersion'].forEach(function (k) { c[k] = aTexto(raw[k], d[k]); });
    c.reglamento = aTexto(raw.reglamento, d.reglamento) || d.reglamento;
    if (REGLAMENTOS_ANTERIORES.indexOf(huellaTexto(c.reglamento)) >= 0) c.reglamento = d.reglamento; // si aún tiene un texto recomendado anterior (sin ediciones tuyas), pasa al nuevo
    c.contabilidadFormal = aBool(raw.contabilidadFormal, d.contabilidadFormal);
    c.regimen = String(aTexto(raw.regimen, d.regimen)).toUpperCase().replace(/[^A-Z0-9]/g, '') === '14D8' ? '14D8' : '14D3';
    c.sitioUrl = aTexto(raw.sitioUrl, d.sitioUrl).replace(/\/+$/, '');
    c.tema = canonTema(aTexto(raw.tema, d.tema) || d.tema);
    c.presentacionTitulo = aTexto(raw.presentacionTitulo, d.presentacionTitulo) || d.presentacionTitulo;
    c.presentacion = aTexto(raw.presentacion, d.presentacion);
    ['sitioWeb', 'redInstagram', 'redFacebook', 'redYoutube', 'redTiktok', 'redSpotify', 'redYoutubeMusic', 'redTwitch', 'redLinktree', 'correoContacto', 'mapsUrl', 'enlacesExtra', 'proaudixWeb', 'proaudixInstagram', 'proaudixFacebook', 'proaudixYoutube', 'proaudixEnlaces'].forEach(function (k) { c[k] = aTexto(raw[k], d[k]); });
    c.heroTitulo = aTexto(raw.heroTitulo, d.heroTitulo) || d.heroTitulo; c.heroTexto = aTexto(raw.heroTexto, d.heroTexto) || d.heroTexto;
    ['verProduccion', 'verFicha', 'verPlanes', 'verGaleria', 'verEvaluaciones', 'verProaudix', 'verContacto', 'verTienda', 'verHonor', 'verCotizar', 'verReglamento', 'verVivo', 'verColaboradores'].forEach(function (k) { c[k] = aBool(raw[k], d[k]); });
    c.visitasActivo = aBool(raw.visitasActivo, d.visitasActivo);
    c.liberarSolo = aBool(raw.liberarSolo, d.liberarSolo);
    c.usarCalendario = aBool(raw.usarCalendario, d.usarCalendario);
    c.permitirExtranjeros = aBool(raw.permitirExtranjeros, d.permitirExtranjeros);
    ['colorEnsayo', 'colorEstudio', 'colorPlan8', 'colorPlan12', 'colorVivo', 'colorBloqueo'].forEach(function (k) { var t = String(raw[k] === undefined || raw[k] === null ? '' : raw[k]).trim().toLowerCase(); c[k] = /^#[0-9a-f]{6}$/.test(t) ? t : d[k]; });
    c.vivoDias = VIVO_DIAS[aTexto(raw.vivoDias, d.vivoDias)] ? aTexto(raw.vivoDias, d.vivoDias) : d.vivoDias;
    c.vivoPrecio = Math.max(0, Math.round(aNumero(raw.vivoPrecio, d.vivoPrecio)));
    c.vivoDesde = Math.max(0, Math.min(22, Math.round(aNumero(raw.vivoDesde, d.vivoDesde))));
    c.vivoHasta = Math.max(c.vivoDesde + 1, Math.min(24, Math.round(aNumero(raw.vivoHasta, d.vivoHasta))));
    c.proaudixTexto = aTexto(raw.proaudixTexto, d.proaudixTexto) || d.proaudixTexto;
    c.proaudixWhatsapp = String(aTexto(raw.proaudixWhatsapp, d.proaudixWhatsapp)).replace(/\D/g, '');
    ['precioEnsayoHora', 'precioGrabacionHora', 'precioExtraEquipo', 'precioVideo', 'precioRaw', 'abonoPorHora',
      'plan8', 'plan12', 'ensayoMinHoras', 'ensayoMaxHoras', 'grabacionMinHoras', 'grabacionMaxHoras', 'addonsMinHoras',
      'repartoArriendoEstudioJC', 'anticipacionMinHoras', 'anticipacionMaxDias', 'planMaxDias', 'minutosReserva', 'horasAnulacion', 'reagendoMeses', 'reagendoCambios', 'retencionPorHora', 'noAsisteCobroPorHora', 'precioEnsayoConveniente', 'precioGrabacionConveniente', 'convenienteDesde', 'convenienteHasta', 'reagendoSemanas', 'reagendoCambios', 'repartoSalaJC', 'repartoSalaJaime', 'repartoEstudioJC', 'repartoEstudioEstudio', 'aporteLuzProAudix', 'cajaChicaMensual'
    ].forEach(function (k) { c[k] = aNumero(raw[k], d[k]); });
    c.minutosReserva = Math.max(5, Math.min(180, Math.round(c.minutosReserva) || d.minutosReserva));
    c.extraModo = String(aTexto(raw.extraModo, d.extraModo)).toLowerCase() === 'sesion' ? 'sesion' : 'hora';
    c.escalaGrabacion = aTexto(raw.escalaGrabacion, d.escalaGrabacion);
    c.escala = parseEscala(c.escalaGrabacion);
    c.pagoTransferencia = aBool(raw.pagoTransferencia, d.pagoTransferencia);
    c.datosTransferencia = aTexto(raw.datosTransferencia, d.datosTransferencia);
    c.anulacionTardiaRetiene = aBool(raw.anulacionTardiaRetiene, d.anulacionTardiaRetiene);
    c.pagoOnline = aBool(raw.pagoOnline, d.pagoOnline);
    c.mpActivo = aBool(raw.mpActivo, d.mpActivo);
    c.mpComisionPct = Math.max(0, Math.min(15, aNumero(raw.mpComisionPct, d.mpComisionPct)));
    c.linkPago = aTexto(raw.linkPago, d.linkPago);
    c.instruccionesPago = aTexto(raw.instruccionesPago, d.instruccionesPago);
    c.correoCliente = aBool(raw.correoCliente, d.correoCliente);

    c.horarios = {};
    for (var i = 0; i < 7; i++) {
      var fuente = raw.horarios && raw.horarios[i] !== undefined ? raw.horarios[i] : d.horarios[i];
      var bloques = [];
      (fuente || []).forEach(function (b) {
        var par = Array.isArray(b) ? b : parseBloque(b);
        if (par && par[0] < par[1]) bloques.push([+par[0], +par[1]]);
      });
      c.horarios[i] = bloques;
    }
    c.diasInhabiles = (raw.diasInhabiles || d.diasInhabiles || []).filter(fechaValida);
    return c;
  }

  /* ---------- precios ---------- */

  function limitesHoras(cfg, servicio) {
    if (servicio === 'vivo') { var bv = Math.max(1, cfg.vivoHasta - cfg.vivoDesde); return { min: bv, max: bv }; }
    return servicio === 'grabacion'
      ? { min: cfg.grabacionMinHoras, max: cfg.grabacionMaxHoras }
      : { min: cfg.ensayoMinHoras, max: cfg.ensayoMaxHoras };
  }

  function addonsPermitidos(cfg, servicio, horas) {
    return servicio === 'ensayo' && horas >= cfg.addonsMinHoras;
  }
  /** El video GoPro se ofrece en ensayo y en grabación; el material en bruto solo en ensayo. */
  function videoPermitido(cfg, servicio, horas) {
    return (servicio === 'ensayo' || servicio === 'grabacion') && horas >= cfg.addonsMinHoras;
  }

  /** Total = precio x horas + extras + video + material en bruto. Abono = abonoPorHora x horas. */
  /**
   * Cuántas de las horas pedidas caen en la franja de tarifa conveniente (lunes a viernes, convenienteDesde a convenienteHasta)
   * y a qué precio por hora. Si la tarifa está apagada, no tiene precio o no es menor que la normal: 0 horas.
   */
  function tarifaConveniente(cfg, servicio, fecha, inicio, horas) {
    var normal = servicio === 'grabacion' ? cfg.precioGrabacionHora : cfg.precioEnsayoHora;
    var precio = servicio === 'grabacion' ? cfg.precioGrabacionConveniente : cfg.precioEnsayoConveniente;
    var res = { horas: 0, precio: precio, normal: normal };
    if (!cfg.tarifaConveniente || !(precio > 0) || !(precio < normal) || !fecha || inicio === undefined || inicio === null) return res;
    var dia = diaSemana(fecha);
    if (dia < 1 || dia > 5) return res;
    for (var h = +inicio; h < +inicio + (+horas || 0); h++) if (h >= cfg.convenienteDesde && h < cfg.convenienteHasta) res.horas++;
    return res;
  }

  /** Temas visuales (todos oscuros sobre negro): amarillo (Rockerío), rojo, azul, verde, naranjo y púrpura. Los nombres antiguos se convierten solos. */
  var TEMAS = ['rockerio', 'rojo', 'azul', 'verde', 'naranjo', 'purpura'];
  var TEMA_ANTIGUO = { medianoche: 'azul', vino: 'rojo', bosque: 'verde', abismo: 'verde', cobre: 'naranjo', ciruela: 'purpura', grafito: 'rockerio', azufre: 'rockerio', carbon: 'rockerio' };
  function canonTema(t) { t = String(t || '').toLowerCase(); return TEMAS.indexOf(t) >= 0 ? t : (TEMA_ANTIGUO[t] || 'rockerio'); }

  /** ¿La fecha cae en uno de los días de Rockerío en vivo configurados? */
  function vivoDiaValido(cfg, fecha) {
    var f = String(fecha || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) return false;
    var dow = new Date(f + 'T12:00:00Z').getUTCDay();
    return (VIVO_DIAS[cfg.vivoDias] || VIVO_DIAS['Viernes y sábado']).indexOf(dow) >= 0;
  }

  function calcularPrecio(cfg, p) {
    var horas = +p.horas || 0;
    if (p.servicio === 'vivo') { var tv = cfg.vivoPrecio, av = Math.min(tv, cfg.abonoPorHora * horas); return { base: tv, extras: 0, video: 0, raw: 0, total: tv, abono: av, saldo: tv - av, horasConveniente: 0, ahorro: 0 }; }
    var porHora = p.servicio === 'grabacion' ? cfg.precioGrabacionHora : cfg.precioEnsayoHora;
    var tc = tarifaConveniente(cfg, p.servicio, p.fecha, p.inicio, horas);
    var base = porHora * (horas - tc.horas) + tc.precio * tc.horas;
    var extras = 0, video = 0, raw = 0;
    if (p.servicio === 'ensayo' || p.servicio === 'grabacion') {
      var n = Math.max(0, Math.min(6, +p.extras || 0));
      extras = n * cfg.precioExtraEquipo * (cfg.extraModo === 'hora' ? horas : 1);
      // solo desde el admin: cada equipo con sus propias horas (la sesión puede durar más que el arriendo)
      if (cfg.extraModo === 'hora' && Array.isArray(p.equiposHoras) && p.equiposHoras.length) {
        var sh = 0; p.equiposHoras.slice(0, 6).forEach(function (h) { sh += Math.max(1, Math.min(horas, Math.round(+h) || horas)); });
        extras = sh * cfg.precioExtraEquipo;
      }
    }
    if (videoPermitido(cfg, p.servicio, horas)) video = p.video ? cfg.precioVideo : 0;
    if (addonsPermitidos(cfg, p.servicio, horas)) raw = p.raw ? cfg.precioRaw : 0;
    var total = base + extras + video + raw;
    var abono = Math.min(total, cfg.abonoPorHora * horas);
    return { base: base, extras: extras, video: video, raw: raw, total: total, abono: abono, saldo: total - abono, horasConveniente: tc.horas, ahorro: (porHora - tc.precio) * tc.horas };
  }

  /** Minutos de grabación que se regalan según las horas de ensayo (0 si no aplica). */
  function grabacionIncluidaMin(cfg, servicio, horas) {
    if (servicio !== 'ensayo') return 0;
    var mejor = 0, mejorH = 0;
    Object.keys(cfg.escala || {}).forEach(function (k) {
      var h = +k;
      if (h <= horas && h >= mejorH) { mejorH = h; mejor = cfg.escala[k]; }
    });
    var claves = Object.keys(cfg.escala || {}).map(Number), maxH = claves.length ? Math.max.apply(null, claves) : 0;
    if (maxH && horas > maxH) mejor += 60 * (horas - maxH); // más allá de la escala: +1 hora de grabación por cada hora extra
    return mejor;
  }

  /** Reemplaza {clave} por su valor en una plantilla de mensaje; las claves desconocidas se dejan tal cual. */
  function llenarPlantilla(texto, valores) {
    return String(texto || '').replace(/\{(\w+)\}/g, function (m, k) { return valores && valores[k] !== undefined && valores[k] !== null ? String(valores[k]) : m; });
  }

  function minutosTxt(min) {
    if (min < 60) return min + ' min';
    var h = Math.floor(min / 60), r = min % 60;
    return h + (h === 1 ? ' hora' : ' horas') + (r ? ' ' + r + ' min' : '');
  }

  /* ---------- agenda ---------- */

  function horasAbiertas(cfg, iso) {
    if (cfg.diasInhabiles.indexOf(iso) >= 0) return [];
    var out = [];
    (cfg.horarios[diaSemana(iso)] || []).forEach(function (b) {
      for (var h = b[0]; h < b[1]; h++) if (out.indexOf(h) < 0) out.push(h);
    });
    return out.sort(function (a, b) { return a - b; });
  }

  /**
   * ahora = { fecha: 'AAAA-MM-DD', hora: 14.5 }  (hora de Chile)
   * ocupadas = horas del día ya tomadas por reservas, bloqueos o eventos.
   */
  function horasLibres(cfg, iso, ocupadas, ahora) {
    var abiertas = horasAbiertas(cfg, iso);
    var dias = diasEntre(ahora.fecha, iso);
    if (dias < 0 || dias > cfg.anticipacionMaxDias) return { abiertas: abiertas, libres: [] };
    var minimo = naivo(ahora.fecha, 0) + ahora.hora * 3600000 + cfg.anticipacionMinHoras * 3600000;
    var libres = abiertas.filter(function (h) {
      return ocupadas.indexOf(h) < 0 && naivo(iso, h) >= minimo;
    });
    return { abiertas: abiertas, libres: libres };
  }

  /**
   * Rockerío en vivo: un solo bloque fijo (vivoDesde a vivoHasta) en los días configurados.
   * Devuelve lo mismo que horasLibres: el bloque entero queda libre solo si ninguna de sus horas está ocupada.
   */
  function horasLibresVivo(cfg, iso, ocupadas, ahora) {
    if (!cfg.verVivo || !vivoDiaValido(cfg, iso) || cfg.diasInhabiles.indexOf(iso) >= 0) return { abiertas: [], libres: [] };
    var cv = {}; Object.keys(cfg).forEach(function (k) { cv[k] = cfg[k]; });
    cv.horarios = {}; cv.horarios[diaSemana(iso)] = [[cfg.vivoDesde, cfg.vivoHasta]];
    var r = horasLibres(cv, iso, ocupadas, ahora);
    return { abiertas: r.abiertas, libres: inicios(r.libres, cfg.vivoHasta - cfg.vivoDesde).length ? r.libres : [] };
  }

  /** Horas de inicio posibles para un bloque continuo de `horas` horas. */
  function inicios(libres, horas) {
    var set = {};
    libres.forEach(function (h) { set[h] = true; });
    return libres.filter(function (s) {
      for (var k = 0; k < horas; k++) if (!set[s + k]) return false;
      return true;
    });
  }

  /* ---------- validación de datos ---------- */

  function limpiar(v, max) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, max);
  }

  /* Celulares de Chile: sin importar cómo se escriba (+569 1234 5678, 9 1234 5678, +569 9 1234 5678, 1234 5678…) queda 569 + 8 dígitos. */
  var EXTRANJEROS = false;
  function permitirExtranjeros(b) { EXTRANJEROS = b === true; }
  function normalizarTelefono(v) {
    var s = String(v || '').replace(/\D/g, '').replace(/^00/, '');
    if (s.length >= 8 && /^(?:569|56|9|0)*$/.test(s.slice(0, -8))) return '569' + s.slice(-8);
    return s;
  }
  function telefonoValido(s) {
    s = String(s || '');
    if (/^569\d{8}$/.test(s)) return true;
    return EXTRANJEROS && /^\d{8,15}$/.test(s) && s.indexOf('56') !== 0;
  }

  /* Nombre de persona: «carlos HIGUERA  de la fuente» → «Carlos Higuera de la Fuente». */
  function nombrePropio(v) {
    var peq = { de: 1, del: 1, la: 1, las: 1, los: 1, y: 1, e: 1, van: 1, von: 1, da: 1, di: 1 };
    return String(v || '').replace(/\s+/g, ' ').trim().toLowerCase().split(' ').map(function (p, i) {
      if (i > 0 && peq[p]) return p;
      return p.replace(/(^|[-'’])(\p{L})/gu, function (m, a, b) { return a + b.toUpperCase(); });
    }).join(' ');
  }
  function correoValido(s) { return /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(s) && s.length <= 254; }

  /* ---------- planes mensuales ---------- */

  /** Un plan son 4 sesiones de ensayo: plan8 = 4 x 2 h, plan12 = 4 x 3 h. Se paga 100% por adelantado. */
  function planInfo(cfg, tipo) {
    var h = tipo === 'plan12' ? 3 : (tipo === 'plan8' ? 2 : 0);
    if (!h) return null;
    var precio = tipo === 'plan12' ? cfg.plan12 : cfg.plan8;
    return { tipo: tipo, nombre: 'Plan mensual de ' + (h * 4) + ' horas', sesiones: 4, horasPorSesion: h, precio: precio, porSesion: Math.round(precio / 4) };
  }

  /** Último día que puede agendarse un plan: fin del mes siguiente al actual (el plan se usa en el mes en curso o el próximo). */
  function finPlan(hoyIso) {
    var y = +hoyIso.slice(0, 4), m = +hoyIso.slice(5, 7) + 1; // mes siguiente
    if (m > 12) { m = 1; y++; }
    var ult = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return y + '-' + dos(m) + '-' + dos(ult);
  }
  function diasPlan(hoyIso) { return diasEntre(hoyIso, finPlan(hoyIso)); }

  /** Valida un plan completo: sus 4 sesiones (días distintos, libres y dentro del plazo de planes) y los datos. */
  function validarPlan(cfg, ahora, sol, ocupadasPorFecha) {
    var plan = planInfo(cfg, sol && sol.tipo);
    if (!plan) return { ok: false, codigo: 'DATOS', error: 'Elige un plan.' };
    var ses = Array.isArray(sol.sesiones) ? sol.sesiones : [];
    if (ses.length !== plan.sesiones) return { ok: false, codigo: 'DATOS', error: 'Elige las ' + plan.sesiones + ' sesiones de tu plan.' };
    var cfgP = {};
    for (var k in cfg) cfgP[k] = cfg[k];
    cfgP.anticipacionMaxDias = diasPlan(ahora.fecha);
    var vistos = {}, out = [], datos = null;
    for (var i = 0; i < ses.length; i++) {
      var f = limpiar(ses[i] && ses[i].fecha, 10);
      var oc = ((ocupadasPorFecha || {})[f] || []).concat(vistos[f] || []);
      var r = validarSolicitud(cfgP, ahora, {
        servicio: 'ensayo', fecha: f, inicio: ses[i].inicio, horas: plan.horasPorSesion, extras: 0, video: false, raw: false,
        banda: sol.banda, nombre: sol.nombre, telefono: sol.telefono, correo: sol.correo, comentario: sol.comentario, tyc: sol.tyc
      }, oc);
      if (!r.ok) return { ok: false, codigo: r.codigo, error: 'Sesión ' + (i + 1) + ': ' + r.error };
      vistos[f] = (vistos[f] || []).concat(Array.apply(null, Array(plan.horasPorSesion)).map(function (_, k) { return Number(r.datos.inicio) + k; }));
      out.push({ fecha: f, inicio: r.datos.inicio, fin: r.fin });
      datos = r.datos;
    }
    out.sort(function (a, b) { return a.fecha + a.inicio < b.fecha + b.inicio ? -1 : 1; });
    return { ok: true, plan: plan, datos: datos, sesiones: out };
  }

  /** Devuelve { ok, error, datos } con los datos ya limpios. */
  function validarDatos(sol) {
    var d = {
      servicio: sol.servicio === 'grabacion' ? 'grabacion' : (sol.servicio === 'ensayo' ? 'ensayo' : (sol.servicio === 'vivo' ? 'vivo' : '')),
      fecha: limpiar(sol.fecha, 10),
      inicio: Number(sol.inicio),
      horas: Number(sol.horas),
      extras: Math.max(0, Math.min(6, parseInt(sol.extras, 10) || 0)),
      video: sol.video === true || sol.video === 'true',
      raw: sol.raw === true || sol.raw === 'true',
      banda: limpiar(sol.banda, 60),
      nombre: nombrePropio(limpiar(sol.nombre, 60)),
      telefono: normalizarTelefono(sol.telefono),
      correo: limpiar(sol.correo, 120).toLowerCase(),
      zurdo: sol.zurdo === true || sol.zurdo === 'true',
      voces: Math.max(0, Math.min(8, parseInt(sol.voces, 10) || 0)),
      comentario: limpiar(sol.comentario, 500),
      tyc: sol.tyc === true || sol.tyc === 'true'
    };
    var e = null;
    if (!d.servicio) e = 'Elige el servicio.';
    else if (!fechaValida(d.fecha)) e = 'La fecha no es válida.';
    else if (!(d.horas >= 1 && d.horas === Math.floor(d.horas))) e = 'La duración no es válida.';
    else if (!(d.inicio >= 0 && d.inicio < 24 && d.inicio === Math.floor(d.inicio))) e = 'La hora de inicio no es válida.';
    else if (d.banda.length < 2) e = 'Escribe el nombre de la banda o proyecto.';
    else if (d.nombre.length < 2) e = 'Escribe tu nombre.';
    else if (!telefonoValido(d.telefono)) e = 'Revisa tu teléfono. Ejemplo: +56 9 1234 5678.';
    else if (!correoValido(d.correo)) e = 'Revisa tu correo electrónico.';
    else if (!d.tyc) e = 'Debes aceptar las condiciones de servicio.';
    return e ? { ok: false, error: e } : { ok: true, datos: d };
  }

  /**
   * Valida una solicitud completa contra la agenda. Es lo que ejecuta el servidor.
   * Devuelve { ok:false, error, codigo } o { ok:true, datos, calculo, fin, grabacionMin }.
   */
  function validarSolicitud(cfg, ahora, sol, ocupadas) {
    if (!cfg.reservasActivas) {
      return { ok: false, codigo: 'PAUSADO', error: 'Las reservas en línea están pausadas. Escríbenos por WhatsApp.' };
    }
    var v = validarDatos(sol);
    if (!v.ok) return { ok: false, codigo: 'DATOS', error: v.error };
    var d = v.datos;
    if (d.servicio === 'vivo') { // bloque fijo: la hora y la duración las pone el servidor, no el navegador
      if (!cfg.verVivo) return { ok: false, codigo: 'DATOS', error: 'Rockerío en vivo no está disponible por ahora.' };
      d.inicio = cfg.vivoDesde; d.horas = cfg.vivoHasta - cfg.vivoDesde; d.extras = 0; d.video = false; d.raw = false;
      var rv = horasLibresVivo(cfg, d.fecha, ocupadas || [], ahora);
      if (!rv.abiertas.length) return { ok: false, codigo: 'CERRADO', error: 'Rockerío en vivo solo se agenda en: ' + cfg.vivoDias.toLowerCase() + '.' };
      if (inicios(rv.libres, d.horas).indexOf(d.inicio) < 0) return { ok: false, codigo: 'OCUPADO', error: 'Ese horario ya no está disponible. Elige otro.' };
      return { ok: true, datos: d, calculo: calcularPrecio(cfg, d), fin: d.inicio + d.horas, grabacionMin: 0 };
    }
    var lim = limitesHoras(cfg, d.servicio);
    if (d.horas < lim.min || d.horas > lim.max) {
      return { ok: false, codigo: 'DURACION', error: 'Este servicio se reserva entre ' + lim.min + ' y ' + lim.max + ' horas.' };
    }
    var r = horasLibres(cfg, d.fecha, ocupadas || [], ahora);
    if (r.abiertas.length === 0) {
      return { ok: false, codigo: 'CERRADO', error: 'Ese día no hay atención en línea.' };
    }
    if (inicios(r.libres, d.horas).indexOf(d.inicio) < 0) {
      return { ok: false, codigo: 'OCUPADO', error: 'Ese horario ya no está disponible. Elige otro.' };
    }
    if (d.servicio !== 'ensayo' && d.servicio !== 'grabacion') d.extras = 0;
    var calculo = calcularPrecio(cfg, d);
    if (!videoPermitido(cfg, d.servicio, d.horas)) d.video = false;
    if (!addonsPermitidos(cfg, d.servicio, d.horas)) d.raw = false;
    return {
      ok: true,
      datos: d,
      calculo: calculo,
      fin: d.inicio + d.horas,
      grabacionMin: grabacionIncluidaMin(cfg, d.servicio, d.horas)
    };
  }

  /* ---------- mensajes ---------- */

  function resumenTexto(cfg, r, codigo) {
    var d = r.datos, c = r.calculo;
    var l = [];
    l.push('Hola, quiero confirmar mi reserva' + (codigo ? ' #' + codigo : '') + '.');
    l.push('Servicio: ' + SERVICIOS[d.servicio]);
    l.push('Fecha: ' + fechaLarga(d.fecha) + ', de ' + horaTxt(d.inicio) + ' a ' + horaTxt(r.fin));
    l.push('Banda: ' + d.banda + ' (' + d.nombre + ')');
    if (d.extras) l.push('Equipo extra: ' + d.extras);
    if (d.video) l.push('Video GoPro: sí');
    if (d.raw) l.push('Material en bruto: sí');
    if (c.horasConveniente) l.push('Tarifa conveniente de lunes a viernes aplicada en ' + c.horasConveniente + (c.horasConveniente === 1 ? ' hora' : ' horas'));
    if (r.grabacionMin) l.push('Incluye ' + minutosTxt(r.grabacionMin) + ' de grabación, dentro del tiempo reservado (no se suma)');
    l.push('Total: ' + clp(c.total) + ' | Abono: ' + clp(c.abono) + ' | Saldo en sala: ' + clp(c.saldo));
    return l.join('\n');
  }

  /** Hora actual de Chile como { fecha, hora }. Solo para el navegador y las pruebas. */
  function ahoraChile(fecha) {
    var partes = new Intl.DateTimeFormat('en-CA', {
      timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(fecha || new Date());
    var o = {};
    partes.forEach(function (p) { o[p.type] = p.value; });
    return { fecha: o.year + '-' + o.month + '-' + o.day, hora: (+o.hour) + (+o.minute) / 60 };
  }

  /* Lee el texto de «Datos de transferencia» (aunque venga en una sola línea) y lo separa en campos. Si no lo reconoce, devuelve null. */
  function datosTransf(t) {
    var c = String(t || '').replace(/\s+/g, ' ').trim();
    var m = /=+\s*(.*?)\s*RUT:?\s*([0-9.]+\s*-?\s*[0-9kK])\b(.*)$/i.exec(c); if (!m) return null;
    var nombre = m[1].trim(), rut = m[2].replace(/[^0-9kK]/g, '').toUpperCase(), resto = m[3];
    var cu = /n[uú]mero de cuenta:?\s*([0-9]+)/i.exec(resto), em = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(resto), tp = /cuenta\s+(vista|corriente|ahorro|rut|chequera electr[oó]nica)/i.exec(resto);
    if (!nombre || rut.length < 7 || !cu) return null;
    var banco = resto.slice(0, tp ? tp.index : cu.index).replace(/^[\s:,-]+|[\s:,-]+$/g, '');
    var cuerpo = rut.slice(0, -1), dv = rut.slice(-1);
    return {
      filas: [['Titular', nombre, nombre], ['RUT', cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '-' + dv, cuerpo + '-' + dv], banco ? ['Banco', banco, banco] : null,
        tp ? ['Tipo de cuenta', 'Cuenta ' + tp[1].charAt(0).toUpperCase() + tp[1].slice(1).toLowerCase(), 'Cuenta ' + tp[1].charAt(0).toUpperCase() + tp[1].slice(1).toLowerCase()] : null,
        ['N.º de cuenta', cu[1], cu[1]], em ? ['Correo', em[0], em[0]] : null].filter(Boolean)
    };
  }

  var CLAUSULA_DATOS = "## 🔒 Datos personales\n- Usamos tus datos solo para gestionar tu reserva y no los vendemos ni cedemos a terceros.\n- El detalle completo (qué guardamos, por cuánto tiempo y tus derechos) está en la sección Privacidad de este sitio.";
  return {
    CLAUSULA_DATOS: CLAUSULA_DATOS, TZ: TZ, SERVICIOS: SERVICIOS, VIVO_DIAS: VIVO_DIAS, vivoDiaValido: vivoDiaValido, TEMAS: TEMAS, canonTema: canonTema, horasLibresVivo: horasLibresVivo, DIAS: DIAS, CONFIG_POR_DEFECTO: CONFIG_POR_DEFECTO, datosTransf: datosTransf,
    aNumero: aNumero, aBool: aBool, clp: clp, horaTxt: horaTxt, fechaValida: fechaValida, diaSemana: diaSemana,
    diasEntre: diasEntre, sumarDias: sumarDias, fechaLarga: fechaLarga, parseBloque: parseBloque, parseEscala: parseEscala,
    normalizarConfig: normalizarConfig, limitesHoras: limitesHoras, addonsPermitidos: addonsPermitidos, videoPermitido: videoPermitido,
    calcularPrecio: calcularPrecio, grabacionIncluidaMin: grabacionIncluidaMin, llenarPlantilla: llenarPlantilla, tarifaConveniente: tarifaConveniente, minutosTxt: minutosTxt,
    horasAbiertas: horasAbiertas, horasLibres: horasLibres, inicios: inicios, planInfo: planInfo, validarPlan: validarPlan, finPlan: finPlan, diasPlan: diasPlan,
    normalizarTelefono: normalizarTelefono, permitirExtranjeros: permitirExtranjeros, nombrePropio: nombrePropio, correoValido: correoValido, telefonoValido: telefonoValido,
    validarDatos: validarDatos, validarSolicitud: validarSolicitud, resumenTexto: resumenTexto, ahoraChile: ahoraChile
  };
})();

if (typeof module !== 'undefined' && module.exports) { module.exports = Reglas; }
