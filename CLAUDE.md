# Instrucciones para Claude

Sitio de Rockerío Producciones (sala de ensayo y estudio de grabación, Quinta Normal, Santiago): rockerioproducciones.cl. Lo trabajan **varias conversaciones** a la vez. Este archivo es el punto de encuentro: léelo antes de cada cambio y anota en «Trabajo en curso» lo que estés haciendo.

Este archivo ya no se publica en el sitio, pero el repositorio es público: no escribir aquí claves, tokens, datos de clientes, montos internos ni repartos entre socios.

## Cómo está armado
- **Sitio público:** este repositorio (`index.html`, `css/`, `js/`, `assets/`, `data/`). Desde el 31/12/2026 se publica en el Worker de Cloudflare `rockerio-sitio`: cada cambio en `main` se publica solo en unos minutos. Al publicar, `scripts/armar-cloudflare.mjs` arma `dist/` (solo lo público, estilos de la portada juntos en `css/todo.css`). Rutas del dominio: `rockerioproducciones.cl/*` y `www` van a `rockerio-sitio`; `/admin*` y `/api/admin/*` a `rockerio-reservas`. GitHub Pages queda encendido como respaldo: para volver a él, borrar las dos rutas de `rockerio-sitio` en Cloudflare.
- Las páginas `.html` sueltas se abren sin la terminación (`/socios.html` lleva a `/socios`, con sus parámetros). Los archivos internos (este, `apps-script/`, pruebas, documentos) ya no son públicos.
- Una hoja de estilo nueva para la portada se enlaza en el `<head>` de `index.html` como las demás; el armado la junta sola.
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
- **Enlaces compartidos:** las páginas y secciones de `scripts/enlaces-compartidos.json` (disponibilidad, ficha, reservar, agenda, ProAudix, socios, bases, etc.) no se renombran ni se borran: si falta una, Cloudflare no publica. Para mover una, agregar la redirección en `_redirects` (lo viejo lleva a lo nuevo) y dejarla en la lista. `www` redirige al dominio sin www (regla de Cloudflare).

## Velocidad
- Las imágenes creadas por código nacen con carga diferida (`loading="lazy"`) antes de recibir su dirección; si no, el navegador las baja igual.
- Las imágenes del encabezado y la portada van en tamaño de pantalla (WebP), no en el original.
- Medir con un celular lento simulado antes y después de cambios grandes. Meta: contenido principal antes de 2,5 s y saltos de página bajo 0,1.

## Trabajo en curso
Anotar: fecha, conversación, qué se hace y qué archivos toca. Borrar la línea al terminar.

- 31/12/2026 · conversación «Reservas/admin» (Claude): auditoría de estabilidad y aspecto del sitio público; puede tocar `css/`, `js/` y `index.html` (solo arreglos de errores y estética).

## Pruebas que fallan y no son del sitio público (31/12/2026)
- `cerrar el mes` en `tests/e2e/flujo.test.js` (portal de socios).
- `descripciones de sala y estudio` en `tests/e2e/navegador-sitio.js`.
