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
  category: 'disk' | 'wordpress' | 'plugins' | 'themes' | 'php' | 'ssl' | 'backup' | 'load' | 'uptime';
  title: string;
  detail: string;
  /** Dato concreto que respalda el hallazgo. */
  evidence: string;
}

export type ProviderName = 'rules' | 'gemini' | 'claude';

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
