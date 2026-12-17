/**
 * Tipos centrales de Timepatch.
 *
 * Todo lo que un colector devuelve es un dato estructurado con timestamp.
 * Nada aquí contiene credenciales: la configuración de conexión vive fuera
 * del repo (variables de entorno / archivo .env ignorado por git).
 */

export interface PluginInfo {
  name: string;
  slug: string;
  version: string;
  /** Última versión conocida (null si no se pudo averiguar). */
  latestVersion: string | null;
  updateAvailable: boolean;
  active: boolean;
}

export interface ThemeInfo {
  name: string;
  slug: string;
  version: string;
  latestVersion: string | null;
  updateAvailable: boolean;
  active: boolean;
}

export interface ServerReport {
  serverId: string;
  host: string;
  /** ISO 8601, momento de la recolección. */
  collectedAt: string;
  /** 'demo' | 'ssh' — de dónde salieron los datos. */
  source: 'demo' | 'ssh';
  disk: { mount: string; usedPct: number; totalGb: number; freeGb: number };
  load: { load1: number; load5: number; load15: number; cpus: number };
  uptime: { seconds: number; human: string };
  wordpress: {
    coreVersion: string;
    latestCoreVersion: string | null;
    coreUpdateAvailable: boolean;
    siteUrl: string;
    wpPath: string;
  };
  plugins: PluginInfo[];
  themes: ThemeInfo[];
  php: { version: string; eol: boolean };
  ssl: {
    domain: string;
    expiresAt: string | null;
    /** Días que faltan para que expire (null si no se pudo leer). */
    daysLeft: number | null;
    valid: boolean;
  };
  backup: {
    lastBackupAt: string | null;
    /** Horas desde el último respaldo (null si no se encontró ninguno). */
    ageHours: number | null;
    ok: boolean;
  };
  /** Detección de entorno de staging (R10). */
  staging: { detected: boolean; detail: string };
}

export type Severity = 'critical' | 'warning' | 'info';

export interface Finding {
  id: string;
  severity: Severity;
  category: 'disk' | 'wordpress' | 'plugins' | 'themes' | 'php' | 'ssl' | 'backup' | 'load' | 'uptime' | 'http' | 'headers';
  title: string;
  detail: string;
  /** Dato concreto que respalda el hallazgo. */
  evidence: string;
}

/**
 * Resultado del chequeo externo (fase 4): una web pública vigilada por
 * HTTP, sin SSH ni VPS. Todo aquí sale de peticiones públicas: la
 * página principal, readme.html, api.wordpress.org y el certificado TLS.
 * Lo que NO se puede saber sin SSH queda fuera (disco, plugins
 * instalados, respaldos, PHP): ver docs/fase4-checks-externos.md.
 */
export interface ExternalReport {
  /** URL tal como se pidió (normalizada con esquema). */
  url: string;
  host: string;
  /** ISO 8601, momento de la recolección. */
  collectedAt: string;
  /** 'external' — de dónde salieron los datos. */
  source: 'external';
  http: {
    /** true si hubo respuesta HTTP (cualquier status). */
    ok: boolean;
    /** Status HTTP (null si no hubo respuesta). */
    status: number | null;
    /** Milisegundos hasta recibir los encabezados de la respuesta. */
    latencyMs: number;
    /** URL final tras redirecciones (null si no hubo respuesta). */
    finalUrl: string | null;
    /** Mensaje de error si no hubo respuesta (null si la hubo). */
    error: string | null;
  };
  ssl: {
    /** true si el sitio usa HTTPS y se pudo leer un certificado. */
    present: boolean;
    /** true si el certificado es válido ahora mismo. */
    valid: boolean;
    /** Emisor del certificado (null si no se leyó). */
    issuer: string | null;
    expiresAt: string | null;
    /** Días que faltan para que expire (null si no se pudo leer). */
    daysLeft: number | null;
    /** Mensaje de error si no se pudo leer el certificado. */
    error: string | null;
  };
  wordpress: {
    detected: boolean;
    /** Versión detectada (meta generator o readme.html; null si no visible). */
    version: string | null;
    /** Última versión pública según api.wordpress.org (null si no se pudo consultar). */
    latestVersion: string | null;
    /** Señales que respaldan la detección (generator, wp-content, readme...). */
    signals: string[];
    /** true si la versión exacta es visible para cualquiera (aunque esté al día). */
    versionExposed: boolean;
    /** Fuentes que exponen la versión (meta generator, readme.html, assets ?ver=). */
    exposureSources: string[];
  };
  /** Superficie de exposición pública (solo lectura, peticiones públicas). */
  exposure: {
    /** Cabecera Server tal cual (null si no vino). */
    serverHeader: string | null;
    /** true si la cabecera Server trae número de versión (nginx/1.24.0, Apache/2.4...). */
    serverVersionExposed: boolean;
    /** true si /xmlrpc.php responde como activo; null si no se probó (sin WP). */
    xmlrpcActive: boolean | null;
    /** true si /?author=1 permite enumerar usuarios; null si no se probó. */
    authorEnumeration: boolean | null;
    /** Slug de usuario revelado por la enumeración (null si no se reveló). */
    authorSlug: string | null;
  };
  headers: {
    /** Cabeceras de seguridad básicas presentes en la respuesta. */
    present: string[];
    /** Cabeceras de seguridad básicas ausentes. */
    missing: string[];
  };
}

export type ProviderName = 'rules' | 'gemini' | 'claude' | 'local';

export interface Diagnosis {
  serverId: string;
  generatedAt: string;
  /** Qué motor produjo el diagnóstico. */
  provider: ProviderName;
  /** true cuando el diagnóstico NO usó un modelo de IA. */
  rulesOnly: boolean;
  /** true cuando el hook anti-inyección (R14) neutralizó texto sospechoso. */
  injectionFlagged?: boolean;
  summary: string;
  findings: Finding[];
}

export type RiskLevel = 'low' | 'medium' | 'high';

export interface PlanStep {
  id: string;
  title: string;
  description: string;
  risk: RiskLevel;
  /** Comando exacto que se ejecutaría (solo lectura previa: nunca se corre sin aprobación). */
  command: string;
  /** Cómo deshacer el paso si algo sale mal. */
  rollback: string;
}

export type PlanStatus = 'draft' | 'approved' | 'executed' | 'rejected' | 'failed' | 'aborted';

export interface Plan {
  id: string;
  serverId: string;
  createdAt: string;
  diagnosisSummary: string;
  steps: PlanStep[];
  status: PlanStatus;
  approvedAt: string | null;
  approvedBy: string | null;
  executedAt: string | null;
  /** URL del sitio, para el chequeo de salud post-cambio (R9). */
  siteUrl?: string;
  /** ¿Se detectó entorno de staging? (R10). Sin staging, los pasos de actualización suben de riesgo. */
  stagingDetected: boolean;
  /** Advertencia de riesgo ligada a la falta de staging (R10), si aplica. */
  riskNote?: string | null;
}

export type AuditEventType =
  | 'check'
  | 'diagnose'
  | 'plan_created'
  | 'plan_approved'
  | 'plan_rejected'
  | 'plan_failed'
  | 'plan_aborted'
  | 'policy_rejected'
  | 'suspicious_input'
  | 'backup_verified'
  | 'backup_failed'
  | 'health_check'
  | 'health_check_failed'
  | 'rollback'
  | 'circuit_breaker'
  | 'dry_run'
  | 'execute'
  | 'execute_simulated';

export interface AuditEvent {
  /** ISO 8601. */
  ts: string;
  type: AuditEventType;
  serverId: string;
  planId: string | null;
  actor: string;
  detail: string;
}

/** Configuración de conexión SSH a un servidor real (solo lectura). */
export interface SshTarget {
  host: string;
  port?: number;
  username: string;
  /** Ruta a la llave privada (nunca la llave en texto). */
  privateKeyPath?: string;
  /** Ruta de WordPress dentro del servidor. */
  wpPath: string;
  /** Dominio para revisar el certificado SSL. */
  domain: string;
  /** Directorio donde viven los respaldos. */
  backupDir: string;
}
