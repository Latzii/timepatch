# Fase 4: checks externos reales sin VPS

Fecha: 2026-12-07. Commit: `fase 4: checks externos reales sin VPS`.

## Por qué

Isaac señaló que no hace falta un VPS para seguir mejorando el producto,
y tiene razón: la validación en vivo contra VPS solo bloqueaba R8/R9 en
vivo (verificación del respaldo y rollback reales). Mientras tanto,
Timepatch ya puede vigilar **cualquier web pública** sin SSH, sin
servidor propio y sin credenciales: solo con peticiones HTTP públicas.

## Qué se añadió

### Colector externo — `src/collectors/external.ts`

`collectExternal(url)` devuelve un `ExternalReport` (tipos en
`src/types.ts`) con cuatro bloques, todos medidos de verdad:

| Bloque | Qué mide | Cómo |
|---|---|---|
| HTTP | status, latencia hasta los encabezados, URL final tras redirecciones | `fetch` (sigue redirecciones) |
| SSL | emisor, fecha de expiración, días restantes, validez | `tls.connect` al puerto 443 y `getPeerCertificate()` |
| WordPress | detectado (sí/no), versión, última versión pública, señales | meta generator, `wp-content/`/`wp-includes/`/`wp-json/` en el HTML, `readme.html`, `api.wordpress.org/core/version-check/1.7/` |
| Cabeceras | presentes/ausentes de 5 básicas | `strict-transport-security`, `content-security-policy`, `x-content-type-options`, `x-frame-options`, `referrer-policy` |

Detalles de diseño:

- **Solo lectura, solo público.** No envía credenciales ni modifica nada
  en el sitio. La URL se valida antes de pedirla: solo `http/https`, sin
  credenciales embebidas, sin hosts locales.
- **Nunca lanza por un sitio caído.** Un sitio sin respuesta, con error
  500 o con TLS ilegible queda registrado en el propio reporte
  (`http.ok = false`, `ssl.error`…), para que el diagnóstico lo vea.
- **Proxy.** Si hay `HTTPS_PROXY` configurado, el TLS va por un túnel
  HTTP CONNECT a través del proxy (el `fetch` de Node ya lo respeta
  solo). Respeta `NO_PROXY`. Sin proxy, conexión directa.
- **Inyectable para tests.** `fetchImpl` y `tlsProbe` se pueden
  sustituir: los tests automatizados no tocan la red.
- **Timeouts.** 10 s para la página principal y el TLS; 5 s para
  `readme.html` y `api.wordpress.org`. La latencia se mide hasta recibir
  los encabezados, no hasta descargar toda la página.
- **Versión de WP.** Se prefiere el meta generator; `readme.html` solo
  se consulta si el generator no trae versión. La última versión solo se
  consulta si se detectó WP; si esa consulta falla, no se acusa
  desactualización (mejor no saber que acusar mal).

### Reglas de diagnóstico — `src/diagnose/external.ts`

`diagnoseExternal(report)` (exportado también desde `src/diagnose/index.ts`),
mismo contrato que `diagnoseByRules`: hallazgos con evidencia concreta,
sin IA, $0. Solo diagnostica y propone: **no genera comandos ni ejecuta
nada**; el flujo de aprobación sigue siendo el del plan por SSH.

| Hallazgo | Severidad |
|---|---|
| Sitio sin respuesta | crítica |
| Error 5xx en la portada | crítica |
| Error 4xx en la portada | advertencia |
| Lento: > 3 s / > 10 s | advertencia / crítica |
| SSL vencido o < 7 días | crítica |
| SSL < 30 días | advertencia |
| Sin HTTPS (sitio por HTTP) | advertencia |
| Certificado TLS no legible | crítica |
| WordPress desactualizado (versión < última pública) | crítica |
| Cabeceras de seguridad básicas ausentes | advertencia (una, con la lista) |

### CLI — `timepatch check <url> [--json]`

```bash
node dist/src/cli.js check https://timepatch.dev
node dist/src/cli.js check https://tu-negocio.mx --json
```

Imprime el informe legible (HTTP, SSL, WordPress, cabeceras) más el
diagnóstico por reglas, y lo registra en la auditoría (`check`). Con
`--json` imprime `{ report, diagnosis }` para automatizar. El `check
--demo` / `check --ssh` de siempre sigue igual.

## Límites honestos (qué NO detecta sin SSH)

- **Disco, carga, uptime, PHP.** No hay forma de saberlos desde fuera.
- **Plugins y temas instalados.** Solo se ven los que dejan rastro en el
  HTML público (`wp-content/plugins/...`); la lista completa y sus
  versiones exigen WP-CLI por SSH.
- **Respaldos.** No se puede verificar que existan ni restaurarlos.
- **Versión de WP oculta.** Si el sitio quita el meta generator y no
  sirve `readme.html`, la versión no se ve (se detecta WP por las
  señales, pero no se puede decir si está desactualizado).
- **Latencia = tiempo a encabezados.** No mide el tiempo de carga
  completa ni el rendimiento percibido.
- **Una sola muestra.** Es un chequeo puntual, no monitoreo continuo:
  no hay historial, alertas ni uptime del mes. Eso es trabajo futuro
  (correr `check` en cron y guardar los reportes).
- **Certificado tras proxy que intercepta TLS.** En redes donde un proxy
  termina el TLS (MITM), el certificado leído es el del proxy, no el
  del origen. Ver "Verificación en vivo" abajo.

## Verificación

### Tests automatizados — 93/93 en verde (73 base + 20 nuevos)

`test/external.test.ts`: colector con HTTP y TLS mockeados (sin red),
reglas sobre reportes fabricados, y sonda TLS real contra un servidor
TLS local con certificado autofirmado en `test/fixtures/` (directo y
por túnel CONNECT con proxy falso). `npm test` pasa en verde.

### Smoke en vivo — `scripts/smoke-external.sh` (2026-12-07)

Corrido a mano contra sitios reales desde esta VM:

- **timepatch.dev** — HTTP 200 en ~470 ms; SSL válido, **80 días**
  restantes (expira 2027-02-26), emisor Let's Encrypt — coincide con el
  certificado de GitHub Pages documentado en fase 2; WordPress no
  detectado; **las 5 cabeceras de seguridad faltan** (GitHub Pages no
  las sirve: hallazgo real, no del proxy — verificado también con
  `curl -I`).
- **wordpress.org** — HTTP 200; WordPress detectado, versión **7.3**
  (meta generator), última pública 7.1.5 según api.wordpress.org;
  cabeceras presentes: HSTS y X-Frame-Options; faltan CSP,
  X-Content-Type-Options y Referrer-Policy.
- **Dominio que no existe** (`este-sitio-no-existe-xyz123.mx`) — sale
  como SIN RESPUESTA con hallazgo crítico y el comando termina en 0
  (informa, no revienta).

Caveats de esta VM, verificados:

- El primer intento de leer el TLS de timepatch.dev dio timeout una
  vez (10 s) y funcionó al reintentar: el proxy de salida a veces es
  lento. El error queda registrado limpiamente, sin tumbar el chequeo.
- **La VM sale por un proxy que intercepta TLS en algunos dominios:**
  en wordpress.org y github.com el certificado leído fue el del proxy
  (emisor "Hatch", expira 4096), no el del origen. En timepatch.dev
  el túnel pasó el TLS real (Let's Encrypt). En una red normal, sin
  proxy MITM, el certificado leído es siempre el del origen.

## Qué sigue (no en esta fase)

- `check` en cron + guardar reportes para ver tendencias y uptime.
- Alertas cuando un hallazgo crítico aparece (hoy solo se imprime).
- Conectar los hallazgos externos con `plan`/`approve`/`execute` por
  SSH cuando el sitio además tenga colector SSH (hoy el chequeo
  externo solo diagnostica).
- La validación en vivo de R8/R9 contra un VPS real sigue pendiente;
  esta fase no la sustituye, solo deja de bloquear el producto.
