# Investigación fase 2 — Timepatch (agente que cuida servidores y webs)

- **Fecha de investigación:** 20 de noviembre de 2026
- **Alcance:** actualización de la investigación de fase 1 (`docs/investigacion.md`, 20 nov 2026). No repite lo ya verificado allí salvo cuando cambió o cuando hace falta para comparar.
- **Regla de trabajo (heredada de fase 1):** ninguna cifra es inventada. Todo precio o dato lleva su fuente y su fecha de verificación. Cuando las fuentes discrepan, se anota la discrepancia en lugar de elegir un número en silencio.
- **Restricción vigente:** Isaac no paga por Claude de su bolsillo (ver fase 1, §7). Nada de esta fase cambia esa regla.

---

## 1. Competencia: qué cambió desde fase 1

### 1.1 MaintainHQ ("Gus") — sin cambio de precio, con más detalle publicado

Precios verificados en su propia página de planes, leída el 20 nov 2026: **sin cambios** respecto a fase 1.

| Plan | Precio/mes | Sitios |
|---|---|---|
| Starter | £29 | Hasta 2 |
| Pro | £79 | Hasta 25 |
| Agency | £199 (£149 tarifa fundadora, primeras 100 agencias) | Ilimitados |

- Prueba gratis de 14 días, sin tarjeta. Gus incluido en todos los planes, ahora con **límites de uso publicados**: Starter ~70 preguntas rápidas/semana (o 14 investigaciones de sitio, o 2 builds grandes), Pro 4×, Agency 12×, con un límite menor por ventana de 9 horas.
- Gus sigue siendo: diagnostica, prepara el arreglo, **espera aprobación**, ejecuta en staging o producción según se elija, verifica y revierte automáticamente si el sitio empeora. Comprobación contra estándares de código de WordPress.
- **Discrepancia a anotar:** la comparativa independiente respira.press (datos leídos el 15 oct 2026) describe un plan gratuito para 2 sitios y precios en dólares ($29/5 sitios, $79/25, $199 ilimitado). La página oficial de MaintainHQ no lista plan gratuito y cobra en libras (£29 hasta 2 sitios). No se puede afirmar que exista plan gratis; lo que sí está verificado es la página oficial.
- Sigue siendo **solo WordPress** (agencias y freelancers). No toca el servidor.
- Fuentes: <https://www.maintainhq.com/pricing>, <https://www.maintainhq.com/compare/pricing> (precios de la competencia verificados por MaintainHQ el 4 nov 2026), <https://www.respira.press/blog/best-wordpress-maintenance-agents>.

### 1.2 ServerGuardAI — por fin hay precio público, y es el más barato del tablero

Fase 1 lo nombraba como competidor sin precio. Hoy su página oficial de precios (leída el 20 nov 2026) publica:

| Plan | Precio/mes | Servidores | Créditos IA |
|---|---|---|---|
| Free | $0 | 1 | 3 (única vez) |
| Pro | $3.99 | Hasta 5 | 10 (única vez) |
| Agency | $19.99 | Hasta 20 | 75 (única vez) |

- Qué hace: un agente pequeño en el servidor envía datos de salud cada 2 minutos; monitoreo, alertas push (Free: 100; Pro/Agency: ilimitadas), escaneo de malware y **diagnóstico por IA**. Cada análisis consume 1 crédito IA. Se pueden comprar paquetes adicionales de 50 créditos en cualquier plan (precio del paquete no publicado en la página leída).
- Qué **no** hace: no aplica arreglos, no toca WordPress, no hay staging ni rollback. Es **diagnóstico de servidor, no cuidado**.
- Distros: Ubuntu, Debian, AlmaLinux, Rocky, CentOS y Amazon Linux 2023, en x86_64 y arm64.
- **Cambio respecto a su lanzamiento:** el directorio THEJO AI (ficha del lanzamiento, 16 abr 2026) describía otros números — Free con 10 alertas y 10 créditos, Pro con 30 créditos, y un plan Enterprise de servidores ilimitados con 50 créditos **al mes**. La página oficial actual muestra créditos de **una sola vez, no mensuales**, y el plan Enterprise se convirtió en Agency con tope de 20 servidores. Es un cambio de modelo (de créditos mensuales a créditos de una sola vez), no un error de lectura; la fuente oficial manda.
- Implicación: es el competidor más cercano **en el lado servidor**, pero solo diagnostica. Nuestro hueco (servidor + WordPress + arreglo aprobado) sigue vacío. Su precio ($3.99) marca el suelo psicológico de "cuidar un servidor".
- Fuentes: <https://serverguardai.com/pricing/>, <https://serverguardai.com/how-it-works/>, <https://thejoai.com/ai-tools/serverguardai/>.

### 1.3 GoWP — precios sin cambios; nuevo manifiesto que confirma el modelo de aprobación

Precios verificados en su página oficial el 20 nov 2026: **sin cambios** — Free $0, Pro **$39/sitio/mes**, Business **$99/sitio/mes**, white label $49/mes por agencia (tarifa plana). Ediciones extra: $30 por 10 ediciones IA.

- Novedad de contenido (no de precio): GoWP publicó "Why We Rebuilt GoWP After 12 Years" — su AI Editor construye el cambio en una **vista previa privada** mientras el sitio en vivo no se toca, y **nada se publica hasta que el cliente lo aprueba**. Es la misma filosofía de aprobación que la nuestra, aplicada a contenido.
- Sigue siendo: ediciones de contenido por IA + mantenimiento WP, orientado a agencias que revenden. **No cubre el servidor** (disco, PHP, SSL a nivel VPS, caídas del VPS).
- Fuentes: <https://gowp.com/pricing/>, <https://gowp.com/why-we-rebuilt-gowp-after-12-years/>, <https://wpops.net/blog/gowp-pricing> (precios verificados en vivo en nov 2026).

### 1.4 WP Buffs — precios sin cambios; G2 sigue mostrando los antiguos

Página oficial de planes, leída el 15 nov 2026 por comparativas independientes y confirmada hoy: **sin cambios** — Maintain **$89**, Protect **$179**, Perform **$239**, Custom **$359** por sitio y mes. El staging sigue solo en Custom ($359).

- Dato nuevo: la página white-label publica las tarifas de socio (20% de descuento): $71.20 / $143.20 / $191.20 / $287.20. Relevante si alguna vez vendemos vía agencias.
- G2 sigue listando los precios antiguos ($79–$447, actualizado 9 abr 2026). La discrepancia ya estaba anotada en fase 1 y persiste: la página oficial manda.
- Sin movimiento hacia IA en sus planes publicados. Sigue siendo mantenimiento humano.
- Fuentes: <https://wpbuffs.com/plans/>, <https://wpbuffs.com/plans/white-label/>, <https://wpops.net/blog/wp-buffs-pricing> (verificado 20 sep 2026), <https://www.g2.com/products/wp-buffs-llc/pricing>.

### 1.5 ClickWP — sin cambios

ClickProtect **$25/mes**, Foundations **$40/mes**, Membership **$99/año** (antes $120). El trabajo práctico sigue cobrándose aparte con pases de soporte. Sin novedad.
- Fuentes: <https://clickwp.com/product/foundations/>, <https://clickwp.com/wordpress-support/>, <https://stylemywp.com/wordpress-maintenance-services/> (precios verificados ago 2026).

### 1.6 AeroNex Maintenance Agent — sigue en $9, con una contradicción interna en su propia página

- Precio de lanzamiento **$9/mes por sitio** (tachado $19), prueba gratis de 14 días con tarjeta. 4 agentes IA (Care, Boost, Shield, Rank) + ingenieros humanos que resuelven en menos de 1 hora lo que el agente no puede arreglar solo.
- **Contradicción a anotar:** la sección de preguntas frecuentes de su propia página dice que tras la prueba el precio es **$19/mes por sitio, o $99/año**. El encabezado de precios dice $9/mes como precio de lanzamiento por tiempo limitado. No se puede afirmar cuál pagará un cliente nuevo dentro de seis meses; el $9 es precio de lanzamiento.
- Sigue siendo **solo WordPress**, y su marketing promete arreglo automático en menos de 6 minutos en la mayoría de los casos — el extremo opuesto a nuestro "nada sin aprobación".
- Fuentes: <https://aeronex.ai/maintenance-agent>, <https://www.aeronex.ai/products.html>.

---

## 2. Entrantes nuevos en 2026 (no estaban en fase 1)

Cuatro productos aparecieron o se consolidaron en 2026 en el espacio "agente de IA + WordPress/servidor + aprobación". Ninguno cubre servidor + WordPress juntos.

### 2.1 CortexWP — el nuevo suelo de precio para arreglos con IA

- **Modelo de precio radicalmente distinto:** la gestión (uptime, backups, actualizaciones seguras, seguridad, enlaces rotos) es **gratis**; solo se paga el uso de IA por tokens: Starter **$5/mes por 1M tokens**, Pro **$15 por 5M**, Ultra **$50 por 20M**. Cuentas nuevas: 100.000 tokens gratis, sin tarjeta. Sin límite de sitios declarado.
- **Modelo de aprobación:** modo Read & Write muestra el cambio propuesto y su impacto esperado, y **actúa solo después de aprobarlo**; modo Read-only no permite cambios. AutoPilot de actualizaciones con respaldo primero, comparación de capturas antes/después y rollback listo.
- **Cómo se conecta:** plugin ayudante, o por SFTP/SSH. Lee logs, archivos, plugins, temas, ajustes y contexto de la base de datos del sitio.
- **Cobertura:** alertas de uptime y SSL, monitor de errores PHP, enlaces e imágenes rotos, vulnerabilidades, intentos fallidos de login, backups completos. Es monitoreo de síntomas a nivel de aplicación, **no gestión del servidor** (no administra disco, versión de PHP, SSL a nivel VPS ni servicios del sistema).
- Es el entrante más agresivo en precio: un arreglo con IA puede costar $5/mes. Eso presiona cualquier precio por encima de $10 que no justifique claramente qué añade.
- Fuentes: <https://cortexwp.ai/>, <https://wpmayor.com/cortexwp-wordpress-ai-agent/>, <https://www.maintainhq.com/compare/cortexwp> (datos verificados 8 nov 2026).

### 2.2 FleetWP Autopilot — la deriva hacia la autonomía que hay que vigilar

- **Precios:** desde **$15/mes (3 sitios)**, Pro **$29 (5 sitios)**, Agency **$99 (10 sitios)**, luego por sitio. Prueba de 14 días con tarjeta. Pro incluye 5 créditos Autopilot/mes; Agency, 25 (solo se gastan cuando Autopilot ejecuta un mantenimiento sin supervisión).
- **Modelo de autonomía (el dato importante):** Autopilot arranca en modo solo-observación y no cambia nada hasta que se arma para un sitio. Una vez armado, ejecuta solo el ciclo **respaldo → actualización → verificación → rollback** para cambios que juzga seguros, y **escala a aprobación lo más arriesgado**. Las actualizaciones de WooCommerce (tienda, suscripciones, pagos, Stripe, PayPal) por defecto **proponen y esperan aprobación**.
- **Capacidades:** escaneos de vulnerabilidad, detección de cambios de archivos, monitoreo de errores PHP, uptime, enlaces rotos, Core Web Vitals, informes con resúmenes escritos por IA. Expone todo por API REST, CLI y **servidor MCP** — se puede operar desde Claude o agentes propios.
- **Lectura:** FleetWP formaliza el patrón "auto para lo seguro, aprobación para lo arriesgado" que fase 1 dejaba como fase 2 opcional. Es la dirección en la que se mueve el mercado; nuestro "aprobar todo en v1" pasa a ser el extremo conservador, y hay que defenderlo como decisión explícita, no como falta de capacidad.
- Fuentes: <https://fleetwp.io/>, <https://www.respira.press/blog/best-wordpress-maintenance-agents> (datos leídos 15 oct 2026).

### 2.3 SiteGround AI Agent — el gigante del hosting entra, y tropieza con la confianza

- **Qué es:** plugin "AI Agent by SiteGround", publicado en WordPress.org en **abril de 2026**. Chat dentro de wp-admin que gestiona contenido, menús, comentarios, media, productos y pedidos WooCommerce, plugins, temas, ajustes y usuarios, incluso cambios en bloque entre varios sitios. Funciona en cualquier hosting (vía SiteGround AI Studio); en hosting SiteGround viene preinstalado y preconectado.
- **Precio:** plugin gratis; funciona con tokens de AI Studio. Clientes de SiteGround: **20.000 tokens gratis al mes**. Tokens de pago: desde **$10/mes por 100.000** hasta **$500/mes por 5M** (20% menos anual); recargas únicas desde $15 por 100.000.
- **Modelo de seguridad:** "Power Mode" **apagado por defecto**: el agente pausa y pide confirmación antes de acciones de alto impacto (borrados, cambios en bloque, usuarios, WooCommerce, actualizaciones del core). Multi-modelo (ChatGPT, Claude, Gemini, Nano Banana). Se apoya en el framework de IA de WordPress 7.0. A octubre de 2026 sus páginas **no mencionan endpoint MCP**.
- **El dato que importa para nosotros:** en WordPress.org muestra **1M+ instalaciones activas y 1,7/5 de valoración con 98 reseñas (81 de una estrella)** — gran parte de clientes que lo encontraron instalado en sus sitios **sin que se lo pidieran**. La propia FAQ del plugin admite que SiteGround "debería haber avisado primero". Es la prueba viva de que instalar o activar un agente sin consentimiento explícito destruye la confianza, por bueno que sea el producto. Refuerza R1/R2: nada se instala ni se activa sin que el dueño lo pida.
- **Cobertura:** contenido y gestión del sitio, no infraestructura de servidor.
- Fuentes: <https://wordpress.org/plugins/sg-ai-studio/> (v1.3.3, 12 nov 2026), <https://www.sarcio.io/docs/siteground-ai-agent-alternative> (verificado 24 oct 2026), <https://kitepod.com/hosts/siteground> (actualizado 31 oct 2026), <https://www.siteground.com/blog/wordpress-7-ai-features-siteground-ai-studio-webinar>.

### 2.4 WordpexAI — el más cercano a nuestra filosofía de seguridad, pero solo WordPress

- **Qué es:** operaciones de WordPress gobernadas por políticas. Siete agentes especialistas (seguridad, rendimiento, SEO, mantenimiento, flujo de trabajo, cumplimiento, monitoreo) analizan la evidencia; un **motor de políticas** califica cada recomendación (nivel de riesgo, confianza mínima, modo de autonomía, permisos por rol); la **aprobación humana es la capa de confianza**.
- **Ejecución:** acciones **firmadas**, con alcance limitado a una operación, **límite de 60 segundos** y verificación por el conector antes de ejecutar. Tras cada acción, verificación de salud con sondas sintéticas y vigilancia de errores/latencia/disponibilidad durante **5 minutos**. Contrafoto (counter-snapshot) antes de cada cambio y rollback automático o a la espera, según política. Auditoría append-only.
- **Precios (por sitio y mes):** Free Inspect **$0** (escaneo de solo lectura), Monitor **$12**, Operate **$29** (remediación con aprobación + rollback + auditoría — el plan comparable al nuestro), Autopilot **$59** (semiautónomo de bajo riesgo), Mission Critical **$119**, Agency Starter **$149/mes** (paquete). SOC 2 en curso.
- **Por defecto recomienda, no ejecuta.** El modo autónomo solo se activa cuando la política del workspace lo permite, y nunca sin una foto de rollback verificada.
- **Lectura:** es el competidor que más se parece a nuestro diseño de seguridad (R5/R8/R9/R13, casi literales) y el que mejor precio de referencia da para el plan con aprobación: **$29/sitio/mes**. Pero es WordPress puro, orientado a agencias/WooCommerce/empresa. No gestiona el VPS.
- Fuentes: <https://www.wordpex.com/>, <https://www.wordpex.com/pricing>, <https://www.wordpex.com/docs>, <https://www.wordpex.com/ai-safety>, <https://www.wordpex.com/terms>.

### 2.5 WPPilot — mención breve

- Free / Starter **$24/mes** (1 sitio) / Pro **$59/mes** (hasta 5 sitios) / Agency **$149/mes** (lista de espera). Vista previa, aprobación y rollback. Pro añade "Proactive Missions": investiga el sitio por su cuenta y trae mejoras preparadas por correo; el cliente sigue aprobando. Enfocado a mejoras de contenido y diseño, no a infraestructura.
- Fuente: <https://www.getwppilot.com/pricing> (leída el 20 nov 2026).

### 2.6 Otros nombres que aparecen en comparativas de 2026 (sin verificar a fondo)

Autvy, WPFixAgent, AutomateSRE y WP SelfOps aparecen en un análisis comparativo de SRE autónomo para WordPress/WooCommerce de 2026 (<https://www.autvy.com/blog/is-there-an-autonomous-sre-platform-for-wordpress-and-woocommerce>). Es una comparativa escrita por un vendedor (Autvy), así que se anota como pista para vigilar, no como dato verificado. No se les dedica ficha hasta verificar precios en sus propias páginas.

---

## 3. Tabla de precios actualizada (verificada 20 nov 2026)

Precios por mes salvo indicación. "Cubre" indica si toca servidor (VPS), WordPress, o ambos.

| Proveedor | Plan de entrada | Plan con aprobación / IA | Tope publicado | Cubre | IA que hace |
|---|---|---|---|---|---|
| **ClickWP** | $25 ClickProtect | — (trabajo aparte con pases) | $40 Foundations | WP | Ninguna |
| **ServerGuardAI** | $0 (1 servidor) | Pro $3.99 (5 serv.); Agency $19.99 (20 serv.) | $19.99 | **Servidor** | Solo diagnóstico (1 crédito/análisis) |
| **CortexWP** | Gestión $0 | Tokens IA $5 / $15 / $50 | $50 | WP | Diagnóstico + arreglo aprobado |
| **AeroNex** | $9 lanzamiento (FAQ: $19 tras prueba) | mismo plan | $9–$19 | WP | 4 agentes + arreglo auto + ingenieros |
| **GoWP** | $0 (5 ediciones IA) | Pro $39; Business $99 | $99/sitio | WP | Ediciones de contenido aprobadas |
| **FleetWP** | $15 (3 sitios) | Pro $29; Agency $99 | $99+ | WP | Autopilot auto-seguro + aprobación riesgo |
| **MaintainHQ (Gus)** | £29 (2 sitios) | Pro £79; Agency £199 | £199 | WP | Diagnóstico + arreglo aprobado + rollback |
| **WordpexAI** | $0 Inspect (solo lectura) | Monitor $12; **Operate $29**; Autopilot $59 | $119/sitio; Agency $149 | WP | Recomendación + acción firmada aprobada |
| **WPPilot** | $0 | Starter $24; Pro $59; Agency $149 | $149 | WP | Mejoras preparadas + aprobación |
| **SiteGround AI Agent** | $0 plugin + 20k tokens (clientes SG) | Tokens $10–$500/mes | $500 | WP | Gestión del sitio por chat + Power Mode |
| **WP Buffs** | $89 Maintain | Protect $179; Perform $239; Custom $359 | $359 | WP | Ninguna (humano) |

**Veredicto sobre la hipótesis de fase 1 ($25–$435/mes, típico $50–$200):** se sostiene, pero el suelo se movió hacia abajo. El rango publicado verificado hoy es **$0–$500/mes** si se cuentan los planes gratuitos y los tokens, y **$3.99–$435/mes** en planes de pago (ServerGuardAI Pro $3.99 … SiteCare Gold $435, este último sin re-verificar en esta fase). La banda donde competimos ($19–$29/sitio) ahora tiene vecinos por debajo a $5 (CortexWP), $9 (AeroNex) y $12 (WordpexAI Monitor). La justificación del precio ya no puede ser "somos baratos": tiene que ser **"somos los únicos que cuidan servidor + WordPress juntos"**.

---

## 4. Programa Claude for Startups — revisado hoy, sin cambios

**Verificado el 20 de noviembre de 2026 leyendo directamente la página oficial:** <https://claude.com/programs/startups> (rastreo de la página: 20 nov 2026, 22:03 UTC).

### 4.1 Estado exacto hoy: SIGUE CERRADO, sin fecha

La página dice, textualmente, lo mismo que en fase 1:

> "Claude Startups is our program for early-stage founders. Members get access to offers, tools, and events to help run their business using Claude. **Our current cohort is now full, and we're not accepting new applications right now.**"

Y en las preguntas frecuentes, también sin cambios:

> "Interest in the program has been far higher than we expected, and our current cohort is now full, so we're not accepting new applications right now. Subscribe to the Claude Startup newsletter to hear when applications open for the next cohort…"

- **No hay fecha de reapertura publicada.** La única acción disponible sigue siendo suscribirse al boletín (newsletter) de Claude Startup.
- El programa **sigue activo para los miembros actuales** (ofertas del Claude Startup Stack, sesiones grupales con el equipo Applied AI cada dos semanas, eventos/hackathons).
- La página **sigue sin publicar** la cifra de $1.000 en créditos API ni el año gratis de Claude Team (5 asientos): esas cifras son de la expansión del 6 de octubre de 2026 y de guías de terceros, no de la página actual. Lo que sí publica: ofertas de hasta **$45.000** del Startup Stack, y hasta **$100K adicionales en créditos API solo vía VC socio**. Los créditos aplican **solo a la API propia vía Claude Console** (no AWS, Google Cloud ni Azure).

### 4.2 Matices nuevos de esta revisión

- **Fecha del cierre, precisada por terceros:** varias guías independientes que releyeron la página en noviembre de 2026 fechan la pausa de solicitudes en el **13 de octubre de 2026** (una fuente dice 9 de octubre; la discrepancia es de días y no afecta a la decisión). Antes de fase 1 no teníamos esa fecha. Fuentes: <https://startupperks.co/programs/claude-for-startups-anthropic-startup-program> (verificado 20 nov 2026), <https://creditforstartups.com/companies/anthropic>, <https://www.launchscaler.com/blog/claude-for-startups> (página oficial leída 14 nov 2026).
- **Cambio de tono de la página:** la página ahora abre como escaparate de productos para startups ("Build your company on Claude… Create your own production agents with MCP, code execution, and tool use. Go from prototype to deployed agents in days") y centra el mensaje en construir agentes en producción con MCP. Eso es favorable para nuestro pitch cuando reabra: Anthropic está pidiendo exactamente lo que construimos (un agente en producción con MCP), no solo "usar Claude".
- **Sin cambios en requisitos publicados:** la página sigue sin listar requisitos de elegibilidad para la próxima cohorte. Los criterios de octubre de 2026 (fundada en los últimos 5 años o con funding en los últimos 2, cuenta de Console, correo de dominio propio) siguen siendo la mejor guía disponible, pero hay que re-verificarlos cuando reabra; no se puede asumir que serán los mismos.

### 4.3 Implicación (sin cambios respecto a fase 1, reforzada)

El programa es una puerta cerrada sin fecha. La estrategia no cambia: construir producto y empresa ahora, boletín como radar, estar listos para aplicar en cuanto reabra. Lo único nuevo es que la página oficial ahora vende explícitamente "agentes en producción con MCP", lo que hace nuestro caso de uso más legible para Anthropic cuando llegue el momento.

---

## 5. Técnica: novedades de Anthropic relevantes para el diseño de seguridad (R1–R17)

Solo lo que tiene implicación concreta en el producto. Nada de esto cambia R1–R17; añade precisiones de implementación y dos candidatos a requisitos nuevos (para que los valore quien posee `docs/seguridad-r1-r17.md` — este informe no lo edita).

### 5.1 Los hooks de guarda ahora pueden fallar cerrados — hay que activarlo

- **Qué cambió:** Claude Code 2.1.317 (principios de nov 2026) añadió `onFailure: "block"` para los callbacks de hooks del Agent SDK. Antes, un hook que fallaba (excepción, dependencia caída, entrada malformada) **dejaba pasar la acción que custodiaba**. Ahora se puede configurar que un hook que falla **bloquee** la acción.
- **Implicación directa (R2/R3):** todos los hooks que custodian efectos secundarios (escrituras, shell, red saliente) deben configurarse con `onFailure: "block"`. Un guarda que deja pasar cuando se rompe no es un guarda. Y hay que probar el camino de fallo (hook que lanza excepción, hook sin respuesta) con la misma seriedad que el camino de denegación.
- Fuentes: notas de Claude Code 2.1.317 vía <https://www.thedevjags.com/daily/2026-11-07>; changelog del SDK <https://www.gradually.ai/en/changelogs/claude-agent-sdk/> (v0.3.328, 19 nov 2026, añade `onFailure` a hooks `mcp_tool`).

### 5.2 `denyInsteadOfPrompting`: el modo correcto para un agente sin humano delante

- **Qué cambió:** Claude Code 2.1.319 (6 nov 2026) añadió el ajuste `permissions.denyInsteadOfPrompting`: una llamada a herramienta que esperaría un prompt de permiso se **deniega y el turno continúa**, en lugar de quedarse esperando (sesiones de terminal, subagentes, agentes sin supervisión).
- **Implicación directa (R2/R15):** nuestro agente corre sin humano delante la mayor parte del tiempo. Sin este ajuste, una solicitud de permiso puede quedarse colgada esperando una respuesta que nunca llega. Con él, lo no pre-aprobado se deniega, se registra y el agente sigue con lo siguiente. Es el complemento del modo `dontAsk` para operación headless.
- Fuente: <https://ccc.gustavo.eng.br/2026/11/06.html> (cambios de docs de Claude Code, 6 nov 2026).

### 5.3 Se corrigieron bypasses reales de permisos — fijar versión del SDK es obligatorio, no recomendable

- **Qué cambió:** la versión 2.1.319 corrigió tres bypasses del sistema de permisos: un prefijo de entorno en Bash que ocultaba parte del comando a la comprobación, `sed` saltándose la comprobación en modo accept-edits/auto, y reglas de denegación que no veían comandos con palabras entre comillas. Además, en 0.3.326 se mejoró el enmascaramiento de secretos en la descripción que se pasa a `canUseTool`.
- **Implicación directa (R3/R12):** la capa de permisos del SDK ha tenido agujeros reales en noviembre de 2026. Dos consecuencias: (a) **fijar la versión del SDK** y actualizar solo tras leer el changelog — fase 1 ya lo decía, ahora hay evidencia de por qué; (b) **defensa en profundidad**: la allowlist propia en código (R3) no es redundante con los permisos del SDK, es el respaldo cuando el SDK falla. Nunca depender de una sola capa.
- Fuentes: <https://ccc.gustavo.eng.br/2026/11/06.html>; <https://www.gradually.ai/en/changelogs/claude-agent-sdk/> (v0.3.326, 16 nov 2026).

### 5.4 El SDK se mueve muy rápido: versión vigente y cambios que rompen

- **Versión vigente el 20 nov 2026:** TypeScript `@anthropic-ai/claude-agent-sdk` **0.3.329** (19 nov 2026, paridad con Claude Code v2.1.329); Python `claude-agent-sdk` en la serie 0.2.18x. En dos semanas pasó de 0.3.311 a 0.3.329.
- **Cambios que rompen (breaking) recientes:** desde 0.3.327 las opciones de hooks deben ser arrays (un Set, generador u objeto se rechaza); `query()`, `startup()` y `prewarm()` rechazan opciones no serializables. Desde ~0.3.323, Bash en sandbox **ya no se auto-aprueba** sin `autoAllowBashIfSandboxed` explícito.
- **Implicación:** fijar versión exacta en el repo y probar cada actualización contra la suite de seguridad antes de subirla. Un `npm update` sin leer el changelog puede cambiar el comportamiento de permisos en silencio.
- Fuentes: <https://www.gradually.ai/en/changelogs/claude-agent-sdk/>, <https://www.developersdigest.tech/blog/claude-agent-sdk-whats-new-2026> (actualizado 18 nov 2026).

### 5.5 Subagentes que crean subagentes: limitar profundidad y concurrencia

- **Qué cambió:** desde TS 0.3.219 / Python 0.2.127, los subagentes pueden crear sus propios subagentes, con límites documentados de **profundidad 3, concurrencia 20 y topes de gasto**. Los subagentes corren en segundo plano por defecto desde Claude Code v2.1.198.
- **Implicación directa (R15/R16):** si nuestro agente delega diagnósticos a subagentes por sitio, hay que fijar explícitamente profundidad máxima 1 (el subagente no delega), concurrencia acotada y tope de gasto por tarea. Sin esos límites, un diagnóstico puede ramificarse en 20 subagentes en segundo plano, cada uno con sus propias llamadas a herramientas, y el blast radius deja de ser "un sitio" (R16).
- Fuente: <https://www.developersdigest.tech/blog/claude-agent-sdk-whats-new-2026>.

### 5.6 Agent Skills es ahora un estándar vendor-neutral — nuestras runbooks pueden ser Skills

- **Qué cambió:** el 22 de octubre de 2026 Anthropic donó **Agent Skills** (el formato `SKILL.md`) a la Agentic AI Foundation, bajo la Linux Foundation (la misma fundación que alberga MCP). El formato no cambió: una carpeta con `SKILL.md` (frontmatter YAML + instrucciones Markdown) más scripts y material de referencia. Más de 70 plataformas lo integraron (ChatGPT, Cursor, GitHub Copilot, VS Code, Gemini CLI…), con más de 1 millón de skills publicadas y ~280 millones de instalaciones según Anthropic.
- **Implicación directa (diseño, punto 8 de fase 1):** la abstracción de proveedor de IA gana un mecanismo concreto. Nuestros procedimientos de diagnóstico y arreglo (qué comprobar, en qué orden, qué es seguro, qué exige aprobación) se pueden escribir como **Skills portables** que funcionan igual en Claude, Gemini y otros agentes. Eso refuerza que el producto no nazca atado a Claude. Advertencia: la hoja de ruta de la fundación incluye guías de seguridad para escribir e instalar skills — **no instalar skills de terceros sin revisarlas**: una skill es código que el agente ejecuta, y una skill maliciosa es una vía de prompt injection (R14).
- Fuentes: anuncio de Anthropic vía <https://dev.to/mohab_karim/agent-skills-went-vendor-neutral-building-a-writing-quality-skill-for-claude-codex-and-gemini-31ie>, <https://www.starlightxsociety.com/news/anthropic-agent-skills-agentic-ai-foundation-2026>, <https://sharkly.ai/blog/agent-skills-agentic-ai-foundation/>.

### 5.7 MCP: la especificación 2026-07-28 sigue vigente; próxima revisión en marzo de 2027

- **Estado:** la revisión vigente sigue siendo **2026-07-28** (sin estado, sin handshake `initialize`, sin sesiones de protocolo). Los mantenedores anunciaron el 11 nov 2026 un ciclo de publicación semestral (último martes de marzo y septiembre); la próxima revisión, **2027-03-30**, está prevista para el 30 de marzo de 2027. Nada que cambiar en nuestro servidor MCP antes de esa fecha.
- **Novedades con implicación:**
  - **Skills sobre MCP** (SEP-2640, TypeScript SDK 2.4.0, 23 oct 2026): un servidor MCP puede servir skills. Coherente con 5.6: nuestro servidor MCP puede exponer tanto herramientas como los procedimientos (skills) que las usan.
  - **Borrador de extensión de subida/bajada de archivos** (`io.modelcontextprotocol/files`, 10 nov 2026): experimental, sin implementación de referencia. **No usar en producción**; si algún día transferimos respaldos por MCP, esperar a la versión estable.
  - **Seguridad, parches de noviembre:** los servidores de referencia v2.4.0 corrigieron seis vulnerabilidades (filesystem, git, fetch) el 11 nov 2026; el SDK de Python tenía un aviso OAuth (CVE-2026-115563, corregido en 1.30.0 y 2.2.0 en septiembre, entrado en la base de GitHub el 19 nov 2026); el SDK de C# parchó un secuestro de sesión en transporte ASP.NET Core el 3 nov 2026. **Implicación:** fijar versiones de los SDK de MCP igual que las del Agent SDK, y no ejecutar servidores MCP de referencia sin parchear como parte del producto.
- Fuentes: <https://www.ajayk.sh/blog/mcp-changelog-tracker/> (revisado 20 nov 2026), <https://ramadigital.id/en/blog/mcp-model-context-protocol-panduan>, <https://atlas.merces.ai/orbit/mcp/>.

### 5.8 Modelos y costo: la ilustración de fase 1 sigue vigente; aparece el enrutado en dos niveles

- **Precios vigentes (tarjeta oficial, verificada por trackers independientes el 20 nov 2026):** Sonnet 5.5 **$2 / $10** por 1M tokens (entrada/salida); Opus 5.5 **$4 / $20**; Haiku 5.5 **$0.10 / $0.50** (prompts de hasta 100K tokens). Sonnet 4.5/Opus 4.5 siguen listados ($3/$15 y $5/$25) pero Sonnet 4.5 está marcado para retirarse el 30 nov 2026; la generación vigente es la 5.5.
- **La ilustración de fase 1 sigue en pie:** un diagnóstico típico (~10.000 tokens de entrada + ~2.000 de salida en Sonnet 5.5) cuesta ~$0,04; los $1.000 del nivel base del programa rendirían ~25.000 diagnósticos. Sigue siendo un cálculo indicativo, no una medición.
- **Novedad útil:** Opus 4.5 introdujo un parámetro de **esfuerzo (effort)** para equilibrar profundidad y costo, y Anthropic destaca su endurecimiento contra prompt injection ("most robustly aligned", probado para resistencia a inyección). Para nosotros lo relevante no es usar Opus (caro) sino el patrón: **enrutar por niveles** — Haiku 5.5 para el triaje barato (¿hay algo raro?) y Sonnet 5.5 solo para el diagnóstico que llega al cliente. Eso baja el costo por sitio vigilado sin tocar la calidad de lo que el cliente lee. Y el endurecimiento anti-inyección de los modelos nuevos es una defensa más para R14, no un sustituto de los controles en código.
- Fuentes: <https://www.promptunit.ai/ai-api-pricing> (verificado 20 nov 2026), <https://fiscallm.com/llm-pricing> (nov 2026), <https://www.ciol.com/generative-ai/anthropics-claude-opus-45-raises-the-bar-for-agentic-ai-10809452>.

### 5.9 Candidatos a requisitos nuevos (propuesta, no imposición)

Para que los valore quien posee `docs/seguridad-r1-r17.md`:

- **R18 (candidato) — Los hooks de guarda fallan cerrados.** Todo hook que custodie un efecto secundario se configura con `onFailure: "block"` y se prueba su camino de fallo. Un hook que no puede verificar, bloquea.
- **R19 (candidato) — Sin permiso, denegación, no espera.** En operación sin humano delante, el agente usa `denyInsteadOfPrompting` (o equivalente): lo no pre-aprobado se deniega y se registra; nunca se queda esperando una aprobación que no va a llegar.
- **R20 (candidato) — Versiones fijadas y auditadas.** Las versiones del Agent SDK y de los SDK de MCP están fijadas en el repo; cada actualización exige leer el changelog y pasar la suite de pruebas de seguridad antes de subir. Ninguna actualización automática de estos paquetes.

---

## 6. Implicaciones para Timepatch

### 6.1 Qué cambia en producto

1. **La aprobación por sí sola ya no diferencia.** En fase 1, "propone y el cliente aprueba" era casi único. Hoy lo dicen MaintainHQ, GoWP, CortexWP, FleetWP, WordpexAI, WPPilot y SiteGround (Power Mode). Lo que sigue siendo único es **servidor + WordPress juntos, con explicación en lenguaje claro**. El pitch debe mover el peso de "aprobamos todo" a "vemos lo que los demás no ven (el servidor) y te lo explicamos".
2. **"Aprobar todo" es ahora una decisión explícita, no la opción por defecto del mercado.** FleetWP y CortexWP ya automatizan lo que juzgan seguro y solo escalan lo arriesgado. Mantener "aprobar todo en v1" es defendible (es lo que más confianza da al negocio chico desconfiado), pero hay que decirlo así en el pitch — "empezamos aprobando todo a propósito" — y dejar la rampa de autonomía (modelo PagerDuty/FleetWP: auto para lo seguro, aprobación para lo arriesgado) como fase 2 documentada, no como improvisación.
3. **Adoptar el patrón de "acción firmada" de WordpexAI como refinamiento de R8/R9:** cada ejecución con alcance limitado a una operación, límite de tiempo (60 s de referencia), verificación de salud posterior con ventana de vigilancia (5 min de referencia) y contrafoto previa. No es un requisito nuevo, es la forma concreta de implementar los que ya existen.
4. **El chequeo de salud gratuito es más urgente, no menos.** Con planes gratis en GoWP, CortexWP, WordpexAI, ServerGuardAI y FleetWP (prueba), un producto sin puerta de entrada gratuita no se prueba. El wedge de fase 1 ("informe de salud gratis, solo lectura") pasa de recomendable a imprescindible.
5. **Empaquetar los procedimientos como Agent Skills (SKILL.md).** Es el mecanismo concreto para la abstracción de proveedor que pedía fase 1, y ahora es un estándar neutral. Un mismo procedimiento de diagnóstico sirve en Claude y en Gemini.
6. **Enrutado de modelos en dos niveles** (Haiku para triaje, Sonnet para diagnóstico al cliente) para bajar el costo por sitio. No cambia la arquitectura, solo la configuración del proveedor.

### 6.2 Qué cambia en precio

1. **La banda $19–$29/sitio sigue siendo la hipótesis, pero ahora necesita justificarse contra $5, $9 y $12.** CortexWP ($5 en tokens), AeroNex ($9) y WordpexAI Monitor ($12) son los nuevos vecinos por debajo. La justificación es el paquete servidor + WordPress: ninguno de ellos lo tiene. Si el cliente solo quiere WordPress, somos caros; si quiere servidor + WordPress, no hay alternativa a ningún precio.
2. **El techo de referencia cambia:** fase 1 medía el precio contra GoWP Pro ($39). El comparador más ajustado ahora es **WordpexAI Operate ($29)**: mismo modelo (remediación con aprobación + rollback + auditoría), mismo público (sitios que no pueden romperse), solo WordPress. Nuestro precio debe leerse contra $29, no contra $39.
3. **Los créditos de IA como modelo de cobro convergen en el mercado** (GoWP $30/10 ediciones, ServerGuardAI paquetes de 50 créditos, CortexWP por tokens). Si alguna vez cobramos por encima del plan base, el patrón aceptado por el mercado es el paquete de créditos, no el cobro por minuto.
4. **El precio del servidor por separado ya existe y es $3.99** (ServerGuardAI Pro). Eso pone un ancla: el componente "vigilar el servidor" vale ~$4/mes en el mercado. Nuestro precio tiene que leerse como "$4 de servidor + ~$15–25 de WordPress con arreglo aprobado", no como un número único sin descomposición.

### 6.3 Qué cambia en posicionamiento

1. **La frase de posicionamiento se mantiene, con un ajuste:** *"el único cuidador que vigila el servidor y WordPress juntos, te explica qué pasa en palabras claras y no mueve nada sin tu permiso — a precio de plan de mantenimiento básico, no de plataforma enterprise."* Sigue siendo verdad: nadie más cubre ambos lados. El ajuste es añadir "a propósito" al modelo de aprobación cuando se hable con clientes que comparan con FleetWP/CortexWP.
2. **Nueva prueba de confianza para el pitch:** el caso SiteGround (1,7/5, agente instalado sin pedir permiso) es el ejemplo perfecto de lo que **no** hacemos. Vale una línea en el pitch: "nunca instalamos nada sin que lo pidas; el agente entra por tu invitación, no por tu hosting".
3. **El programa Claude for Startups sigue cerrado y sin fecha** (verificado hoy). Nada cambia en la estrategia: construir ahora, boletín como radar. Matiz favorable: la página oficial ahora vende explícitamente "agentes en producción con MCP", que es exactamente nuestro producto.
4. **El nombre:** este informe usa **Timepatch**, la marca elegida por Isaac el 20 nov 2026 (el pitch ya se actualizó al rebrand en fase 2). Dato de dominio al 20 nov 2026: **timepatch.com está registrado y estacionado (en venta)**; el dominio previsto es **timepatch.dev, gratis 1 año vía la oferta de Name.com del GitHub Student Developer Pack** (Isaac ya está en el pack), con timepatch.me y timepatch.tech como respaldos; la renovación tras el año gratis es pagada.

### 6.4 Qué NO cambia

- **R1–R17:** el núcleo de seguridad no se toca. Las novedades técnicas (§5) añaden implementación y tres candidatos (R18–R20), no revisiones.
- **La regla de no pagar por Claude:** el motor de producción sigue siendo Claude con créditos del programa; el desarrollo, reglas + Gemini gratis. Los precios de Sonnet 5.5 ($2/$10) no se movieron, así que la economía del motor de fase 1 sigue vigente.
- **No competir en ediciones de contenido:** GoWP, WPPilot y SiteGround ya lo hacen. Nuestro terreno sigue siendo infraestructura + WordPress.
- **Workflows deterministas primero, agente después:** con más competidores automatizando, la tentación de "dejar que el modelo decida" crece; la disciplina de fase 1 (chequeos en código, LLM solo para diagnóstico y propuesta) es ahora también una ventaja de costo.
- **Los primeros clientes siguen siendo los de freelance de Isaac:** ningún cambio en la competencia altera que el canal de pilotos sea su clientela real de mantenimiento.

---

## Fuentes principales (fase 2)

- Precios y producto: <https://www.maintainhq.com/pricing>, <https://serverguardai.com/pricing/>, <https://gowp.com/pricing/>, <https://wpbuffs.com/plans/>, <https://clickwp.com/product/foundations/>, <https://aeronex.ai/maintenance-agent>, <https://cortexwp.ai/>, <https://fleetwp.io/>, <https://www.wordpex.com/pricing>, <https://www.getwppilot.com/pricing>, <https://wordpress.org/plugins/sg-ai-studio/>
- Comparativas independientes: <https://www.respira.press/blog/best-wordpress-maintenance-agents>, <https://wpops.net/blog/wp-buffs-pricing>, <https://wpops.net/blog/gowp-pricing>, <https://www.sarcio.io/docs/siteground-ai-agent-alternative>, <https://wpmayor.com/cortexwp-wordpress-ai-agent/>, <https://www.maintainhq.com/compare/cortexwp>
- Programa Claude for Startups: <https://claude.com/programs/startups> (leída el 20 nov 2026, 22:03 UTC: cohorte llena, sin solicitudes, sin fecha), <https://startupperks.co/programs/claude-for-startups-anthropic-startup-program>, <https://www.launchscaler.com/blog/claude-for-startups>
- Anthropic técnico: <https://www.gradually.ai/en/changelogs/claude-agent-sdk/>, <https://www.developersdigest.tech/blog/claude-agent-sdk-whats-new-2026>, <https://ccc.gustavo.eng.br/2026/11/06.html>, <https://www.thedevjags.com/daily/2026-11-07>, <https://www.ajayk.sh/blog/mcp-changelog-tracker/>, <https://dev.to/mohab_karim/agent-skills-went-vendor-neutral-building-a-writing-quality-skill-for-claude-codex-and-gemini-31ie>, <https://www.promptunit.ai/ai-api-pricing>, <https://fiscallm.com/llm-pricing>
