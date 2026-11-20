# Verificación — Fase 1 (2026-11-20)

Evidencia real de que el MVP compila, pasa las pruebas y corre. Todo lo
de abajo es salida de comandos ejecutados en esta máquina, no afirmaciones.

## Entorno

- Node v24.22.1 · npm 10.9.4 · TypeScript 7.0.2 · git 2.43.0
- Dependencias: `ssh2`, `@anthropic-ai/sdk` (runtime); `typescript`,
  `@types/node`, `@types/ssh2` (dev).

## Build

```text
$ npm run build   # tsc -p tsconfig.json
(sin errores, exit 0)
```

Nota: TypeScript 7 eliminó `moduleResolution: "node"` (error TS5108 en el
primer intento); se usa `"bundler"`. El build emite bajo `dist/src/` y
`dist/test/`; `package.json` apunta ahí (`bin: dist/src/cli.js`).

## Tests — 24/24 en verde

```text
$ npm test   # npm run build && node --test dist/test/*.test.js

▶ flujo de aprobación
  ✔ nada se ejecuta sin aprobar: executePlan se niega en draft
  ✔ aprobar cambia el estado y registra quién aprobó
  ✔ no se puede aprobar un plan ya ejecutado
  ✔ el dry-run no ejecuta nada y no cambia el estado del plan
  ✔ la ejecución simulada marca el plan como ejecutado
  ✔ aprobar un plan inexistente falla
▶ registro de auditoría
  ✔ es append-only y registra cada evento en orden
  ✔ el archivo de auditoría solo crece entre lecturas
▶ colectores en modo demo
  ✔ el servidor sano trae datos estructurados con timestamp
  ✔ el servidor con problemas trae los problemas esperados
▶ parsers de salida SSH
  ✔ parseDf interpreta df -k
  ✔ parseDf rechaza salida inválida
  ✔ parseUptime interpreta carga y días
  ✔ parsePhpVersion extrae la versión
  ✔ parseWpPluginList interpreta el JSON de WP-CLI
  ✔ parseSslEndDate y daysUntil calculan días restantes
▶ diagnóstico por reglas
  ✔ el servidor sano no genera hallazgos
  ✔ el servidor con problemas genera los hallazgos críticos esperados
▶ plan de arreglo
  ✔ el plan del servidor con problemas empieza con un respaldo
  ✔ el plan del servidor sano no propone cambios
▶ proveedor Gemini (parseo)
  ✔ parseGeminiJson acepta JSON válido y rechaza basura
▶ proveedor Claude (desactivado por defecto)
  ✔ no está disponible sin CLAUDE_ENABLED=true
  ✔ diagnose() con claude desactivado lanza error claro, no finge un diagnóstico
▶ selector de proveedor con caída segura
  ✔ gemini sin llave cae a reglas y lo etiqueta

ℹ tests 24
ℹ suites 9
ℹ pass 24
ℹ fail 0
```

Dos fallos aparecieron durante el desarrollo y se arreglaron antes de
entregar: (1) `parseDf` lanzaba `TypeError` con salida inválida en vez
del error controlado; (2) el primer `npm test` falló porque el test
runner recibió `dist/test/` como ruta de archivo (se cambió el script a
`node --test dist/test/*.test.js`). La entrega final es 24/24.

## CLI en demo (flujo completo, verificado)

```text
$ node dist/src/cli.js status
  rules: DISPONIBLE — Diagnóstico por reglas, sin IA y sin costo.
  gemini: no disponible — Falta GEMINI_API_KEY en el entorno.
  claude: no disponible — Claude está desactivado por defecto
  (decisión de costo: Isaac no paga por Claude).

$ node dist/src/cli.js diagnose --demo --server problemas
  Diagnóstico — proveedor: rules (solo reglas, sin IA)
  Resumen: Se detectaron 7 hallazgo(s): 3 crítico(s), 3 advertencia(s).
  [CRITICAL] Disco casi lleno — 92% (3.2 GB libres)
  [CRITICAL] WordPress desactualizado — 6.7.2 -> 6.8.1
  [CRITICAL] Certificado SSL por vencer — 9 días
  [WARNING] Plugin desactualizado: Contact Form 7 — 5.8 -> 6.0.1
  [WARNING] PHP 8.1.29 sin soporte
  [WARNING] Respaldo desactualizado — 72 h
  [INFO] Tema desactualizado: Hello Elementor — 3.0.1 -> 3.1.0

$ node dist/src/cli.js plan --demo --server problemas
  Plan plan-e4543ca4 creado (8 pasos). Estado: draft — nada ejecutado.
  Paso 1: Respaldo completo antes de tocar nada [low] …

$ node dist/src/cli.js execute plan-e4543ca4
  Error: El plan plan-e4543ca4 está en estado 'draft'.
  Nada se ejecuta sin aprobación explícita: primero 'timepatch approve …'

$ node dist/src/cli.js approve plan-e4543ca4 --dry-run
  Plan aprobado por cliente. 8 pasos en [dry-run], ninguno ejecutado.
  El plan sigue aprobado.

$ node dist/src/cli.js execute plan-e4543ca4
  Ejecución simulada registrada en la auditoría.

$ node dist/src/cli.js audit --limit 6
  [diagnose] → [plan_created] → [plan_approved] → [dry_run] → [execute_simulated]
```

También verificado: `check --demo --server sano` (disco 41%, SSL 58 días,
respaldo al día, sin hallazgos) y `diagnose --demo --provider claude`
sin bandera (falla con el mensaje de desactivación, no finge diagnóstico).

## Prueba de humo real de Gemini (2026-11-20)

Llamada real con el helper del conector `custom.gemini` (la llave la
resuelve el conector; nunca se tocó ni se escribió):

```text
$ ~/workspace/custom-connectors/custom.gemini/bin/gemini-api generate \
    --model gemini-3.5-flash --max-tokens 1500 \
    --prompt 'Responde únicamente con este JSON, sin explicaciones: {...}'

{"summary": "El servidor tiene el disco al 92 por ciento y el SSL vence en 9 dias.",
 "findings": [{"id": "G-1", "severity": "critical", "category": "disk",
 "title": "Disco casi lleno", "detail": "Solo quedan 3.2 GB libres.",
 "evidence": "df: 92 por ciento usado"}]}
```

Resultado: **JSON válido, exactamente en el formato que el proveedor
Gemini de Timepatch espera** (`parseGeminiJson` lo acepta). El proveedor
`GeminiProvider` en el código usa la misma API REST con `GEMINI_API_KEY`;
no se probó en vivo con la llave en entorno porque la llave vive en el
conector y no se copia a variables de entorno.

Matiz honesto: un primer intento con un prompt más largo devolvió un
meta-comentario sobre el JSON en vez del JSON mismo. El proveedor está
diseñado para ese caso: si la respuesta no es JSON válido, cae al
diagnóstico por reglas y lo etiqueta, sin inventar hallazgos.

## Nombres de marca — disponibilidad del .com (2026-11-20)

Verificado contra el RDAP oficial de Verisign para .com
(`rdap.verisign.com`): HTTP 200 = registrado (tomado), HTTP 404 = no
registrado (libre). Nada registrado. La búsqueda web confirma además que
`vigia.com` se vendió en Sedo por $25,000 USD en julio de 2015.

| Nombre | Dominio .com | Estado | Evidencia |
| --- | --- | --- | --- |
| **Vigía** (nombre de trabajo anterior) | vigia.com | ❌ TOMADO | RDAP 200 (handle 2371648_DOMAIN_COM-VRSN); vendido en Sedo por $25,000 en 2015, registrado desde 1997 |
| **CuidaMiWeb** | cuidamiweb.com | ✅ LIBRE | RDAP 404 |
| **CuidadorWeb** | cuidadorweb.com | ✅ LIBRE | RDAP 404 |
| **WebCentinela** | webcentinela.com | ✅ LIBRE | RDAP 404 |

También tomados (por si se consideran variantes): vigiaweb.com,
elvigiaweb.com, mivigia.com, vigiamx.com, tuvigia.com, vigilatuweb.com,
cuidaweb.com.

## Decisión de marca y dominio (2026-11-20)

El fundador eligió **Timepatch** como marca definitiva. **timepatch.com
está registrado y estacionado (página de venta)** — verificado por HTTP
(redirige a /lander) — y NO es nuestro: no se puede registrar, solo
comprar a precio desconocido, así que no se usa como dominio del
producto. La ruta decidida es **timepatch.dev**, gratis 1 año con el
GitHub Student Developer Pack (oferta de Name.com; Isaac es estudiante
verificado y ya está en el programa). **Pendiente de registro por
Isaac** hasta que confirme que lo reclamó. Respaldos si timepatch.dev
no estuviera disponible al reclamarlo: **timepatch.me** (Namecheap,
también gratis 1 año con el pack) y **timepatch.tech**. Ninguno tenía
sitio en vivo al revisarlo. La renovación después del año gratis es
pagada. El correo de empresa para el programa Claude for Startups debe
coincidir con el dominio (p. ej. `hola@timepatch.dev`).

## Qué quedó como stub y por qué

- **Ejecución real por SSH desde el CLI**: la función `executeViaSsh`
  existe y corre detrás de la misma puerta de aprobación, pero el CLI de
  fase 1 ejecuta **simulado** en demo. Falta el cableado
  `execute --ssh` con un servidor real para probarla de punta a punta
  (no hay servidor real conectado todavía).
- **`latestCoreVersion` en servidores reales**: el colector SSH lo deja
  en `null` (no consulta wordpress.org todavía); en demo sí trae el
  dato. El diagnóstico por reglas marca actualización de core solo cuando
  el dato existe.
- **Landing CTA**: `mailto:hola@timepatch.dev` es provisional (dominio
  timepatch.dev pendiente de registro por Isaac) hasta tener dominio y
  correo de empresa reales.
- **Claude en vivo**: no probado con llave real (no existe todavía);
  la clase `ClaudeProvider` usa el SDK oficial y está cubierta por tests
  de disponibilidad, no por una llamada real.

## Actualización — Fase 2 (2026-11-20)

Registro de fase 2; lo de arriba es la evidencia de fase 1 y no se
reescribe.

- **Rebrand Vigía → Timepatch**: nombre de marca decidido por Isaac;
  dominio **timepatch.dev** (pendiente de registro por Isaac, gratis 1
  año con el GitHub Student Developer Pack, Name.com). timepatch.com
  está registrado y estacionado y NO es nuestro. Respaldos: timepatch.me
  y timepatch.tech. CTA de la landing: `mailto:hola@timepatch.dev`
  (provisional hasta el registro). Variables de entorno renombradas a
  `TIMEPATCH_*` (renombre limpio, sin alias).
- **Tests — 53/53 en verde** (24 de fase 1 + 29 nuevos en
  `test/security.test.ts`): `npm test` → `ℹ tests 53 · pass 53 · fail 0`.
- **Seguridad R3/R4/R7/R8/R9/R10/R14/R15/R17 cerrada**: ver
  [`docs/seguridad-r1-r17.md`](seguridad-r1-r17.md) con evidencia por
  requisito.
- **CLI verificado en demo (flujo completo con la puerta R7)**:
  `approve` sin dry-run → `Error: El plan … no tiene un dry-run previo
  registrado (R7)` (exit 1); `approve --dry-run` → dry-run + aprobado;
  `execute` → progreso en vivo por paso, `[respaldo verificado
  (simulado)]`, `[salud OK (simulado)] … HTTP 200` y auditoría con
  `dry_run → plan_approved → backup_verified → health_check →
  execute_simulated`.
