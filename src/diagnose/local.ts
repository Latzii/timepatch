/**
 * Cerebro local gratuito: modelo de pesos ligeros open source corriendo EN
 * el servidor del cliente, sin API, sin llave y sin que los datos salgan.
 *
 * Dos rutas soportadas, ambas HTTP local:
 *   - Ollama            (http://127.0.0.1:11434, /api/generate)
 *   - llama.cpp server  (http://127.0.0.1:8080, /completion) o cualquier
 *     servidor compatible con la API de OpenAI (/v1/chat/completions).
 *
 * Modelos chicos recomendados (cuantizados Q4, pesos abiertos):
 *   - Qwen2.5 0.5B Instruct  ~400 MB en disco, ~600 MB RAM en uso
 *   - Qwen2.5 1.5B Instruct  ~1 GB en disco, ~1.6 GB RAM en uso
 *   - Llama 3.2 1B Instruct  ~800 MB en disco, ~1.2 GB RAM en uso
 *
 * HONESTIDAD DE RAM: en un VPS de 1 GB que ya corre WordPress + MariaDB
 * (nuestro demo usa ~350 MB y deja ~600 MB libres), el 0.5B apenas cabe y
 * compite con PHP; el 1.5B NO cabe. Por eso el modo por defecto en VPS
 * chicos sigue siendo reglas ($0, 0 MB extra) y el cerebro local se
 * recomienda en VPS de 2 GB+. Si el modelo local no responde, se cae a
 * reglas y se etiqueta: nunca se inventa un diagnóstico.
 */
import type { Diagnosis, ProviderName, ServerReport } from '../types';
import { diagnoseByRules } from './rules';
import { parseGeminiJson } from './gemini';
import type { AiProvider } from './gemini';

export const LOCAL_MODEL = process.env.TIMEPATCH_LOCAL_MODEL ?? 'qwen2.5:0.5b';
export const LOCAL_URL = process.env.TIMEPATCH_LOCAL_URL ?? 'http://127.0.0.1:11434';

const PROMPT = `Eres un administrador de sistemas senior que cuida sitios WordPress de negocios pequeños.
Te doy el estado de un servidor (JSON) y un diagnóstico previo por reglas.
Devuelve SOLO un objeto JSON válido, sin markdown ni texto extra, con esta forma:
{"summary": "resumen en español, 2-3 frases", "findings": [{"id": "L-1", "severity": "critical|warning|info", "category": "disk|wordpress|plugins|themes|php|ssl|backup|load|uptime", "title": "...", "detail": "...", "evidence": "..."}]}
Reglas: no inventes datos que no estén en el reporte; prioriza por riesgo real para el negocio. Si no hay problemas, findings vacío.`;

export class LocalProvider implements AiProvider {
  name: ProviderName = 'local';
  constructor(private baseUrl: string = LOCAL_URL, private model: string = LOCAL_MODEL) {}

  available(): { ok: boolean; reason: string } {
    if (process.env.TIMEPATCH_LOCAL_ENABLED !== 'true') {
      return { ok: false, reason: 'Cerebro local desactivado (TIMEPATCH_LOCAL_ENABLED != true). En VPS de 1 GB se recomienda reglas; el modelo local pide 2 GB+.' };
    }
    return { ok: true, reason: `Modelo local ${this.model} en ${this.baseUrl} (pesos abiertos, $0, datos sin salir del servidor).` };
  }

  /** Pide texto al modelo local. Soporta Ollama y llama.cpp/OpenAI-compat. */
  async complete(prompt: string, timeoutMs = 120000): Promise<string> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      // Primero Ollama; si la ruta no existe, formato OpenAI (llama.cpp).
      let res = await fetch(`${this.baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: this.model, prompt, stream: false, options: { temperature: 0.2, num_predict: 800 } }),
        signal: ctrl.signal,
      }).catch(() => null);
      if (res?.ok) {
        const data = (await res.json()) as { response?: string };
        if (data.response) return data.response;
      }
      res = await fetch(`${this.baseUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: this.model, messages: [{ role: 'user', content: prompt }], temperature: 0.2, max_tokens: 800 }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`Modelo local respondió HTTP ${res.status}`);
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const text = data.choices?.[0]?.message?.content;
      if (!text) throw new Error('Modelo local devolvió respuesta vacía');
      return text;
    } finally {
      clearTimeout(timer);
    }
  }

  async diagnose(report: ServerReport): Promise<Diagnosis> {
    const check = this.available();
    if (!check.ok) throw new Error(check.reason);
    const base = diagnoseByRules(report);
    const text = await this.complete(
      `${PROMPT}\n\nREPORTE:\n${JSON.stringify(report)}\n\nDIAGNÓSTICO POR REGLAS:\n${JSON.stringify(base.findings)}`,
    );
    const parsed = parseGeminiJson(text);
    if (!parsed) throw new Error('El modelo local no devolvió JSON válido; se cae a reglas.');
    return {
      serverId: report.serverId,
      generatedAt: new Date().toISOString(),
      provider: 'local',
      rulesOnly: false,
      summary: parsed.summary,
      findings: parsed.findings,
    };
  }
}
