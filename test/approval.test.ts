import assert from 'node:assert/strict';
import { describe, it, beforeEach, afterEach } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { collectDemo } from '../src/collectors/demo';
import { diagnoseByRules } from '../src/diagnose/rules';
import { buildPlan } from '../src/plan';
import { AuditLog } from '../src/audit';
import { PlanStore, approvePlan, executePlan, resetExecutionBreaker } from '../src/approval';

let dir: string;
let audit: AuditLog;
let store: PlanStore;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'timepatch-test-'));
  audit = new AuditLog(dir);
  store = new PlanStore(dir);
  resetExecutionBreaker();
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

async function makeApprovedPlan() {
  const diag = diagnoseByRules(collectDemo('problemas'));
  const plan = buildPlan(diag, 'problemas', '/var/www/negocio-ejemplo.mx');
  store.save(plan);
  // R7: el dry-run previo es obligatorio antes de aprobar.
  await executePlan(store, audit, plan.id, { dryRun: true });
  return plan;
}

describe('flujo de aprobación', () => {
  it('nada se ejecuta sin aprobar: executePlan se niega en draft', async () => {
    const plan = await makeApprovedPlan();
    await assert.rejects(() => executePlan(store, audit, plan.id, { simulate: true }), /sin aprobación explícita/);
    assert.equal(store.get(plan.id)?.status, 'draft');
  });

  it('aprobar cambia el estado y registra quién aprobó', async () => {
    const plan = await makeApprovedPlan();
    const approved = approvePlan(store, audit, plan.id, 'cliente-demo');
    assert.equal(approved.status, 'approved');
    assert.equal(approved.approvedBy, 'cliente-demo');
    assert.ok(approved.approvedAt);
    assert.equal(store.get(plan.id)?.status, 'approved');
  });

  it('no se puede aprobar un plan ya ejecutado', async () => {
    const plan = await makeApprovedPlan();
    approvePlan(store, audit, plan.id, 'cliente-demo');
    await executePlan(store, audit, plan.id, { simulate: true });
    assert.throws(() => approvePlan(store, audit, plan.id, 'cliente-demo'), /ya se ejecutó/);
  });

  it('el dry-run no ejecuta nada y no cambia el estado del plan', async () => {
    const plan = await makeApprovedPlan();
    approvePlan(store, audit, plan.id, 'cliente-demo');
    const result = await executePlan(store, audit, plan.id, { dryRun: true });
    assert.equal(result.executed, false);
    assert.equal(result.dryRun, true);
    assert.equal(result.stepsLog.length, plan.steps.length);
    assert.ok(result.stepsLog.every((l) => l.startsWith('[dry-run]')));
    assert.equal(store.get(plan.id)?.status, 'approved', 'el dry-run no debe marcar el plan como ejecutado');
    assert.equal(store.get(plan.id)?.executedAt, null);
  });

  it('la ejecución simulada marca el plan como ejecutado', async () => {
    const plan = await makeApprovedPlan();
    approvePlan(store, audit, plan.id, 'cliente-demo');
    const result = await executePlan(store, audit, plan.id, { simulate: true });
    assert.equal(result.executed, true);
    assert.equal(store.get(plan.id)?.status, 'executed');
    assert.ok(store.get(plan.id)?.executedAt);
  });

  it('aprobar un plan inexistente falla', () => {
    assert.throws(() => approvePlan(store, audit, 'plan-que-no-existe', 'x'), /No existe/);
  });
});

describe('registro de auditoría', () => {
  it('es append-only y registra cada evento en orden', async () => {
    const plan = await makeApprovedPlan();
    audit.append('check', 'problemas', 'chequeo 1');
    approvePlan(store, audit, plan.id, 'cliente-demo');
    await executePlan(store, audit, plan.id, { dryRun: true });
    await executePlan(store, audit, plan.id, { simulate: true });

    const events = audit.readAll();
    const types = events.map((e) => e.type);
    assert.deepEqual(types, ['dry_run', 'check', 'plan_approved', 'dry_run', 'backup_verified', 'execute_simulated']);
    // Los eventos quedan ligados al plan y al servidor.
    assert.ok(events.every((e) => e.serverId === 'problemas'));
    assert.equal(events[2].planId, plan.id);
    // Timestamps en orden creciente.
    const ts = events.map((e) => e.ts);
    assert.deepEqual(ts, [...ts].sort());
  });

  it('el archivo de auditoría solo crece entre lecturas', () => {
    audit.append('check', 'sano', 'primero');
    const first = audit.readAll().length;
    audit.append('check', 'sano', 'segundo');
    assert.equal(audit.readAll().length, first + 1);
  });
});
