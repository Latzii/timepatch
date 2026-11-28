#!/usr/bin/env bash
# timepatch-ssh-guard — forced command para la llave SSH de Timepatch (R11).
#
# Instalación en el servidor (ver docs/ssh-minimo-privilegio.md):
#   1. Copiar este archivo a /usr/local/bin/timepatch-ssh-guard (root).
#   2. chmod 755 /usr/local/bin/timepatch-ssh-guard
#   3. En ~/.ssh/authorized_keys del usuario dedicado, anteponer a la llave:
#      command="/usr/local/bin/timepatch-ssh-guard",no-port-forwarding,no-agent-forwarding,no-X11-forwarding,no-pty
#
# Cuando sshd recibe la llave, ejecuta este script con el comando pedido en
# $SSH_ORIGINAL_COMMAND. El script valida el comando contra la misma
# allowlist/denylist que el cliente (src/policy.ts) y solo entonces lo
# ejecuta. Sin comando válido no hay shell: la llave no sirve para entrar
# al servidor, solo para los comandos que Timepatch necesita.
#
# La allowlist de abajo debe mantenerse igual que ALLOWED_PREFIXES en
# src/policy.ts; hay un test que lo comprueba (test/ssh-hardening.test.ts).

set -u

# Prefijos permitidos (un segmento debe empezar por uno de ellos).
ALLOWED=(
  'wp ' 'certbot ' 'systemctl reload ' 'systemctl status ' 'systemctl is-active '
  'tar ' 'find ' 'curl ' 'df ' 'ls ' 'crontab -l' 'grep ' 'echo ' 'test ' 'stat '
  'head ' 'tail ' 'du ' 'free ' 'uptime ' 'php ' 'openssl '
)

deny() {
  echo "timepatch-ssh-guard: DENEGADO (R11/R4): $1" >&2
  exit 1
}

cmd="${SSH_ORIGINAL_COMMAND:-}"
[ -n "$cmd" ] || deny "comando vacío (sin SSH_ORIGINAL_COMMAND)"

# Denylist sobre el comando completo: backticks y sustituciones de comando
# con descarga/red/shell. $(date ...) está permitido: lo usan los respaldos.
case "$cmd" in
  *'`'*) deny "backticks no permitidos" ;;
  *'$('curl*|*'$('wget*|*'$('nc*|*'$('sh*|*'$('bash*|*'$('rm*|*'$('sudo*|*'$('chmod*) deny "sustitución de comando con descarga/red/destrucción" ;;
  *'| sh'*|*'|sh'*|*'| bash'*|*'|bash'*) deny "pipe a shell no permitido" ;;
esac

# Dividir en segmentos por &&, ||, ; y | y validar cada uno.
segments="$(printf '%s' "$cmd" | sed -e 's/&&/\n/g' -e 's/||/\n/g' -e 's/;/\n/g' -e 's/|/\n/g')"

while IFS= read -r seg; do
  # Quitar espacios iniciales.
  seg="${seg#"${seg%%[! ]*}"}"
  [ -n "$seg" ] || continue

  # Denylist por segmento (R4): lo irreversible, la exfiltración y la
  # escalada no tienen vía de ejecución, aunque el prefijo pareciera válido.
  case "$seg" in
    *rm\ -*r*|*rm\ *backup*|*rm\ */var/backups*) deny "rm recursivo o sobre respaldos: $seg" ;;
    *rm\ *\**) deny "rm con comodín: $seg" ;;
    *drop\ database*|*drop\ table*|*DROP\ DATABASE*|*DROP\ TABLE*) deny "DROP de base de datos: $seg" ;;
    *delete\ from*|*DELETE\ FROM*) deny "DELETE FROM: $seg" ;;
    *truncate\ *|*TRUNCATE\ *) deny "TRUNCATE: $seg" ;;
    *chmod\ 777*|*chmod\ -R*) deny "chmod 777 o recursivo: $seg" ;;
    *sudo*|*eval\ *) deny "sudo/eval: $seg" ;;
    *scp\ *|*nc\ -*|*mkfs*|*dd\ if=*|*shutdown*|*reboot*|*poweroff*) deny "comando fuera de alcance: $seg" ;;
    *curl\ *-F*|*curl\ *--post-file*|*wget\ *--post-file*) deny "subida de archivos por HTTP: $seg" ;;
    *'> /etc'*|*'>/etc'*|*'> /root'*|*'>/root'*|*'> /var/www'*|*'>/var/www'*|*'> /home'*|*'>/home'*) deny "redirección a rutas del sistema: $seg" ;;
  esac

  # Allowlist por segmento: debe empezar con un prefijo permitido.
  allowed=0
  for prefix in "${ALLOWED[@]}"; do
    case "$prefix" in
      *' ') # el prefijo ya termina en espacio: el segmento debe empezar por él
        case "$seg" in "$prefix"*) allowed=1 ;; esac ;;
      *) # prefijo sin espacio final ('crontab -l'): igual o seguido de espacio
        case "$seg" in "$prefix"|"$prefix "*) allowed=1 ;; esac ;;
    esac
    [ "$allowed" -eq 1 ] && break
  done
  [ "$allowed" -eq 1 ] || deny "fuera de allowlist: $seg"
done <<EOF
$segments
EOF

# Todo validado: ejecutar el comando pedido (sin shell interactiva).
exec bash -c "$cmd"
