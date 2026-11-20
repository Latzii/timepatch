# Vigia — el agente que cuida tu servidor y tu web

Vigia vigila servidores VPS con WordPress de negocios pequeños: disco,
caídas, versiones de WordPress/plugins/temas, versión de PHP, certificado
SSL y respaldos. Diagnostica con IA, propone un plan de arreglo y **nada
se ejecuta sin que el cliente lo apruebe**. Respaldo primero, dry-run
siempre disponible y auditoría de todo.

> Nombre de trabajo: **Vigia** (provisional). Tres propuestas de marca con
> disponibilidad de `.com` verificada están en
> [`docs/verificacion-fase1.md`](docs/verificacion-fase1.md).

## Modelo de costos — léelo primero

**Isaac no paga por Claude.** Ni suscripción ni API de su bolsillo. El
producto está diseñado alrededor de esa regla:

| Motor | Cuándo | Costo para Isaac |
| --- | --- | --- |
| Reglas (por defecto) | Siempre | $0 |
| Gemini (`GEMINI_API_KEY`) | Desarrollo y pruebas | $0 |
| Claude | Producción, solo con créditos del programa Claude for Startups | $0 de su bolsillo |

Claude está **cableado pero inactivo por defecto**: solo se enciende con
`ANTHROPIC_API_KEY` **y** `CLAUDE_ENABLED=true` a la vez. Sin ambas, Vigia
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
vigia/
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
│   └── audit.ts            # Auditoría append-only (JSONL)
├── test/                   # Pruebas con el test runner de Node (24 tests)
├── landing/index.html      # Landing estática, sin dependencias externas
└── docs/
    ├── investigacion.md    # Investigación de mercado (otro agente)
    ├── pitch-claude-startups.md
    └── verificacion-fase1.md   # Evidencia real de build, tests y humo de Gemini
```

## Requisitos

- Node.js 20+ (probado con v24.22.1) y npm 10+
- Sin servidor real: todo corre en modo demo.

## Instalación

```bash
git clone <tu-repo> vigia
cd vigia
npm install
npm run build
```

## Cómo correr el demo

```bash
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

# Ver qué haría, sin hacerlo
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
check → diagnose → plan (draft) → approve [--dry-run] → execute
```

Si intentas `execute` sin aprobar, Vigia se niega y te dice que apruebes
primero. El dry-run no cambia el estado del plan.

## Cómo correr los tests

```bash
npm test        # build + node --test dist/test/*.test.js
```

24 pruebas que cubren: colectores en demo, parsers de salida SSH,
diagnóstico por reglas, generación de planes, flujo de aprobación (nada se
ejecuta sin aprobar, el dry-run no escribe nada), auditoría append-only y
proveedores (Claude desactivado por defecto, caída segura a reglas).
Resultado real en [`docs/verificacion-fase1.md`](docs/verificacion-fase1.md).

## Cómo conectar un servidor real por SSH

La recolección es **solo lectura**: `df`, `uptime`, `nproc`, `php -v`,
`wp core/plugin/theme list` (WP-CLI, opcional) y `openssl s_client` para
el SSL. Nada escribe en el servidor durante el chequeo.

```bash
export VIGIA_SSH_HOST=203.0.113.10
export VIGIA_SSH_USER=deploy
export VIGIA_SSH_KEY=~/.ssh/vigia_ed25519   # llave privada, nunca en el repo
export VIGIA_WP_PATH=/var/www/mi-negocio.mx
export VIGIA_DOMAIN=mi-negocio.mx
export VIGIA_BACKUP_DIR=/var/backups         # opcional
export VIGIA_SSH_PORT=22                    # opcional

node dist/src/cli.js check --ssh
node dist/src/cli.js diagnose --ssh
```

Requisitos en el servidor: acceso SSH por llave, `php` y `openssl`.
WP-CLI (`wp`) es opcional: sin él, WordPress/plugins/temas se marcan como
"no detectado" en lugar de fallar el chequeo.

La ejecución real por SSH (`executeViaSsh` en `src/approval.ts`) existe y
corre detrás de la misma puerta de aprobación; en el CLI de fase 1 la
ejecución es simulada en demo.

## Cómo activar la IA

### Gemini (desarrollo y pruebas, $0)

```bash
export GEMINI_API_KEY="<tu llave, por canal seguro, nunca en archivos>"
node dist/src/cli.js diagnose --demo --provider gemini
```

Modelo por defecto: `gemini-3.5-flash` (cambiar con `GEMINI_MODEL`).
Si la llave falta o la API falla, Vigia cae al diagnóstico por reglas y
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
`VIGIA_DATA_DIR=/otra/ruta`.

## Cómo subirlo a GitHub (para Isaac)

El repo es local; no se ha subido nada y no hay cuenta conectada. Cuando
tengas tu cuenta de GitHub:

```bash
# 1. Crea un repositorio vacío en github.com (sin README, sin .gitignore)
# 2. Conecta el remoto y sube:
git remote add origin https://github.com/<tu-usuario>/vigia.git
git branch -M main
git push -u origin main
```

Antes de subir, verifica que no haya llaves: `git status` no debe mostrar
`data/`, `.env` ni archivos `.pem`/`.key` (todos están en `.gitignore`).

## Estado de fase 1

- ✅ Repo git local, CLI, colectores, diagnóstico (3 proveedores),
  aprobación + dry-run + auditoría, 24 tests en verde, landing, pitch.
- 🔧 Stub / pendiente: ejecución real por SSH desde el CLI (la función
  existe, el CLI de fase 1 ejecuta simulado en demo); `latestCoreVersion`
  en servidores reales se resuelve como `null` hasta conectar con
  wordpress.org; la landing usa `mailto:hola@vigia.example` como CTA
  provisional hasta tener dominio y correo reales.
- ⏳ Falta de Isaac: elegir nombre de marca, cuenta de GitHub, dominio +
  correo de empresa, constituir la empresa, llave de Claude (canal
  seguro, solo cuando existan créditos del programa).

## Licencia

MIT.
