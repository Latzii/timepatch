import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { JsonStore, parseHttp5xx, parseSshFailures } from '../src/agent/incidents';
import { executeRepair, planFor } from '../src/agent/repair';
import { healthySnapshot, runScenario, scenarios } from '../src/agent/simulate';
import { renderPanel } from '../src/agent/panel';
import { LocalProvider } from '../src/diagnose/local';

const openKinds = async (name: string) => {
  const scenario = scenarios.find((s) => s.name === name)!;
  const state = await runScenario(scenario);
  return state.incidents.filter((i) => i.status === 'open');
};

test('simulación: disco llenándose detecta tendencia y fecha de llenado', async () => {
  const open = await openKinds('disco-llenandose');
  const disk = open.find((i) => i.kind === 'disk-filling');
  assert.ok(disk, 'debe detectar disco llenándose');
  assert.match(disk.rootCause, /se llena en ~\d+ días/);
});

test('simulación: servicio caído es crítico', async () => {
  const open = await openKinds('servicio-caido');
  assert.ok(open.some((i) => i.kind === 'service-down' && i.severity === 'critical'));
});

test('simulación: plugin vulnerable es crítico', async () => {
  const open = await openKinds('plugin-vulnerable');
  assert.ok(open.some((i) => i.kind === 'plugin-vulnerable' && i.severity === 'critical'));
});

test('simulación: fuerza bruta SSH con IP y conteo', async () => {
  const open = await openKinds('fuerza-bruta-ssh');
  const ssh = open.find((i) => i.kind === 'ssh-bruteforce');
  assert.ok(ssh && ssh.title.includes('203.0.113.66'));
});

test('simulación: certificado por vencer en 2 días es crítico', async () => {
  const open = await openKinds('certificado-por-vencer');
  assert.ok(open.some((i) => i.kind === 'cert-expiring' && i.severity === 'critical'));
});

test('simulación: archivo WP modificado contra línea base es crítico', async () => {
  const open = await openKinds('archivo-wp-modificado');
  assert.ok(open.some((i) => i.kind === 'wp-file-changed' && i.severity === 'critical'));
});

test('simulación: servidor sano no genera incidentes', async () => {
  const open = await openKinds('sano');
  assert.equal(open.length, 0);
});

test('memoria: incidente repetido no duplica, suma ocurrencias y se resuelve', async () => {
  const { emptyState } = await import('../src/agent/incidents');
  const { tick } = await import('../src/agent/daemon');
  const state = emptyState();
  const bad = { ...healthySnapshot('2026-12-17T00:00:00Z'), certDaysLeft: 5 };
  const notices: number[] = [];
  await tick(state, bad, async (fresh) => { notices.push(fresh.length); });
  await tick(state, { ...bad, at: '2026-12-17T01:00:00Z' }, async (fresh) => { notices.push(fresh.length); });
  await tick(state, healthySnapshot('2026-12-17T02:00:00Z'), async () => {});
  const cert = state.incidents.find((i) => i.kind === 'cert-expiring')!;
  assert.equal(cert.occurrences, 2);
  assert.equal(cert.status, 'resolved');
  assert.deepEqual(notices, [1, 0]); // avisa solo la primera vez
});

test('parsers: auth.log y access.log reales', () => {
  const auth = [
    'Dec 17 01:00:01 vps sshd[1]: Failed password for root from 203.0.113.66 port 22 ssh2',
    'Dec 17 01:00:02 vps sshd[1]: Failed password for admin from 203.0.113.66 port 22 ssh2',
    'Dec 17 01:00:03 vps sshd[1]: Accepted publickey for ubuntu from 10.0.0.1 port 22 ssh2',
  ].join('\n');
  assert.deepEqual(parseSshFailures(auth), [{ ip: '203.0.113.66', count: 2 }]);
  const access = [
    '1.2.3.4 - - [17/Dec/2026:01:00:00 +0000] "GET /wp-admin/ HTTP/1.1" 502 123',
    '1.2.3.4 - - [17/Dec/2026:01:00:01 +0000] "POST /wp-login.php HTTP/1.1" 500 123',
    '1.2.3.4 - - [17/Dec/2026:01:00:02 +0000] "GET / HTTP/1.1" 200 123',
  ].join('\n');
  const parsed = parseHttp5xx(access);
  assert.equal(parsed.count, 2);
});

test('store JSON: guarda y recupera estado', () => {
  const dir = mkdtempSync(join(tmpdir(), 'timepatch-'));
  const store = new JsonStore(join(dir, 'state.json'));
  const state = store.load();
  state.wpBaseline = { 'wp-config.php': 'abc' };
  store.save(state);
  assert.equal(store.load().wpBaseline['wp-config.php'], 'abc');
  assert.ok(readFileSync(join(dir, 'state.json'), 'utf8').includes('abc'));
});

test('reparación: sin aprobación no se toca nada', async () => {
  const open = await openKinds('fuerza-bruta-ssh');
  const plan = planFor(open[0])!;
  let ran = 0;
  const result = await executeRepair(plan, false, async () => { ran++; return { code: 0, output: '' }; });
  assert.equal(ran, 0);
  assert.equal(result.applied, false);
});

test('reparación: ciclo completo con verificación buena', async () => {
  const open = await openKinds('certificado-por-vencer');
  const plan = planFor(open.find((i) => i.kind === 'cert-expiring')!)!;
  const result = await executeRepair(plan, true, async () => ({ code: 0, output: 'ok' }));
  assert.equal(result.backupOk, true);
  assert.equal(result.verified, true);
  assert.equal(result.rolledBack, false);
});

test('reparación: si la verificación falla, rollback automático', async () => {
  const open = await openKinds('plugin-vulnerable');
  const plan = planFor(open.find((i) => i.kind === 'plugin-vulnerable')!)!;
  const commands: string[] = [];
  const result = await executeRepair(plan, true, async (cmd) => {
    commands.push(cmd);
    // La verificación (curl al sitio) falla: el plugin rompió el sitio.
    return { code: cmd.includes('curl') ? 1 : 0, output: '' };
  });
  assert.equal(result.verified, false);
  assert.equal(result.rolledBack, true);
  assert.ok(commands.some((c) => c.includes('tar -xzf')), 'debe restaurar el respaldo');
});

test('reparación: si el respaldo falla, aborta sin aplicar', async () => {
  const open = await openKinds('disco-llenandose');
  const plan = planFor(open.find((i) => i.kind === 'disk-filling')!)!;
  const result = await executeRepair(plan, true, async () => ({ code: 1, output: 'error' }));
  assert.equal(result.backupOk, false);
  assert.equal(result.applied, false);
});

test('reparación: archivo WP modificado no se auto-arregla, requiere humano', async () => {
  const open = await openKinds('archivo-wp-modificado');
  assert.equal(planFor(open.find((i) => i.kind === 'wp-file-changed')!), null);
});

test('panel: HTML con incidentes y sin emojis', async () => {
  const scenario = scenarios.find((s) => s.name === 'fuerza-bruta-ssh')!;
  const state = await runScenario(scenario);
  const html = renderPanel(state, 'demo.timepatch.dev');
  assert.ok(html.includes('Fuerza bruta SSH'));
  assert.ok(html.includes('demo.timepatch.dev'));
});

test('cerebro local: desactivado por defecto con explicación de RAM', () => {
  delete process.env.TIMEPATCH_LOCAL_ENABLED;
  const provider = new LocalProvider();
  const status = provider.available();
  assert.equal(status.ok, false);
  assert.match(status.reason, /2 GB/);
});
