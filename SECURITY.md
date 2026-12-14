# Política de seguridad

Timepatch vigila servidores y sitios WordPress de negocios pequeños. La
seguridad del propio proyecto es parte del servicio.

## Reportar una vulnerabilidad

Escríbenos a **soporte@timepatch.dev** con el detalle del problema y, si
puedes, los pasos para reproducirlo. No publiques el reporte en un issue
público hasta que lo hayamos revisado.

- Acusamos recibo en un plazo máximo de 3 días hábiles.
- No tomamos represalias contra quien reporta de buena fe.
- El contacto también está publicado en
  https://timepatch.dev/.well-known/security.txt

## Alcance

- Este repositorio y el sitio https://timepatch.dev
- El agente de revisión (solo lectura por defecto; nada se ejecuta sin
  aprobación del cliente)

## Buenas prácticas del proyecto

- Sin secretos en el repositorio: `.env`, llaves y `data/` están fuera por
  `.gitignore`.
- Dependencias mínimas y actualizadas con Dependabot.
- Análisis estático con CodeQL en cada push y pull request.
