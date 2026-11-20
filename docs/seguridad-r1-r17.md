# Mapa de seguridad R1–R17 → MVP fase 1

Requisitos definidos en `docs/investigacion.md` §3.2. Estado verificado por el
coordinador el 2026-11-20 contra el código de fase 1 (commit `56deb1c`).

Estados: **Cumplido** | **Parcial** | **Pendiente** (fase 2).

| Req | Estado | Evidencia / nota |
|---|---|---|
| R1 Solo lectura por defecto | Cumplido | Colectores SSH solo ejecutan lectura (`df`, `uptime`, `php -v`, WP-CLI read, `openssl`). Ninguna herramienta de escritura existe fuera del ejecutor con puerta. |
| R2 Ninguna escritura sin aprobación registrada | Cumplido | `src/approval.ts`: `execute()` se niega si el plan no está aprobado; la aprobación queda en `audit` (JSONL) con plan, fecha y resultado. Matiz: el "quién" es el operador local del CLI; multiusuario pendiente. |
| R3 Allowlist en código, denegación por defecto | Parcial | Los pasos de arreglo solo se generan desde constructores fijos en `src/plan.ts`; el modelo nunca emite comandos ejecutables. Falta un módulo explícito de allowlist/denylist en código. |
| R4 Denegación absoluta (irreversible / fuera de alcance) | Parcial | El constructor de planes nunca genera borrar respaldos, borrar BD ni exfiltrar. Falta la regla `deny` explícita que lo bloquee aunque alguien lo pida. |
| R5 Aprobación sobre el cambio, no sobre el comando | Cumplido | El plan muestra por paso: título en lenguaje claro, descripción, riesgo y plan de vuelta atrás. El cliente aprueba el plan completo, no comandos sueltos. |
| R6 Aprobaciones raras y agrupadas | Cumplido | Una aprobación por plan (bundle con todos sus pasos). Las lecturas no piden aprobación. |
| R7 Dry-run obligatorio | Parcial | `execute --dry-run` muestra los pasos sin ejecutar nada y no cambia el estado (cubierto por tests). Pendiente: hacer el dry-run un paso previo obligatorio antes de `approve` en el CLI. |
| R8 Respaldo verificado antes de cualquier cambio | Parcial | El respaldo es siempre el primer paso de todo plan con cambios (`src/plan.ts`). Pendiente: verificación de integridad del respaldo (hoy se crea, no se verifica). |
| R9 Vuelta atrás definida + rollback automático | Parcial | Cada paso lleva su `rollback` en texto. Pendiente: chequeo de salud post-cambio (HTTP 200) con rollback automático si falla. |
| R10 Staging primero | Pendiente | No implementado en fase 1. El plan no menciona staging. Fase 2: detectar si existe staging y reflejarlo en el riesgo. |
| R11 Mínimo privilegio SSH | Parcial | Colectores de solo lectura; README recomienda usuario/llave por sitio. Pendiente: documentar `forced command` y hacer cumplir no-root en el conector. |
| R12 Secretos fuera del modelo y de los logs | Cumplido | Llaves solo por variables de entorno (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`); grep verifica que no hay llaves en el repo. Advertencia del tier gratuito de Gemini (el contenido se usa para mejorar productos de Google) documentada en `investigacion.md` §7: por Gemini solo metadatos/resúmenes, nunca secretos ni datos de clientes. |
| R13 Auditoría completa e inmutable | Cumplido | `src/audit.ts`: JSONL append-only con timestamp, actor, sitio, evento, resultado y plan asociado. Sin API de borrado. Matiz: inmutabilidad a nivel de SO pendiente. |
| R14 Defensa contra prompt injection | Parcial | Mitigación estructural: la salida del modelo nunca se ejecuta (los pasos los construye el código). Falta el hook explícito de validación y el registro de intentos. |
| R15 Límites por tarea y cortacircuito | Pendiente | No implementado en fase 1. Fase 2: máximo de pasos/tiempo por tarea y parada tras denegaciones seguidas. |
| R16 Blast radius de un sitio | Cumplido | Todo plan es de un solo `serverId`; no existe ninguna ruta de escritura multi-sitio. |
| R17 Transparencia en tiempo real + parada | Parcial | El CLI muestra los pasos y la auditoría registra cada evento. Pendiente: progreso en vivo y botón de parada (el CLI de fase 1 es síncrono). |

## Resumen
- Cumplidos: R1, R2, R5, R6, R12, R13, R16 (7)
- Parciales: R3, R4, R7, R8, R9, R11, R14, R17 (8)
- Pendientes: R10, R15 (2)

Ningún pendiente bloquea la fase 1: el núcleo de seguridad (solo lectura,
aprobación con registro, dry-run, respaldo primero, auditoría) está
implementado y probado. Los pendientes son el trabajo definido de la fase 2.
