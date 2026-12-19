# Timepatch — el agente que cuida tu servidor y tu web

Timepatch vigila servidores VPS con WordPress de negocios pequeños: disco,
caídas, versiones de WordPress/plugins/temas, versión de PHP, certificado
SSL y respaldos. Diagnostica con IA, propone un plan de arreglo y **nada
se ejecuta sin que el cliente lo apruebe**. Respaldo primero, dry-run
siempre disponible y auditoría de todo.

> Marca decidida por el fundador (2026-11-20): **Timepatch**. Dominio:
> **timepatch.dev** — registrado el 2026-11-20 en Name.com (pedido
> n.º 29382635, gratis 1 año con el GitHub Student Developer Pack;
> expira 2027-11-20) y con la landing en vivo en
> https://timepatch.dev (GitHub Pages, certificado TLS válido).
> **timepatch.com NO es nuestro**: está registrado y estacionado (página
> de venta). Respaldos si timepatch.dev no estuviera disponible al
> reclamarlo: timepatch.me (Namecheap, también gratis 1 año con el pack)
> y timepatch.tech. La renovación después del año gratis es pagada. El
> correo de empresa para el programa Claude for Startups debe coincidir
> con el dominio (p. ej. `hola@timepatch.dev`). Historial de la búsqueda
> de marca en [`docs/verificacion-fase1.md`](docs/verificacion-fase1.md).

## Modelo de costos — léelo primero

**Isaac no paga por Claude.** Ni suscripción ni API de su bolsillo. El
producto está diseñado alrededor de esa regla:

| Motor | Cuándo | Costo para Isaac |
| --- | --- | --- |
| Reglas (por defecto) | Siempre | $0 |
| Gemini (`GEMINI_API_KEY`) | Desarrollo y pruebas | $0 |
| Claude | Producción, solo con créditos del programa Claude for Startups | $0 de su bolsillo |

Claude está **cableado pero inactivo por defecto**: solo se enciende con
`ANTHROPIC_API_KEY` **y** `CLAUDE_ENABLED=true` a la vez. Sin ambas, Timepatch
sigue funcionando con reglas y Gemini. Si los créditos del programa se
agotan, el producto vuelve a reglas + Gemini; nunca genera un cargo.

## Arquitectura

```
┌──────────────┐   solo lectura    ┌──────────────────┐
│  Servidor    │  (SSH / demo)     │   Colectores     │
│  VPS + WP    │ ◄──────────────── │  disk, uptime,   │
└──────────────┘                   │  wp, php, ssl,   │
                                   │  backup          │
                                   └───────┬──────────┘
                                           │ ServerReport
                                           ▼
                                   ┌──────────────────┐
                                   │  Diagnóstico     │  proveedores:
                                   │  rules | gemini  │  rules ($0)
                                   │  | claude        │  gemini ($0)
                                   └───────┬──────────┘  claude (créditos)
                                           │ Diagnosis
                                           ▼
                                   ┌──────────────────┐
                                   │  Plan de arreglo │  pasos + riesgo
                                   │  (borrador)      │  + rollback
                                   └───────┬──────────┘
                                           │ aprobación explícita
                                           ▼
                    ┌──────────────────────────────────┐
                    │  Ejecutor (detrás de la puerta) │
                    │  dry-run · simulado · SSH real  │
                    └───────────────┬──────────────────┘
                                    │ todo queda en
                                    ▼
                           ┌──────────────────┐
                           │  Auditoría JSONL │  append-only
                           │  data/audit.jsonl│
                           └──────────────────┘
```

```
timepatch/
├── src/
│   ├── types.ts            # Tipos: ServerReport, Diagnosis, Plan, AuditEvent…
│   ├── cli.ts              # CLI: check / diagnose / plan / approve / execute / audit / status
│   ├── index.ts            # API pública de la librería
│   ├── collectors/
│   │   ├── demo.ts         # Datos simulados: servidor sano y servidor con problemas
│   │   ├── parsers.ts      # Parsers puros de df, uptime, php -v, WP-CLI, openssl
│   │   └── ssh.ts          # Colectores por SSH (SOLO LECTURA, librería ssh2)
│   ├── diagnose/
│   │   ├── rules.ts        # Diagnóstico por reglas ($0, siempre disponible)
│   │   ├── gemini.ts       # Proveedor Gemini (GEMINI_API_KEY)
│   │   ├── claude.ts       # Proveedor Claude (ANTHROPIC_API_KEY + CLAUDE_ENABLED=true)
│   │   └── index.ts        # Selector + caída segura a reglas
│   ├── plan.ts             # Del diagnóstico al plan (respaldo siempre primero)
│   ├── approval.ts         # PlanStore + puerta de aprobación + ejecutor
│   ├── policy.ts           # Allowlist/denylist, anti-inyección, límites y cortacircuito (R3/R4/R14/R15)
│   ├── ssh-hardening.ts    # Mínimo privilegio SSH: validación del destino, no-root, llave 600/400, forced command (R11)
│   └── audit.ts            # Auditoría append-only (JSONL)
├── scripts/
│   └── timepatch-ssh-guard.sh  # Forced command del servidor (R11): valida cada comando contra la allowlist
├── test/                   # Pruebas con el test runner de Node (115 tests)
│   ├── approval.test.ts    # Flujo de aprobación y auditoría
│   ├── collectors.test.ts  # Colectores demo y parsers SSH
│   ├── diagnose.test.ts    # Diagnóstico, planes y proveedores
│   ├── security.test.ts    # R3/R4/R7/R8/R9/R10/R14/R15/R17 (incl. tests negativos)
│   ├── ssh-hardening.test.ts  # R11: validación, llave, authorized_keys, comportamiento real del guard
│   └── ssh-e2e.test.ts     # Ejecución y recolección reales contra un servidor SSH falso local (R8/R9)
├── landing/index.html      # Landing estática, sin dependencias externas
└── docs/
    ├── investigacion.md    # Investigación de mercado (otro agente)
    ├── pitch-claude-startups.md
    ├── ssh-minimo-privilegio.md  # Mínimo privilegio SSH (R11): usuario dedicado, forced command, verificación
    └── verificacion-fase1.md   # Evidencia real de build, tests y humo de Gemini
```

## Requisitos

- Node.js 20+ (probado con v24.22.1) y npm 10+
- Sin servidor real: todo corre en modo demo.

## Instalación

```bash
git clone <tu-repo> timepatch
cd timepatch
npm install
npm run build
```

## Cómo correr el demo

```bash
# Chequeo externo de una web pública real (sin SSH ni VPS) — fase 4
node dist/src/cli.js check https://timepatch.dev
node dist/src/cli.js check https://tu-negocio.mx --json

# Estado del servidor con problemas (disco 92%, SSL a 9 días, plugin viejo)
npm run check -- --demo --server problemas
# o directo:
node dist/src/cli.js check --demo --server problemas

# Diagnóstico (por reglas, sin IA)
node dist/src/cli.js diagnose --demo --server problemas

# Servidor sano (camino feliz)
node dist/src/cli.js diagnose --demo --server sano

# Generar un plan (borrador: NADA se ejecuta)
node dist/src/cli.js plan --demo --server problemas
# → anota el id, p. ej. plan-274e80e9

# Ver qué haría, sin hacerlo — el dry-run previo es OBLIGATORIO para aprobar (R7)
node dist/src/cli.js approve plan-274e80e9 --dry-run

# Ejecutar (simulado en demo) — solo funciona si el plan está aprobado
node dist/src/cli.js execute plan-274e80e9

# Ver la auditoría y los planes
node dist/src/cli.js audit
node dist/src/cli.js plans

# Estado de los proveedores de IA
node dist/src/cli.js status
```

Flujo completo, con la puerta de aprobación en el medio:

```
check → diagnose → plan (draft) → approve --dry-run → execute
```

Si intentas `execute` sin aprobar, Timepatch se niega y te dice que apruebes
primero. Si intentas `approve` sin un dry-run previo registrado en la
auditoría, también se niega (R7): el dry-run es obligatorio. El dry-run no
cambia el estado del plan. Durante `execute`, el progreso se imprime en vivo
y Ctrl+C pide una parada limpia entre pasos (R17).

## Cómo correr los tests

```bash
npm test        # build + node --test dist/test/*.test.js
```

115 pruebas que cubren: colectores en demo, parsers de salida SSH,
diagnóstico por reglas, generación de planes, flujo de aprobación (nada se
ejecuta sin aprobar, el dry-run no escribe nada), auditoría append-only,
proveedores (Claude desactivado por defecto, caída segura a reglas) y las
brechas de seguridad de fase 2 — allowlist/denylist de comandos (R3/R4),
dry-run obligatorio (R7), respaldo verificado (R8), salud post-cambio con
rollback (R9), detección de staging (R10), anti-inyección (R14), límites y
cortacircuito (R15) y progreso en vivo con parada limpia (R17) — en
`test/security.test.ts`, incluidos tests negativos; mínimo privilegio SSH
(R11: validación del destino, no-root, llave 600/400, forced command y
comportamiento real del guard) en `test/ssh-hardening.test.ts`; y
recolección y ejecución reales contra un servidor SSH falso local en
`test/ssh-e2e.test.ts` (R8 y R9 por el transporte SSH real); el chequeo
externo de webs públicas en `test/external.test.ts`; y el agente
residente (simulaciones de incidentes, memoria, reparación con
aprobación y rollback, panel) en `test/agent.test.ts`.
Resultado real en [`docs/verificacion-fase1.md`](docs/verificacion-fase1.md)
y estado de cada requisito en [`docs/seguridad-r1-r17.md`](docs/seguridad-r1-r17.md).

## Cómo conectar un servidor real por SSH

La recolección es **solo lectura**: `df`, `uptime`, `nproc`, `php -v`,
`wp core/plugin/theme list` (WP-CLI, opcional) y `openssl s_client` para
el SSL. Nada escribe en el servidor durante el chequeo.

```bash
export TIMEPATCH_SSH_HOST=203.0.113.10
export TIMEPATCH_SSH_USER=timepatch   # usuario dedicado, nunca root (R11)
export TIMEPATCH_SSH_KEY=~/.ssh/timepatch_ed25519   # llave privada, nunca en el repo
export TIMEPATCH_WP_PATH=/var/www/mi-negocio.mx
export TIMEPATCH_DOMAIN=mi-negocio.mx
export TIMEPATCH_BACKUP_DIR=/var/backups         # opcional
export TIMEPATCH_SSH_PORT=22                    # opcional

node dist/src/cli.js check --ssh
node dist/src/cli.js diagnose --ssh
```

Requisitos en el servidor: acceso SSH por llave, `php` y `openssl`.
WP-CLI (`wp`) es opcional: sin él, WordPress/plugins/temas se marcan como
"no detectado" en lugar de fallar el chequeo.

La ejecución real por SSH corre detrás de la misma puerta de aprobación
+ dry-run obligatorio que la simulada. Por defecto `execute` es simulado;
con `--ssh` ejecuta de verdad contra el servidor de las variables de
entorno. Un plan solo se ejecuta contra el servidor del que salió
(`plan.serverId` debe ser `TIMEPATCH_SSH_HOST`): un plan del demo nunca
se ejecuta en un servidor real. Flujo completo:

```bash
node dist/src/cli.js check --ssh        # solo lectura
node dist/src/cli.js diagnose --ssh
node dist/src/cli.js plan --ssh         # genera el plan para ese servidor
node dist/src/cli.js approve <plan-id> --dry-run
node dist/src/cli.js execute <plan-id> --ssh
```

## Mínimo privilegio SSH (R11)

El usuario SSH debe ser **dedicado y nunca root**: Timepatch rechaza
conectar como root, valida el destino antes de conectar (host, dominio,
rutas absolutas sin metacaracteres) y exige la llave privada con permisos
600/400. En el servidor, la llave va con **forced command**
(`scripts/timepatch-ssh-guard.sh`): la llave solo puede ejecutar los
comandos de la allowlist, sin shell interactiva ni reenvío de puertos.
Genera la línea de `authorized_keys` y los pasos de instalación con:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/timepatch_ed25519 -C "timepatch@cliente"
chmod 600 ~/.ssh/timepatch_ed25519
node dist/src/cli.js ssh-setup --pubkey ~/.ssh/timepatch_ed25519.pub
```

Detalle completo en [`docs/ssh-minimo-privilegio.md`](docs/ssh-minimo-privilegio.md).

## Cómo activar la IA

### Gemini (desarrollo y pruebas, $0)

```bash
export GEMINI_API_KEY="<tu llave, por canal seguro, nunca en archivos>"
node dist/src/cli.js diagnose --demo --provider gemini
```

Modelo por defecto: `gemini-3.5-flash` (cambiar con `GEMINI_MODEL`).
Si la llave falta o la API falla, Timepatch cae al diagnóstico por reglas y
lo dice claramente. Verificación en vivo del 2026-11-20 en
`docs/verificacion-fase1.md`.

### Claude (producción, solo con créditos del programa)

```bash
export ANTHROPIC_API_KEY="<llave de Console, por canal seguro>"
export CLAUDE_ENABLED=true
node dist/src/cli.js diagnose --demo --provider claude
```

Sin `CLAUDE_ENABLED=true`, Claude se niega aunque exista la llave. El
gasto de API se cubre con los créditos del programa Claude for Startups,
no con dinero del fundador. Ver `docs/pitch-claude-startups.md`.

**Nunca** escribas llaves en archivos, en el chat o en variables
compartidas. `.env` está en `.gitignore`.

## Datos locales

`data/` (ignorado por git) guarda `plans.json` (planes y su estado) y
`audit.jsonl` (auditoría append-only). Se puede cambiar con
`TIMEPATCH_DATA_DIR=/otra/ruta`.

## Cómo subirlo a GitHub (para Isaac)

El repo está en vivo en https://github.com/Latzii/timepatch (rama
`master`) y la landing en https://timepatch.dev (rama `gh-pages`). Se
publica con el script de replay de historial
(`~/workspace/custom-connectors/custom.github/bin/replay-history.py`),
que conserva los SHA locales. Antes de subir, verifica que no haya
llaves: `git status` no debe mostrar `data/`, `.env` ni archivos
`.pem`/`.key` (todos están en `.gitignore`).

## Estado de fase 1

- Repo git local, CLI, colectores, diagnóstico (3 proveedores),
  aprobación + dry-run + auditoría, 24 tests en verde, landing, pitch.

## Estado de fase 2 (rebrand + seguridad, 2026-11-20)

- Rebrand completo Vigía → **Timepatch** (código, CLI, docs, landing,
  variables `TIMEPATCH_*`). Dominio: **timepatch.dev**, registrado el
  2026-11-20 por Isaac (gratis 1 año con el GitHub Student Developer
  Pack, Name.com; expira 2027-11-20) y con la landing en vivo en
  https://timepatch.dev; timepatch.com NO es nuestro (registrado y
  estacionado). Respaldos: timepatch.me y timepatch.tech. El correo de
  empresa para el programa Claude for Startups debe coincidir con el
  dominio.
- Seguridad R3/R4/R7/R8/R9/R10/R14/R15/R17 cerrada (ver
  [`docs/seguridad-r1-r17.md`](docs/seguridad-r1-r17.md)): `src/policy.ts`
  con allowlist/denylist, dry-run obligatorio antes de aprobar, respaldo
  verificado, salud post-cambio con rollback automático, detección de
  staging, hook anti-inyección, límites y cortacircuito, progreso en vivo
  y parada limpia. 53 tests en verde (24 de fase 1 + 29 nuevos).
- Stub / pendiente: `latestCoreVersion` en servidores reales se
  resuelve como `null` hasta conectar con wordpress.org; la landing usa
  `mailto:hola@timepatch.dev` como CTA hasta tener un formulario.
- Falta de Isaac: cuenta de GitHub (resuelto: Latzii/timepatch),
  correo de empresa con el dominio (hola@timepatch.dev), constituir la
  empresa, llave de Claude (canal seguro, solo cuando existan créditos
  del programa).

## Estado de fase 3 (ejecución SSH real + R11, 2026-11-28)

- R11 cerrado: mínimo privilegio SSH — usuario dedicado sin root,
  validación del destino antes de conectar, llave privada 600/400,
  forced command en el servidor (`scripts/timepatch-ssh-guard.sh`, con
  la misma allowlist que el cliente) y `timepatch ssh-setup` para
  generar la línea de `authorized_keys`. Detalle en
  [`docs/ssh-minimo-privilegio.md`](docs/ssh-minimo-privilegio.md).
- Ejecución real por SSH desde el CLI: `execute <plan-id> --ssh`
  (por defecto sigue siendo simulada). Exige plan aprobado del mismo
  servidor, respaldo verificado por el camino real (R8) y, si la salud
  post-cambio falla, restauración real del respaldo
  (`tar -xzf` + `wp db import`) como rollback (R9).
- 73 tests en verde (53 de fase 2 + 20 nuevos): endurecimiento SSH y
  ejecución/recolección reales contra un servidor SSH falso local
  (`test/fake-ssh-server.ts`).
- Pendiente de un VPS real: correr la verificación del respaldo, el
  chequeo de salud y el rollback contra un servidor de verdad (el camino
  real está probado contra el servidor falso local, no contra un VPS).
  También falta de Isaac: VPS de prueba, correo hola@timepatch.dev,
  constituir la empresa.

## Agente residente (17 dic 2026)

El checklist externo (6 hallazgos) fue solo la puerta de entrada. El valor
de Timepatch es el agente viviendo EN el servidor:

- **Demonio ligero** (`timepatch agent daemon`, unidad systemd en
  `scripts/timepatch-agent.service`): colecta cada 5 minutos disco, RAM,
  CPU, servicios, intentos SSH fallidos (auth.log), errores 5xx
  (access.log), hashes de archivos WordPress contra línea base, plugins
  desactualizados y edad del respaldo. Sin dependencias pesadas: solo Node.
- **Memoria de incidentes** (JSON atómico): tendencias, no fotos. "El
  disco subió de 71% a 92% en 6 días: se llena en ~2 días". Avisa solo de
  incidentes nuevos, por webhook y/o correo local; los que desaparecen se
  marcan resueltos.
- **Auto-reparación con aprobación**: cada incidente trae plan con causa
  raíz, respaldo previo, verificación y rollback. Sin aprobación no se
  toca nada; si la verificación falla, el rollback corre solo. Archivo WP
  modificado y otros casos ambiguos NO se auto-arreglan: requieren humano.
- **Cerebro local gratuito** (`--provider local`): modelo de pesos
  abiertos (Qwen2.5 0.5B/1.5B, Llama 3.2 1B) vía Ollama o llama.cpp,
  datos sin salir del servidor. Honestidad de RAM: en VPS de 1 GB con
  WordPress el modo correcto sigue siendo reglas ($0, 0 MB extra); el
  modelo local se recomienda en 2 GB+. Si no responde, cae a reglas y lo
  etiqueta.
- **Respaldo verificado** (`timepatch agent backup`, timer diario en
  `scripts/timepatch-backup.timer`): base de datos + archivos en una
  carpeta con manifiesto SHA-256. Solo cuenta como respaldo si el
  manifiesto verifica: un tar corrupto o un db.sql vacío no apagan el
  incidente "sin respaldo". Creación atómica (staging + rename),
  retención de los últimos 7. `--verify-only` audita sin crear nada.
- **Panel** (`timepatch agent panel`): HTML autocontenido con estado e
  incidentes, sin CDN ni emojis.
- **Simulaciones** (`timepatch agent simulate`): disco llenándose,
  servicio caído, plugin vulnerable, fuerza bruta SSH, certificado por
  vencer y archivo WP modificado, probados en la suite.

Validado en servidor real el 16 dic 2026 (demo.timepatch.dev): ciclo
detectar -> proponer -> aprobar -> aplicar -> verificar -> rollback,
de 6 hallazgos a 0. El agente residente aún no está instalado en ese VPS:
eso requiere aprobación expresa.

### Cómo probarlo

```bash
npm run build

# Chequeo externo del demo en vivo (solo lectura, sin SSH): debe dar 0 hallazgos
node dist/src/cli.js check https://demo.timepatch.dev

# Simulaciones de incidentes del agente residente (sin tocar ningún servidor)
node dist/src/cli.js agent simulate

# Panel HTML autocontenido desde el estado local (queda en timepatch-panel.html;
# con --serve se sirve solo en http://127.0.0.1:8787)
TIMEPATCH_STATE=/tmp/timepatch-state.json node dist/src/cli.js agent panel

# Un ciclo de colecta local en esta máquina (escribe solo el estado indicado)
TIMEPATCH_STATE=/tmp/timepatch-state.json node dist/src/cli.js agent once

# Suite completa
npm test
```


## Licencia

MIT.
