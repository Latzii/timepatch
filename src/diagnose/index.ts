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

export { diagnoseByRules } from './rules';
export { ClaudeProvider } from './claude';
export { GeminiProvider, parseGeminiJson } from './gemini';

export function getProvider(name: ProviderName): AiProvider {
  switch (name) {
    case 'gemini':
      return new GeminiProvider();
    case 'claude':
      return new ClaudeProvider();
    case 'rules':
    default:
      return {
        name: 'rules',
        available: () => ({ ok: true, reason: 'Diagnóstico por reglas, sin IA y sin costo.' }),
        diagnose: async (report: ServerReport) => diagnoseByRules(report),
      };
  }
}

/** Estado de los tres proveedores (para `vigia status`). */
export function providerStatus(): { name: ProviderName; ok: boolean; reason: string }[] {
  return (['rules', 'gemini', 'claude'] as ProviderName[]).map((name) => {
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
    return { ...base, summary: `${base.summary} (Proveedor ${providerName} no disponible: ${check.reason})` };
  }
  try {
    return await provider.diagnose(report);
  } catch (err) {
    const base = diagnoseByRules(report);
    const msg = err instanceof Error ? err.message : String(err);
    return { ...base, summary: `${base.summary} (El proveedor ${providerName} falló (${msg}); se usó el diagnóstico por reglas.)` };
  }
}
