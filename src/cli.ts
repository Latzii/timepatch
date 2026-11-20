#!/usr/bin/env node
/**
 * CLI de Timepatch.
 *
 *   timepatch check    --demo [--server sano|problemas]   Recolecta el estado (solo lectura)
 *   timepatch diagnose --demo [--provider rules|gemini|claude]  Diagnostica
 *   timepatch plan     --demo [--server sano|problemas]   Genera un plan (propuesta, no ejecuta)
 *   timepatch approve <plan-id> [--dry-run]              Aprueba el plan; el dry-run previo es OBLIGATORIO (R7)
 *   timepatch execute <plan-id>                          Ejecuta un plan ya aprobado (simulado en demo)
 *   timepatch audit [--limit N]                          Muestra la auditoría
 *   timepatch status                                     Estado de los proveedores de IA
 *   timepatch plans                                      Lista los planes guardados
 *
 * Flujo: check → diagnose → plan → approve --dry-run → execute.
 * Sin dry-run registrado en la auditoría, `approve` se niega (R7).
 * Durante `execute`, Ctrl+C pide una parada limpia entre pasos (R17).
 *
 * Servidor real por SSH: en vez de --demo, pasa --ssh con variables de entorno
 * TIMEPATCH_SSH_HOST, TIMEPATCH_SSH_USER, TIMEPATCH_SSH_KEY, TIMEPATCH_WP_PATH, TIMEPATCH_DOMAIN,
 * TIMEPATCH_BACKUP_DIR. Ver README.
 */
import { collectDemo, DEMO_SERVERS, type DemoServerId } from './collectors/demo';
import { collectViaSsh } from './collectors/ssh';
import { diagnose, providerStatus } from './diagnose';
import { buildPlan } from './plan';
import { approvePlan, executePlan, PlanStore, stopController } from './approval';
import { AuditLog, defaultDataDir } from './audit';
import type { ProviderName, ServerReport, SshTarget } from './types';

function usage(): void {
  console.log(`Timepatch ${require('../../package.json').version} — el agente que cuida tu servidor y tu web.

Uso:
  timepatch check    --demo [--server sano|problemas]
  timepatch diagnose --demo [--server sano|problemas] [--provider rules|gemini|claude]
  timepatch plan     --demo [--server sano|problemas] [--provider rules|gemini|claude]
  timepatch approve <plan-id> [--dry-run]
  timepatch execute <plan-id>
  timepatch audit [--limit N]
  timepatch plans
  timepatch status

Modelo de costo: rules y gemini son $0 en desarrollo. Claude está desactivado
por defecto; se activa solo con ANTHROPIC_API_KEY + CLAUDE_ENABLED=true, y su
gasto se cubre con créditos del programa Claude for Startups, nunca de tu bolsillo.

Seguridad: aprobar exige un dry-run previo registrado (R7); cada comando del
plan se valida contra la allowlist/denylist (R3/R4); el respaldo se verifica
(R8) y la salud del sitio se comprueba tras ejecutar, con rollback si falla
(R9). Ctrl+C durante la ejecución pide una parada limpia (R17).`);
}

function flag(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : undefined;
}

function hasFlag(args: string[], name: string): boolean {
  return args.includes(name);
}

function demoServer(args: string[]): DemoServerId {
  const s = flag(args, '--server') ?? 'problemas';
  if (!(DEMO_SERVERS as readonly string[]).includes(s)) {
    throw new Error(`Servidor demo desconocido: ${s}. Usa --server sano o --server problemas.`);
  }
  return s as DemoServerId;
}

function provider(args: string[]): ProviderName {
  const p = flag(args, '--provider') ?? 'rules';
  if (!['rules', 'gemini', 'claude'].includes(p)) throw new Error(`Proveedor desconocido: ${p}.`);
  return p as ProviderName;
}

function sshTargetFromEnv(): SshTarget {
  const host = process.env.TIMEPATCH_SSH_HOST;
  const username = process.env.TIMEPATCH_SSH_USER;
  const wpPath = process.env.TIMEPATCH_WP_PATH;
  const domain = process.env.TIMEPATCH_DOMAIN;
  if (!host || !username || !wpPath || !domain) {
    throw new Error(
      'Falta configuración SSH. Define TIMEPATCH_SSH_HOST, TIMEPATCH_SSH_USER, TIMEPATCH_WP_PATH y TIMEPATCH_DOMAIN ' +
        '(opcional: TIMEPATCH_SSH_PORT, TIMEPATCH_SSH_KEY, TIMEPATCH_BACKUP_DIR). Ver README.',
    );
  }
  return {
    host,
    port: process.env.TIMEPATCH_SSH_PORT ? Number(process.env.TIMEPATCH_SSH_PORT) : 22,
    username,
    privateKeyPath: process.env.TIMEPATCH_SSH_KEY,
    wpPath,
    domain,
    backupDir: process.env.TIMEPATCH_BACKUP_DIR ?? '/var/backups',
  };
}

async function getReport(args: string[]): Promise<ServerReport> {
  if (hasFlag(args, '--demo')) return collectDemo(demoServer(args));
  if (hasFlag(args, '--ssh')) return collectViaSsh(sshTargetFromEnv());
  throw new Error('Indica --demo (datos simulados) o --ssh (servidor real).');
}

function printReport(r: ServerReport): void {
  console.log(`\nServidor: ${r.serverId} (${r.host}) — ${r.collectedAt} [fuente: ${r.source}]`);
  console.log(`  Disco: ${r.disk.usedPct}% usado (${r.disk.freeGb} GB libres de ${r.disk.totalGb} GB)`);
  console.log(`  Carga: ${r.load.load1} / ${r.load.cpus} CPU · Uptime: ${r.uptime.human}`);
  console.log(`  WordPress: ${r.wordpress.coreVersion}${r.wordpress.coreUpdateAvailable ? ` (hay actualización a ${r.wordpress.latestCoreVersion})` : ' (al día)'}`);
  for (const p of r.plugins) {
    console.log(`  Plugin: ${p.name} ${p.version}${p.updateAvailable ? ` -> ${p.latestVersion} (actualizar)` : ''}`);
  }
  for (const t of r.themes) {
    console.log(`  Tema: ${t.name} ${t.version}${t.updateAvailable ? ` -> ${t.latestVersion} (actualizar)` : ''}`);
  }
  console.log(`  PHP: ${r.php.version}${r.php.eol ? ' (SIN SOPORTE)' : ''}`);
  console.log(`  SSL: ${r.ssl.domain} — vence en ${r.ssl.daysLeft ?? '?'} días (${r.ssl.expiresAt ?? 'sin fecha'})`);
  console.log(`  Respaldo: ${r.backup.ok ? 'al día' : 'DESACTUALIZADO'} (último hace ${r.backup.ageHours ?? '?'} h)`);
  console.log(`  Staging: ${r.staging.detected ? 'detectado' : 'NO detectado'} — ${r.staging.detail}`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const cmd = args[0];
  const dataDir = defaultDataDir();
  const audit = new AuditLog(dataDir);
  const store = new PlanStore(dataDir);

  // R17: Ctrl+C pide parada limpia (se aborta entre pasos, no a mitad de
  // uno); un segundo Ctrl+C fuerza la salida.
  let sigintCount = 0;
  process.on('SIGINT', () => {
    sigintCount += 1;
    if (sigintCount >= 2) {
      console.log('\nParada forzada.');
      process.exit(130);
    }
    stopController.requestStop();
    console.log('\nParada solicitada: se abortará entre pasos y quedará registrada en la auditoría.');
  });

  try {
    switch (cmd) {
      case 'check': {
        const report = await getReport(args);
        audit.append('check', report.serverId, `Chequeo de solo lectura (${report.source}). Disco ${report.disk.usedPct}%, SSL ${report.ssl.daysLeft} días, respaldo ${report.backup.ageHours} h.`);
        printReport(report);
        break;
      }
      case 'diagnose': {
        const report = await getReport(args);
        audit.append('check', report.serverId, `Chequeo de solo lectura (${report.source}) previo a diagnóstico.`);
        const diag = await diagnose(report, provider(args));
        audit.append('diagnose', report.serverId, `Diagnóstico con ${diag.provider}${diag.rulesOnly ? ' (solo reglas, sin IA)' : ''}: ${diag.findings.length} hallazgo(s).`);
        if (diag.injectionFlagged) {
          audit.append('suspicious_input', report.serverId, 'El diagnóstico contenía texto con apariencia de instrucciones; el hook anti-inyección (R14) lo neutralizó antes de usarlo.');
          console.log('\n⚠️  Aviso: el diagnóstico contenía contenido sospechoso y fue neutralizado (ver auditoría: suspicious_input).');
        }
        console.log(`\nDiagnóstico — proveedor: ${diag.provider}${diag.rulesOnly ? ' (solo reglas, sin IA)' : ''}`);
        console.log(`Resumen: ${diag.summary}`);
        if (diag.findings.length === 0) console.log('Sin hallazgos.');
        for (const f of diag.findings) {
          console.log(`  [${f.severity.toUpperCase()}] ${f.title}\n      ${f.detail}\n      Evidencia: ${f.evidence}`);
        }
        break;
      }
      case 'plan': {
        const report = await getReport(args);
        const diag = await diagnose(report, provider(args));
        audit.append('diagnose', report.serverId, `Diagnóstico con ${diag.provider}: ${diag.findings.length} hallazgo(s).`);
        if (diag.injectionFlagged) {
          audit.append('suspicious_input', report.serverId, 'El diagnóstico contenía texto con apariencia de instrucciones; el hook anti-inyección (R14) lo neutralizó antes de usarlo.');
        }
        const plan = buildPlan(diag, report.serverId, report.wordpress.wpPath, report.wordpress.siteUrl, report.staging.detected);
        store.save(plan);
        audit.append('plan_created', report.serverId, `Plan ${plan.id} creado (${plan.steps.length} pasos). Estado: draft — NADA ejecutado.`, plan.id);
        console.log(`\nPlan ${plan.id} creado para ${report.serverId} (estado: draft — nada ejecutado).`);
        console.log(`Staging: ${report.staging.detected ? 'detectado' : 'NO detectado'} — ${report.staging.detail}`);
        if (plan.riskNote) console.log(`⚠️  ${plan.riskNote}`);
        console.log(`Diagnóstico: ${diag.summary}`);
        for (const s of plan.steps) {
          console.log(`  [${s.risk.toUpperCase()}] ${s.title}\n      ${s.description}\n      Comando: ${s.command}\n      Rollback: ${s.rollback}`);
        }
        console.log(`\nPara aprobarlo (el dry-run previo es obligatorio): timepatch approve ${plan.id} --dry-run`);
        break;
      }
      case 'approve': {
        const planId = args[1];
        if (!planId) throw new Error('Falta el id del plan: timepatch approve <plan-id> [--dry-run]');
        const approver = process.env.USER ?? 'cliente';
        if (hasFlag(args, '--dry-run')) {
          // R7: el dry-run se registra ANTES de aprobar; sin él, approve se niega.
          const dry = await executePlan(store, audit, planId, { dryRun: true, onProgress: (line) => console.log(`  ${line}`) });
          void dry;
          console.log('Dry-run: NO se ejecutó nada.');
        }
        const plan = approvePlan(store, audit, planId, approver);
        console.log(`Plan ${plan.id} aprobado por ${approver}.`);
        console.log(`Para ejecutarlo: timepatch execute ${plan.id}`);
        break;
      }
      case 'execute': {
        const planId = args[1];
        if (!planId) throw new Error('Falta el id del plan: timepatch execute <plan-id>');
        const result = await executePlan(store, audit, planId, {
          dryRun: hasFlag(args, '--dry-run'),
          simulate: true, // en el CLI de fase 2 la ejecución es simulada; la real por SSH llega con el servidor conectado
          onProgress: (line) => console.log(`  ${line}`),
        });
        if (result.dryRun) {
          console.log('Dry-run: NO se ejecutó nada. El plan sigue en su estado anterior.');
        } else if (result.aborted) {
          console.log(`Ejecución abortada (parada limpia). El plan quedó en estado '${result.plan.status}'. Ver auditoría.`);
        } else if (!result.executed) {
          console.log(`Ejecución FALLIDA. El plan quedó en estado '${result.plan.status}'. Ver auditoría.`);
        } else {
          console.log('Ejecución simulada registrada en la auditoría.');
        }
        break;
      }
      case 'audit': {
        const limit = Number(flag(args, '--limit') ?? 20);
        const events = audit.readAll().slice(-limit);
        if (events.length === 0) console.log('Auditoría vacía.');
        for (const e of events) {
          console.log(`${e.ts} [${e.type}] ${e.serverId}${e.planId ? ` ${e.planId}` : ''} — ${e.detail} (actor: ${e.actor})`);
        }
        console.log(`\nArchivo: ${audit.path}`);
        break;
      }
      case 'plans': {
        const plans = store.all();
        if (plans.length === 0) console.log('No hay planes guardados.');
        for (const p of plans) {
          console.log(`${p.id} — ${p.serverId} — ${p.status} — ${p.steps.length} pasos — creado ${p.createdAt}`);
        }
        break;
      }
      case 'status': {
        console.log('\nProveedores de diagnóstico:');
        for (const s of providerStatus()) {
          console.log(`  ${s.name}: ${s.ok ? 'DISPONIBLE' : 'no disponible'} — ${s.reason}`);
        }
        console.log('\nCosto: rules $0 · gemini $0 en desarrollo (GEMINI_API_KEY) · claude solo con créditos del programa Claude for Startups.');
        break;
      }
      default:
        usage();
        break;
    }
  } catch (err) {
    console.error(`\nError: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}

void main();
