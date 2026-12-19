#!/usr/bin/env node
/**
 * CLI de Timepatch.
 *
 *   timepatch check <url> [--json]                Chequeo externo de una web pública (sin SSH ni VPS)
 *   timepatch check    --demo [--server sano|problemas]   Recolecta el estado (solo lectura)
 *   timepatch diagnose --demo [--provider rules|gemini|claude]  Diagnostica
 *   timepatch plan     --demo [--server sano|problemas]   Genera un plan (propuesta, no ejecuta)
 *   timepatch approve <plan-id> [--dry-run]              Aprueba el plan; el dry-run previo es OBLIGATORIO (R7)
 *   timepatch execute <plan-id> [--ssh]                  Ejecuta un plan ya aprobado (simulado por defecto; --ssh = real por SSH)
 *   timepatch ssh-setup --pubkey <ruta>                  Imprime la línea de authorized_keys (forced command, R11) y los pasos del servidor
 *   timepatch audit [--limit N]                          Muestra la auditoría
 *   timepatch status                                     Estado de los proveedores de IA
 *   timepatch plans                                      Lista los planes guardados
 *   timepatch agent once|daemon|simulate|panel|backup [--verify-only]           Agente residente en el servidor (colecta, detecta, recuerda, avisa)
 *
 * Flujo: check → diagnose → plan → approve --dry-run → execute.
 * Sin dry-run registrado en la auditoría, `approve` se niega (R7).
 * Durante `execute`, Ctrl+C pide una parada limpia entre pasos (R17).
 *
 * Servidor real por SSH: en vez de --demo, pasa --ssh con variables de entorno
 * TIMEPATCH_SSH_HOST, TIMEPATCH_SSH_USER, TIMEPATCH_SSH_KEY, TIMEPATCH_WP_PATH, TIMEPATCH_DOMAIN,
 * TIMEPATCH_BACKUP_DIR. Ver README. La ejecución real exige que el plan sea
 * de ese mismo servidor (plan.serverId == TIMEPATCH_SSH_HOST) y un usuario
 * SSH dedicado que no sea root (R11).
 */
import { collectDemo, DEMO_SERVERS, type DemoServerId } from './collectors/demo';
import { collectViaSsh } from './collectors/ssh';
import { collectExternal } from './collectors/external';
import { diagnose, diagnoseExternal, providerStatus } from './diagnose';
import { buildPlan } from './plan';
import { approvePlan, executePlan, PlanStore, stopController } from './approval';
import { AuditLog, defaultDataDir } from './audit';
import { SSH_GUARD_DEFAULT_PATH, buildAuthorizedKeysLine } from './ssh-hardening';
import { readFileSync, writeFileSync } from 'node:fs';
import { collectLocal, defaultConfig, makeNotifier, runDaemon, tick } from './agent/daemon';
import { JsonStore } from './agent/incidents';
import { planFor } from './agent/repair';
import { renderPanel, servePanel } from './agent/panel';
import { createBackup, listBackups, latestValidBackupAgeHours } from './agent/backup';
import { runScenario, scenarios } from './agent/simulate';
import type { ExternalReport, ProviderName, ServerReport, SshTarget } from './types';

function usage(): void {
  console.log(`Timepatch ${require('../../package.json').version} — el agente que cuida tu servidor y tu web.

Uso:
  timepatch check <url> [--json]             Chequeo externo de una web pública (sin SSH ni VPS)
  timepatch check    --demo [--server sano|problemas]
  timepatch diagnose --demo [--server sano|problemas] [--provider rules|gemini|claude]
  timepatch plan     --demo [--server sano|problemas] [--provider rules|gemini|claude]
  timepatch approve <plan-id> [--dry-run]
  timepatch execute <plan-id> [--ssh] [--dry-run]
  timepatch ssh-setup --pubkey <ruta> [--guard <ruta>]
  timepatch audit [--limit N]
  timepatch plans
  timepatch status

Chequeo externo: mide disponibilidad HTTP, certificado SSL, WordPress
(meta generator / readme.html) y cabeceras de seguridad de cualquier web
pública, y diagnostica con reglas. No necesita servidor ni acceso SSH.
Lo que NO ve sin SSH: disco, PHP, plugins instalados ni respaldos.
Ver docs/fase4-checks-externos.md.

Ejecución: por defecto es SIMULADA (demo). Con --ssh ejecuta de verdad por
SSH contra TIMEPATCH_SSH_HOST; exige un plan generado con un chequeo --ssh
de ese mismo servidor y un usuario dedicado que no sea root (R11).
Ver: timepatch ssh-setup --pubkey ~/.ssh/timepatch_ed25519.pub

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

function printExternalReport(r: ExternalReport): void {
  console.log(`\nChequeo externo: ${r.url} — ${r.collectedAt} [fuente: ${r.source}]`);
  if (r.http.ok) {
    console.log(`  HTTP: ${r.http.status} en ${r.http.latencyMs} ms${r.http.finalUrl && r.http.finalUrl !== r.url ? ` (redirige a ${r.http.finalUrl})` : ''}`);
  } else {
    console.log(`  HTTP: SIN RESPUESTA (${r.http.error ?? 'error desconocido'})`);
  }
  if (r.ssl.present) {
    console.log(`  SSL: ${r.ssl.valid ? 'válido' : 'NO VÁLIDO'} — vence en ${r.ssl.daysLeft ?? '?'} días (${r.ssl.expiresAt ?? 'sin fecha'}), emisor: ${r.ssl.issuer ?? 'desconocido'}`);
  } else {
    console.log(`  SSL: no presente (${r.ssl.error ?? 'sin certificado'})`);
  }
  if (r.wordpress.detected) {
    console.log(`  WordPress: detectado${r.wordpress.version ? ` (versión ${r.wordpress.version})` : ' (versión no visible)'}${r.wordpress.latestVersion ? ` — última pública: ${r.wordpress.latestVersion}` : ''} [señales: ${r.wordpress.signals.join(', ')}]`);
  } else {
    console.log('  WordPress: no detectado');
  }
  console.log(`  Cabeceras de seguridad: ${r.headers.present.length > 0 ? `presentes: ${r.headers.present.join(', ')}` : 'ninguna presente'}${r.headers.missing.length > 0 ? ` — faltan: ${r.headers.missing.join(', ')}` : ''}`);
  console.log(`  Exposición: Server: ${r.exposure.serverHeader ?? '(sin cabecera)'}${r.exposure.serverVersionExposed ? ' (versión visible)' : ''} · XML-RPC: ${r.exposure.xmlrpcActive === null ? 'no probado' : r.exposure.xmlrpcActive ? 'ACTIVO' : 'inactivo'} · Enumeración de autor: ${r.exposure.authorEnumeration === null ? 'no probada' : r.exposure.authorEnumeration ? `POSIBLE${r.exposure.authorSlug ? ` (${r.exposure.authorSlug})` : ''}` : 'no'}${r.wordpress.versionExposed ? ` · Versión WP visible vía: ${r.wordpress.exposureSources.join(', ')}` : ''}`);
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
        // Fase 4: `timepatch check <url>` — chequeo externo de una web
        // pública, sin SSH ni VPS. El informe incluye el diagnóstico por
        // reglas (solo propone; nada se ejecuta).
        const urlArg = args[1] && !args[1].startsWith('-') ? args[1] : undefined;
        if (urlArg) {
          const report = await collectExternal(urlArg);
          const diag = diagnoseExternal(report);
          audit.append('check', report.host, `Chequeo externo de ${report.url}: HTTP ${report.http.status ?? 'sin respuesta'}, SSL ${report.ssl.daysLeft ?? '?'} días, WordPress ${report.wordpress.detected ? `detectado ${report.wordpress.version ?? ''}` : 'no detectado'}, ${diag.findings.length} hallazgo(s).`);
          if (hasFlag(args, '--json')) {
            console.log(JSON.stringify({ report, diagnosis: diag }, null, 2));
          } else {
            printExternalReport(report);
            console.log(`\nDiagnóstico — proveedor: rules (solo reglas, sin IA)`);
            console.log(`Resumen: ${diag.summary}`);
            if (diag.findings.length === 0) console.log('Sin hallazgos.');
            for (const f of diag.findings) {
              console.log(`  [${f.severity.toUpperCase()}] ${f.title}\n      ${f.detail}\n      Evidencia: ${f.evidence}`);
            }
            console.log('\nEsto es un diagnóstico, no una acción: nada se cambió en el sitio.');
          }
          break;
        }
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
          console.log('\n[AVISO]  el diagnóstico contenía contenido sospechoso y fue neutralizado (ver auditoría: suspicious_input).');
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
        if (plan.riskNote) console.log(`[AVISO] ${plan.riskNote}`);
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
        if (!planId) throw new Error('Falta el id del plan: timepatch execute <plan-id> [--ssh]');
        const useSsh = hasFlag(args, '--ssh');
        const result = await executePlan(store, audit, planId, {
          dryRun: hasFlag(args, '--dry-run'),
          // Sin --ssh la ejecución es simulada (demo); con --ssh es real por
          // SSH, detrás de la misma puerta de aprobación + dry-run (R7).
          simulate: !useSsh,
          sshTarget: useSsh ? sshTargetFromEnv() : undefined,
          onProgress: (line) => console.log(`  ${line}`),
        });
        if (result.dryRun) {
          console.log('Dry-run: NO se ejecutó nada. El plan sigue en su estado anterior.');
        } else if (result.aborted) {
          console.log(`Ejecución abortada (parada limpia). El plan quedó en estado '${result.plan.status}'. Ver auditoría.`);
        } else if (!result.executed) {
          console.log(`Ejecución FALLIDA. El plan quedó en estado '${result.plan.status}'. Ver auditoría.`);
        } else if (useSsh) {
          console.log('Ejecución real por SSH registrada en la auditoría.');
        } else {
          console.log('Ejecución simulada registrada en la auditoría. Para ejecutar de verdad: timepatch execute ' + planId + ' --ssh');
        }
        break;
      }
      case 'ssh-setup': {
        const pubkeyPath = flag(args, '--pubkey');
        if (!pubkeyPath) throw new Error('Falta la llave pública: timepatch ssh-setup --pubkey <ruta> [--guard <ruta>]');
        const guardPath = flag(args, '--guard') ?? SSH_GUARD_DEFAULT_PATH;
        const line = buildAuthorizedKeysLine(readFileSync(pubkeyPath, 'utf-8'), guardPath);
        console.log(`\nMínimo privilegio SSH (R11) — configuración del servidor para el usuario dedicado.
No ejecuta nada en remoto: solo imprime lo que hay que poner en el servidor.

1. Crea el usuario dedicado (sin sudo, sin shell de login) y su .ssh:
     sudo adduser --disabled-password --shell /usr/sbin/nologin timepatch
     sudo mkdir -p /home/timepatch/.ssh && sudo chmod 700 /home/timepatch/.ssh
     sudo chown -R timepatch:timepatch /home/timepatch/.ssh

2. Instala el guard (forced command) y dale permiso de ejecución:
     sudo cp scripts/timepatch-ssh-guard.sh ${guardPath}
     sudo chmod 755 ${guardPath}

3. Añade esta línea a /home/timepatch/.ssh/authorized_keys (una sola línea):
     ${line}

4. Permisos de authorized_keys y prueba de solo lectura:
     sudo chmod 600 /home/timepatch/.ssh/authorized_keys
     sudo chown timepatch:timepatch /home/timepatch/.ssh/authorized_keys
     timepatch check --ssh   (con TIMEPATCH_SSH_USER=timepatch)

La llave solo puede ejecutar los comandos de la allowlist (el guard los
valida); no abre shell ni reenvía puertos. El usuario nunca es root.`);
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
      case 'agent': {
        const sub = args[1] ?? 'once';
        const cfg = defaultConfig();
        if (sub === 'daemon') {
          console.log(`Timepatch residente: ciclo cada ${cfg.intervalMs / 1000}s, estado en ${cfg.statePath}`);
          await runDaemon(cfg);
        } else if (sub === 'backup') {
          if (args.includes('--verify-only')) {
            const all = listBackups(cfg.backupDir);
            const age = latestValidBackupAgeHours(cfg.backupDir);
            for (const b of all) console.log(`${b.valid ? 'VALIDO ' : 'INVALIDO'} ${b.name} — ${b.reason}`);
            if (age === null) { console.error('Sin respaldo válido.'); process.exit(1); }
            console.log(`Respaldo válido más reciente: hace ${age.toFixed(1)} h`);
            if (age > 48) { console.error('Respaldo válido pero viejo (>48 h).'); process.exit(1); }
          } else {
            const info = await createBackup({
              wpPath: cfg.wpPath,
              backupDir: cfg.backupDir,
              wpCliArgs: process.getuid?.() === 0 ? ['--allow-root'] : [],
            });
            const mb = ((info.manifest?.totalBytes ?? 0) / 1048576).toFixed(1);
            console.log(`Respaldo verificado: ${info.name} (${mb} MB, manifiesto SHA-256 OK) en ${cfg.backupDir}`);
            if (info.pruned.length) console.log(`Retención: borrados ${info.pruned.length} respaldo(s) viejo(s): ${info.pruned.join(', ')}`);
          }
        } else if (sub === 'simulate') {
          for (const scenario of scenarios) {
            const state = await runScenario(scenario);
            const open = state.incidents.filter((i) => i.status === 'open');
            console.log(`\n[${scenario.name}] ${open.length} incidente(s) abierto(s)`);
            for (const i of open) {
              const plan = planFor(i);
              console.log(`  [${i.severity.toUpperCase()}] ${i.title}`);
              console.log(`    Causa: ${i.rootCause}`);
              console.log(`    Arreglo propuesto: ${plan ? plan.title : 'requiere revisión humana (no se auto-arregla)'}`);
            }
          }
        } else if (sub === 'panel') {
          const store = new JsonStore(cfg.statePath);
          const state = store.load();
          if (args.includes('--serve')) {
            servePanel(state, process.env.TIMEPATCH_HOST ?? 'servidor');
            console.log('Panel en http://127.0.0.1:8787 (solo localhost)');
            await new Promise(() => {});
          } else {
            writeFileSync('timepatch-panel.html', renderPanel(state, process.env.TIMEPATCH_HOST ?? 'servidor'));
            console.log('Panel guardado en timepatch-panel.html');
          }
        } else {
          const store = new JsonStore(cfg.statePath);
          const state = store.load();
          const snapshot = await collectLocal(cfg);
          const { fresh, open } = await tick(state, snapshot, makeNotifier(cfg), cfg.historyLimit);
          store.save(state);
          console.log(`Disco ${snapshot.disk.usedPct}% · RAM libre ${snapshot.memory.availableMb} MB · incidentes abiertos ${open.length} (nuevos ${fresh.length})`);
          for (const i of open) console.log(`  [${i.severity.toUpperCase()}] ${i.title} — ${i.rootCause}`);
        }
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
