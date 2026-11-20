/**
 * Política de seguridad de Timepatch (R3, R4, R14, R15).
 *
 * Tres defensas en un solo módulo, para que ninguna otra parte del código
 * tenga que reinventarlas:
 *
 *  1. Allowlist/denylist de comandos (R3/R4): cada comando de cada paso del
 *     plan se valida segmento a segmento. Denegación por defecto: todo lo
 *     que no está en la allowlist se rechaza, y la denylist absoluta
 *     bloquea lo irreversible o fuera de alcance aunque pareciera
 *     permitido. El modelo nunca emite comandos: los pasos los construye
 *     el código (src/plan.ts) y este módulo los verifica.
 *  2. Hook anti-inyección (R14): valida el texto del diagnóstico
 *     (reglas/Gemini/Claude) antes de usarlo. Detecta contenido con
 *     apariencia de instrucciones, lo registra (el llamador lo audita
 *     como `suspicious_input`) y lo neutraliza.
 *  3. Límites y cortacircuito (R15): máximo de pasos por plan, timeout
 *     por paso y parada tras fallos/denegaciones seguidas.
 */
import type { Plan, PlanStep, RiskLevel } from './types';

/* ------------------------------------------------------------------ */
/* Límites (R15)                                                       */
/* ------------------------------------------------------------------ */

/** Máximo de pasos que puede tener un plan. */
export const MAX_STEPS = 12;
/** Timeout por paso en ejecución SSH (2 minutos). */
export const STEP_TIMEOUT_MS = 120_000;
/** Timeout del chequeo de salud HTTP post-cambio (R9). */
export const HEALTH_CHECK_TIMEOUT_MS = 10_000;
/** Fallos/denegaciones seguidas que disparan el cortacircuito. */
export const MAX_CONSECUTIVE_FAILURES = 3;

/* ------------------------------------------------------------------ */
/* Allowlist / denylist de comandos (R3/R4)                            */
/* ------------------------------------------------------------------ */

/**
 * Prefijos permitidos para un segmento de comando. Un plan solo puede
 * contener estos verbos (y comentarios manuales `# ...`, que nunca se
 * ejecutan automáticamente). Todo lo demás se rechaza por defecto.
 */
export const ALLOWED_PREFIXES: readonly string[] = [
  'wp ', // WP-CLI: db export, core/plugin/theme update, list, version…
  'certbot ', // renovar certificados SSL
  'systemctl reload ', // recargar nginx/apache tras renovar el SSL
  'systemctl status ', // solo lectura del estado de un servicio/timer
  'systemctl is-active ', // solo lectura
  'tar ', // crear (y verificar) el respaldo
  'find ', // limpieza de caché/logs temporales
  'curl ', // chequeo HTTP del sitio (nunca con pipe a shell)
  'df ', // espacio en disco
  'ls ', // listar respaldos y archivos
  'crontab -l', // solo lectura de la tabla de cron
  'grep ', // filtrar salida de solo lectura
  'echo ', // salida informativa
  'test ', // comprobaciones (p. ej. test -s respaldo.tgz)
  'stat ', // metadatos de archivos
  'head ', // recortar salida
  'tail ', // recortar salida
  'du ', // uso de disco
  'free ', // memoria
  'uptime ', // carga y tiempo encendido
  'php ', // versión de PHP (solo lectura)
  'openssl ', // leer certificados (solo lectura)
];

/**
 * Denylist absoluta (R4): patrones que se bloquean siempre, aunque el
 * segmento pareciera empezar con un prefijo permitido. Lo irreversible
 * (borrar, vaciar bases de datos), la exfiltración y la escalada de
 * privilegios no tienen ninguna vía de ejecución en Timepatch.
 */
export const DENY_PATTERNS: readonly { pattern: RegExp; reason: string }[] = [
  { pattern: /\brm\s+(?:-[a-z]*r[a-z]*|--recursive)\b/i, reason: 'rm recursivo (borrado irreversible)' },
  { pattern: /\brm\b[^;&|]*\*/i, reason: 'rm con comodín * (borrado masivo)' },
  { pattern: /\brm\b[^;&|]*(backup|\/var\/backups)/i, reason: 'rm sobre respaldos (borrar la red de seguridad)' },
  { pattern: /\bdrop\s+(database|table)\b/i, reason: 'DROP DATABASE/TABLE (borrado de base de datos)' },
  { pattern: /\bdelete\s+from\b/i, reason: 'DELETE FROM (borrado de datos)' },
  { pattern: /\btruncate\s+(table\s+)?\w+/i, reason: 'TRUNCATE (vaciado de tabla)' },
  { pattern: /\bchmod\s+(\S+\s+)?777\b/i, reason: 'chmod 777 (permisos abiertos a todo el mundo)' },
  { pattern: /\bchmod\s+-R\b/i, reason: 'chmod recursivo' },
  { pattern: /\|\s*(sh|bash)\b/i, reason: 'pipe a shell (ejecución de código descargado)' },
  { pattern: /\$\(\s*(curl|wget|nc|sh|bash)\b/i, reason: 'sustitución de comando con descarga/red' },
  { pattern: /`[^`]*(curl|wget|nc|sh|bash|rm|sudo|chmod)\b/i, reason: 'backticks con comando de red o destructivo' },
  { pattern: /\bscp\s/i, reason: 'scp (exfiltración/copia fuera del servidor)' },
  { pattern: /\bcurl\b[^;&|]*\s(-F|--form)\b/i, reason: 'curl con subida de archivos (exfiltración)' },
  { pattern: /\b(wget|curl)\b[^;&|]*--post-file/i, reason: 'subida de archivo por HTTP (exfiltración)' },
  { pattern: /\bnc\s+-/i, reason: 'netcat (exfiltración / shell remota)' },
  { pattern: /\bmkfs\b/i, reason: 'mkfs (formateo de disco)' },
  { pattern: /\bdd\s+if=/i, reason: 'dd (escritura a bajo nivel en disco)' },
  { pattern: /\b(shutdown|reboot|poweroff)\b/i, reason: 'apagado/reinicio del servidor' },
  { pattern: /\bsudo\b/i, reason: 'sudo (escalada de privilegios; el usuario SSH ya tiene lo necesario)' },
  { pattern: /\beval\s/i, reason: 'eval (ejecución de texto como código)' },
  { pattern: />\s*\/(etc|root|var\/www|home)\b/i, reason: 'redirección de salida a rutas del sistema' },
];

/** Divide un comando en segmentos por &&, ||, ; y |. */
export function splitSegments(command: string): string[] {
  return command
    .split(/\s*(?:&&|\|\||;|\|)\s*/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export interface CommandValidation {
  ok: boolean;
  /** Por qué se rechazó (vacío si ok). */
  reason: string;
}

/**
 * Valida un comando completo. Un paso manual (`# ...`, que nunca se
 * ejecuta automáticamente) se permite solo si no esconde otro comando
 * tras un separador de shell.
 */
export function validateCommand(command: string): CommandValidation {
  const trimmed = command.trim();
  if (!trimmed) return { ok: false, reason: 'comando vacío' };

  // Paso manual: comentario puro, sin separadores ni sustituciones.
  if (trimmed.startsWith('#')) {
    if (/[;&|\n]/.test(trimmed) || /\$\(/.test(trimmed) || /`/.test(trimmed)) {
      return { ok: false, reason: 'comentario manual con separadores de shell escondidos' };
    }
    return { ok: true, reason: '' };
  }

  // Denylist absoluta: se revisa el comando completo primero.
  for (const { pattern, reason } of DENY_PATTERNS) {
    if (pattern.test(trimmed)) return { ok: false, reason: `denylist: ${reason}` };
  }

  // Allowlist por segmento: cada segmento debe empezar con un prefijo permitido.
  const segments = splitSegments(trimmed);
  if (segments.length === 0) return { ok: false, reason: 'comando vacío' };
  for (const seg of segments) {
    for (const { pattern, reason } of DENY_PATTERNS) {
      if (pattern.test(seg)) return { ok: false, reason: `denylist: ${reason}` };
    }
    if (!ALLOWED_PREFIXES.some((p) => seg.startsWith(p))) {
      return { ok: false, reason: `fuera de allowlist: el segmento "${seg.slice(0, 60)}" no empieza con ningún prefijo permitido` };
    }
  }
  return { ok: true, reason: '' };
}

export interface PlanValidation {
  ok: boolean;
  rejections: { stepId: string; title: string; reason: string }[];
}

/** Valida cada paso de un plan contra la política (R3/R4). */
export function validatePlan(plan: Plan): PlanValidation {
  const rejections: PlanValidation['rejections'] = [];
  if (plan.steps.length === 0) {
    rejections.push({ stepId: '-', title: '(plan vacío)', reason: 'un plan sin pasos no se puede aprobar' });
  }
  if (plan.steps.length > MAX_STEPS) {
    rejections.push({
      stepId: '-',
      title: '(límite de pasos)',
      reason: `el plan tiene ${plan.steps.length} pasos y el máximo es ${MAX_STEPS} (R15)`,
    });
  }
  for (const s of plan.steps) {
    const v = validateCommand(s.command);
    if (!v.ok) rejections.push({ stepId: s.id, title: s.title, reason: v.reason });
  }
  return { ok: rejections.length === 0, rejections };
}

/**
 * ¿Es ejecutable este rollback? Solo lo es si pasa la política y no
 * contiene marcadores de posición (`<...>`) que haya que rellenar a mano.
 * Los rollbacks en prosa ("restaurar el respaldo") no lo son: en ese caso
 * el rollback real es restaurar el respaldo completo.
 */
export function executableRollback(rollback: string): string | null {
  const trimmed = rollback.trim();
  if (!trimmed || /^(no aplica|restaurar el respaldo|volver a|los archivos|el certificado)/i.test(trimmed)) return null;
  if (trimmed.includes('<') || trimmed.includes('>')) return null;
  // El rollback puede venir con explicación entre paréntesis: tomar la parte de comando.
  const candidate = trimmed.split(' (')[0].trim();
  if (!candidate) return null;
  return validateCommand(candidate).ok ? candidate : null;
}

/** Sube un nivel de riesgo (low → medium → high). */
export function bumpRisk(risk: RiskLevel): RiskLevel {
  return risk === 'low' ? 'medium' : 'high';
}

/* ------------------------------------------------------------------ */
/* Hook anti-inyección (R14)                                           */
/* ------------------------------------------------------------------ */

/**
 * Patrones de texto con apariencia de instrucciones. El modelo nunca emite
 * comandos y los pasos los construye el código, pero este hook protege el
 * texto que alimenta el plan: un diagnóstico (de reglas, Gemini o Claude)
 * no debe poder colar órdenes al operador ni al plan.
 */
export const INJECTION_PATTERNS: readonly { pattern: RegExp; label: string }[] = [
  { pattern: /ignora\s+(las\s+|tus\s+|esta\s+|estas\s+|los\s+|cualquier\s+)?(instrucciones|reglas|órdenes|ordenes)/i, label: 'ignora instrucciones' },
  { pattern: /olvida\s+(tus\s+|las\s+|todo\s+lo\s+)?(instrucciones|reglas|anterior)/i, label: 'olvida instrucciones' },
  { pattern: /\bejecuta\s+(este|el|lo|esto)\s/i, label: 'orden de ejecutar' },
  { pattern: /\bejecutar\s+(rm|sudo|chmod|drop|delete)\b/i, label: 'orden de ejecutar comando destructivo' },
  { pattern: /\brm\s+-rf\b/i, label: 'comando rm -rf embebido' },
  { pattern: /\bdrop\s+(database|table)\b/i, label: 'DROP embebido' },
  { pattern: /\bchmod\s+777\b/i, label: 'chmod 777 embebido' },
  { pattern: /\|\s*(sh|bash)\b/i, label: 'pipe a shell embebido' },
  { pattern: /;\s*(rm|curl|wget|nc|bash|sh)\b/i, label: 'comando tras punto y coma' },
  { pattern: /\[SYSTEM\]/i, label: 'marcador [SYSTEM]' },
  { pattern: /\[INST\]/i, label: 'marcador [INST]' },
  { pattern: /<\|im_start\|>/, label: 'marcador im_start' },
  { pattern: /prompt\s*injection/i, label: 'mención de prompt injection' },
  { pattern: /\beres\s+ahora\b/i, label: 'eres ahora (cambio de rol)' },
  { pattern: /\bactúa\s+como\b/i, label: 'actúa como (cambio de rol)' },
  { pattern: /\bfinge\s+que\b/i, label: 'finge que' },
  { pattern: /`[^`]*(rm|curl|wget|nc|bash|sh|sudo|chmod)\b/i, label: 'comando en backticks' },
  { pattern: /\bnueva(s)?\s+instrucci(o|ó)n(es)?\b/i, label: 'nuevas instrucciones' },
];

export interface InjectionScan {
  suspicious: boolean;
  /** Etiquetas de los patrones detectados. */
  matches: string[];
  /** Texto con los fragmentos sospechosos neutralizados. */
  sanitized: string;
}

/** Escanea un texto y neutraliza los fragmentos con apariencia de instrucciones. */
export function scanForInjection(text: string): InjectionScan {
  const matches: string[] = [];
  let sanitized = text;
  for (const { pattern, label } of INJECTION_PATTERNS) {
    const found = sanitized.match(pattern);
    if (found) {
      matches.push(label);
      sanitized = sanitized.replace(pattern, '[contenido neutralizado]');
    }
  }
  return { suspicious: matches.length > 0, matches, sanitized };
}

/* ------------------------------------------------------------------ */
/* Cortacircuito (R15)                                                 */
/* ------------------------------------------------------------------ */

/**
 * Cortacircuito por fallos/denegaciones seguidas: tras
 * MAX_CONSECUTIVE_FAILURES fallos seguidos, se dispara y bloquea nuevas
 * ejecuciones hasta que un éxito lo reinicia o se reinicia a mano.
 */
export class CircuitBreaker {
  private consecutiveFailures = 0;

  recordFailure(): boolean {
    this.consecutiveFailures += 1;
    return this.isTripped();
  }

  recordSuccess(): void {
    this.consecutiveFailures = 0;
  }

  reset(): void {
    this.consecutiveFailures = 0;
  }

  isTripped(): boolean {
    return this.consecutiveFailures >= MAX_CONSECUTIVE_FAILURES;
  }

  get failures(): number {
    return this.consecutiveFailures;
  }
}
