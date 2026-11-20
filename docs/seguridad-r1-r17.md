# Mapa de seguridad R1–R17 → MVP fase 2

Requisitos definidos en `docs/investigacion.md` §3.2. Estado verificado por
el coordinador el 2026-11-20 contra el código de fase 1 (commit `56deb1c`)
y actualizado el 2026-11-20 con el cierre de fase 2 (53 tests en verde:
24 de fase 1 + 29 nuevos en `test/security.test.ts`).

Estados: **Cumplido** | **Parcial** | **Pendiente** (fase 3).

| Req | Estado | Evidencia / nota |
|---|---|---|
| R1 Solo lectura por defecto | Cumplido | Colectores SSH solo ejecutan lectura (`df`, `uptime`, `php -v`, WP-CLI read, `openssl`). Ninguna herramienta de escritura existe fuera del ejecutor con puerta. |
| R2 Ninguna escritura sin aprobación registrada | Cumplido | `src/approval.ts`: `execute()` se niega si el plan no está aprobado; la aprobación queda en `audit` (JSONL) con plan, fecha y resultado. Matiz: el "quién" es el operador local del CLI; multiusuario pendiente. |
| R3 Allowlist en código, denegación por defecto | Cumplido | **Fase 2.** Módulo explícito `src/policy.ts`: `validateCommand`/`validatePlan` validan cada comando segmento a segmento contra `ALLOWED_PREFIXES` (wp, certbot, systemctl reload/status, tar, find, curl, df, ls, crontab -l, grep…); todo lo demás se rechaza por defecto. `approvePlan` y `executePlan` lo exigen; `buildPlan` se autovalida. Tests: `test/security.test.ts` → "R3/R4" (comandos generados pasan; verbos permitidos aceptados). |
| R4 Denegación absoluta (irreversible / fuera de alcance) | Cumplido | **Fase 2.** `DENY_PATTERNS` en `src/policy.ts`: rm recursivo/con comodín/sobre respaldos, DROP/DELETE/TRUNCATE, chmod 777 y chmod -R, pipe a shell, `$(curl…)`, backticks con comandos, scp, netcat, mkfs, dd, shutdown/reboot, sudo, eval, redirección a /etc|/root|/var/www|/home, curl -F/--post-file (exfiltración). Tests negativos en `test/security.test.ts` → "R3/R4" (17 comandos rechazados, incl. `rm -rf /`, `drop database`, `curl … | sh`, `scp` de un respaldo); `approvePlan` con paso malicioso se niega y audita `policy_rejected`. |
| R5 Aprobación sobre el cambio, no sobre el comando | Cumplido | El plan muestra por paso: título en lenguaje claro, descripción, riesgo y plan de vuelta atrás. El cliente aprueba el plan completo, no comandos sueltos. |
| R6 Aprobaciones raras y agrupadas | Cumplido | Una aprobación por plan (bundle con todos sus pasos). Las lecturas no piden aprobación. |
| R7 Dry-run obligatorio | Cumplido | **Fase 2.** `approvePlan` exige un evento `dry_run` registrado en la auditoría para ese plan; sin él se niega con el mensaje exacto de cómo hacerlo. El dry-run se permite sobre el borrador y no cambia su estado. `approve --dry-run` hace el dry-run antes de aprobar. Tests: `test/security.test.ts` → "R7" (approve sin dry-run negado; dry-run en borrador + approve OK; plan fallido no re-aprobable). Verificado en CLI: `approve` sin dry-run → exit 1 con el error R7. |
| R8 Respaldo verificado antes de cualquier cambio | Cumplido | **Fase 2.** Tras el paso de respaldo, `executeViaSsh` verifica en el servidor (`ls -t /tmp/timepatch-backup-*.tgz`, `test -s` y `tar -tzf`); en simulado se simula la verificación y se registra. Si falla: evento `backup_failed`, plan marcado `failed` y no se continúa. Tests: `test/security.test.ts` → "R8" (verificado OK y no verificado → fallido sin ejecutar lo demás). Limitación honesta: la verificación real solo se podrá probar contra un VPS real; en demo es simulada. |
| R9 Vuelta atrás definida + rollback automático | Cumplido | **Fase 2.** Tras ejecutar, `checkSiteHealth` comprueba HTTP 200 en `siteUrl`; si falla, se ejecutan los rollbacks (en orden inverso, solo los ejecutables según la política; si no hay comando de rollback, se indica restaurar el respaldo) y el plan queda `failed`, con eventos `health_check_failed` y `rollback`. En simulado se simula el chequeo. Tests: `test/security.test.ts` → "R9" (salud fallida → fallido + rollback auditado; salud OK; `checkSiteHealth` con 200/500/error de red). Limitación honesta: el chequeo real y el rollback real por SSH solo se podrán probar contra un VPS real. |
| R10 Staging primero | Cumplido | **Fase 2.** El colector SSH detecta staging (ruta `*-staging` o `staging.<dominio>` con HTTP 200) y registra `stagingDetected` + detalle en el reporte (`ServerReport.staging`); el demo lo trae (sano: sí; problemas: no). Si no hay staging, `buildPlan` sube un nivel el riesgo de los pasos de actualización (core/plugins/temas) y lo advierte en `riskNote`, visible en el CLI. Tests: `test/security.test.ts` → "R10". |
| R11 Mínimo privilegio SSH | Parcial | Colectores de solo lectura; README recomienda usuario/llave por sitio. Pendiente: documentar `forced command` y hacer cumplir no-root en el conector. |
| R12 Secretos fuera del modelo y de los logs | Cumplido | Llaves solo por variables de entorno (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`); grep verifica que no hay llaves en el repo. Advertencia del tier gratuito de Gemini (el contenido se usa para mejorar productos de Google) documentada en `investigacion.md` §7: por Gemini solo metadatos/resúmenes, nunca secretos ni datos de clientes. |
| R13 Auditoría completa e inmutable | Cumplido | `src/audit.ts`: JSONL append-only con timestamp, actor, sitio, evento, resultado y plan asociado. Sin API de borrado. Nuevos eventos de fase 2: `plan_failed`, `plan_aborted`, `policy_rejected`, `suspicious_input`, `backup_verified`, `backup_failed`, `health_check`, `health_check_failed`, `rollback`, `circuit_breaker`. Matiz: inmutabilidad a nivel de SO pendiente. |
| R14 Defensa contra prompt injection | Cumplido | **Fase 2.** Hook explícito en `src/policy.ts` (`scanForInjection`, 17 patrones: "ignora instrucciones", "ejecuta…", comandos embebidos, `[SYSTEM]`, pipes a shell, cambio de rol…) y `sanitizeDiagnosis` en `src/diagnose/index.ts`: todo diagnóstico (reglas/Gemini/Claude) se valida antes de usarse; si es sospechoso se neutraliza (`[contenido neutralizado]`), se marca `injectionFlagged` y el CLI lo registra como `suspicious_input` en auditoría. La defensa estructural se mantiene: el modelo nunca emite comandos. Tests: `test/security.test.ts` → "R14". |
| R15 Límites por tarea y cortacircuito | Cumplido | **Fase 2.** `src/policy.ts`: `MAX_STEPS = 12` (validado en `validatePlan` y en `buildPlan`), `STEP_TIMEOUT_MS = 120_000` por paso en ejecución SSH (`withTimeout`), y `CircuitBreaker`: tras 3 fallos/denegaciones seguidas se dispara y bloquea nuevas ejecuciones hasta un éxito o reinicio manual, con evento `circuit_breaker` en auditoría. Tests: `test/security.test.ts` → "R15" (plan de 13 pasos rechazado; breaker a los 3 fallos; timeout; 3 ejecuciones fallidas seguidas bloquean la 4ª). |
| R16 Blast radius de un sitio | Cumplido | Todo plan es de un solo `serverId`; no existe ninguna ruta de escritura multi-sitio. |
| R17 Transparencia en tiempo real + parada | Cumplido | **Fase 2.** `executePlan` acepta `onProgress` y el CLI imprime cada paso en vivo según se ejecuta (ya no solo al final). Parada limpia: `StopController` (global `stopController`) — el CLI lo activa con SIGINT (un segundo Ctrl+C fuerza la salida) y también se puede parar con un archivo de parada (`TIMEPATCH_STOP_FILE`); la ejecución se aborta entre pasos, registra `plan_aborted` y deja el plan en estado `aborted`, nunca `executed`. Tests: `test/security.test.ts` → "R17" (progreso en orden; parada antes de ejecutar; archivo de parada; controlador global). |

## Resumen
- Cumplidos: R1, R2, R3, R4, R5, R6, R7, R8, R9, R10, R12, R13, R14, R15, R16, R17 (16)
- Parciales: R11 (1)
- Pendientes: ninguno

Fase 2 cierra las 8 brechas que quedaban (R3, R4, R7, R8, R9, R10, R14, R15,
R17). Solo queda R11 en parcial (mínimo privilegio SSH: `forced command` y
no-root, para fase 3). Lo que sigue siendo solo probable en simulado hasta
tener un VPS real: la verificación real del respaldo (R8) y el chequeo de
salud + rollback reales por SSH (R9); el código existe en `executeViaSsh`
y está cubierto por tests en modo simulado, pero no se ha corrido contra
un servidor de verdad (el CLI sigue ejecutando en simulado en demo).
