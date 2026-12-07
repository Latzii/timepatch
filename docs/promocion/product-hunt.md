# Product Hunt — borrador de lanzamiento de Timepatch

> BORRADOR. Nada de esto se publica sin aprobación de Isaac.
> Fecha del borrador: 2026-12-07.
> Estado del producto al escribirlo: fase temprana. El comando `timepatch check <url>`
> funciona de verdad (vigila cualquier web pública por HTTP: disponibilidad, SSL,
> versión de WordPress y cabeceras de seguridad). La vigilancia continua, las alertas
> y la ejecución de arreglos por SSH con aprobación siguen en desarrollo o pendientes
> de validación contra un VPS real. Este borrador no inventa usuarios, testimonios
> ni métricas.

- Web: https://timepatch.dev
- Código: https://github.com/Latzii/timepatch
- Idioma del lanzamiento: inglés (la marca es en inglés por decisión del dueño).

---

## Tagline (53 caracteres, límite 60)

Your WordPress site and VPS, watched by one AI agent.

## Descripción corta

Timepatch watches your VPS and your WordPress site together, explains what it
finds in plain language, and never changes anything without your approval.
First check is free, no card required.

## Descripción larga

Most small businesses run WordPress on a VPS, and nobody watches either side
properly. WordPress tools don't see the server. Server tools don't see
WordPress. When something breaks, the owner finds out from a customer.

Timepatch watches both sides together:

- **External checks, working today.** Run `timepatch check <url>` against any
  public website: uptime and latency, real SSL certificate expiry, WordPress
  version detection, and missing security headers. Read-only, no credentials,
  nothing installed on your site.
- **Server + WordPress care.** Disk, crashes, WordPress/plugin/theme versions,
  PHP, SSL and backups on the VPS — diagnosed by the agent.
- **Propose, you approve.** The agent diagnoses and proposes a fix. Nothing
  runs without your approval. Every approved change is verified afterwards,
  with a real backup restore as rollback.
- **Plain language.** Findings are explained so a business owner can understand
  them, not just a sysadmin.

What Timepatch is not: it is not an auto-fixer. Competitors that fix things
automatically in under six minutes exist; we chose the opposite on purpose.
For a small business whose website is its storefront, an agent that can break
things on its own is a risk, not a feature.

Early stage, honest about it: the external check works now and is free to try.
Continuous monitoring, alerts and the full SSH workflow are being built and
validated. The first check costs nothing and asks for no card.

Try it: https://timepatch.dev — code: https://github.com/Latzii/timepatch

## Primer comentario del maker

Hi, I'm Isaac, the maker of Timepatch.

I do freelance server and WordPress maintenance for small businesses, and I
kept seeing the same gap: WordPress tools never look at the server, server
tools never look at WordPress, and the owner only finds out something broke
when a customer tells them.

So I built an agent that watches both sides together — and, deliberately,
never changes anything without the owner's approval. If the site is your
business, an agent should not be allowed to break it on its own.

What's real today: `timepatch check <url>` checks any public website —
uptime, SSL expiry, WordPress version, security headers — read-only, no
credentials needed. The code is open on GitHub, and the first check is free
with no card.

What's still early: continuous monitoring and alerts, and the full SSH
workflow (backup verification, approved fixes, rollback) is built and tested
but still waiting on validation against a real VPS. I'm not going to pretend
it's finished. Happy to answer anything — especially what you'd want an agent
like this to check first.

## Topics sugeridos (elegir hasta 3 en el formulario)

- Artificial Intelligence
- WordPress
- Developer Tools

---

## Lista de verificación previa al lanzamiento

### Cuenta y acceso
- [ ] Cuenta de Product Hunt creada a nombre de Isaac (o del maker que lance).
- [ ] Perfil de maker completado: nombre, foto, bio corta, enlace a timepatch.dev.
- [ ] Decidir si se lanza como maker directo o con hunter. Recomendado: maker directo.
- [ ] Confirmar que la web https://timepatch.dev carga bien y el enlace de GitHub funciona.

### Imágenes y medios (imprescindibles, Product Hunt no acepta lanzar sin ellas)
- [ ] Logo: 240 x 240 px, fondo claro, legible en pequeño.
- [ ] Galería: 3–5 imágenes de 1270 x 760 px. Usar capturas REALES, no mockups:
  - [ ] Salida real de `timepatch check https://timepatch.dev` en terminal.
  - [ ] Captura de la landing (timepatch.dev).
  - [ ] Captura del README o del repo en GitHub.
  - [ ] (Opcional) Diagrama simple de cómo funciona: vigila → diagnostica → propone → el cliente aprueba.
- [ ] Vídeo opcional (máx. 60 s): grabación de pantalla real del comando `check` funcionando. Solo si se puede grabar limpio; si no, lanzar sin vídeo.
- [ ] Cero emojis en las imágenes y en el copy. Iconos de trazo (estilo Lucide) si hace falta algún icono.

### Copy
- [ ] Tagline final (máx. 60 caracteres) — ver arriba.
- [ ] Descripción corta y larga revisadas por Isaac.
- [ ] Primer comentario del maker listo para pegar en cuanto se publique.
- [ ] Respuestas preparadas para las preguntas previsibles:
  - "¿En qué se diferencia de MaintainHQ / WordpexAI / CortexWP?" → Respuesta: ninguno vigila servidor + WordPress juntos; nosotros sí. Ver `docs/investigacion-fase2.md`.
  - "¿Por qué no arregla solo?" → Respuesta: decisión deliberada; el negocio chico no puede permitirse que un agente rompa su web solo.
  - "¿Cuánto cuesta?" → Respuesta: primera revisión gratis, sin tarjeta. No dar cifras de planes en el lanzamiento (los precios de la landing son orientativos y el piloto aún no está confirmado).

### Día del lanzamiento
- [ ] Elegir día entre semana (martes a jueves rinde mejor que fin de semana).
- [ ] Publicar a las 12:01 AM hora del Pacífico (Product Hunt reinicia el día a esa hora).
- [ ] Pegar el primer comentario del maker en los primeros minutos.
- [ ] Responder a cada comentario el mismo día; no dejar preguntas sin respuesta.
- [ ] Avisar a los primeros contactos (clientes freelance de Workana, si aplica) para que prueben el `check` gratuito y dejen su opinión honesta. No pedir votos, solo pruebas y comentarios reales.

### Qué NO hacer
- [ ] No inventar usuarios, testimonios, cifras de clientes ni métricas de uso.
- [ ] No prometer el programa Claude for Startups como beneficio: está cerrado sin fecha de reapertura.
- [ ] No prometer monitoreo continuo ni alertas como si ya existieran: están en desarrollo.
- [ ] No comprar votos ni pedir votos directamente: Product Hunt penaliza lanzamientos con voto artificial.
