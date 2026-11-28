# Mínimo privilegio SSH (R11)

Timepatch se conecta al servidor del cliente por SSH con una llave
dedicada. El principio es simple: **la llave solo puede hacer lo que
Timepatch necesita, y el usuario nunca es root**. Si la llave se filtra,
no sirve para entrar al servidor ni para escalar privilegios.

## Las tres capas

### 1. Usuario dedicado, sin root (lo hace cumplir el cliente)

En el lado de Timepatch, la conexión se rechaza si el usuario es `root`
(`validateSshTarget` en `src/ssh-hardening.ts`): el cliente de Timepatch
no se conecta como root bajo ninguna circunstancia. Los pasos del plan no
usan `sudo` (la denylist lo bloquea), así que root nunca es necesario.

En el servidor, crea un usuario dedicado sin privilegios:

```bash
sudo adduser --disabled-password --shell /usr/sbin/nologin timepatch
sudo mkdir -p /home/timepatch/.ssh && sudo chmod 700 /home/timepatch/.ssh
sudo chown -R timepatch:timepatch /home/timepatch/.ssh
```

El usuario necesita leer el sitio y ejecutar WP-CLI: dale acceso de
lectura/escritura solo a lo necesario (por ejemplo, pertenencia al grupo
del servidor web o ACLs sobre `/var/www/<sitio>` y `/var/backups`).
Nunca le des sudo.

### 2. Forced command: el guard (`scripts/timepatch-ssh-guard.sh`)

La llave pública se instala en `authorized_keys` con un `command`
forzado: cuando sshd recibe la llave, ejecuta el guard con el comando
pedido en `$SSH_ORIGINAL_COMMAND`. El guard valida el comando contra la
misma allowlist/denylist que el cliente (`src/policy.ts`) y solo entonces
lo ejecuta. Sin comando válido no hay shell.

```bash
sudo cp scripts/timepatch-ssh-guard.sh /usr/local/bin/timepatch-ssh-guard
sudo chmod 755 /usr/local/bin/timepatch-ssh-guard
```

La línea de `authorized_keys` (la genera `timepatch ssh-setup --pubkey
<ruta>`):

```
command="/usr/local/bin/timepatch-ssh-guard",no-port-forwarding,no-agent-forwarding,no-X11-forwarding,no-pty ssh-ed25519 AAAA... timepatch@cliente
```

- `command="..."`: la llave solo ejecuta el guard.
- `no-port-forwarding,no-agent-forwarding,no-X11-forwarding,no-pty`:
  la llave no puede reenviar puertos, ni usar el agente, ni abrir
  terminal interactiva.

Permisos:

```bash
sudo chmod 600 /home/timepatch/.ssh/authorized_keys
sudo chown timepatch:timepatch /home/timepatch/.ssh/authorized_keys
```

### 3. Llave privada con permisos 600/400 (lado del cliente)

La llave privada vive fuera del repo (variable `TIMEPATCH_SSH_KEY`) y
Timepatch se niega a usarla si otros usuarios pueden leerla (como hace
el cliente `ssh`):

```bash
ssh-keygen -t ed25519 -f ~/.ssh/timepatch_ed25519 -C "timepatch@cliente"
chmod 600 ~/.ssh/timepatch_ed25519
```

## Qué puede y qué no puede hacer la llave

| Puede | No puede |
|---|---|
| `df`, `uptime`, `php -v`, `openssl` (lectura) | Abrir una shell interactiva |
| `wp ... list/version/update/db export` | `sudo`, `rm -rf`, `chmod 777` |
| `tar` (crear y verificar respaldos) | Borrar respaldos o bases de datos |
| `certbot renew`, `systemctl reload/status` | Reenviar puertos o usar el agente SSH |
| `curl` de chequeo, `ls`, `find`, `grep` | Descargar y ejecutar código (`curl … \| sh`) |

La lista exacta está en `ALLOWED_PREFIXES` (`src/policy.ts`) y en el
guard (`scripts/timepatch-ssh-guard.sh`); un test
(`test/ssh-hardening.test.ts`) comprueba que ambas listas son iguales,
para que no se desincronicen.

## Verificación

```bash
# 1. La llave solo ejecuta lo permitido (esto debe funcionar):
ssh -i ~/.ssh/timepatch_ed25519 timepatch@servidor 'df -k /'

# 2. Esto debe ser DENEGADO por el guard (código 1, mensaje DENEGADO):
ssh -i ~/.ssh/timepatch_ed25519 timepatch@servidor 'rm -rf /'
ssh -i ~/.ssh/timepatch_ed25519 timepatch@servidor 'bash'

# 3. Chequeo de solo lectura de Timepatch:
TIMEPATCH_SSH_HOST=servidor TIMEPATCH_SSH_USER=timepatch \
  TIMEPATCH_SSH_KEY=~/.ssh/timepatch_ed25519 \
  TIMEPATCH_WP_PATH=/var/www/mi-negocio.mx TIMEPATCH_DOMAIN=mi-negocio.mx \
  node dist/src/cli.js check --ssh
```

## Limitaciones honestas

- El forced command se configura en el servidor del cliente: Timepatch
  no puede instalarlo por sí mismo. El cliente (o el piloto) debe seguir
  los pasos de arriba; `timepatch ssh-setup` imprime la línea lista.
- El guard valida el comando, pero la seguridad del servidor sigue
  dependiendo de sus propios permisos de archivos: si el usuario
  `timepatch` puede escribir en `/var/www`, un comando permitido podría
  escribir ahí. Por eso el usuario dedicado debe tener solo los permisos
  mínimos sobre el sitio y los respaldos.
- La inmutabilidad de la auditoría a nivel de sistema operativo sigue
  pendiente (R13): la auditoría es append-only por diseño, sin API de
  borrado.
