/**
 * Almacén de planes + puerta de aprobación + ejecutor.
 *
 * Flujo obligatorio:
 *   1. `plan` crea un plan en estado 'draft' (propuesta, nada ejecutado).
 *   2. `approve` lo pasa a 'approved' y registra quién y cuándo.
 *   3. `execute` SOLO corre si el plan está 'approved'. Si no, se niega.
 *   4. `execute` con dryRun=true muestra qué haría sin tocar nada y no
 *      cambia el estado del plan.
 *
 * En modo demo la ejecución es SIMULADA (no hay servidor real) y queda
 * registrada como `execute_simulated`. La ejecución real por SSH existe
 * (executeViaSsh) pero solo se llama detrás de esta misma puerta.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { Plan } from './types';
import { AuditLog, plansFile } from './audit';
import type { SshTarget } from './types';
import { Client } from 'ssh2';

export class PlanStore {
  private file: string;

  constructor(dataDir?: string) {
    this.file = plansFile(dataDir);
    if (!existsSync(this.file)) writeFileSync(this.file, '[]');
  }

  all(): Plan[] {
    return JSON.parse(readFileSync(this.file, 'utf-8')) as Plan[];
  }

  get(id: string): Plan | undefined {
    return this.all().find((p) => p.id === id);
  }

  save(plan: Plan): void {
    const plans = this.all().filter((p) => p.id !== plan.id);
    plans.push(plan);
    writeFileSync(this.file, JSON.stringify(plans, null, 2));
  }
}

export interface ApprovalResult {
  plan: Plan;
  executed: boolean;
  dryRun: boolean;
  /** Qué se habría hecho / qué se hizo, paso por paso. */
  stepsLog: string[];
}

/**
 * Aprueba un plan. Solo un humano (el cliente) puede hacerlo; el agente
 * nunca se auto-aprueba.
 */
export function approvePlan(store: PlanStore, audit: AuditLog, planId: string, approver: string): Plan {
  const plan = store.get(planId);
  if (!plan) throw new Error(`No existe el plan ${planId}.`);
  if (plan.status === 'executed') throw new Error(`El plan ${planId} ya se ejecutó; no se puede aprobar de nuevo.`);
  if (plan.status === 'approved') throw new Error(`El plan ${planId} ya estaba aprobado.`);
  plan.status = 'approved';
  plan.approvedAt = new Date().toISOString();
  plan.approvedBy = approver;
  store.save(plan);
  audit.append('plan_approved', plan.serverId, `Plan ${plan.id} aprobado por ${approver} (${plan.steps.length} pasos).`, plan.id, approver);
  return plan;
}

/**
 * Ejecuta un plan aprobado. Se niega si no está aprobado.
 * dryRun: muestra los pasos sin ejecutar nada y sin cambiar el estado.
 * simulate: ejecución simulada (modo demo, sin servidor real).
 */
export async function executePlan(
  store: PlanStore,
  audit: AuditLog,
  planId: string,
  opts: { dryRun?: boolean; simulate?: boolean; sshTarget?: SshTarget } = {},
): Promise<ApprovalResult> {
  const plan = store.get(planId);
  if (!plan) throw new Error(`No existe el plan ${planId}.`);
  if (plan.status === 'executed') throw new Error(`El plan ${planId} ya se ejecutó.`);
  if (plan.status !== 'approved') {
    throw new Error(
      `El plan ${planId} está en estado '${plan.status}'. Nada se ejecuta sin aprobación explícita: primero 'vigia approve ${planId}'.`,
    );
  }

  const stepsLog: string[] = [];
  if (opts.dryRun) {
    for (const s of plan.steps) {
      stepsLog.push(`[dry-run] [${s.risk}] ${s.title} — ${s.command}`);
    }
    audit.append('dry_run', plan.serverId, `Dry-run del plan ${plan.id}: ${plan.steps.length} pasos, ninguno ejecutado.`, plan.id);
    return { plan, executed: false, dryRun: true, stepsLog };
  }

  if (opts.simulate || !opts.sshTarget) {
    for (const s of plan.steps) {
      stepsLog.push(`[simulado] [${s.risk}] ${s.title} — ${s.command}`);
    }
    plan.status = 'executed';
    plan.executedAt = new Date().toISOString();
    store.save(plan);
    audit.append(
      'execute_simulated',
      plan.serverId,
      `Plan ${plan.id} ejecutado en modo SIMULADO (demo, sin servidor real): ${plan.steps.length} pasos.`,
      plan.id,
    );
    return { plan, executed: true, dryRun: false, stepsLog };
  }

  // Ejecución real por SSH, detrás de la misma puerta de aprobación.
  const results = await executeViaSsh(opts.sshTarget, plan);
  stepsLog.push(...results);
  plan.status = 'executed';
  plan.executedAt = new Date().toISOString();
  store.save(plan);
  audit.append('execute', plan.serverId, `Plan ${plan.id} ejecutado por SSH: ${plan.steps.length} pasos.`, plan.id);
  return { plan, executed: true, dryRun: false, stepsLog };
}

/** Ejecuta los pasos del plan por SSH, uno por uno, y registra la salida. */
export async function executeViaSsh(target: SshTarget, plan: Plan): Promise<string[]> {
  const { readFileSync } = await import('node:fs');
  const conn = new Client();
  const log: string[] = [];
  await new Promise<void>((resolve, reject) => {
    conn.on('ready', () => resolve()).on('error', reject).connect({
      host: target.host,
      port: target.port ?? 22,
      username: target.username,
      privateKey: target.privateKeyPath ? readFileSync(target.privateKeyPath) : undefined,
    });
  });
  try {
    for (const s of plan.steps) {
      if (s.command.startsWith('#')) {
        log.push(`[manual] [${s.risk}] ${s.title} — requiere acción humana, se omite en ejecución automática.`);
        continue;
      }
      const out = await new Promise<{ stdout: string; code: number }>((resolve, reject) => {
        conn.exec(s.command, (err, stream) => {
          if (err) return reject(err);
          let stdout = '';
          stream.on('data', (d: Buffer) => (stdout += d.toString()));
          stream.on('close', (code: number) => resolve({ stdout, code }));
        });
      });
      log.push(`[${out.code === 0 ? 'ok' : 'FALLO'}] [${s.risk}] ${s.title} — salida: ${out.stdout.trim().slice(0, 200)}`);
      if (out.code !== 0) {
        log.push(`ABORTADO en el paso ${s.id}. Revisar rollback: ${s.rollback}`);
        break;
      }
    }
  } finally {
    conn.end();
  }
  return log;
}
