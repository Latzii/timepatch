/**
 * Punto de entrada de la librería Timepatch.
 * El CLI vive en src/cli.ts; aquí se reexporta la API pública para
 * quien quiera usar Timepatch desde otro programa de Node.
 */
export * from './types';
export { collectDemo, DEMO_SERVERS } from './collectors/demo';
export { collectViaSsh } from './collectors/ssh';
export { diagnose, diagnoseByRules, providerStatus, getProvider, sanitizeDiagnosis } from './diagnose';
export { buildPlan } from './plan';
export { AuditLog } from './audit';
export { PlanStore, approvePlan, executePlan, executeViaSsh, checkSiteHealth, stopController, StopController, executionBreaker, resetExecutionBreaker, withTimeout } from './approval';
export { validateCommand, validatePlan, scanForInjection, CircuitBreaker, MAX_STEPS, STEP_TIMEOUT_MS, MAX_CONSECUTIVE_FAILURES } from './policy';
export { shellQuote, quoteIfNeeded, validateSshTarget, validateSshTargetOrThrow, readPrivateKey, buildAuthorizedKeysLine, SSH_GUARD_DEFAULT_PATH } from './ssh-hardening';
