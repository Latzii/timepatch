# Timepatch: seguridad 2026, SEO orgánico, analítica gratuita y caza de clientes

> Preparado el 2026-12-13 por orden de Isaac. **Nada publicado, nadie
> contactado, nada comprado.** Todo listo para ejecutar con su aprobación.
> Complementa `paquete-clientes-dic2026.md` (oferta, mensajes base, Workana,
> directorios); aquí va lo que ese paquete no cubre: blindaje, Google,
> medición y canales extra. Sin precios en ningún mensaje: la decisión de
> precio sigue pendiente y la oferta pública es la revisión gratis.

Estado verificado hoy (no de memoria):

- Landing viva en https://timepatch.dev (GitHub Pages, HTTPS, un solo
  `index.html` de 52 KB, título y meta description presentes, Open Graph
  parcial: falta `og:image`, `og:url`, canonical y schema.org).
- `robots.txt` y `sitemap.xml`: **404, no existen**.
- La propia landing confiesa el hallazgo: cabeceras de seguridad **0 de 5**
  (revisión real del 7 dic). Hay que corregir eso antes de vender seguridad.
- Correo hola@timepatch.dev funcionando (Zoho Free, SPF y DKIM validados,
  alias isaac@ y soporte@). DMARC en curso.
- Repo público github.com/Latzii/timepatch: `.gitignore` correcto (`.env`,
  llaves, `data/` fuera), sin secretos reales en el árbol (solo el
  certificado de prueba de los tests). Dependencias de producción: 2
  (`@anthropic-ai/sdk`, `ssh2`). Sin workflows de GitHub Actions.

---

## 1) Auditoría de seguridad 2026, priorizada por impacto/costo

Regla: todo gratis. Orden = impacto dividido entre esfuerzo.

### 1.1 Correo: cerrar el triángulo SPF + DKIM + DMARC (impacto alto, costo $0)

SPF y DKIM ya están validados. Falta DMARC, que es lo que le dice a Gmail y
Outlook qué hacer con quien se haga pasar por timepatch.dev, y desde 2024
Google y Yahoo lo exigen a quien envía volumen; en 2026 ya es requisito de
empresa seria aunque envíes poco.

- Registro TXT en `_dmarc.timepatch.dev`:
  `v=DMARC1; p=none; rua=mailto:soporte@timepatch.dev; adkim=s; aspf=s; pct=100`
- Semana 1-2 con `p=none` leyendo los reportes `rua` (llegan solos al buzón).
- Si todo el correo legítimo pasa SPF/DKIM: subir a `p=quarantine` y a las
  2 semanas a `p=reject`. Ese es el estado final de empresa seria.
- Extra gratis en Name.com: activar **DNSSEC** del dominio y registro
  **CAA** `0 issue "letsencrypt.org"` (solo Let's Encrypt puede emitir
  certificados para el dominio; si luego Cloudflare emite el suyo, añadir
  `0 issue "pki.goog"` y los que Cloudflare indique).

### 1.2 Landing: cabeceras de seguridad vía Cloudflare gratis (impacto alto, $0)

GitHub Pages **no permite fijar cabeceras HTTP propias**: no hay forma de
servir CSP, HSTS, X-Content-Type-Options, Referrer-Policy ni
Permissions-Policy desde Pages. Las alternativas reales:

| Ruta | Costo | Resultado |
|---|---|---|
| **Cloudflare Free delante de GitHub Pages** (recomendada) | $0 | Cabeceras completas con Transform Rules, HSTS, CDN, analítica gratis, WAF básico, protección DDoS |
| Meta tags `<meta http-equiv>` | $0 | Parcial y débil: CSP por meta funciona con límites, HSTS y X-Frame-Options **no** funcionan por meta |
| Mover a Netlify/Cloudflare Pages | $0 | Cabeceras nativas con archivo `_headers`; implica migrar el despliegue |

Ruta recomendada, sin migrar nada: crear cuenta Cloudflare Free, añadir
timepatch.dev, cambiar los nameservers en Name.com a los de Cloudflare
(los registros A/CNAME/MX/TXT se copian tal cual; el correo Zoho no se
toca), proxy naranja solo en los registros web, y en Transform Rules >
Modify Response Header fijar:

- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
  (preload solo cuando todo el dominio viva en HTTPS seguro, no antes)
- `Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`
  (la landing usa estilos en línea y Google Fonts; por eso `unsafe-inline`
  en estilos. Mejora 2026: auto-hospedar la fuente Inter y quitar Google
  Fonts: menos terceros, CSP más estricta y carga más rápida)
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`
- `X-Frame-Options: DENY` (redundante con `frame-ancestors`, se deja por
  navegadores viejos)
- SSL/TLS en modo **Full (strict)**, "Always Use HTTPS" y TLS mínimo 1.2.

Con eso la revisión real de la landing pasa de 0/5 a 5/5, y el texto de la
sección "Revisión real" se actualiza con la nueva corrida de
`timepatch check` — vender seguridad con la casa en orden es el mejor anuncio.

Ojo: cambiar nameservers es un toque de Isaac (su cuenta Name.com) y tarda
minutos en propagar; el correo sigue funcionando porque los MX se copian.

### 1.3 Repo público (impacto medio, $0, 15 minutos en GitHub)

- Activar **secret scanning + push protection** (gratis en repos públicos):
  GitHub bloquea el push si detecta una llave.
- Activar **Dependabot alerts + security updates** y **CodeQL** (code
  scanning gratis en público). Solo hay 2 dependencias: superficie mínima.
- **Branch protection** en `main`: nada entra sin PR revisado. Aunque Isaac
  sea el único, evita pushes accidentales con secretos.
- `SECURITY.md` en el repo con correo de reporte (soporte@timepatch.dev) y
  compromiso de respuesta. Y `/.well-known/security.txt` en la landing
  (RFC 9116): `Contact: mailto:soporte@timepatch.dev` + `Expires:` a 1 año.
- Revisar que ningún commit histórico contenga secretos (hoy el árbol está
  limpio; falta barrer el historial con gitleaks, gratis, una corrida).

### 1.4 Cuentas: 2FA y passkeys en todo (impacto alto, $0, lo hace Isaac)

Recomendación 2026: **passkey donde se pueda, TOTP donde no, SMS nunca**
(el SIM swapping sigue vivo). Cuentas críticas, en orden: GitHub, Name.com,
Zoho, Gmail isaac.sedano23, Cloudflare (cuando exista). Contraseñas únicas
en gestor (Bitwarden gratis). Esto es lo que un cliente serio pregunta
primero: "¿quién puede entrar a mi servidor si te roban la cuenta?".

### 1.5 Lo que un cliente serio exige ver (impacto alto en confianza, $0)

Tres páginas nuevas en la landing, enlazadas en el pie:

1. **Privacidad** (`/privacidad`): qué datos se ven (estado técnico, no
   contenido de clientes ni ventas), dónde viven los informes, cuánto se
   guardan, derechos ARCO (LFPDPPP México), contacto hola@. Sin cookies de
   rastreo si se usa la analítica de la sección 3: decirlo es ventaja.
2. **Términos** (`/terminos`): alcance del servicio, modelo propone/aprueba,
   respaldo antes de cambios, cancelación cuando quiera, límite de
   responsabilidad honesto, sin permanencia.
3. **Seguridad** (`/seguridad`): solo lectura, llave SSH revocable, sin
   contraseñas guardadas, auditoría completa, dry-run, cómo se reporta una
   vulnerabilidad. Es la versión pública de lo que ya dice la landing,
   pero en página propia enlazable en propuestas.

Y el producto mismo, cuando toque cliente real: llave SSH dedicada por
cliente con privilegio mínimo (ya documentado en
`docs/ssh-minimo-privilegio.md`), rotación al terminar, informes cifrados
en reposo. Nada de esto cuesta dinero; cuesta disciplina.

### 1.6 Pagos (cuando Isaac decida precio)

Hoy no hay pasarela y no se promete. Ruta práctica 2026 sin tocar la
landing: **Stripe Payment Links** (página de pago hospedada por Stripe,
tarjeta y OXXO en México, suscripciones sin código). La landing solo
enlaza; los datos de tarjeta nunca pasan por Timepatch (PCI queda en
Stripe). Requiere cuenta Stripe de Isaac con su RFC/CLABE: decisión y
datos suyos, no se crea nada sin él.

---

## 2) SEO orgánico: salir en Google sin pagar publicidad

### Honestidad primero

Top 1 no se garantiza y nadie serio lo promete: Google ordena por
relevancia, autoridad y competencia, y "mantenimiento WordPress" lo pelean
agencias con años y miles de enlaces. Lo **ganable** para un dominio nuevo:

- **Búsquedas de marca** ("timepatch", "timepatch.dev"): top 1 en días,
  en cuanto Google indexe. Sirve para que quien oye el nombre nos encuentre.
- **Long-tail en español con intención de compra y poca competencia**:
  "cuándo caduca el certificado SSL de mi página", "mi WordPress está
  desactualizado qué hago", "revisar si mi página web está caída",
  "mantenimiento WordPress negocio pequeño", "cuidar servidor VPS
  WordPress". Plazo realista: primeras posiciones (página 1-2) en
  **2-4 meses** con contenido útil semanal; tráfico que convierte, mes 3-6.
- **Inglés**: mercado 10x más competido; solo long-tail muy específico
  ("wordpress and vps monitoring together") y a más largo plazo. El
  español es la cuña: menos competencia, clientes que pagan en USD vía
  Workana y negocios locales.

La matemática gratuita que vence al anuncio: cada artículo útil es un
activo permanente; el anuncio deja de existir cuando dejas de pagar. Con
1 artículo/semana de problema real (SSL, disco lleno, PHP viejo, respaldo
que no existe), en 3 meses hay 12 puertas de entrada en Google.

### Cambios exactos en el repo (landing)

1. `<link rel="canonical" href="https://timepatch.dev/">`
2. Open Graph completo: `og:url`, `og:image` (imagen 1200x630 propia,
   sin emojis, estilo de la marca), `og:locale es_MX`, y Twitter Card
   `summary_large_image`.
3. Título con palabra clave sin perder marca:
   `Timepatch — Mantenimiento y vigilancia de tu WordPress y servidor VPS`
   (el actual, "Tu web cuidada, sin sorpresas", no dice qué se busca).
   Meta description ya buena; añadir "revisión gratis" al frente.
4. **Schema.org JSON-LD**: `SoftwareApplication` + `FAQPage` (las 6
   preguntas que ya están en la landing) + `Organization` con
   `email hola@timepatch.dev`. Esto habilita resultados enriquecidos.
5. `robots.txt` nuevo: permitir todo + línea `Sitemap:`.
6. `sitemap.xml` nuevo con `/`, `/privacidad`, `/terminos`, `/seguridad`
   y cada artículo futuro.
7. `/.well-known/security.txt` (sección 1.3) y favicon ya existe.
8. Velocidad: auto-hospedar Inter (quita 2 conexiones a Google), CSS en
   línea ya está; la página es ligera (52 KB). Core Web Vitals deberían
   salir verdes; verificar en PageSpeed Insights tras Cloudflare.
9. Estructura de contenido: `/guias/` con artículos long-tail, cada uno
   terminando en la revisión gratis. Primeros 4 títulos listos:
   "¿Cuándo caduca el SSL de tu página? Cómo revisarlo en 1 minuto",
   "WordPress desactualizado: qué riesgo real corres",
   "El disco de tu servidor se llena en silencio: señales",
   "Tu respaldo de WordPress ¿existe de verdad? Cómo comprobarlo".

### Google Search Console y Bing Webmaster (gratis, 20 minutos)

1. Search Console: añadir propiedad de **dominio** `timepatch.dev`;
   Google da un TXT de verificación que se añade en Name.com (o en
   Cloudflare si ya se hizo el cambio de nameservers). Verificar.
2. Enviar `sitemap.xml`, pedir indexación de la portada.
3. Bing Webmaster Tools: importar desde Search Console con un clic
   (Bing alimenta también a DuckDuckGo y Copilot).
4. Revisar semanal: consultas reales que traen impresiones = temas de los
   próximos artículos. Eso es la analítica matemática: escribir lo que
   la gente ya busca, no lo que imaginamos.

Necesita a Isaac: cuentas Google/Bing suyas para verificar (o sesión
abierta) y el toque en Name.com para el TXT si no va por Cloudflare.

---

## 3) Analítica gratuita sin cookies invasivas

| Opción | Costo | Cookies | Nota |
|---|---|---|---|
| **Cloudflare Web Analytics** (recomendada) | $0 | No | Viene con el plan Free de la sección 1.2; visitas, páginas, países, referrers. Sin banner de cookies |
| Search Console | $0 | No | No es analítica de visitas: es qué buscan en Google para llegar. Imprescindible igual |
| GoatCounter | $0 (hosted, uso personal/comercial chico) | No | Simple y honesto; un script más de tercero |
| Umami / Plausible self-hosted | $0 + servidor | No | Exige VPS propio encendido; hoy no hay dónde sin gastar. Para después |
| Google Analytics 4 | $0 | Sí | Potente pero invasivo, banner de consentimiento y datos a Google. Contradice el discurso de seguridad |

**Recomendación: Cloudflare Web Analytics + Search Console.** Cero costo,
cero cookies, cero banner, coherente con vender seguridad.

Medir conversiones a hola@timepatch.dev sin rastrear personas:

- Enlaces `mailto:` con asunto prellenado por origen:
  `mailto:hola@timepatch.dev?subject=Revision%20gratis%20(web)`,
  `(guia-ssl)`, `(workana)`, `(grupo-fb)`. El asunto dice de dónde vino
  cada correo: atribución gratis sin cookies.
- Cloudflare cuenta clics salientes si se marca el enlace; y el conteo
  real es el buzón: correos recibidos por asunto = conversiones por canal.
- Hoja de registro semanal: visitas (Cloudflare), consultas (Search
  Console), correos por origen, revisiones hechas, pilotos. Cinco números
  cada lunes; con eso se decide dónde empujar.

---

## 4) Caza de clientes esta semana (sin publicidad pagada)

Reutiliza el paquete de clientes (mensajes 2.1-2.3, términos Workana,
directorios SaaSHub/AlternativeTo). Aquí van los canales y mensajes que
faltan, todos con la oferta = revisión gratis, sin precios.

### Canales concretos, por probabilidad

1. **Clientes anteriores de Isaac** (mensaje 2.2 del paquete). Sigue siendo
   lo más caliente; faltan los nombres, dato de Isaac.
2. **Workana diario** (términos y plantilla 2.1 del paquete):
   3-5 propuestas adaptadas/día.
3. **Grupos de Facebook de WordPress y negocios**: WordPress México,
   WordPress en Español, emprendedores/negocios de La Paz y BCS, grupos
   de restaurantes/tiendas locales con página web. Regla: leer reglas del
   grupo, valor primero (mensaje 2.3), 1 post por grupo, responder
   ayudando en hilos de "mi página no carga / me hackearon" sin vender en
   cada respuesta: la ayuda pública es la propaganda.
4. **Comunidades técnicas**: foros de Hostinger/DigitalOcean en español,
   Reddit r/Wordpress y r/webhosting (en inglés, responder dudas de
   mantenimiento con firma discreta), Discord de WordPress en español.
   Mismo principio: responder bien 5 dudas vale más que 50 anuncios.
5. **Directorios** (copy listo en el paquete): SaaSHub, AlternativeTo,
   Crunchbase, Wellfound. Fichas permanentes que además dan enlaces para
   SEO.
6. **Negocios locales de La Paz con web visible**: hoteles chicos,
   restaurantes, clínicas, talleres con WordPress. Revisión gratis
   ofrecida en persona o WhatsApp con el informe ya hecho de su sitio
   (llegar con el diagnóstico en la mano convierte; es trabajo de Isaac
   en calle, 3-5 visitas/semana si quiere).
7. **Alianzas**: diseñadores web y agencias chicas que entregan sitios y
   no quieren mantenerlos: Timepatch cuida lo que ellos venden, comisión
   o precio de socio por definir con Isaac. Mensaje abajo.

### Mensajes nuevos listos (sin precios)

**Respuesta de ayuda en grupo/foro** (cuando alguien dice "mi web se cayó"
o "me sale sitio no seguro"):

> Eso casi siempre es una de tres: certificado SSL vencido, disco del
> servidor lleno o WordPress sin actualizar que ya tronó algo. Si quieres
> te reviso tu página gratis desde fuera, con solo la dirección: te digo
> si responde, cuándo caduca tu SSL, si tu WordPress está al día y si te
> faltan protecciones básicas. Sin contraseñas y sin tocar nada. Mándame
> la URL por mensaje y te paso el informe en palabras claras.

**Alianza con diseñador/agencia:**

> Hola [Nombre], soy Isaac. Hago mantenimiento de servidores VPS y
> WordPress, y lancé Timepatch: vigila el servidor y el WordPress de un
> negocio juntos, explica lo que encuentra en español claro y no cambia
> nada sin aprobación del cliente. Te escribo porque tú entregas sitios
> y el mantenimiento suele ser la parte que nadie quiere: yo puedo cuidar
> los sitios de tus clientes bajo tu marca o referido, y tú te quedas con
> el diseño. Para que lo veas sin compromiso, te hago gratis la revisión
> externa de un sitio que elijas: disponibilidad, SSL, versión de
> WordPress y cabeceras de seguridad, con solo la URL. ¿Te late que lo
> probemos con uno?

**WhatsApp a negocio local** (tras ver su web):

> Hola, soy Isaac, de aquí de La Paz. Trabajo cuidando páginas web y
> servidores de negocios chicos. Vi la página de [Negocio] y les ofrezco
> una revisión gratuita: si la página responde bien, cuándo caduca su
> certificado de seguridad, si su WordPress está actualizado y si les
> faltan protecciones básicas. No necesito contraseñas ni toco nada; les
> entrego el informe en palabras claras. Si les sirve, me pasan la
> dirección de la página y se las hago sin costo ni compromiso.

### Ritmo realista

- Workana: 3-5 propuestas/día adaptadas (15-25/semana).
- Grupos/comunidades: 5 respuestas de ayuda/día + 2-3 posts de valor/semana.
- Clientes anteriores: todos en 1-2 días cuando Isaac dé nombres.
- Locales/alianzas: 3-5 contactos/semana.
- Total contactos nuevos: **~10/día sostenibles** sin quemar cuentas ni
  sonar a spam. Meta honesta de la semana: 10 revisiones gratis hechas y
  entregadas; hipótesis del paquete: 1 piloto por cada 10 revisiones.

---

## Orden de ejecución sugerido

1. DMARC + DNSSEC + CAA en Name.com (minutos, con Isaac o su sesión).
2. Cloudflare Free delante + cabeceras + analítica (Isaac crea cuenta y
   cambia nameservers; Jarvis deja reglas exactas).
3. Cambios SEO del repo + páginas privacidad/términos/seguridad +
   security.txt (Jarvis prepara, Isaac aprueba publicar).
4. Search Console + Bing (verificación TXT).
5. Caza: nombres de clientes anteriores, Workana diario, grupos, directorios.
