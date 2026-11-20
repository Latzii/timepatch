/**
 * Punto de entrada de la librería Vigia.
 * El CLI vive en src/cli.ts; aquí se reexporta la API pública para
 * quien quiera usar Vigia desde otro programa de Node.
 */
export * from './types';
export { collectDemo, DEMO_SERVERS } from './collectors/demo';
export { collectViaSsh } from './collectors/ssh';
export { diagnose, diagnoseByRules, providerStatus, getProvider } from './diagnose';
export { buildPlan } from './plan';
export { AuditLog } from './audit';
export { PlanStore, approvePlan, executePlan } from './approval';
