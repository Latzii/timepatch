/**
 * Tests end-to-end SSH (Fase 3): ejecución y recolección reales contra
 * un servidor SSH falso local (test/fake-ssh-server.ts).
 *
 * A diferencia de security.test.ts, aquí NADA es simulado en el
 * transporte: collectViaSsh y executeViaSsh / executePlan corren contra
 * el servidor falso por el cliente ssh2 real, con llave privada real
 * generada en el test (RSA 2048, modo 0o600, en tmp).
 *
 * No se cubren aquí el rechazo de root ni el guard de serverId distinto
 * (eso lo cubre el trabajo principal).
 */
import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FakeSshServer } from './fake-ssh-server';
import { collectViaSsh } from '../src/collectors/ssh';
import { collectDemo } from '../src/collectors/demo';
import { diagnoseByRules } from '../src/diagnose/rules';
import { buildPlan } from '../src/plan';
import { AuditLog } from '../src/audit';
import { PlanStore, approvePlan, executePlan, executeViaSsh, resetExecutionBreaker, stopController } from '../src/approval';
// (el bloque del guard de servidor vive al final de este archivo)
import type { Plan, SshTarget } from '../src/types';

const WP_PATH = '/var/www/negocio-ejemplo.mx';
const SITE_URL = 'https://negocio-ejemplo.mx';
const DOMAIN = 'negocio-ejemplo.mx';

let dir: string;
let audit: AuditLog;
let store: PlanStore;
let server: FakeSshServer;
let target: SshTarget;

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'timepatch-ssh-e2e-'));
  audit = new AuditLog(dir);
  store = new PlanStore(dir);
  resetExecutionBreaker();
  stopController.reset();
  delete process.env.TIMEPATCH_STOP_FILE;

  server = new FakeSshServer();
  const { port } = await server.start();

  // Llave privada del cliente (RSA 2048, modo 0o600) en tmp.
  // pkcs1, no pkcs8: ssh2 1.17 rechaza el PEM pkcs8 del cliente igual
  // que el de host (ver nota en fake-ssh-server.ts).
  const { privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
  });
  const keyPath = join(dir, 'id_rsa');
  writeFileSync(keyPath, privateKey, { mode: 0o600 });

  target = {
    host: '127.0.0.1',
    port,
    username: 'timepatch',
    privateKeyPath: keyPath,
    wpPath: WP_PATH,
    domain: DOMAIN,
    backupDir: '/var/backups',
  };
});

afterEach(async () => {
  await server.stop();
  resetExecutionBreaker();
  stopController.reset();
  delete process.env.TIMEPATCH_STOP_FILE;
  rmSync(dir, { recursive: true, force: true });
});

function draftPlan(): Plan {
  const diag = diagnoseByRules(collectDemo('problemas'));
  const plan = buildPlan(diag, '127.0.0.1', WP_PATH, SITE_URL, false);
  store.save(plan);
  return plan;
}

async function approvedPlan(): Promise<Plan> {
  const plan = draftPlan();
  await executePlan(store, audit, plan.id, { dryRun: true });
  approvePlan(store, audit, plan.id, 'cliente-demo');
  return store.get(plan.id) as Plan;
}

/** Los 7 pasos ejecutables del plan 'problemas' (el 8º, PHP, es manual). */
const EXPECTED_PLAN_COMMANDS = [
  'wp db export',
  'find',
  'wp core update',
  'wp plugin update --all',
  'wp theme update --all',
  'certbot renew',
  'systemctl status timepatch-backup.timer',
];

describe('SSH e2e — recolección real (collectViaSsh)', () => {
  it('a. devuelve un ServerReport con source ssh y los datos del servidor falso', async () => {
    const report = await collectViaSsh(target);
    assert.equal(report.source, 'ssh');
    assert.equal(report.serverId, '127.0.0.1');
    assert.equal(report.disk.usedPct, 92);
    assert.equal(report.disk.totalGb, 40);
    assert.equal(report.php.version, '8.1.29');
    assert.equal(report.php.eol, true, 'PHP 8.1 es EOL');
    assert.equal(report.ssl.domain, DOMAIN);
    assert.equal(report.ssl.daysLeft, 9, 'el certificado vence en 9 días');
    assert.equal(report.ssl.valid, true);
    assert.equal(report.load.cpus, 2);
    assert.equal(report.wordpress.coreVersion, '6.7.2');
    const cf7 = report.plugins.find((p) => p.slug === 'contact-form-7');
    assert.ok(cf7, 'contact-form-7 debe aparecer');
    assert.equal(cf7.version, '5.8');
    assert.equal(cf7.updateAvailable, true, 'contact-form-7 tiene actualización disponible');
    assert.equal(report.staging.detected, false, 'no hay staging en el servidor falso');
    assert.match(report.staging.detail, /Sin staging/);
    // Respaldo de hace 72 h: viejo, como el demo 'problemas'.
    assert.equal(report.backup.ageHours, 72);
    assert.equal(report.backup.ok, false);
  });
});

describe('SSH e2e — ejecución real del plan (executeViaSsh / executePlan)', () => {
  it('b. executeViaSsh ejecuta todos los pasos por SSH real, verifica el respaldo (R8) y pasa la salud', async () => {
    const plan = await approvedPlan();
    const result = await executeViaSsh(target, plan, { audit, healthCheck: async () => true });

    assert.equal(result.failed, false);
    assert.equal(result.aborted, false);
    assert.ok(result.log.some((l) => l.includes('[respaldo verificado]')), 'R8: el respaldo se verificó por el camino real');
    assert.ok(result.log.some((l) => l.includes('[salud OK]')), 'la salud post-cambio pasó');
    assert.ok(result.log.some((l) => l.includes('[ok]') && l.includes('Respaldo completo')), 'el log tiene la línea de progreso del respaldo');
    assert.ok(audit.readAll().some((e) => e.type === 'backup_verified' && e.planId === plan.id));

    // Todos los pasos del plan llegaron por el transporte SSH real.
    for (const fragment of EXPECTED_PLAN_COMMANDS) {
      assert.ok(server.commands.some((c) => c.includes(fragment)), `el comando del plan no llegó por SSH: ${fragment}`);
    }
    // R8 real: los dos comandos de verificación corrieron por SSH.
    assert.ok(server.commands.some((c) => c.includes('ls -t /tmp/timepatch-backup-')), 'falta el ls de verificación del respaldo');
    assert.ok(server.commands.some((c) => c.includes('tar -tzf')), 'falta el tar -tzf de verificación del respaldo');
    // 7 pasos ejecutables + 2 de verificación del respaldo (el paso PHP es manual y se omite).
    assert.equal(server.commands.length, 9, `comandos recibidos: ${JSON.stringify(server.commands)}`);
    assert.ok(server.commands[0].includes('wp db export'), 'el respaldo es el primer comando');
  });

  it('c. salud fallida (R9): plan failed, rollback real con restauración del respaldo por SSH', async () => {
    const plan = await approvedPlan();
    const result = await executePlan(store, audit, plan.id, { sshTarget: target, healthCheck: async () => false });

    assert.equal(result.executed, false);
    assert.equal(store.get(plan.id)?.status, 'failed');
    assert.ok(result.stepsLog.some((l) => l.startsWith('[rollback]')), 'debe haber líneas de rollback en el log');
    // Ningún rollback del plan es ejecutable por política (todos son prosa
    // o llevan <...>), así que el rollback real es restaurar el respaldo
    // verificado por SSH: extraer el tar y reimportar la base de datos.
    assert.ok(
      result.stepsLog.some((l) => l.includes('restaurar el respaldo completo')),
      'el log debe indicar la restauración del respaldo completo',
    );
    assert.ok(
      server.commands.some((c) => c.includes('tar -xzf') && c.includes('/tmp/timepatch-backup-')),
      'la restauración debe extraer el respaldo por SSH',
    );
    assert.ok(
      server.commands.some((c) => c.includes('wp db import') && c.includes('.sql')),
      'la restauración debe reimportar la base de datos por SSH',
    );
    const types = audit.readAll().map((e) => e.type);
    assert.ok(types.includes('health_check_failed'));
    assert.ok(types.includes('rollback'));
    assert.ok(types.includes('plan_failed'));
    const rollbackEvent = audit.readAll().find((e) => e.type === 'rollback');
    assert.match(rollbackEvent?.detail ?? '', /restauración del respaldo.*OK/);
    // 7 pasos + 2 de verificación del respaldo + 2 de restauración.
    assert.equal(server.commands.length, 11, `comandos recibidos: ${JSON.stringify(server.commands)}`);
  });

  it('d. executePlan con sshTarget ejecuta el camino REAL (evento execute, no execute_simulated)', async () => {
    const plan = await approvedPlan();
    const result = await executePlan(store, audit, plan.id, { sshTarget: target, healthCheck: async () => true });

    assert.equal(result.executed, true);
    assert.equal(store.get(plan.id)?.status, 'executed');
    assert.ok(result.stepsLog.some((l) => l.includes('[salud OK]') && !l.includes('simulado')));
    const events = audit.readAll().filter((e) => e.planId === plan.id);
    assert.ok(events.some((e) => e.type === 'execute'), 'debe haber evento execute');
    assert.ok(!events.some((e) => e.type === 'execute_simulated'), 'no debe haber evento execute_simulated');
    for (const fragment of EXPECTED_PLAN_COMMANDS) {
      assert.ok(server.commands.some((c) => c.includes(fragment)), `el comando del plan no llegó por SSH: ${fragment}`);
    }
  });

  it('e. un paso que falla en el servidor (wp core update -> 1): plan failed y los pasos posteriores no se ejecutan', async () => {
    server.failOn = 'wp core update';
    const plan = await approvedPlan();
    const result = await executePlan(store, audit, plan.id, { sshTarget: target, healthCheck: async () => true });

    assert.equal(result.executed, false);
    assert.equal(store.get(plan.id)?.status, 'failed');
    assert.ok(result.stepsLog.some((l) => l.includes('FALLO') && l.includes('Actualizar el core')), 'el log debe marcar el fallo del core');
    // El respaldo y la limpieza sí corrieron; el core falló; nada después.
    assert.ok(server.commands.some((c) => c.includes('wp db export')));
    assert.ok(server.commands.some((c) => c.includes('wp core update')));
    for (const fragment of ['wp plugin update', 'wp theme update', 'certbot renew', 'systemctl status timepatch-backup']) {
      assert.ok(!server.commands.some((c) => c.includes(fragment)), `el paso posterior no debió ejecutarse: ${fragment}`);
    }
  });

  it('f. la ejecución real exige plan aprobado: un draft con sshTarget lanza error y no toca el servidor', async () => {
    const plan = draftPlan();
    await assert.rejects(() => executePlan(store, audit, plan.id, { sshTarget: target }), /aprobación|draft/);
    assert.equal(store.get(plan.id)?.status, 'draft');
    assert.equal(server.commands.length, 0, 'ningún comando debió llegar al servidor falso');
  });

  it('g. dry-run con sshTarget no toca el servidor falso', async () => {
    const plan = draftPlan();
    const result = await executePlan(store, audit, plan.id, { dryRun: true, sshTarget: target });

    assert.equal(result.dryRun, true);
    assert.equal(result.executed, false);
    assert.equal(store.get(plan.id)?.status, 'draft');
    assert.equal(server.commands.length, 0, 'el dry-run no debe enviar ningún comando por SSH');
    assert.ok(result.stepsLog.every((l) => l.startsWith('[dry-run]')));
  });
});

describe('guard de servidor en executePlan (plan de otro servidor no se ejecuta por SSH)', () => {
  let dir: string;
  let audit: AuditLog;
  let store: PlanStore;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'timepatch-guard-server-'));
    audit = new AuditLog(dir);
    store = new PlanStore(dir);
    resetExecutionBreaker();
    stopController.reset();
    delete process.env.TIMEPATCH_STOP_FILE;
  });
  afterEach(() => {
    resetExecutionBreaker();
    stopController.reset();
    delete process.env.TIMEPATCH_STOP_FILE;
    rmSync(dir, { recursive: true, force: true });
  });

  it('un plan aprobado del demo no se ejecuta contra un destino SSH distinto', async () => {
    const diag = diagnoseByRules(collectDemo('problemas'));
    const plan = buildPlan(diag, 'demo-problemas', '/var/www/negocio-ejemplo.mx', 'https://negocio-ejemplo.mx', false);
    store.save(plan);
    await executePlan(store, audit, plan.id, { dryRun: true });
    approvePlan(store, audit, plan.id, 'cliente-demo');
    await assert.rejects(
      () => executePlan(store, audit, plan.id, { sshTarget: target }),
      /no coincide|demo-problemas/,
    );
    assert.equal(store.get(plan.id)?.status, 'approved', 'el plan sigue aprobado, no se ejecutó nada');
  });
});
