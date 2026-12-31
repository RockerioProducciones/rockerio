# Instrucciones para Claude

Sitio de Rockerío Producciones (sala de ensayo y estudio de grabación, Quinta Normal, Santiago): rockerioproducciones.cl. Lo trabajan **varias conversaciones** a la vez. Este archivo es el punto de encuentro: léelo antes de cada cambio y anota en «Trabajo en curso» lo que estés haciendo.

Este archivo es público (el sitio publica todos los archivos del repositorio). No escribir aquí claves, tokens, datos de clientes, montos internos ni repartos entre socios.

## Cómo está armado
- **Sitio público:** este repositorio (`index.html`, `css/`, `js/`, `assets/`, `data/`). Hoy se publica con GitHub Pages; se está pasando a un Worker de Cloudflare (ver «Trabajo en curso»).
- **Reservas, admin y portales:** Worker `rockerio-reservas` (base D1, respaldos y fotos en R2), código en `rockerio-webs/plantilla-servicios-reservas`. En el dominio atiende `/admin*` y `/api/admin/*`; el sitio consulta su API.
- **Admin:** rockerioproducciones.cl/admin, protegido con Cloudflare Access (un solo correo autorizado).
- **Portales:** `/proaudix`, `/agenda`, `/disponibilidad`, `socios.html`, `bases.html`.
- **Apps Script y Sheet antiguos:** se mantienen sin tocar como respaldo hasta cerrar diciembre y enero.

## Reglas
- No cambiar textos, precios, reglas de reserva ni funcionamiento sin que el dueño lo pida. Los cambios de diseño son solo estéticos.
- `js/reglas.js` y `apps-script/Reglas.gs` deben ser idénticos. Después de editar: `bash scripts/empaquetar.sh` y `bash scripts/verificar.sh`.
- Antes de publicar: `bash scripts/verificar.sh` y las pruebas de navegador (`tests/e2e/navegador-sitio.js` y las demás), y mirar en celular y computador. Publicar solo cuando el dueño lo pida.
- Fechas siempre día/mes/año y hora de Chile (America/Santiago), en el sitio, el admin y los portales.
- Fotos con personas: solo con consentimiento.
- Nunca escribir claves ni tokens en el código ni en el chat.
- Antes de subir: `git fetch` y revisar si otra conversación subió algo. Cambios chicos y con descripción clara.
- El crédito «Sitio desarrollado por Rockerío Webs» va en el pie.

## Velocidad
- Las imágenes creadas por código nacen con carga diferida (`loading="lazy"`) antes de recibir su dirección; si no, el navegador las baja igual.
- Las imágenes del encabezado y la portada van en tamaño de pantalla (WebP), no en el original.
- Medir con un celular lento simulado antes y después de cambios grandes. Meta: contenido principal antes de 2,5 s y saltos de página bajo 0,1.

## Trabajo en curso
Anotar: fecha, conversación, qué se hace y qué archivos toca. Borrar la línea al terminar.

- **31/12/2026 · Conversación «Rockerío Webs»:** paso del sitio público de GitHub Pages a un Worker de Cloudflare (`rockerio-sitio`), con los estilos y programas juntados al publicar. Primero en una dirección de prueba; el dominio cambia solo con aprobación del dueño. `/admin` y `/api/admin` siguen en `rockerio-reservas`. Mientras dure, las otras conversaciones trabajan en admin, portales y Worker de reservas, no en el sitio público.
- **31/12/2026 · Conversación «Rockerío Webs»:** mejora de velocidad lista en la rama `velocidad` (sin publicar): fotos ocultas con carga diferida, logo y calavera livianos, título de portada escrito desde el inicio. Se publicará junto con el paso a Cloudflare.

## Pruebas que fallan y no son del sitio público (31/12/2026)
- `cerrar el mes` en `tests/e2e/flujo.test.js` (portal de socios).
- `descripciones de sala y estudio` en `tests/e2e/navegador-sitio.js`.
