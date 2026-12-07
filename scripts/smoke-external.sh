#!/usr/bin/env bash
# Smoke manual de fase 4: chequeo externo contra sitios públicos reales.
# Los tests automatizados (npm test) NO tocan la red; este script sí, y
# es la única verificación en vivo. No forma parte del CI: se corre a mano.
# Salida esperada: timepatch.dev y wordpress.org responden 200 con SSL
# vigente; el dominio inventado sale como "SIN RESPUESTA" sin tumbar el script.
set -u
cd "$(dirname "$0")/.." || exit 1

npm run build >/dev/null || { echo "build falló"; exit 1; }

echo "=== timepatch.dev ==="
node dist/src/cli.js check https://timepatch.dev

echo
echo "=== wordpress.org (JSON) ==="
node dist/src/cli.js check https://wordpress.org --json | head -60

echo
echo "=== dominio que no existe (debe salir SIN RESPUESTA, sin error) ==="
node dist/src/cli.js check https://este-sitio-no-existe-xyz123.mx

echo
echo "Smoke terminado."
