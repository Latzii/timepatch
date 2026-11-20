import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { collectDemo } from '../src/collectors/demo';
import { diagnoseByRules } from '../src/diagnose/rules';
import { buildPlan } from '../src/plan';
import { parseGeminiJson } from '../src/diagnose/gemini';
import { ClaudeProvider } from '../src/diagnose/claude';
import { diagnose } from '../src/diagnose';

describe('diagnóstico por reglas', () => {
  it('el servidor sano no genera hallazgos', () => {
    const d = diagnoseByRules(collectDemo('sano'));
    assert.equal(d.provider, 'rules');
    assert.equal(d.rulesOnly, true);
    assert.equal(d.findings.length, 0);
    assert.match(d.summary, /sano/i);
  });

  it('el servidor con problemas genera los hallazgos críticos esperados', () => {
    const d = diagnoseByRules(collectDemo('problemas'));
    const titles = d.findings.map((f) => f.title);
    assert.ok(titles.some((t) => t.includes('Disco casi lleno')));
    assert.ok(titles.some((t) => t.includes('SSL por vencer')));
    assert.ok(titles.some((t) => t.includes('Contact Form 7')));
    assert.ok(titles.some((t) => t.includes('WordPress desactualizado')));
    assert.ok(titles.some((t) => t.includes('PHP')));
    assert.ok(titles.some((t) => t.includes('Respaldo')));
    const critical = d.findings.filter((f) => f.severity === 'critical');
    assert.ok(critical.length >= 2, 'debe haber al menos 2 hallazgos críticos');
    // Cada hallazgo cita evidencia concreta.
    for (const f of d.findings) assert.ok(f.evidence.length > 0, `hallazgo sin evidencia: ${f.title}`);
  });
});

describe('plan de arreglo', () => {
  it('el plan del servidor con problemas empieza con un respaldo', () => {
    const d = diagnoseByRules(collectDemo('problemas'));
    const plan = buildPlan(d, 'problemas', '/var/www/negocio-ejemplo.mx');
    assert.equal(plan.status, 'draft');
    assert.equal(plan.steps[0].title, 'Respaldo completo antes de tocar nada');
    assert.ok(plan.steps.length > 1);
    for (const s of plan.steps) {
      assert.ok(['low', 'medium', 'high'].includes(s.risk));
      assert.ok(s.command.length > 0);
      assert.ok(s.rollback.length > 0);
    }
  });

  it('el plan del servidor sano no propone cambios', () => {
    const d = diagnoseByRules(collectDemo('sano'));
    const plan = buildPlan(d, 'sano', '/var/www/tienda-ejemplo.mx');
    assert.equal(plan.steps.length, 1);
    assert.equal(plan.steps[0].title, 'Sin acciones necesarias');
  });
});

describe('proveedor Gemini (parseo)', () => {
  it('parseGeminiJson acepta JSON válido y rechaza basura', () => {
    const ok = parseGeminiJson(
      '```json\n{"summary": "Todo bien.", "findings": [{"id": "G-1", "severity": "warning", "category": "disk", "title": "Disco alto", "detail": "x", "evidence": "y"}]}\n```',
    );
    assert.ok(ok);
    assert.equal(ok.findings.length, 1);
    assert.equal(parseGeminiJson('esto no es json'), null);
    assert.equal(parseGeminiJson('{"summary": 5, "findings": []}'), null);
  });
});

describe('proveedor Claude (desactivado por defecto)', () => {
  it('no está disponible sin CLAUDE_ENABLED=true', () => {
    delete process.env.CLAUDE_ENABLED;
    delete process.env.ANTHROPIC_API_KEY;
    const p = new ClaudeProvider();
    const s = p.available();
    assert.equal(s.ok, false);
    assert.match(s.reason, /desactivado/i);
  });

  it('diagnose() con claude desactivado lanza error claro, no finge un diagnóstico', async () => {
    delete process.env.CLAUDE_ENABLED;
    await assert.rejects(() => diagnose(collectDemo('problemas'), 'claude'), /desactivado/i);
  });
});

describe('selector de proveedor con caída segura', () => {
  it('gemini sin llave cae a reglas y lo etiqueta', async () => {
    delete process.env.GEMINI_API_KEY;
    const d = await diagnose(collectDemo('problemas'), 'gemini');
    assert.equal(d.rulesOnly, true);
    assert.match(d.summary, /no disponible/i);
    assert.ok(d.findings.length > 0, 'la caída a reglas debe seguir detectando problemas');
  });
});
