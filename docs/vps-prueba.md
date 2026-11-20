# VPS de prueba: qué acceso se necesita para conectar un servidor real

> Fecha: 2026-11-20. Documento de trabajo: la lista de lo que Isaac debe
> conseguir. **Hoy no hay ningún VPS disponible y no existe ninguna
> instancia conectada.** Nada de lo aquí descrito es un servidor real.

## 0. Estado actual (leer primero)

- **No hay VPS de prueba disponible.** El registro de Oracle Cloud de
  Isaac está bloqueado en la verificación de tarjeta ("Your credit card
  has been declined..."): probó Revolut, BBVA y Mercado Pago y las tres
  dieron el mismo error. La tenancy de Oracle **aún no existe**. Se le
  aconsejó dejar de reintentar 2–3 días, verificar que no usa VPN y que su
  IP sea de México, y si sigue fallando pedir revisión manual a soporte de
  Oracle.
- Por eso el primer piloto **no necesita VPS propio**: se hace sobre el
  servidor real del cliente piloto (con su permiso, en solo lectura
  primero). Ver `docs/piloto-workana.md`.
- Este documento es la lista de verificación para cuando haya un VPS (de
  Oracle, de Hostinger o del cliente piloto): qué pedir, qué configurar y
  cómo comprobar que la conexión funciona antes de prometer nada.

## 1. Especificaciones mínimas del VPS

| Requisito | Mínimo | Notas |
|---|---|---|
| Sistema operativo | Ubuntu 22.04 LTS o 24.04 LTS (o Debian 12) | Lo que el cliente ya tenga vale; no exigir reinstalar para el piloto |
| CPU / RAM | 1 vCPU / 1 GB RAM | Suficiente para un WordPress chico; el agente solo lee |
| Disco | 20 GB libres (además del sistema) | El chequeo lee `df`; si el disco está por encima del 85% ya es un hallazgo |
| Red | IP pública fija y puerto SSH accesible (22 o el que use el cliente) | Sin puertos entrantes nuevos: solo el SSH que el cliente ya tenga |
| PHP | PHP 8.1 o superior instalado (`php -v`) | El chequeo lo lee; si es 7.4 o inferior, es un hallazgo del informe |
| OpenSSL | `openssl` instalado | Necesario para verificar el certificado SSL |
| WordPress | Instalado en una ruta conocida (ver §3) | Con o sin WP-CLI (ver §4) |
| Respaldos | Un directorio donde guardarlos (ver §3) | Si no existe, el primer hallazgo del piloto es ese |

No hace falta: panel de control, Docker, Kubernetes ni GPU. Timepatch
solo necesita SSH de lectura y las herramientas de arriba.

## 2. Acceso SSH: usuario y llave (nunca contraseña en chat)

- **Usuario:** uno dedicado y sin root si se puede (p. ej. `deploy` o el
  usuario que el cliente ya use). Nunca pedir ni usar la contraseña de
  root por chat.
- **Autenticación: solo por llave SSH (ed25519). Nunca contraseña.**
  - El cliente añade la llave **pública** de Timepatch a
    `~/.ssh/authorized_keys` del usuario en su servidor, o pasa su propia
    llave pública para que Isaac genere el par.
  - La llave **privada** vive solo en la máquina de Isaac (`~/.ssh/`,
    permisos 600), nunca en el repo, nunca en `data/`, nunca en el chat,
    nunca en un archivo compartido.
  - Una llave por cliente/sitio. Nunca una llave maestra para todos.
- **Qué pedirle al cliente (mensaje tipo):**

  > Para la revisión solo necesito acceso de lectura por SSH. ¿Me puedes
  > añadir esta llave pública a tu servidor? [pegar llave pública]. El
  > usuario es `[usuario]`, la IP `[IP]` y el puerto `[22]`. No necesito tu
  > contraseña: con llave es más seguro para los dos. La revisión no
  > cambia nada en tu servidor.

- **Revocación:** al terminar el piloto (o si el cliente no sigue), se
  borra la llave de `authorized_keys` y se borra la llave privada local.
  Anotar la fecha.

## 3. Datos del sitio que hay que pedir

| Dato | Ejemplo | Para qué lo usa Timepatch |
|---|---|---|
| Host / IP del VPS | `203.0.113.10` | Conectar por SSH |
| Puerto SSH | `22` | Conectar por SSH (opcional, por defecto 22) |
| Usuario SSH | `deploy` | Conectar por SSH |
| Ruta de la llave privada | `~/.ssh/timepatch_cliente_ed25519` | Conectar por SSH (solo en la máquina de Isaac) |
| Ruta de WordPress | `/var/www/mi-negocio.mx` | Leer core, plugins y temas |
| Dominio | `mi-negocio.mx` | Verificar el certificado SSL y la URL del sitio |
| Directorio de respaldos | `/var/backups` | Comprobar el último respaldo y guardar los nuevos |
| ¿Tiene staging? | Sí / No | Si no tiene, el riesgo queda registrado en la propuesta |

Los ejemplos (`203.0.113.10`, `mi-negocio.mx`) son los del README, no
servidores reales.

## 4. Qué debe haber instalado en el servidor

- **Obligatorio:** `php`, `openssl`, `df`, `uptime` (lo habitual en
  cualquier VPS Linux). El chequeo es solo lectura:
  `df`, `uptime`, `nproc`, `php -v`, `openssl s_client` para el SSL.
- **Opcional pero recomendado: WP-CLI (`wp`).** Sin él, WordPress, plugins
  y temas se marcan como "no detectado" en lugar de fallar el chequeo.
  Si el cliente no lo tiene, no es un bloqueo: se anota en el informe y
  se puede proponer instalarlo como primer arreglo aprobado.
- **No se instala nada en el servidor del cliente sin su aprobación.**
  La fase de chequeo no escribe nada.

## 5. Variables de entorno que usa el CLI

### 5.1 Aviso importante: el nombre del prefijo

El código hoy se llama `timepatch` internamente y el CLI lee variables con
prefijo **`TIMEPATCH_`**. La marca elegida por Isaac es **Timepatch**, pero el
renombrado del código y de las variables **aún no se ha hecho**. Hasta que
se haga, hay que usar `TIMEPATCH_*`. La tabla muestra ambas columnas: lo que
el CLI lee hoy y el nombre que correspondería tras el renombrado.

| Variable que lee el CLI hoy | Nombre tras el renombrado a Timepatch (pendiente) | Obligatoria | Valor |
|---|---|---|---|
| `TIMEPATCH_SSH_HOST` | `TIMEPATCH_SSH_HOST` | Sí | IP o host del VPS |
| `TIMEPATCH_SSH_USER` | `TIMEPATCH_SSH_USER` | Sí | Usuario SSH |
| `TIMEPATCH_WP_PATH` | `TIMEPATCH_WP_PATH` | Sí | Ruta de WordPress |
| `TIMEPATCH_DOMAIN` | `TIMEPATCH_DOMAIN` | Sí | Dominio del sitio |
| `TIMEPATCH_SSH_KEY` | `TIMEPATCH_SSH_KEY` | No* | Ruta de la llave privada |
| `TIMEPATCH_SSH_PORT` | `TIMEPATCH_SSH_PORT` | No (22) | Puerto SSH |
| `TIMEPATCH_BACKUP_DIR` | `TIMEPATCH_BACKUP_DIR` | No (`/var/backups`) | Directorio de respaldos |
| `TIMEPATCH_DATA_DIR` | `TIMEPATCH_DATA_DIR` | No (`./data`) | Dónde guardar planes y auditoría local |

\* `TIMEPATCH_SSH_KEY` es opcional en el código, pero en la práctica es
obligatoria: sin llave no hay autenticación por contraseña (el CLI no la
pide ni la acepta por chat). Nunca poner una contraseña en una variable
de entorno compartida.

Otras variables (no son de conexión, pero conviene conocerlas):

| Variable | Para qué |
|---|---|
| `GEMINI_API_KEY` | Diagnóstico con Gemini (desarrollo, $0). Nunca en archivos. |
| `ANTHROPIC_API_KEY` + `CLAUDE_ENABLED=true` | Diagnóstico con Claude. Solo con créditos del programa; hoy inactivo. Sin ambas a la vez, Claude no se enciende. |

### 5.2 Cómo configurarlas (en la máquina de Isaac, nunca en el repo)

```bash
export TIMEPATCH_SSH_HOST=203.0.113.10
export TIMEPATCH_SSH_USER=deploy
export TIMEPATCH_SSH_KEY=~/.ssh/timepatch_cliente_ed25519   # llave privada, nunca en el repo
export TIMEPATCH_WP_PATH=/var/www/mi-negocio.mx
export TIMEPATCH_DOMAIN=mi-negocio.mx
export TIMEPATCH_BACKUP_DIR=/var/backups         # opcional
export TIMEPATCH_SSH_PORT=22                    # opcional
```

(Reemplazar los valores de ejemplo por los reales del cliente. Los de
arriba son los del README, no un servidor real.)

## 6. Pasos para verificar la conexión

Hacerlos en orden; si un paso falla, no pasar al siguiente ni prometer
la primera revisión.

```bash
# 0. Compilar (una vez)
npm run build

# 1. SSH manual (sin Timepatch): confirma llave, usuario, host y puerto
ssh -i ~/.ssh/timepatch_cliente_ed25519 -p 22 deploy@203.0.113.10 'echo ok; php -v; which wp || echo "sin wp-cli"'

# 2. Chequeo de solo lectura con Timepatch (no cambia nada)
node dist/src/cli.js check --ssh

# 3. Diagnóstico (por reglas, sin IA; no cambia nada)
node dist/src/cli.js diagnose --ssh

# 4. Plan borrador (propuesta; NADA se ejecuta)
node dist/src/cli.js plan --ssh
# → anota el id del plan, p. ej. plan-274e80e9

# 5. Ver qué haría el plan, sin hacerlo
node dist/src/cli.js approve plan-274e80e9 --dry-run

# 6. Solo con aprobación explícita y registrada del cliente:
node dist/src/cli.js approve plan-274e80e9
node dist/src/cli.js execute plan-274e80e9

# 7. Ver la auditoría y los planes
node dist/src/cli.js audit
node dist/src/cli.js plans
node dist/src/cli.js status
```

Flujo completo: `check → diagnose → plan → approve [--dry-run] → execute`.
Si se intenta `execute` sin aprobar, el CLI se niega. El dry-run no
cambia el estado del plan.

## 7. Checklist "listo para conectar"

- [ ] IP/host, puerto y usuario SSH confirmados por el cliente.
- [ ] Llave pública añadida a `authorized_keys` en el servidor; llave
      privada solo en `~/.ssh/` de Isaac (permisos 600).
- [ ] `ssh ... 'echo ok'` manual funciona sin contraseña.
- [ ] Ruta de WordPress y dominio confirmados por el cliente.
- [ ] Directorio de respaldos definido (o anotado que no existe).
- [ ] Variables `TIMEPATCH_*` exportadas en la máquina de Isaac (nunca en el
      repo ni en archivos compartidos).
- [ ] `node dist/src/cli.js check --ssh` devuelve disco, uptime, PHP,
      SSL, WordPress y respaldos sin errores.
- [ ] `node dist/src/cli.js diagnose --ssh` devuelve hallazgos legibles.
- [ ] Quién aprueba los cambios y por qué canal está acordado por escrito.
- [ ] Ventana de cambios y "lo que no se toca" anotados por escrito.
- [ ] Carpeta local de trabajo del piloto creada (fuera del repo), con
      `data/` separada por cliente.

## 8. Qué falta para tener un VPS de prueba propio

- [ ] Resolver el registro de Oracle Cloud (tarjeta rechazada; tenancy aún
      no existe) o elegir otro proveedor para el VPS de prueba.
- [ ] Crear la instancia y anotar IP, usuario, llave y ruta de WordPress
      (o instalar WordPress en ella).
- [ ] Renombrar el CLI y las variables de `TIMEPATCH_*` a `TIMEPATCH_*` si
      Isaac quiere que el código use ya la marca Timepatch (hoy el código
      es `timepatch`; cambiarlo es una tarea de código, no solo de
      documentación).
- [ ] Cuando exista el VPS, verificar la conexión con la sección 6 y
      marcar este documento como verificado con fecha y datos reales.
