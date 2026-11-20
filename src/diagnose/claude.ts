/**
 * Proveedor Claude (vía de producción, INACTIVA por defecto).
 *
 * REGLA DE COSTO — decisión de Isaac (2026-11-20): él NO paga por Claude,
 * ni suscripción ni API de su bolsillo. Por eso este proveedor exige DOS
 * condiciones a la vez:
 *   1. ANTHROPIC_API_KEY en el entorno, y
 *   2. CLAUDE_ENABLED=true (bandera explícita).
 *
 * Sin ambas, el proveedor se niega y Timepatch sigue con reglas o Gemini.
 * El gasto de API de Claude en producción se cubre con los créditos del
 * programa Claude for Startups cuando existan — no con dinero de Isaac.
 * Ver docs/pitch-claude-startups.md.
 */
import Anthropic from '@anthropic-ai/sdk';
import type { Diagnosis, ProviderName, ServerReport } from '../types';
import { diagnoseByRules } from './rules';
import type { AiProvider } from './gemini';

const CLAUDE_MODEL = process.env.CLAUDE_MODEL ?? 'claude-sonnet-4-5-20250929';

const PROMPT = `Eres un administrador de sistemas senior que cuida sitios WordPress de negocios pequeños.
Te doy el estado de un servidor (JSON) y un diagnóstico previo por reglas.
Devuelve SOLO un objeto JSON válido, sin markdown ni texto extra, con esta forma:
{"summary": "resumen en español, 2-3 frases", "findings": [{"id": "C-1", "severity": "critical|warning|info", "category": "disk|wordpress|plugins|themes|php|ssl|backup|load|uptime", "title": "...", "detail": "...", "evidence": "..."}]}
Reglas: no inventes datos que no estén en el reporte; puedes reordenar y priorizar los hallazgos por reglas y añadir contexto útil, pero cada hallazgo debe apoyarse en un dato del reporte. Si no hay problemas, devuelve findings vacío y un resumen que lo diga.`;

export class ClaudeProvider implements AiProvider {
  name: ProviderName = 'claude';

  available(): { ok: boolean; reason: string } {
    if (process.env.CLAUDE_ENABLED !== 'true') {
      return {
        ok: false,
        reason:
          'Claude está desactivado por defecto (decisión de costo: Isaac no paga por Claude). ' +
          'Para activarlo se necesitan ANTHROPIC_API_KEY y CLAUDE_ENABLED=true. ' +
          'El gasto se cubre con créditos del programa Claude for Startups, no con dinero de Isaac.',
      };
    }
    if (!process.env.ANTHROPIC_API_KEY) {
      return { ok: false, reason: 'CLAUDE_ENABLED=true pero falta ANTHROPIC_API_KEY en el entorno.' };
    }
    return { ok: true, reason: `Claude listo (modelo ${CLAUDE_MODEL}).` };
  }

  async diagnose(report: ServerReport): Promise<Diagnosis> {
    const check = this.available();
    if (!check.ok) throw new Error(check.reason);
    const base = diagnoseByRules(report);
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const msg = await client.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 1500,
      messages: [
        {
          role: 'user',
          content:
            `${PROMPT}\n\nREPORTE:\n${JSON.stringify(report, null, 2)}\n\nDIAGNÓSTICO POR REGLAS:\n${JSON.stringify(base.findings, null, 2)}`,
        },
      ],
    });
    const text = msg.content
      .filter((b) => b.type === 'text')
      .map((b) => (b as { text: string }).text)
      .join('');
    const cleaned = text.replace(/^```json\s*/i, '').replace(/\s*```\s*$/, '').trim();
    try {
      const obj = JSON.parse(cleaned) as { summary: string; findings: Diagnosis['findings'] };
      if (typeof obj.summary !== 'string' || !Array.isArray(obj.findings)) throw new Error('forma inválida');
      return {
        serverId: report.serverId,
        generatedAt: new Date().toISOString(),
        provider: 'claude',
        rulesOnly: false,
        summary: obj.summary,
        findings: obj.findings,
      };
    } catch {
      return { ...base, summary: `${base.summary} (Claude devolvió una respuesta no válida; se usó el diagnóstico por reglas.)` };
    }
  }
}
