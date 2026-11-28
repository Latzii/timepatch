/**
 * Almacén de planes + puerta de aprobación + ejecutor.
 *
 * Flujo obligatorio:
 *   1. `plan` crea un plan en estado 'draft' (propuesta, nada ejecutado).
 *   2. Dry-run previo OBLIGATORIO (R7): `approve` se niega si no hay un
 *      dry-run registrado en la auditoría para ese plan. El dry-run se
 *      puede hacer sobre el borrador (`execute --dry-run` o
 *      `approve --dry-run`, que lo hace antes de aprobar) y no cambia
 *      el estado del plan.
 *   3. `approve` lo pasa a 'approved' y registra quién y cuándo. Antes
 *      verifica que todos los comandos pasen la política (R3/R4).
 *   4. `execute` SOLO corre si el plan está 'approved'. Si no, se niega.
 *   5. Tras el paso de respaldo, se verifica la integridad del respaldo
 *      (R8); tras ejecutar, se comprueba la salud del sitio (HTTP 200) y
 *      si falla se ejecuta el rollback automático (R9). El progreso se
 *      imprime en vivo y la ejecución se puede parar limpiamente (R17).
 *
 * En modo demo la ejecución es SIMULADA (no hay servidor real) y queda
 * registrada como `execute_simulated`. La ejecución real por SSH existe
 * (executeViaSsh) pero solo se llama detrás de esta misma puerta.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { Plan, PlanStep } from './types';
import { AuditLog, plansFile } from './audit';
import type { SshTarget } from './types';
import { Client } from 'ssh2';
import {
  CircuitBreaker,
  HEALTH_CHECK_TIMEOUT_MS,
  STEP_TIMEOUT_MS,
  executableRollback,
  validateCommand,
  validatePlan,
} from './policy';
import { quoteIfNeeded, readPrivateKey, shellQuote, validateSshTargetOrThrow } from './ssh-hardening';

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
  /** true si la ejecución se abortó por parada limpia (R17). */
  aborted?: boolean;
  /** Qué se habría hecho / qué se hizo, paso por paso. */
  stepsLog: string[];
}

/* ------------------------------------------------------------------ */
/* Parada limpia (R17)                                                 */
/* ------------------------------------------------------------------ */

/**
 * Control de parada: el CLI lo activa con SIGINT y la ejecución lo
 * consulta entre pasos. También se puede parar con un archivo de parada
 * (TIMEPATCH_STOP_FILE): si el archivo existe, la ejecución se aborta
 * entre pasos. La parada nunca deja el plan como ejecutado: queda
 * 'aborted' y se registra en auditoría.
 */
export class StopController {
  private stopped = false;

  requestStop(): void {
    this.stopped = true;
  }

  reset(): void {
    this.stopped = false;
  }

  isStopped(): boolean {
    if (this.stopped) return true;
    const file = process.env.TIMEPATCH_STOP_FILE;
    return file ? existsSync(file) : false;
  }
}

/** Controlador global que usa el CLI (SIGINT) y el ejecutor. */
export const stopController = new StopController();

/* ------------------------------------------------------------------ */
/* Cortacircuito (R15)                                                 */
/* ------------------------------------------------------------------ */

/** Cortacircuito compartido: 3 fallos/denegaciones seguidas y se para todo. */
export const executionBreaker = new CircuitBreaker();

export function resetExecutionBreaker(): void {
  executionBreaker.reset();
}

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

/** Rechaza si la promesa no se resuelve en `ms` (timeout por paso, R15). */
export function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout (${ms} ms) en ${label}`)), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

/**
 * Chequeo de salud post-cambio (R9): el sitio debe responder HTTP 200.
 * `fetchImpl` es inyectable para tests.
 */
export async function checkSiteHealth(siteUrl: string, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), HEALTH_CHECK_TIMEOUT_MS);
    try {
      const res = await fetchImpl(siteUrl, { method: 'GET', signal: ctrl.signal });
      return res.status === 200;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return false;
  }
}

function hasDryRun(audit: AuditLog, planId: string): boolean {
  return audit.readAll().some((e) => e.type === 'dry_run' && e.planId === planId);
}

function failPlan(store: PlanStore, audit: AuditLog, plan: Plan, reason: string): Plan {
  plan.status = 'failed';
  store.save(plan);
  executionBreaker.recordFailure();
  audit.append('plan_failed', plan.serverId, `Plan ${plan.id} marcado como FALLIDO: ${reason}`, plan.id);
  return plan;
}

function abortPlan(store: PlanStore, audit: AuditLog, plan: Plan, reason: string): Plan {
  plan.status = 'aborted';
  store.save(plan);
  audit.append('plan_aborted', plan.serverId, `Plan ${plan.id} ABORTADO (parada limpia): ${reason}`, plan.id);
  return plan;
}

/**
 * Aprueba un plan. Solo un humano (el cliente) puede hacerlo; el agente
 * nunca se auto-aprueba. Exige (R7) un dry-run previo registrado en la
 * auditoría para ese plan y (R3/R4) que todos los comandos pasen la
 * política; si no, se niega y lo registra.
 */
export function approvePlan(store: PlanStore, audit: AuditLog, planId: string, approver: string): Plan {
  const plan = store.get(planId);
  if (!plan) throw new Error(`No existe el plan ${planId}.`);
  if (plan.status === 'executed') throw new Error(`El plan ${planId} ya se ejecutó; no se puede aprobar de nuevo.`);
  if (plan.status === 'approved') throw new Error(`El plan ${planId} ya estaba aprobado.`);
  if (plan.status === 'failed' || plan.status === 'aborted') {
    throw new Error(`El plan ${planId} está en estado '${plan.status}'; no se puede aprobar. Genera un plan nuevo.`);
  }
  const validation = validatePlan(plan);
  if (!validation.ok) {
    const detail = validation.rejections.map((r) => `${r.stepId} (${r.title}): ${r.reason}`).join('; ');
    audit.append('policy_rejected', plan.serverId, `Aprobación denegada por política (R3/R4): ${detail}`, plan.id, approver);
    executionBreaker.recordFailure();
    throw new Error(`El plan ${planId} no pasa la política de comandos y no se puede aprobar: ${detail}`);
  }
  if (!hasDryRun(audit, planId)) {
    throw new Error(
      `El plan ${planId} no tiene un dry-run previo registrado (R7). Primero ejecuta: timepatch approve ${planId} --dry-run`,
    );
  }
  plan.status = 'approved';
  plan.approvedAt = new Date().toISOString();
  plan.approvedBy = approver;
  store.save(plan);
  audit.append('plan_approved', plan.serverId, `Plan ${plan.id} aprobado por ${approver} (${plan.steps.length} pasos).`, plan.id, approver);
  return plan;
}

export interface ExecuteOptions {
  dryRun?: boolean;
  simulate?: boolean;
  sshTarget?: SshTarget;
  /** Se llama con cada línea de progreso en tiempo real (R17). */
  onProgress?: (line: string) => void;
  /** Chequeo de salud inyectable (tests); por defecto, fetch real o simulado OK. */
  healthCheck?: () => Promise<boolean>;
  /** Verificación de respaldo inyectable (tests); por defecto, OK en simulado. */
  backupCheck?: () => Promise<boolean>;
  stepTimeoutMs?: number;
  stop?: StopController;
}

/**
 * Ejecuta un plan aprobado. Se niega si no está aprobado.
 * dryRun: muestra los pasos sin ejecutar nada y no cambia el estado;
 *   se permite sobre un borrador (es el paso previo obligatorio a aprobar, R7).
 * simulate: ejecución simulada (modo demo, sin servidor real).
 */
export async function executePlan(
  store: PlanStore,
  audit: AuditLog,
  planId: string,
  opts: ExecuteOptions = {},
): Promise<ApprovalResult> {
  const plan = store.get(planId);
  if (!plan) throw new Error(`No existe el plan ${planId}.`);
  if (plan.status === 'executed') throw new Error(`El plan ${planId} ya se ejecutó.`);

  const stop = opts.stop ?? stopController;
  const stepsLog: string[] = [];
  const push = (line: string): void => {
    stepsLog.push(line);
    opts.onProgress?.(line);
  };

  if (opts.dryRun) {
    if (plan.status !== 'draft' && plan.status !== 'approved') {
      throw new Error(`El plan ${planId} está en estado '${plan.status}'; no se le puede hacer dry-run.`);
    }
    const validation = validatePlan(plan);
    if (!validation.ok) {
      const detail = validation.rejections.map((r) => `${r.stepId}: ${r.reason}`).join('; ');
      audit.append('policy_rejected', plan.serverId, `Dry-run denegado por política (R3/R4): ${detail}`, plan.id);
      executionBreaker.recordFailure();
      throw new Error(`El plan ${planId} no pasa la política de comandos: ${detail}`);
    }
    for (const s of plan.steps) {
      push(`[dry-run] [${s.risk}] ${s.title} — ${s.command}`);
    }
    audit.append('dry_run', plan.serverId, `Dry-run del plan ${plan.id}: ${plan.steps.length} pasos, ninguno ejecutado.`, plan.id);
    return { plan, executed: false, dryRun: true, stepsLog };
  }

  if (plan.status !== 'approved') {
    throw new Error(
      `El plan ${planId} está en estado '${plan.status}'. Nada se ejecuta sin aprobación explícita: primero 'timepatch approve ${planId} --dry-run'.`,
    );
  }
  // La ejecución real solo corre contra el servidor del plan: un plan del
  // demo (u otro servidor) nunca se ejecuta por SSH en un destino distinto.
  if (opts.sshTarget && plan.serverId !== opts.sshTarget.host) {
    throw new Error(
      `El plan ${planId} es del servidor ${plan.serverId} y no coincide con el destino SSH ${opts.sshTarget.host}. ` +
        `Genera el plan con un chequeo --ssh de ese servidor antes de ejecutarlo.`,
    );
  }
  if (executionBreaker.isTripped()) {
    audit.append(
      'circuit_breaker',
      plan.serverId,
      `Ejecución bloqueada por cortacircuito (R15): ${executionBreaker.failures} fallos/denegaciones seguidas.`,
      plan.id,
    );
    throw new Error(
      `Cortacircuito activo (R15): ${executionBreaker.failures} fallos/denegaciones seguidas. Revisa la auditoría antes de reintentar.`,
    );
  }
  const validation = validatePlan(plan);
  if (!validation.ok) {
    const detail = validation.rejections.map((r) => `${r.stepId}: ${r.reason}`).join('; ');
    audit.append('policy_rejected', plan.serverId, `Ejecución denegada por política (R3/R4): ${detail}`, plan.id);
    executionBreaker.recordFailure();
    throw new Error(`El plan ${planId} no pasa la política de comandos: ${detail}`);
  }

  if (opts.simulate || !opts.sshTarget) {
    if (stop.isStopped()) {
      abortPlan(store, audit, plan, 'parada solicitada antes de empezar');
      return { plan, executed: false, dryRun: false, aborted: true, stepsLog };
    }
    const executedSteps: PlanStep[] = [];
    for (const s of plan.steps) {
      if (stop.isStopped()) {
        abortPlan(store, audit, plan, `parada solicitada entre pasos (último paso completado: ${executedSteps.at(-1)?.id ?? 'ninguno'})`);
        return { plan, executed: false, dryRun: false, aborted: true, stepsLog };
      }
      if (s.command.trim().startsWith('#')) {
        push(`[manual] [${s.risk}] ${s.title} — requiere acción humana, se omite en ejecución automática.`);
        continue;
      }
      push(`[simulado] [${s.risk}] ${s.title} — ${s.command}`);
      executedSteps.push(s);
      // R8: verificación de integridad del respaldo tras crearlo.
      if (s.title.startsWith('Respaldo')) {
        const ok = opts.backupCheck ? await opts.backupCheck() : true;
        if (!ok) {
          audit.append('backup_failed', plan.serverId, `Respaldo del plan ${plan.id} NO verificado (simulado): archivo ausente, vacío o tar inválido.`, plan.id);
          failPlan(store, audit, plan, 'la verificación del respaldo falló');
          return { plan, executed: false, dryRun: false, stepsLog };
        }
        audit.append('backup_verified', plan.serverId, `Respaldo del plan ${plan.id} verificado (simulado): existe, no está vacío y el tar es válido.`, plan.id);
        push('[respaldo verificado (simulado)] existe, no está vacío y el tar es válido.');
      }
    }
    // R9: chequeo de salud post-cambio (simulado) con rollback.
    if (plan.siteUrl) {
      const healthy = opts.healthCheck ? await opts.healthCheck() : true;
      audit.append('health_check', plan.serverId, `Chequeo de salud (simulado) de ${plan.siteUrl}: ${healthy ? 'HTTP 200' : 'FALLO'}.`, plan.id);
      if (!healthy) {
        audit.append('health_check_failed', plan.serverId, `El sitio ${plan.siteUrl} no responde HTTP 200 tras los cambios (simulado). Rollback automático.`, plan.id);
        for (const s of [...executedSteps].reverse()) {
          const rb = executableRollback(s.rollback);
          push(`[rollback] [${s.id}] ${s.title} — ${rb ?? 'restaurar el respaldo completo'}`);
        }
        audit.append('rollback', plan.serverId, `Rollback automático del plan ${plan.id} (simulado): ${executedSteps.length} paso(s) revertidos.`, plan.id);
        failPlan(store, audit, plan, 'chequeo de salud post-cambio fallido; rollback ejecutado');
        return { plan, executed: false, dryRun: false, stepsLog };
      }
      push(`[salud OK (simulado)] ${plan.siteUrl} responde HTTP 200.`);
    }
    plan.status = 'executed';
    plan.executedAt = new Date().toISOString();
    store.save(plan);
    executionBreaker.recordSuccess();
    audit.append(
      'execute_simulated',
      plan.serverId,
      `Plan ${plan.id} ejecutado en modo SIMULADO (demo, sin servidor real): ${plan.steps.length} pasos.`,
      plan.id,
    );
    return { plan, executed: true, dryRun: false, stepsLog };
  }

  // Ejecución real por SSH, detrás de la misma puerta de aprobación.
  const result = await executeViaSsh(opts.sshTarget, plan, {
    audit,
    onProgress: push,
    stepTimeoutMs: opts.stepTimeoutMs,
    healthCheck: opts.healthCheck,
    stop,
  });
  if (result.aborted) {
    abortPlan(store, audit, plan, result.reason ?? 'parada solicitada durante la ejecución SSH');
    return { plan, executed: false, dryRun: false, aborted: true, stepsLog };
  }
  if (result.failed) {
    failPlan(store, audit, plan, result.reason ?? 'fallo en ejecución SSH');
    return { plan, executed: false, dryRun: false, stepsLog };
  }
  plan.status = 'executed';
  plan.executedAt = new Date().toISOString();
  store.save(plan);
  executionBreaker.recordSuccess();
  audit.append('execute', plan.serverId, `Plan ${plan.id} ejecutado por SSH: ${plan.steps.length} pasos.`, plan.id);
  return { plan, executed: true, dryRun: false, stepsLog };
}

export interface SshExecutionOptions {
  audit?: AuditLog;
  onProgress?: (line: string) => void;
  stepTimeoutMs?: number;
  healthCheck?: () => Promise<boolean>;
  stop?: StopController;
}

export interface SshExecutionResult {
  log: string[];
  failed: boolean;
  aborted: boolean;
  reason?: string;
}

function execSshCommand(conn: Client, command: string): Promise<{ stdout: string; stderr: string; code: number }> {
  return new Promise((resolve, reject) => {
    conn.exec(command, (err, stream) => {
      if (err) return reject(err);
      let stdout = '';
      let stderr = '';
      stream.on('data', (d: Buffer) => (stdout += d.toString()));
      stream.stderr.on('data', (d: Buffer) => (stderr += d.toString()));
      stream.on('close', (code: number) => resolve({ stdout, stderr, code }));
    });
  });
}

/**
 * R8 real: el respaldo debe existir, no estar vacío y ser un tar válido.
 * Devuelve la ruta del respaldo verificado (el más reciente) o null si no
 * hay ninguno válido. El nombre viene del servidor: siempre se
 * entrecomilla antes de interpolarlo en un comando.
 */
async function verifyBackupViaSsh(conn: Client): Promise<string | null> {
  const list = await execSshCommand(conn, 'ls -t /tmp/timepatch-backup-*.tgz 2>/dev/null | head -1');
  const file = list.stdout.trim().split('\n')[0]?.trim();
  if (!file) return null;
  const check = await execSshCommand(conn, `test -s ${shellQuote(file)} && tar -tzf ${shellQuote(file)} >/dev/null 2>&1 && echo OK`);
  return check.stdout.trim() === 'OK' ? file : null;
}

/**
 * Restaura el respaldo completo (archivos + base de datos) por SSH.
 * Es el rollback de último recurso cuando un paso no tiene un comando de
 * vuelta atrás ejecutable. Los comandos se validan contra la política
 * antes de correr y el nombre del respaldo se entrecomilla. Devuelve true
 * si los dos comandos terminaron con código 0.
 */
async function restoreBackupViaSsh(conn: Client, wpPath: string, backupFile: string): Promise<boolean> {
  const sqlFile = backupFile.replace(/\.tgz$/, '.sql');
  const commands = [
    `tar -xzf ${shellQuote(backupFile)} -C /`,
    `wp db import ${shellQuote(sqlFile)} --path=${quoteIfNeeded(wpPath)}`,
  ];
  for (const c of commands) {
    if (!validateCommand(c).ok) return false;
    const r = await execSshCommand(conn, c);
    if (r.code !== 0) return false;
  }
  return true;
}

/**
 * Ejecuta los pasos del plan por SSH, uno por uno, con progreso en vivo
 * (R17), timeout por paso y cortacircuito (R15), verificación del respaldo
 * (R8) y chequeo de salud con rollback automático (R9). Devuelve si falló
 * o se abortó; el llamador marca el estado del plan y audita el resultado.
 */
export async function executeViaSsh(target: SshTarget, plan: Plan, opts: SshExecutionOptions = {}): Promise<SshExecutionResult> {
  const log: string[] = [];
  const push = (line: string): void => {
    log.push(line);
    opts.onProgress?.(line);
  };
  const stop = opts.stop ?? stopController;
  const timeoutMs = opts.stepTimeoutMs ?? STEP_TIMEOUT_MS;
  // R11: validar antes de conectar (root rechazado, llave 600/400).
  validateSshTargetOrThrow(target);
  const conn = new Client();
  await new Promise<void>((resolve, reject) => {
    conn.on('ready', () => resolve()).on('error', reject).connect({
      host: target.host,
      port: target.port ?? 22,
      username: target.username,
      privateKey: target.privateKeyPath ? readPrivateKey(target.privateKeyPath) : undefined,
    });
  });
  try {
    const executed: PlanStep[] = [];
    let backupFile: string | null = null;
    for (const s of plan.steps) {
      if (stop.isStopped()) {
        return { log, failed: false, aborted: true, reason: 'parada solicitada entre pasos' };
      }
      if (s.command.trim().startsWith('#')) {
        push(`[manual] [${s.risk}] ${s.title} — requiere acción humana, se omite en ejecución automática.`);
        continue;
      }
      const v = validateCommand(s.command);
      if (!v.ok) {
        opts.audit?.append('policy_rejected', plan.serverId, `Paso ${s.id} rechazado por política (R3/R4): ${v.reason}`, plan.id);
        return { log, failed: true, aborted: false, reason: `paso ${s.id} rechazado por política: ${v.reason}` };
      }
      let out: { stdout: string; code: number };
      try {
        out = await withTimeout(execSshCommand(conn, s.command), timeoutMs, `paso ${s.id} (${s.title})`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        push(`[FALLO] [${s.risk}] ${s.title} — ${msg}`);
        return { log, failed: true, aborted: false, reason: `paso ${s.id}: ${msg}` };
      }
      push(`[${out.code === 0 ? 'ok' : 'FALLO'}] [${s.risk}] ${s.title} — salida: ${out.stdout.trim().slice(0, 200)}`);
      if (out.code !== 0) {
        push(`ABORTADO en el paso ${s.id}. Revisar rollback: ${s.rollback}`);
        return { log, failed: true, aborted: false, reason: `paso ${s.id} falló (código ${out.code})` };
      }
      executed.push(s);
      if (s.title.startsWith('Respaldo')) {
        const verified = await verifyBackupViaSsh(conn);
        if (!verified) {
          opts.audit?.append('backup_failed', plan.serverId, `Respaldo del plan ${plan.id} NO verificado: archivo ausente, vacío o tar inválido.`, plan.id);
          push('[respaldo NO verificado] el respaldo no existe, está vacío o el tar es inválido. Plan fallido, no se continúa.');
          return { log, failed: true, aborted: false, reason: 'la verificación del respaldo falló' };
        }
        backupFile = verified;
        opts.audit?.append('backup_verified', plan.serverId, `Respaldo del plan ${plan.id} verificado: ${verified} existe, no está vacío y el tar es válido.`, plan.id);
        push(`[respaldo verificado] ${verified} existe, no está vacío y el tar es válido.`);
      }
    }

    // R9: chequeo de salud post-cambio con rollback automático.
    if (plan.siteUrl) {
      const healthy = opts.healthCheck ? await opts.healthCheck() : await checkSiteHealth(plan.siteUrl);
      opts.audit?.append('health_check', plan.serverId, `Chequeo de salud de ${plan.siteUrl}: ${healthy ? 'HTTP 200' : 'FALLO'}.`, plan.id);
      if (!healthy) {
        opts.audit?.append('health_check_failed', plan.serverId, `El sitio ${plan.siteUrl} no responde HTTP 200 tras los cambios. Rollback automático.`, plan.id);
        let needsRestore = false;
        for (const s of [...executed].reverse()) {
          const rb = executableRollback(s.rollback);
          if (rb) {
            const r = await execSshCommand(conn, rb);
            push(`[rollback] [${s.id}] ${s.title} — ${rb} (código ${r.code})`);
          } else {
            needsRestore = true;
            push(`[rollback] [${s.id}] ${s.title} — sin comando de vuelta atrás; se restaura el respaldo completo.`);
          }
        }
        // Rollback de último recurso: restaurar el respaldo verificado
        // (archivos + base de datos). Si no hay respaldo verificado, solo
        // queda la restauración manual: se indica y se audita.
        if (needsRestore) {
          if (backupFile) {
            const restored = await restoreBackupViaSsh(conn, target.wpPath, backupFile);
            push(`[rollback] restaurar el respaldo completo: ${backupFile} (${restored ? 'restaurado' : 'FALLO al restaurar'})`);
            opts.audit?.append(
              'rollback',
              plan.serverId,
              `Rollback automático del plan ${plan.id}: ${executed.length} paso(s) revertidos; restauración del respaldo ${backupFile}: ${restored ? 'OK' : 'FALLO'}.`,
              plan.id,
            );
          } else {
            push('[rollback] restaurar el respaldo completo: no hay respaldo verificado en esta ejecución; restauración manual necesaria.');
            opts.audit?.append('rollback', plan.serverId, `Rollback automático del plan ${plan.id}: ${executed.length} paso(s) revertidos; sin respaldo verificado para restaurar.`, plan.id);
          }
        } else {
          opts.audit?.append('rollback', plan.serverId, `Rollback automático del plan ${plan.id}: ${executed.length} paso(s) revertidos.`, plan.id);
        }
        return { log, failed: true, aborted: false, reason: `chequeo de salud falló en ${plan.siteUrl}: no responde HTTP 200; rollbacks ejecutados` };
      }
      push(`[salud OK] ${plan.siteUrl} responde HTTP 200.`);
    }
    return { log, failed: false, aborted: false };
  } finally {
    conn.end();
  }
}
