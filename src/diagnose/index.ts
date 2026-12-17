/**
 * Selector de proveedor de diagnóstico.
 *
 * Orden y costo:
 *   - rules  (por defecto): $0, siempre disponible, sin llave.
 *   - gemini: $0 en desarrollo con la llave de Isaac (GEMINI_API_KEY).
 *   - claude: vía de producción, INACTIVA salvo ANTHROPIC_API_KEY +
 *             CLAUDE_ENABLED=true. El gasto lo cubren los créditos del
 *             programa Claude for Startups, nunca Isaac.
 *
 * `diagnose()` siempre devuelve un diagnóstico válido: si el proveedor de IA
 * falla o no está disponible, cae al diagnóstico por reglas y lo etiqueta.
 */
import type { Diagnosis, ProviderName, ServerReport } from '../types';
import { ClaudeProvider } from './claude';
import { GeminiProvider } from './gemini';
import type { AiProvider } from './gemini';
import { diagnoseByRules } from './rules';
import { LocalProvider } from './local';
import { scanForInjection } from '../policy';

export { diagnoseByRules } from './rules';
export { diagnoseExternal } from './external';
export { ClaudeProvider } from './claude';
export { GeminiProvider, parseGeminiJson } from './gemini';
export { LocalProvider } from './local';

export function getProvider(name: ProviderName): AiProvider {
  switch (name) {
    case 'gemini':
      return new GeminiProvider();
    case 'claude':
      return new ClaudeProvider();
    case 'local':
      return new LocalProvider();
    case 'rules':
    default:
      return {
        name: 'rules',
        available: () => ({ ok: true, reason: 'Diagnóstico por reglas, sin IA y sin costo.' }),
        diagnose: async (report: ServerReport) => diagnoseByRules(report),
      };
  }
}

/**
 * Hook anti-inyección (R14): valida el texto del diagnóstico (reglas,
 * Gemini o Claude) antes de usarlo. Si detecta contenido con apariencia
 * de instrucciones, lo neutraliza y marca el diagnóstico con
 * `injectionFlagged` para que el llamador lo registre en auditoría como
 * intento sospechoso (`suspicious_input`). El modelo nunca emite
 * comandos; esto protege el texto que alimenta el plan.
 */
export function sanitizeDiagnosis(diagnosis: Diagnosis): Diagnosis {
  const summaryScan = scanForInjection(diagnosis.summary);
  let flagged = summaryScan.suspicious;
  const findings = diagnosis.findings.map((f) => {
    const titleScan = scanForInjection(f.title);
    const detailScan = scanForInjection(f.detail);
    const evidenceScan = scanForInjection(f.evidence);
    if (titleScan.suspicious || detailScan.suspicious || evidenceScan.suspicious) {
      flagged = true;
      return { ...f, title: titleScan.sanitized, detail: detailScan.sanitized, evidence: evidenceScan.sanitized };
    }
    return f;
  });
  if (!flagged) return diagnosis;
  return { ...diagnosis, summary: summaryScan.sanitized, findings, injectionFlagged: true };
}

/** Estado de los tres proveedores (para `timepatch status`). */
export function providerStatus(): { name: ProviderName; ok: boolean; reason: string }[] {
  return (['rules', 'local', 'gemini', 'claude'] as ProviderName[]).map((name) => {
    const p = getProvider(name);
    const s = p.available();
    return { name, ok: s.ok, reason: s.reason };
  });
}

/**
 * Diagnostica con el proveedor pedido. Si el proveedor no está disponible
 * o la llamada falla, cae a reglas y marca el resultado como rulesOnly,
 * salvo que el proveedor sea 'claude' y esté desactivado: en ese caso se
 * devuelve el error tal cual para que el usuario entienda por qué no se
 * usó Claude (no se finge un diagnóstico de Claude).
 */
export async function diagnose(report: ServerReport, providerName: ProviderName): Promise<Diagnosis> {
  const provider = getProvider(providerName);
  const check = provider.available();
  if (!check.ok) {
    if (providerName === 'claude') throw new Error(check.reason);
    const base = diagnoseByRules(report);
    return sanitizeDiagnosis({ ...base, summary: `${base.summary} (Proveedor ${providerName} no disponible: ${check.reason})` });
  }
  try {
    return sanitizeDiagnosis(await provider.diagnose(report));
  } catch (err) {
    const base = diagnoseByRules(report);
    const msg = err instanceof Error ? err.message : String(err);
    return sanitizeDiagnosis({ ...base, summary: `${base.summary} (El proveedor ${providerName} falló (${msg}); se usó el diagnóstico por reglas.)` });
  }
}
