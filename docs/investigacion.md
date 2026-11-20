# Investigación — Agente de IA que cuida servidores y webs (VPS + WordPress)

- **Fecha de investigación:** 20 de noviembre de 2026
- **Producto:** agente que vigila disco, caídas, versiones de WordPress/plugins/temas, versión de PHP, certificado SSL y respaldos; diagnostica y **propone** arreglos; **nada se ejecuta sin aprobación del cliente** (modelo "propone y el cliente aprueba").
- **Mercado objetivo:** negocios chicos con VPS + WordPress.
- **Regla de trabajo:** ninguna cifra, cliente ni métrica de este informe es inventada. Todo precio o dato lleva su fuente y su fecha de verificación. Cuando las fuentes secundarias discrepan entre sí o con la página oficial, se anota la discrepancia en lugar de elegir un número en silencio.
- **Restricción de Isaac (20 nov 2026):** NO va a pagar por Claude — ni suscripción ni API de su bolsillo. Ver sección 7.

---

## 1. Competencia y precios actuales

### 1.1 Servicios humanos de mantenimiento WordPress

#### WP Buffs — el nombre de referencia del sector

Precios verificados en su propia página de planes en septiembre–noviembre de 2026 (varias fuentes independientes coinciden):

| Plan | Precio/mes | Qué añade |
|---|---|---|
| Maintain | $89 | Actualizaciones semanales, monitoreo de uptime, respaldos en la nube 4×/día, soporte de emergencia |
| Protect | $179 | Maintain + ediciones ilimitadas del sitio + optimización de seguridad |
| Perform | $239 | Protect + optimización de velocidad, gestión de WooCommerce, eliminación completa de malware |
| Custom | $359 | Perform + actualizaciones probadas en staging, monitoreo de código personalizado, sitios en Pantheon/AWS/VPS |

- Precio por sitio: cada sitio necesita su propio plan.
- El plan de entrada **no** incluye ediciones ilimitadas, ni eliminación de malware, ni staging. El staging solo existe en el plan de $359.
- G2 registra precios más antiguos ($79–$447); los precios vigentes en 2026 son los de $89–$359. La discrepancia es un cambio de precios del proveedor, no un error de lectura.
- Fuentes: <https://wpbuffs.com/plans/> (vía <https://wpops.net/blog/wp-buffs-pricing>, <https://stylemywp.com/wordpress-maintenance-services/>, <https://www.baadigi.com/guides/website-maintenance/wordpress-maintenance-plans>).

#### GoWP — el competidor que ya se movió a IA

GoWP cambió su modelo en 2026 y hoy es el competidor más cercano a nuestra idea: mantenimiento + ediciones por IA con aprobación humana.

| Plan | Precio/mes por sitio | Qué incluye |
|---|---|---|
| Free | $0 | 5 ediciones IA/mes, monitoreo de uptime/dominio/SSL, 1 actualización manual/mes con chequeo visual, auditoría mensual de visibilidad IA |
| Pro | $39 | Free + 15 ediciones IA/mes, actualizaciones automáticas con chequeos visuales, respaldos diarios (90 días), escaneos de seguridad diarios y limpieza de malware, helpdesk humano, reportes |
| Business | $99 | Pro + 50 ediciones IA/mes y 5 ediciones humanas/mes |
| White label (add-on) | $49/mes por agencia (tarifa plana, no por sitio) | Marca propia en dominio, correos, helpdesk y reportes |

- Su modelo de "AI edit" es: el cliente pide el cambio en lenguaje natural, lo revisa y lo publica con un clic. Es decir, **aprobación humana por cambio**, igual que nuestro modelo, pero aplicado a **contenido**, no a infraestructura/servidor.
- Descuentos por volumen desde 10 sitios (15–30%).
- GoWP está orientado a agencias que revenden el servicio, no al dueño de negocio final.
- Fuentes: <https://gowp.com/pricing/>, <https://wpops.net/blog/gowp-pricing>.

#### ClickWP — el piso de precio del mercado

| Plan | Precio | Qué incluye |
|---|---|---|
| ClickProtect | $25/mes | Respaldos nocturnos, actualizaciones de software, monitoreo de seguridad, soporte por correo ilimitado |
| Foundations | $40/mes | Lo mismo que ClickProtect (la diferencia real está en los pases de soporte con descuento y el hosting opcional +$9/mes) |
| ClickWP Membership | $99/año (antes $120) | Lo mismo, con pases de soporte a precio completo |

- El matiz importante: el "soporte ilimitado por correo" es **responder preguntas**; el trabajo práctico se cobra aparte con pases de soporte (Sidekick = nivel asistente virtual; Superhero = nivel desarrollador). ClickWP a $25 es un piso, no un retainer completo.
- Fuentes: <https://clickwp.com/wordpress-support/>, <https://stylemywp.com/wordpress-maintenance-services/>.

### 1.2 Verificación de los números de mercado dados al inicio

La hipótesis inicial era: **mantenimiento WordPress $25–$435/mes, típico $50–$200**.

| Afirmación inicial | Veredicto | Evidencia |
|---|---|---|
| Piso $25/mes | **Correcto** | ClickWP ClickProtect, $25/mes, verificado en su página y en comparativas de nov 2026. |
| Techo $435/mes | **Correcto como techo de "care plan" publicado, pero el mercado sigue hacia arriba** | SiteCare Gold, $435/mes (citado en <https://www.5fourdigital.com/insights/website-maintenance-cost> y <https://geekchamp.com/wordpress-maintenance-services-what-3-plans-include-and-how-to-choose/>). Por encima hay planes de equipo que construye ($1,500–$2,190/mes, SiteCare Diamond) y Codeable ($240–$1,000+/mes). |
| Típico $50–$200/mes | **Correcto para el negocio chico** | WP Mantis: "para un sitio WordPress típico de negocio pequeño, espera aproximadamente $50 a $200 al mes" (<https://wpmantis.com/website-maintenance-cost/>). WP Maintenance Agency, tras encuestar 40+ proveedores a principios de 2026: presupuesto $50–$99, profesional $100–$250, premium $300–$800+ (<https://wpmaintenanceagency.com/wordpress-maintenance-cost/>). Codeable (2026): planes típicos de negocio pequeño $100–$300/mes (<https://www.codeable.io/blog/wordpress-maintenance-pricing/>). |
| Rango de planes publicados | **Corrección: el rango publicado verificado el 11 nov 2026 es $39–$435/mes** | 5FourDigital leyó cada precio en la página del proveedor: GoWP Pro $39 … SiteCare Gold $435. El $25 de ClickWP es anterior a esa lectura o de otra fuente; ambas cifras conviven porque los precios cambian y las fechas de verificación difieren. |

**Conclusión:** la hipótesis inicial se sostiene. El segmento donde competimos ($25–$99/mes por sitio) es el más concurrido y el más sensible al precio. La diferenciación no puede ser "más barato que ClickWP" (a $25 ya hay un humano respondiendo correos); tiene que ser **diagnóstico con explicación en lenguaje claro + propuesta aprobada + ejecución vigilada**, que ninguno de los tres hace.

### 1.3 Agentes IA DevOps (venden a empresas, no al negocio chico)

#### ManageLM — el competidor de IA más cercano en filosofía de seguridad

- Qué es: plataforma de gestión de servidores Linux y Windows por IA, de RCDevs S.A. Se maneja en lenguaje natural (portal, Claude vía MCP, consola, shell) con un agente local por servidor.
- Qué hace: 33 skills, 390+ operaciones (systemd, paquetes, certificados, backups, firewall, usuarios, contenedores/K8s…), auditorías de seguridad, detección de amenazas, rotación de credenciales, PKI, monitoreo de 49 servicios, respaldos cifrados a S3 propio.
- A quién vende: equipos de IT internos, MSPs y hosters con flotas de servidores. **No es WordPress ni es negocio chico.**
- Seguridad (es el referente para nuestra sección 3): el modelo se trata como entrada no confiable; cada comando generado se valida **en código** contra una allowlist por skill; modo view-only aplicable por servidor o grupo y **forzado por el kernel** del host; cero puertos entrantes (el agente conecta hacia afuera por WebSocket, sin SSH); secretos como variables de entorno (el LLM solo ve `$VAR_NAME`); mensajes firmados Ed25519; cada tarea mutante con snapshot git antes/después y revert en un clic (30 días); sandbox de kernel Landlock + seccomp; LLM local con Ollama opcional para que los datos no salgan de la red.
- Precio: **gratis para siempre hasta 10 agentes, todas las funciones**. Pro/Enterprise por encima de 10 agentes **sin precio público** (hay que ver planes en lic.managelm.com).
- Fuente: <https://www.managelm.io/> (leída completa el 20 nov 2026).

#### Datadog Bits AI (hoy "Bits Investigation")

- Qué es: agente SRE autónomo dentro de Datadog. Cuando un monitor entra en alerta, investiga en paralelo (métricas, logs, trazas, RUM, base de datos, red, profiler, código), correlaciona y propone la causa y el arreglo; las acciones de triaje (Slack/Teams, paging, tickets) requieren aprobación humana.
- A quién vende: equipos que **ya pagan Datadog**. No se puede comprar standalone ni instalar fuera de Datadog.
- Precio (modelo de créditos IA, vigente desde 2026): ~6.5 créditos por investigación autónoma; los créditos cuestan $1 c/u en plan anual ($500 por 500 créditos/mes) o $1.30 en demanda. Es decir, **~$6.50–$8.45 por investigación**. Los créditos no usados no se acumulan; el consumo real varía con la complejidad. GA en diciembre de 2025.
- Fuentes: <https://www.arvokas.io/blog/datadog-bits-ai-sre-alternative-open-source>, <https://www.dash0.com/comparisons/datadog-bits-ai-alternatives>.

#### PagerDuty SRE Agent

- Qué es: agente SRE dentro de PagerDuty Advance, junto a Scribe, Shift e Insights agents. Aprende de incidentes relacionados, diagnostica y ejecuta **remediaciones pre-aprobadas** (la aprobación se define por adelantado, por tipo de acción), genera runbooks auto-actualizables.
- A quién vende: empresas ya estandarizadas en PagerDuty para on-call.
- Precio: **dos add-ons apilados**: AIOps desde $699/mes (anual; $799 en algunas páginas) + PagerDuty Advance desde $415/mes (anual, sin opción mes a mes). **Total mínimo combinado: $1,114/mes, antes de los asientos** (base $21–$41/usuario/mes). Es el ejemplo perfecto de "el precio base miente": el AI vive fuera del plan base.
- Fuentes: <https://resources.rework.com/tools/ai-agents/best-ai-agents-for-devops-2026>, <https://www.augmentcode.com/tools/ai-incident-management-software>.

#### New Relic Autopilot (antes SRE Agent)

- Qué es: agente SRE de New Relic, lanzado el 23 de junio de 2026, GA a finales de julio de 2026. Investiga incidentes con especialistas por dominio (Kubernetes, Kafka, root-cause), usa runbooks, retrospectivas y memoria del equipo, y conexiones MCP a Jira/GitHub.
- El dato clave para nosotros: es **explícitamente solo-recomendación por diseño**. La propia New Relic lo formula así: *"Autopilot recommends actions but does not take them. A person reviews and acts."* Es el precedente de mercado más limpio de nuestro modelo "propone y el cliente aprueba".
- A quién vende: equipos que ya usan New Relic.
- Precio: requiere plan Pro (**$349/usuario/mes** anual) o Enterprise, más el add-on Advanced Compute; **sin precio público de la parte de IA**. Límite: 100 peticiones/hora por organización. No disponible para FedRAMP.
- Fuentes: <https://newrelic.com/press-release/20260623-2>, <https://newrelic.com/platform/autonomous-operations>, <https://resources.rework.com/tools/ai-agents/best-ai-agents-for-devops-2026>.

#### Resolve AI

- Qué es: agente SRE autónomo standalone. Ante una alerta investiga con agentes en paralelo (logs, métricas, trazas, deploys recientes, código), se integra con 60+ herramientas (Datadog, Grafana, Prometheus, Splunk, New Relic, AWS/GCP/Azure, Kubernetes, GitHub/GitLab, PagerDuty, Slack/Teams) y puede llegar hasta revertir un commit o abrir un PR. La autonomía es configurable por el cliente.
- A quién vende: equipos de ingeniería grandes/empresariales.
- Precio: **sin precio público; solo cotización personalizada, demo bajo solicitud, sin plan gratis ni prueba self-service**. Es venta enterprise por contrato.
- Fuentes: <https://aiagentschoice.com/agent/resolve-ai/>, <https://resources.rework.com/tools/ai-agents/best-ai-agents-for-devops-2026>.

### 1.4 Competidores IA de WordPress emergentes (detectados en la investigación)

No estaban en el encargo inicial, pero son la amenaza directa más cercana y hay que vigilarlos:

- **MaintainHQ ("Gus")**: plataforma de mantenimiento WP con ingeniero IA que diagnostica, prepara el arreglo, **espera aprobación**, lo ejecuta en staging o producción según se elija, verifica y revierte automáticamente si el sitio empeora. Desde **£29/mes hasta 2 sitios** (£79/£199 para más). Su MCP server es de solo lectura. Fuente: <https://www.maintainhq.com/compare/mainwp-alternatives>.
- **AeroNex Maintenance Agent**: 4 agentes IA (Care, Boost, Shield, Rank) + ingenieros humanos; **$9–$19/mes por sitio** (precio de lanzamiento). Fuente: <https://aeronex.ai/maintenance-agent>.
- **ToolHubs AI Agent** (plugin WP con MCP): conecta Claude/ChatGPT/Gemini al sitio; 85 herramientas gratis, Pro **$10/mes** con 250+ herramientas y 8 agentes especializados; "tú apruebas cada acción". Fuente: <https://toolhubs.site/ai-agent-for-wordpress-connect-your-site-to-claude-chatgpt-gemini/>.

Estos tres confirman dos cosas: (a) el nicho "IA + WordPress + aprobación" ya existe y se vende por debajo de $30/mes; (b) ninguno de ellos cubre el **servidor** (disco, PHP, SSL a nivel VPS) — todos viven dentro de WordPress. Nuestro hueco es **servidor + WordPress juntos**.

---

## 2. Claude Agent SDK y MCP

### 2.1 Qué es el Claude Agent SDK

El Claude Agent SDK (antes Claude Code SDK, renombrado a principios de 2026) es la librería oficial de Anthropic — Python y TypeScript — que expone como librería programable el mismo motor de agente que impulsa Claude Code: el bucle agente, las herramientas integradas, la gestión de contexto, las sesiones y el sistema de permisos.

- **Paquetes:** Python `claude-agent-sdk` (`pip install claude-agent-sdk`, Python 3.10+); TypeScript `@anthropic-ai/claude-agent-sdk` (`npm install @anthropic-ai/claude-agent-sdk`, Node 18+). Ambos en versión 0.x: la API aún se mueve; hay que fijar versión y leer el changelog antes de actualizar.
- **Punto de entrada:** la función `query()`. Se le pasa un prompt y opciones; el SDK ejecuta el bucle completo (razonar → llamar herramientas → procesar resultados → repetir) y emite los mensajes en streaming hasta terminar. No es un wrapper fino de HTTP: ambos paquetes empaquetan un binario nativo de Claude Code y el SDK lo maneja.
- **Autenticación:** variable de entorno `ANTHROPIC_API_KEY` por defecto; también Bedrock (`CLAUDE_CODE_USE_BEDrock=1` → `CLAUDE_CODE_USE_BEDROCK=1`), Vertex y Foundry con sus propias credenciales. Anthropic no permite ofrecer flujos de login de claude.ai ni compartir rate limits para productos basados en el SDK: los productos que se venden usan API key.
- **Herramientas integradas:** Read, Write, Edit, Bash, Glob, Grep, WebSearch, WebFetch, Task/Agent (subagentes), entre otras.
- **Subagentes:** agentes hijos especializados con sus propias instrucciones, permisos y contexto aislado; el padre delega y recibe solo el resumen. Los subagentes no pueden crear subagentes propios.
- **Sesiones:** cada conversación tiene un ID de sesión que se puede capturar, reanudar y bifurcar; el SDK compacta el contexto automáticamente.
- **Documentación oficial:** <https://platform.claude.com/docs/en/agent-sdk/overview> (también subpáginas de permisos, hooks y subagentes en la misma ruta). Anuncio: <https://www.anthropic.com/news/claude-sonnet-4-5>.

### 2.2 Permisos y hooks del SDK (la base técnica de la sección 3)

El SDK trae un sistema de permisos en capas, en este orden de evaluación:

1. **Hooks** (pueden permitir, denegar o modificar antes que nada).
2. **Reglas de denegación** (`disallowed_tools`, con patrones como `Bash(rm *)`).
3. **Reglas de pregunta** (`ask`, que disparan el callback `canUseTool` incluso en modo bypass).
4. **Modo de permiso**.
5. **Reglas de permiso** (`allowed_tools`).
6. **Callback `canUseTool`** (decisión final para lo no resuelto).

Modos de permiso:

| Modo | Comportamiento | Uso |
|---|---|---|
| `default` | Sin auto-aprobaciones; lo no resuelto va a `canUseTool` | Apps interactivas con UI de aprobación propia (nuestro caso) |
| `acceptEdits` | Auto-aprueba ediciones de archivos y comandos comunes de filesystem | Flujos de desarrollo confiables (no el nuestro en producción) |
| `plan` | Solo herramientas de lectura; las ediciones siempre piden aprobación | Fase de diagnóstico/planificación |
| `dontAsk` | Niega todo lo no pre-aprobado, sin preguntar | Agentes headless bloqueados |
| `bypassPermissions` | Todo corre sin preguntar (salvo reglas `ask`) | Solo CI en sandbox, entornos totalmente confiables — **prohibido en producción de clientes** |

Hooks disponibles (callbacks en proceso, no comandos shell): `PreToolUse` (validar/bloquear antes de ejecutar), `PostToolUse`, `PostToolUseFailure`, `UserPromptSubmit`, `SessionStart`, `SessionEnd`, `Stop`, `SubagentStart`/`SubagentStop`, `PreCompact`, `PermissionRequest`, entre otros. **El hook `PreToolUse` es donde vive, en código, nuestra puerta de aprobación.**

### 2.3 Qué es MCP y cómo encaja

El Model Context Protocol (MCP) es el protocolo abierto de Anthropic (hoy con especificación pública) para conectar aplicaciones LLM con fuentes de datos y herramientas externas de forma estándar.

- **Transporte y formato:** mensajes JSON-RPC 2.0 entre host (la app LLM), cliente (el conector dentro del host) y servidor (el servicio que expone capacidades).
- **Tres primitivas del servidor:** **Resources** (datos/contexto, como un GET — sin efectos secundarios), **Prompts** (plantillas reutilizables) y **Tools** (funciones que el modelo puede llamar, con efectos secundarios; el nombre viene de la función, la descripción del docstring y el esquema de argumentos de los tipos).
- **El Agent SDK tiene soporte nativo de MCP:** se puede conectar cualquier servidor MCP y el agente obtiene sus herramientas inmediatamente, o exponer herramientas propias con `@tool` + `create_sdk_mcp_server`.
- **Especificación oficial:** <https://modelcontextprotocol.io/specification/2026-07-28> (versión 2026-07-28) y <https://modelcontextprotocol.io/specification/2026-07-28/basic/index>. SDK Python: <https://py.sdk.modelcontextprotocol.io/servers/tools/>.

**Cómo encaja en nuestro producto:** cada capacidad del agente (chequear disco, leer versión de WP, verificar SSL, crear respaldo, aplicar actualización) debe ser **una herramienta con nombre, descripción y esquema de argumentos explícitos**, servida por un servidor MCP propio o registrada en el SDK. Esa es la "interfaz agente-computadora" que Anthropic pide diseñar con cuidado (ver 2.4). Y hay precedente real de MCP→WordPress: plugins como ToolHubs y LW Site Manager (190 habilidades, servidor MCP integrado, autenticación por Application Password de administrador) ya conectan asistentes a WordPress por MCP. No estamos inventando el patrón.

### 2.4 Mejores prácticas oficiales de Anthropic para agentes

**"Building effective agents"** (blog de ingeniería de Anthropic, 19 dic 2024; sigue siendo la referencia canónica, con una nota actual que remite a los docs de Managed Agents como enfoque actual): <https://www.anthropic.com/research/building-effective-agents>

- **Empieza por lo más simple y solo añade complejidad cuando hace falta.** Los sistemas agénticos cambian latencia y costo por rendimiento. Muchos problemas se resuelven sin agentes.
- **Workflows vs. agentes:** los workflows orquestan LLM y herramientas por rutas predefinidas en código (predecibles, consistentes); los agentes dejan que el LLM dirija dinámicamente sus propios procesos y uso de herramientas (flexibles, para decisiones a escala). **Nuestro producto es un híbrido por diseño:** el monitoreo y los chequeos son workflow determinista; el diagnóstico y la propuesta son agente.
- **Los cinco patrones de workflow:** prompt chaining (encadenamiento), routing (enrutado), parallelization (paralelización), orchestrator-workers (orquestador-trabajadores) y evaluator-optimizer (evaluador-optimizador).
- **El agente es un LLM en un bucle con herramientas y retroalimentación del entorno**, con checkpoints humanos opcionales. Darle al modelo herramientas bien diseñadas y documentadas es lo que más rinde: la calidad de la documentación de la herramienta es parte del producto ("prompt engineering your tools", Apéndice 2).
- **Evalúa sistemáticamente:** los agentes exitosos se miden con evaluaciones, no con impresiones.
- **Frameworks:** Anthropic recomienda empezar usando las APIs de LLM directamente; los frameworks (incluido su propio Agent SDK) existen para simplificar tareas estándar, no para sustituir el diseño.

**"Effective harnesses for long-running agents"** (Anthropic, oct 2026): para agentes que trabajan en muchas ventanas de contexto, la solución es un agente inicializador (prepara entorno, `init.sh`, archivo de progreso, commit inicial) + un agente de codificación que avanza por incrementos y deja artefactos estructurados para la siguiente sesión. Aplicable a nuestro agente si algún día hace trabajo largo por sitio: **dejar siempre un artefacto escrito (informe/progreso), nunca solo memoria de contexto.** Fuente: <https://www.anthropic.com/research/effective-harnesses-for-long-running-agents>.

**"Enabling Claude Code to work more autonomously"** (Anthropic, oct 2026): el Agent SDK ya soporta subagentes y hooks para personalizar agentes por flujo de trabajo; se citan como casos reales agentes de cumplimiento financiero, de ciberseguridad y de depuración. Fuente: <https://www.anthropic.com/news/enabling-claude-code-to-work-more-autonomously>.

---

## 3. Modelo de seguridad para un agente que toca producción

### 3.1 Fuentes del modelo

1. **Anthropic, "Our framework for safe and trustworthy agents"** (ago 2025): cinco principios — mantener a los humanos en control, alinearse con los valores humanos, asegurar las interacciones del agente, mantener transparencia y proteger la privacidad. Punto central: Claude Code tiene **permisos de solo lectura por defecto** y debe pedir aprobación humana antes de cualquier acción que modifique código o sistemas; los usuarios pueden conceder permisos persistentes solo para tareas rutinarias en las que confían. Fuente: <https://www.anthropic.com/news/our-framework-for-developing-safe-and-trustworthy-agents>.
2. **Anthropic, "Trustworthy agents in practice"** (nov 2026): los agentes actúan con menos supervisión, así que hay más margen para malinterpretar la intención y para prompt injection; los controles son: permisos por acción (permitir siempre / pedir aprobación / bloquear), harness con guardarraíles (ej. "avisa si algo supera $100", "nunca envíes sin confirmación") y visibilidad del proceso (checklist de tareas en tiempo real). Fuente: <https://www.anthropic.com/research/trustworthy-agents>.
3. **La paradoja de la aprobación:** Anthropic reportó en marzo de 2026 que los usuarios de Claude Code **aprueban el 93% de los prompts de permiso**. Pedir aprobación por todo convierte la aprobación en un sello de goma: la gente deja de leer. La conclusión del sector (y de Anthropic) es hacer las aprobaciones **raras y significativas**: permitir lecturas y acciones pequeñas y reversibles, preguntar solo por lo consecuente, y **negar en código** lo que ninguna aprobación debe desbloquear. Fuente: <https://www.agenticsystems.ai/blog/humans-in-the-loop/> (cita el dato de Anthropic).
4. **ManageLM como implementación de referencia** (ver 1.3): allowlist en código, view-only forzado por kernel, snapshot + revert, secretos fuera del alcance del modelo, límites de ejecución por tarea (10 turnos, 120 s, 8 KB de salida), auditoría completa.
5. **Precedentes de mercado:** New Relic Autopilot (recomienda, nunca ejecuta), PagerDuty (remediación pre-aprobada por tipo de acción, definida por adelantado), MaintainHQ (aprobación + staging + verificación + rollback automático).

### 3.2 Requisitos de seguridad numerados (obligatorios para el código)

Cada requisito es verificable en el código o en los tests. "El modelo lo hará bien" no cuenta como cumplimiento de ninguno.

- **R1 — Solo lectura por defecto.** El agente arranca en modo `plan`/solo-lectura del Agent SDK. Ninguna herramienta de escritura está en `allowed_tools` al inicio. Las lecturas (disco, versiones, SSL, uptime, logs) no requieren aprobación.
- **R2 — Ningún comando de escritura sin aprobación registrada.** Toda escritura (actualizar plugin, cambiar PHP, renovar SSL, borrar archivos, reiniciar servicios) exige un registro de aprobación con: quién aprobó, cuándo, qué cambio exacto (diff o comando literal) y sobre qué sitio. Sin ese registro, el hook `PreToolUse` deniega.
- **R3 — Allowlist de comandos en código, denegación por defecto.** Las herramientas de escritura solo aceptan comandos/operaciones de una lista explícita. Todo lo fuera de la lista se bloquea en código, no por instrucción al modelo. El modelo es tratado como entrada no confiable.
- **R4 — Denegación absoluta para lo irreversible o fuera de alcance.** Hay acciones que ninguna aprobación desbloquea: borrar respaldos, borrar la base de datos, exfiltrar datos fuera del sistema (correo a terceros, subida a un host externo), cambiar credenciales de otros sistemas, ejecutar comandos que toquen más de un sitio a la vez. Se implementan como reglas `deny` del SDK, no como texto del prompt.
- **R5 — La aprobación se pide sobre el cambio, no sobre el comando.** Al cliente se le muestra un resumen en lenguaje claro + el diff exacto que se aplicará + el plan de vuelta atrás. Nunca se le pide aprobar un comando crudo que no puede evaluar. (Antídoto directo contra la fatiga de aprobación del 93%.)
- **R6 — Las aprobaciones son raras y agrupadas.** Un cambio = una aprobación (bundle con todos sus pasos). No se pide aprobación por cada subcomando. Las lecturas y las acciones pequeñas/reversibles no piden aprobación.
- **R7 — Dry-run / vista previa obligatoria.** Antes de pedir aprobación, el agente muestra qué cambiaría (dry-run o diff simulado) sin tocar producción. Para actualizaciones de WordPress, el dry-run incluye lista de paquetes, versiones origen/destino y riesgo conocido (ej. plugin sin probar con la versión de WP).
- **R8 — Respaldo verificado antes de cualquier cambio.** Ninguna escritura se ejecuta sin un respaldo completo (archivos + base de datos) creado en esa misma operación y con verificación de integridad. El ID del respaldo queda en el registro de auditoría y en la aprobación.
- **R9 — Vuelta atrás definida antes del cambio y rollback automático.** Cada propuesta incluye su plan de restauración. Después de aplicar un cambio, el agente ejecuta un chequeo de salud (el sitio responde, código 200, sin errores fatales); si falla, revierte automáticamente al respaldo de R8 y lo reporta. El rollback no necesita una segunda aprobación: es la acción segura por defecto.
- **R10 — Staging primero para cambios de riesgo.** Las actualizaciones de plugins/temas/core y los cambios de PHP se prueban primero en una copia staging cuando exista; si el cliente no tiene staging, la propuesta lo dice explícitamente y el riesgo queda registrado. (WP Buffs cobra el staging a $359/mes; nosotros lo convertimos en parte del producto, no en upsell.)
- **R11 — Mínimo privilegio en el acceso.** Llave SSH restringida por servidor (una llave por sitio, nunca una llave maestra), sin acceso root, con `forced command` o usuario dedicado de solo lo necesario; credenciales de WordPress con el rol mínimo (sin administrador si la tarea no lo exige); rotación de credenciales documentada; revocación inmediata al dar de baja un sitio. Cero puertos entrantes nuevos en el servidor del cliente si la arquitectura lo permite (el agente del cliente conecta hacia afuera).
- **R12 — Secretos fuera del modelo y fuera de los logs.** Las credenciales y secretos nunca entran en el prompt ni en la salida del modelo; se pasan como variables de entorno o desde un almacén de secretos y se inyectan en ejecución. Los logs redactan secretos automáticamente. (Advertencia adicional en §7: en el tier gratuito de Gemini el contenido se usa para mejorar los productos de Google — no enviar datos de clientes por ahí más allá de lo estrictamente necesario.)
- **R13 — Registro de auditoría completo e inmutable.** Cada evento queda registrado con marca de tiempo, actor (agente/cliente/sistema), sitio, herramienta, argumentos, resultado y aprobación asociada: lecturas, propuestas, aprobaciones, denegaciones, ejecuciones, rollbacks y errores. El cliente puede ver el historial completo de su sitio. Los logs de auditoría no los puede borrar el agente.
- **R14 — Defensa contra prompt injection.** El contenido del sitio, los logs, los comentarios y cualquier texto que venga del entorno se trata como **datos, nunca como instrucciones**. Las instrucciones solo vienen del system prompt y de la configuración del producto. Un hook valida que ninguna herramienta de escritura se dispare por una instrucción incrustada en datos. Si se detecta un intento, se registra, se bloquea y se avisa.
- **R15 — Límites de ejecución por tarea y cortacircuito.** Cada tarea tiene límites duros: número máximo de pasos, tiempo máximo y tamaño máximo de salida (referencia ManageLM: 10 turnos, 120 s, 8 KB). Al superarlos, la tarea se detiene y se escala a humano. Tras 3 denegaciones seguidas (o un número definido), el agente se detiene y entrega el caso a una persona en lugar de insistir. Nunca reintenta automáticamente una acción denegada.
- **R16 — Blast radius de un sitio.** Ninguna operación escribe en más de un sitio a la vez. Las operaciones de flota son solo de lectura y agregación; cualquier cambio multi-sitio requiere aprobación separada por sitio.
- **R17 — Transparencia en tiempo real.** El cliente ve qué está haciendo el agente (checklist de pasos, como Claude Code) y puede detenerlo en cualquier momento. Detener a mitad de una escritura deja el sistema en estado conocido y registrado, nunca a medias sin registro.

---

## 4. Programa Claude for Startups — estado verificado hoy

**Verificado el 20 de noviembre de 2026 leyendo directamente la página oficial:** <https://claude.com/programs/startups>

### 4.1 Estado exacto hoy: CERRADO

La página dice, textualmente:

> "Claude Startups is our program for early-stage founders. Members get access to offers, tools, and events to help run their business using Claude. **Our current cohort is now full, and we're not accepting new applications right now.**"

Y en las preguntas frecuentes:

> "Interest in the program has been far higher than we expected, and our current cohort is now full, so we're not accepting new applications right now. Subscribe to the Claude Startup newsletter to hear when applications open for the next cohort…"

> "Our current cohort is now full, so we weren't able to move forward with applications that were still in review, and we've emailed everyone affected."

- **No hay fecha de reapertura publicada.** La única acción disponible es suscribirse al boletín (newsletter) de Claude Startup.
- El programa **sigue activo para los miembros actuales** (ofertas del Claude Startup Stack, sesiones grupales con el equipo Applied AI cada dos semanas, eventos/hackathons).

### 4.2 Qué publica la página hoy (y qué ya NO publica)

Lo que la página **sí** dice hoy:

- Ofertas y créditos por valor de **hasta $45,000** de empresas que construyen con Claude (Claude Startup Stack, canjeables con código en la Console).
- Sesiones en vivo con el equipo Applied AI cada dos semanas + eventos para miembros.
- Los créditos de Claude Startups aplican **solo a la API propia (first-party) vía Claude Console; no se pueden usar en AWS, Google Cloud, Azure ni otras plataformas**.
- Si te respalda un VC de la red de socios de Anthropic, puedes ser elegible para **hasta $100K adicionales en créditos API, reclamados a través de tu VC**.

Lo que la página **ya NO lista** (a diferencia de lo que decían las guías de octubre de 2026):

- **No publica requisitos de elegibilidad** (ni "fundada en los últimos 5 años o con funding en los últimos 2", ni empresa constituida, ni correo de dominio propio, ni cuenta de Console). No hay formulario ni lista de requisitos en la página hoy.
- **No publica la cifra de $1,000 en créditos API** ni el año gratis de Claude Team (5 asientos). Esas cifras vienen de la expansión del 6 de octubre de 2026 y de guías de terceros, no de la página actual.

### 4.3 Lo que decían las guías más recientes (antes del cierre)

Según la cobertura de la expansión del 6 de octubre de 2026 (guías de terceros, octubre–noviembre 2026):

- **Beneficios del nivel base:** $1,000 en créditos API (caducan a los 6 meses de concederse), 1 año gratis de Claude Team para hasta 5 asientos Premium (solo para organizaciones nuevas en Team), hasta $45,000 en ofertas de terceros (Claude Startup Stack), límites de tasa (rate limits) más altos, y office hours con el equipo Applied AI cada dos semanas.
- **Elegibilidad (entonces):** startup fundada en los últimos 5 años **o** con funding en los últimos 2; no se exigía VC (bootstrapped admitido); se pedía cuenta de Claude Console, correo de empresa que coincidiera con el dominio de la web, y una descripción breve de lo que se construye.
- **Créditos extra:** hasta $100,000 adicionales solo a través de un VC socio de Anthropic.
- **Conflicto entre fuentes antiguas y nuevas:** guías de agosto de 2026 describían tres niveles ($5,000 directo / $25,000 con referido de VC / hasta $100,000 premium). La expansión de octubre de 2026 lo sustituyó por un solo membership base ($1,000 + Team + Stack) con los $100K extra vía VC. **Se usa la versión de octubre de 2026 como la vigente antes del cierre; la de agosto está superada.**
- Fuentes: <https://vanja.io/claude-for-startups/>, <https://creditforstartups.com/resources/anthropic-claude-startup-credits>, <https://entrepreneurloop.com/the-claude-startups-program-is-anthropics-founder-initiative-right-for-your-startup/>.

### 4.4 Implicación

El programa es una puerta cerrada sin fecha. La estrategia no puede ser "esperar a que abra": hay que construir el producto y la empresa (web real, dominio, correo de empresa, caso de uso con Claude como cerebro) **ahora**, con el boletín como radar, y estar listos para aplicar en cuanto reabra. El caso de uso que pide Anthropic — Claude como cerebro del producto — es exactamente nuestro agente: el diagnóstico y la propuesta los hace Claude vía Agent SDK + MCP, no un script de reglas.

---

## 5. Posicionamiento recomendado

| Competidor | Qué hace | Para quién | Dónde quedamos nosotros |
|---|---|---|---|
| **WP Buffs** ($89–$359/mes) | Mantenimiento humano: actualizaciones, backups, ediciones, malware, staging solo en $359 | Dueños de sitios que quieren un equipo humano 24/7 | **Más barato y más explicativo.** Diagnóstico con causa en lenguaje claro + propuesta aprobada, por debajo de su entrada de $89. No competimos en "ediciones ilimitadas humanas". |
| **GoWP** ($0/$39/$99 por sitio) | Mantenimiento + ediciones por IA con aprobación, orientado a agencias | Agencias que revenden cuidado WP bajo su marca | **Otro objeto: infraestructura, no contenido.** GoWP edita textos; nosotros cuidamos servidor + WP (disco, PHP, SSL, caídas). Complementarios, no sustitutos. Su precio Pro ($39) es nuestro techo de referencia. |
| **ClickWP** ($25–$40/mes) | Mantenimiento básico + soporte por correo; el trabajo práctico se cobra aparte | Presupuesto ajustado que acepta pagar arreglos por separado | **El arreglo incluido, no aparte.** Nuestra propuesta aprobada incluye la ejecución vigilada; no vendemos pases de soporte por separado. |
| **ManageLM** (gratis hasta 10 servidores; Pro sin precio público) | Gestión de flotas Linux/Windows por IA con seguridad de grado empresarial (allowlist, kernel sandbox, LLM local) | IT interno, MSPs, hosters con flotas | **El mismo rigor de seguridad, para un solo VPS de negocio chico.** ManageLM es flota y compliance; nosotros somos un sitio y su dueño no técnico. Copiamos su modelo de seguridad (R3, R11, R12), no su mercado. |
| **Datadog Bits AI** (~$6.50–$8.45/investigación) | Investigación autónoma de incidentes dentro de Datadog | Equipos que ya pagan Datadog | **Fuera de Datadog y en lenguaje claro.** El negocio chico no tiene Datadog ni ingenieros que lean trazas. Nosotros investigamos su VPS+WP y se lo explicamos como a una persona. |
| **PagerDuty SRE Agent** ($1,114/mes mínimo combinado) | SRE agent con remediación pre-aprobada, on-call enterprise | Empresas con on-call y PagerDuty | **El modelo de aprobación, a precio de negocio chico.** PagerDuty valida que "pre-aprobado por tipo de acción" es un modelo aceptado; nosotros lo aplicamos a un solo sitio por ~1/30 de su precio. |
| **New Relic Autopilot** (requiere Pro $349/usuario/mes) | Investigación profunda, recomienda y nunca ejecuta | Equipos New Relic que quieren cero riesgo de acción | **El mismo principio (recomienda, no ejecuta sin persona), sin la plataforma cara.** Autopilot es la validación de mercado de nuestro modelo "propone y el cliente aprueba". |
| **Resolve AI** (cotización, enterprise) | SRE autónomo que investiga y puede actuar (revertir commits, abrir PRs) | Ingeniería grande | **El extremo opuesto del espectro de autonomía.** Resolve vende autonomía máxima a empresas; nosotros vendemos control máximo al negocio chico. Nuestra frase: "nada se mueve sin que tú digas que sí". |
| **MaintainHQ / AeroNex / ToolHubs** (£29 / $9–$19 / $10 por sitio) | IA de WP con aprobación, solo dentro de WordPress | Dueños de sitios WP | **La amenaza directa.** Son más baratos y ya hacen "IA + aprobación" en WP. Nuestro hueco: **el servidor** (disco, PHP, SSL, caídas del VPS) que ellos no tocan, y el diagnóstico con explicación, no solo la ejecución. |

**Posicionamiento en una frase:** *el único cuidador que vigila el servidor y WordPress juntos, te explica qué pasa en palabras claras y no mueve nada sin tu permiso — a precio de plan de mantenimiento básico, no de plataforma enterprise.*

---

## 6. Cambios de diseño recomendados

Lo que la investigación dice que debemos hacer distinto de la idea inicial:

1. **Workflows deterministas primero, agente después (Anthropic).** Los chequeos (disco, SSL, versiones, uptime, PHP) son código, no LLM. El LLM solo diagnostica, explica y propone. Esto baja el costo por chequeo a casi cero, hace el sistema testeable y evita que el modelo "invente" un disco lleno.
2. **Recomendar-siempre por defecto, como New Relic Autopilot.** La idea inicial ya era "propone y aprueba", pero la investigación la endurece: ni siquiera las acciones "seguras" se auto-ejecutan en la v1. La auto-ejecución de acciones pre-aprobadas por tipo (modelo PagerDuty) es fase 2, solo si los clientes lo piden y solo para una lista cerrada.
3. **Diseñar la aprobación contra la fatiga (el dato del 93%).** Una aprobación por cambio con diff en lenguaje claro (R5/R6), no una aprobación por comando. Si el cliente aprueba todo sin leer, el sistema es inseguro aunque el código sea correcto.
4. **Staging y rollback desde el día 1, no como fase 2.** MaintainHQ y ManageLM lo hacen estándar; WP Buffs lo cobra a $359/mes. Es una ventaja competitiva inmediata y un requisito de seguridad (R9/R10), no un extra.
5. **Chequeo de salud gratuito como puerta de entrada.** GoWP tiene plan gratis, ManageLM es gratis hasta 10 servidores. Un "informe de salud gratis, solo lectura" es el wedge para captar al negocio chico sin venderle nada: el agente lee, diagnostica y propone; el cobro empieza cuando el cliente quiere que cuide y ejecute.
6. **No competir en ediciones de contenido.** GoWP ya lo hace a $39 con IA y humanos. Nuestro terreno es infraestructura + WP (servidor, PHP, SSL, respaldos, caídas). Si un cliente pide ediciones de texto, eso es otro producto.
7. **El precio debe medirse contra $39 (GoWP Pro), no contra $89 (WP Buffs).** El techo realista para el plan base está por debajo de $39/mes por sitio; el $25 de ClickWP es el piso psicológico. La banda $19–$29/mes por sitio es la hipótesis a validar con los primeros clientes (no es un precio decidido; es el rango que la competencia deja libre entre "piso con arreglos aparte" y "Pro con ediciones").
8. **Abstracción de proveedor de IA desde el principio.** El motor de diagnóstico debe ser intercambiable (Claude vía Agent SDK, Gemini, reglas) detrás de una misma interfaz. No por capricho técnico: por la restricción de costo de la sección 7. Si el código nace atado a Claude, el producto no puede existir sin pagar Claude.
9. **Dejar artefactos escritos siempre.** Siguiendo a Anthropic para agentes de larga duración: cada diagnóstico produce un informe persistente (qué se encontró, qué se propone, qué se aprobó, qué se hizo). Nunca depender solo de la memoria de contexto del agente.
10. **No prometer "IA que lo arregla todo".** La competencia enterprise (Resolve AI, Datadog) ya vende autonomía y cobra en consecuencia; nuestro cliente no quiere autonomía, quiere control. El pitch es confianza, no magia.

---

## 7. Restricción de costo: Isaac no paga por Claude — modelo de costos resultante

*Añadido el 20 de noviembre de 2026 por restricción expresa de Isaac: no va a pagar por Claude, ni suscripción ni API de su bolsillo. Esta sección verifica qué gratis existe de verdad y qué modelo de costos queda.*

### 7.1 ¿Existe crédito gratuito REAL de Anthropic para cuentas nuevas de Claude Console?

**Veredicto: sí existe un crédito de prueba para cuentas nuevas, pero es pequeño, no es un tier gratuito permanente, y Anthropic no publica su importe en su página oficial.**

**Lo que dice la fuente oficial (verificado hoy, 20 nov 2026):**

La página oficial de precios de la plataforma Claude (<https://platform.claude.com/docs/en/about-claude/pricing>, sección "Frequently asked questions → Are there free tiers or trials?") dice textualmente:

> "New users receive free credits to test the API. Email sales for information about extended trials for enterprise evaluation."

Es decir: Anthropic **confirma oficialmente** que los usuarios nuevos reciben créditos gratis para probar la API, pero **no publica el importe, ni la caducidad, ni los países, ni el mecanismo de reclamación** en esa página. No hay ningún "free tier" permanente de la API de Claude: pasado el crédito de prueba, todo uso es de pago por token (ej. Sonnet 5.5: $2/1M tokens de entrada, $10/1M de salida; Haiku 5.5: $0.10/$0.50 por 1M para prompts de hasta 100K tokens, según la misma página oficial).

**Lo que dicen las guías de terceros (coinciden entre sí, pero no son la fuente oficial):**

Varias guías independientes de 2026 coinciden en que el crédito es de **~$5, por una sola vez, tras crear la cuenta en console.anthropic.com y verificar el número de teléfono**, sin tarjeta de crédito:

- <https://fast.io/resources/claude-code-free-tier-guide/>: "When you create a new account at console.anthropic.com, Anthropic provides roughly $5 in free API credits. No credit card is required… Five dollars covers an estimated 150 to 300 short Claude Code interactions."
- <https://apidog.com/blog/claude-opus-4-7-free/>: "New accounts typically see $5 in free credits."
- <https://blog.keysoft.tech/posts/anthropic-api-keys-credits-cost.html>: "A new Anthropic API account comes with about $5 in free credit after phone verification."
- <https://aireiter.com/blog/claude-api-free-credits-every-way>: "$5, one-time… not available in all countries. Anthropic restricts it to select regions, and they don't publish the full list."

**Matices y discrepancias que hay que anotar, no esconder:**

- **El importe ($5) no está confirmado por Anthropic.** Es el consenso de guías de terceros; la página oficial no da cifra. Tratarlo como "unos $5 según guías, sin confirmar oficialmente".
- **Caducidad:** las guías discrepan — unas dicen que los créditos caducan (sin precisar plazo) y otra que no hay caducidad documentada. No se puede afirmar ninguna de las dos; hay que comprobarlo en el panel de Console al crear la cuenta (Settings → Plans & Billing → Credit Balance).
- **Restricción por región:** al menos una guía advierte que el crédito no está disponible en todos los países y que Anthropic no publica la lista. México no está confirmado ni descartado en ninguna fuente consultada: **hay que verificarlo creando la cuenta**.
- **Alcance:** el crédito sirve para todos los modelos de la API, pero con los límites de Tier 1 (las guías citan ~50 peticiones/minuto). Para una prueba de integración es suficiente; para producción, no.
- **No hay vía gratuita permanente:** el tier gratis de claude.ai (chat) no da acceso a la API ni a Claude Code. Las suscripciones Pro/Max/Team son de pago. (Nota: Anthropic anunció en noviembre de 2026 un crédito API mensual para suscriptores Max/Ultra/Team — $100/$200/hasta $500 — pero eso exige una suscripción de pago, así que queda **fuera** de la restricción de Isaac.)

**Conclusión 7.1:** el crédito de ~$5 existe (confirmado en su existencia por la documentación oficial; en su importe, solo por terceros) y sirve para **probar la integración con Claude** — unas decenas a pocos cientos de llamadas cortas — pero **no financia desarrollo continuado ni, mucho menos, producción**. No se puede construir el plan de negocio sobre él.

### 7.2 El modelo de costos que resulta

| Fase | Motor | Costo para Isaac | Estado |
|---|---|---|---|
| Desarrollo y pruebas del MVP | Diagnóstico por **reglas** (código determinista: umbrales de disco, versiones, expiración SSL, uptime) + **Gemini** (tier gratuito, ya conectado) | $0 | Viable hoy |
| Prueba de integración con Claude | Crédito de prueba de Console (~$5, ver 7.1) | $0 | Pendiente de crear la cuenta y verificar importe/región/caducidad |
| Producción | **Claude vía Agent SDK + MCP**, financiado por los **créditos del programa Claude for Startups** | $0 de su bolsillo (si el programa concede los créditos) | Bloqueado: programa cerrado sin fecha de reapertura (ver §4) |
| Si el programa no reabre o no concede créditos | Gemini (gratis con límites, o de pago más adelante) o llave de Claude pagada por el cliente / por ingresos del producto | $0 de su bolsillo en la vía Gemini gratis; cualquier otra vía requiere una decisión comercial | Plan de contingencia, ver 7.4 |

**Consecuencia para el pitch: el programa Claude for Startups deja de ser "un premio" y pasa a ser la vía de financiación del motor de IA del producto.** El pitch debe decirlo así, sin rodeos: el producto está diseñado alrededor de Claude (Agent SDK + MCP, diagnóstico con Claude como cerebro), su costo variable principal es el consumo de la API de Claude, y los créditos del programa son lo que permite operar sin que el fundador pague el motor de su bolsillo. Eso hace que el caso de uso sea más creíble ante Anthropic (Claude es literalmente el cerebro y el costo central), pero también crea una dependencia que el pitch debe reconocer: sin créditos, el producto corre en modo degradado (reglas + Gemini) hasta que haya ingresos.

**Ilustración de cuánto rinden los créditos del programa (cálculo indicativo, no métrica medida):** con los precios oficiales vigentes (Sonnet 5.5: $2/1M entrada, $10/1M salida), si un diagnóstico típico usara ~10.000 tokens de entrada y ~2.000 de salida, costaría ~$0,04; los $1.000 del nivel base del programa rendirían ~25.000 diagnósticos. Este cálculo depende por completo del tamaño real de los prompts (que se medirá en el MVP); se incluye solo para mostrar el orden de magnitud, no como proyección. Los créditos del programa, además, caducan a los 6 meses de concederse según las guías de octubre de 2026, así que no son un fondo permanente: el producto debe generar ingresos antes de que se agoten.

### 7.3 El motor de desarrollo: tier gratuito real de la API de Gemini

**Sí existe un tier gratuito real y permanente de la API de Gemini** (no un crédito de prueba que se agota), verificado en la página oficial de precios de Google, leída hoy 20 nov 2026: <https://ai.google.dev/gemini-api/docs/pricing>.

- **Qué es:** "Start building free of charge with generous limits" — acceso limitado a ciertos modelos, con **tokens de entrada y salida gratis**, acceso a Google AI Studio, sin tarjeta ni cuenta de facturación.
- **Modelos en tier gratuito (columna "Free Tier: Free of charge" en la página oficial):** `gemini-3.8-flash`, `gemini-3.6-flash`, `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite`, `gemini-3-flash-preview`, además de embedding y algunos modelos de audio/transcripción. **No** están en el tier gratuito: `gemini-4-carbon` y `gemini-4-argon` (solo de pago).
- **Aclaración sobre `gemini-3.5-flash`:** la página oficial de precios **no tiene una fila propia para `gemini-3.5-flash`** (solo para `gemini-3.5-flash-lite` y `gemini-3.6-flash`). Esto concuerda con la verificación interna previa de que `gemini-3.5-flash` resuelve a `gemini-3.6-flash`. El modelo que Isaac ya tiene conectado y verificado (`gemini-3.5-flash` → resuelve a 3.6) está en el tier gratuito: **entrada y salida "Free of charge"** según la tabla oficial de `gemini-3.6-flash`.
- **Precios de pago de referencia** (por si el tier gratuito se queda corto algún día; no es un gasto previsto): `gemini-3.6-flash` $0.75/$3.75 por 1M tokens (entrada/salida) hasta el 31 dic 2026, $1.50/$7.50 desde el 1 ene 2027; `gemini-3.5-flash-lite` $0.30/$2.50.
- **Límites (el punto débil):** Google **ya no publica los límites por modelo** (RPM / TPM / RPD) en su documentación. La página de rate limits remite a la vista de límites del propio proyecto en Google AI Studio (<https://aistudio.google.com/rate-limit>), donde aparecen los límites activos de ese proyecto, y advierte que no están garantizados. Comprobaciones de terceros en septiembre–octubre de 2026 reportaron, para proyectos gratuitos, **~5 RPM y 20 RPD en Flash y ~15 RPM y 500 RPD en Flash-Lite** (fuente: <https://www.aifreeapi.com/en/posts/google-gemini-api-free-tier>). Son cifras **indicativas, no oficiales**: hay que leer los límites reales del proyecto de Isaac en AI Studio antes de diseñar la frecuencia de diagnósticos. El RPD se resetea a medianoche, hora del Pacífico.
- **Costo oculto — privacidad:** en el tier gratuito, el contenido **sí se usa para mejorar los productos de Google** ("Used to improve our products: Yes" en la tabla oficial; en el tier de pago: "No"). Consecuencia directa para el diseño: por el tier gratuito de Gemini no debe pasar nada sensible del cliente (credenciales, datos personales, contenido privado de los sitios). Los diagnósticos por Gemini deben trabajar con **metadatos y resúmenes** (versiones, tamaños, fechas, códigos de estado), no con volcados de logs ni de bases de datos. Esto refuerza el requisito R12 de la sección 3.
- **Conexión ya existente:** Isaac ya tiene Gemini conectado como conector `custom.gemini` (Generative Language API, llave en header `x-goog-api-key`), verificado funcionando con `gemini-3.5-flash`. No hay nada que contratar ni que conectar: el motor de desarrollo ya está disponible.

**Qué implica para el desarrollo:** el MVP se puede construir y probar entero a $0 — reglas para la detección, Gemini gratis para la redacción del diagnóstico y la explicación en lenguaje claro, y modo demo sin LLM. La integración con Claude (Agent SDK + MCP) se cablea con una interfaz de proveedor intercambiable y un feature flag, pero permanece **inactiva** hasta que existan créditos (de prueba o del programa). El código nunca debe llamar a la API de Claude sin comprobar antes que hay saldo; si no hay saldo, degrada a Gemini/reglas y lo registra.

### 7.4 Riesgos y decisiones que esto deja abiertas

1. **Dependencia del programa sin fecha.** El programa está cerrado y sin fecha de reapertura (§4). Si no reabre antes de que el producto necesite Claude en producción, el producto vive en modo Gemini/reglas. Decisión pendiente: ¿se lanza a clientes con Gemini como motor (avisándolo) o se espera a Claude? Recomendación de esta investigación: lanzar con Gemini/reglas y presentar Claude como el motor "pro" que se activa con los créditos — no bloquear el lanzamiento.
2. **El crédito de $5 hay que verificarlo en la práctica.** Crear la cuenta de Console (sin pagar nada, sin tarjeta) y comprobar importe, caducidad y si México recibe el crédito. Es una tarea de 10 minutos y elimina la principal incertidumbre de 7.1.
3. **Límites de Gemini hay que leerlos en AI Studio.** Antes de fijar la frecuencia de diagnósticos (¿cada hora? ¿cada día?), leer los RPM/RPD reales del proyecto. Si el límite diario es bajo, el diseño debe agrupar chequeos (un diagnóstico por sitio y día, no uno por chequeo).
4. **El pitch debe incluir la economía del motor.** Costo por diagnóstico en Claude, rendimiento de $1.000 en créditos, plan para cuando se agoten (ingresos por suscripción del producto cubren el consumo de API). Un pitch que no mencione el costo del motor no es creíble ante Anthropic: ellos saben cuánto cuesta su API.
5. **Nada de esto cambia los requisitos de seguridad R1–R17.** El motor gratis no relaja ningún control; al contrario, el tier gratuito de Gemini añade la restricción de privacidad de 7.3.

---

## Fuentes principales

- Precios WP: <https://gowp.com/pricing/>, <https://clickwp.com/wordpress-support/>, <https://wpops.net/blog/wp-buffs-pricing>, <https://stylemywp.com/wordpress-maintenance-services/>, <https://www.5fourdigital.com/insights/website-maintenance-cost>, <https://www.codeable.io/blog/wordpress-maintenance-pricing/>, <https://wpmantis.com/website-maintenance-cost/>, <https://wpmaintenanceagency.com/wordpress-maintenance-cost/>
- Agentes DevOps: <https://www.managelm.io/>, <https://www.arvokas.io/blog/datadog-bits-ai-sre-alternative-open-source>, <https://resources.rework.com/tools/ai-agents/best-ai-agents-for-devops-2026>, <https://newrelic.com/press-release/20260623-2>, <https://aiagentschoice.com/agent/resolve-ai/>, <https://www.maintainhq.com/compare/mainwp-alternatives>
- Claude Agent SDK / MCP / prácticas: <https://platform.claude.com/docs/en/agent-sdk/overview>, <https://www.anthropic.com/research/building-effective-agents>, <https://www.anthropic.com/news/our-framework-for-developing-safe-and-trustworthy-agents>, <https://www.anthropic.com/research/trustworthy-agents>, <https://modelcontextprotocol.io/specification/2026-07-28>
- Claude for Startups: <https://claude.com/programs/startups> (leída el 20 nov 2026: cohorte llena, sin solicitudes), <https://vanja.io/claude-for-startups/>, <https://creditforstartups.com/resources/anthropic-claude-startup-credits>
- Costos y tiers gratuitos: <https://platform.claude.com/docs/en/about-claude/pricing> (FAQ: "New users receive free credits to test the API", sin importe publicado), <https://ai.google.dev/gemini-api/docs/pricing> (tier gratuito Gemini, modelos y precios de pago), <https://fast.io/resources/claude-code-free-tier-guide/>, <https://www.aifreeapi.com/en/posts/google-gemini-api-free-tier>
