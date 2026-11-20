/**
 * Proveedor Gemini (motor de IA para desarrollo y pruebas, $0 para Isaac).
 *
 * Lee la llave de GEMINI_API_KEY (variable de entorno). La llave nunca se
 * escribe en archivos ni se pide en chat: Isaac la pasa por el canal seguro.
 * Modelo por defecto: gemini-3.5-flash (verificado funcionando el 2026-11-20
 * vía el conector custom.gemini; se puede cambiar con GEMINI_MODEL).
 *
 * El proveedor NO inventa hallazgos: recibe el reporte estructurado y el
 * diagnóstico por reglas, y devuelve un JSON con la misma forma. Si la
 * respuesta no es JSON válido o la API falla, se cae de forma segura al
 * diagnóstico por reglas y lo dice claramente.
 */
import type { Diagnosis, Finding, ProviderName, ServerReport } from '../types';
import { diagnoseByRules } from './rules';

export interface AiProvider {
  name: ProviderName;
  /** ¿Está disponible con la configuración actual del entorno? */
  available(): { ok: boolean; reason: string };
  diagnose(report: ServerReport): Promise<Diagnosis>;
}

const GEMINI_MODEL = process.env.GEMINI_MODEL ?? 'gemini-3.5-flash';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const PROMPT = `Eres un administrador de sistemas senior que cuida sitios WordPress de negocios pequeños.
Te doy el estado de un servidor (JSON) y un diagnóstico previo por reglas.
Devuelve SOLO un objeto JSON válido, sin markdown ni texto extra, con esta forma:
{"summary": "resumen en español, 2-3 frases", "findings": [{"id": "G-1", "severity": "critical|warning|info", "category": "disk|wordpress|plugins|themes|php|ssl|backup|load|uptime", "title": "...", "detail": "...", "evidence": "..."}]}
Reglas: no inventes datos que no estén en el reporte; puedes reordenar y priorizar los hallazgos por reglas y añadir contexto útil (por ejemplo, por qué un plugin desactualizado concreto es riesgoso), pero cada hallazgo debe apoyarse en un dato del reporte. Si no hay problemas, devuelve findings vacío y un resumen que lo diga.`;

export class GeminiProvider implements AiProvider {
  name: ProviderName = 'gemini';

  available(): { ok: boolean; reason: string } {
    if (!process.env.GEMINI_API_KEY) {
      return { ok: false, reason: 'Falta GEMINI_API_KEY en el entorno. Sin llave, Timepatch usa el diagnóstico por reglas.' };
    }
    return { ok: true, reason: `Gemini listo (modelo ${GEMINI_MODEL}).` };
  }

  async diagnose(report: ServerReport): Promise<Diagnosis> {
    const check = this.available();
    if (!check.ok) throw new Error(check.reason);
    const base = diagnoseByRules(report);
    const body = {
      contents: [
        {
          parts: [
            { text: PROMPT },
            { text: `REPORTE:\n${JSON.stringify(report, null, 2)}\n\nDIAGNÓSTICO POR REGLAS:\n${JSON.stringify(base.findings, null, 2)}` },
          ],
        },
      ],
      generationConfig: { temperature: 0.2, maxOutputTokens: 1500 },
    };
    const res = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY as string },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Gemini respondió HTTP ${res.status}: ${text.slice(0, 300)}`);
    }
    const payload = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const text = payload.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    const parsed = parseGeminiJson(text);
    if (!parsed) {
      // Respuesta no utilizable: caída segura a reglas, sin mentir.
      return { ...base, summary: `${base.summary} (Gemini devolvió una respuesta no válida; se usó el diagnóstico por reglas.)` };
    }
    return {
      serverId: report.serverId,
      generatedAt: new Date().toISOString(),
      provider: 'gemini',
      rulesOnly: false,
      summary: parsed.summary,
      findings: parsed.findings,
    };
  }
}

/** Extrae el JSON de la respuesta (tolera fences ```json). Exportada para tests. */
export function parseGeminiJson(text: string): { summary: string; findings: Finding[] } | null {
  const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```\s*$/, '').trim();
  try {
    const obj = JSON.parse(cleaned) as { summary?: unknown; findings?: unknown };
    if (typeof obj.summary !== 'string' || !Array.isArray(obj.findings)) return null;
    const findings = obj.findings.filter(
      (f): f is Finding =>
        typeof f === 'object' && f !== null &&
        typeof (f as Finding).id === 'string' &&
        typeof (f as Finding).title === 'string' &&
        typeof (f as Finding).detail === 'string' &&
        typeof (f as Finding).evidence === 'string' &&
        ['critical', 'warning', 'info'].includes((f as Finding).severity),
    );
    return { summary: obj.summary, findings };
  } catch {
    return null;
  }
}
