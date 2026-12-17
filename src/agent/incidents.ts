/**
 * Agente residente de Timepatch: memoria de incidentes y detectores internos.
 *
 * Esto es lo que separa a Timepatch de un checklist externo: el agente vive
 * EN el servidor, mira cada pocos minutos y recuerda. Un checklist dice
 * "disco al 92%"; el residente dice "el disco subió de 71% a 92% en 6 días,
 * el crecimiento viene de /var/log y a este ritmo se llena el jueves".
 *
 * Todo aquí es puro y testeable: los colectores reales (daemon.ts) alimentan
 * un Snapshot; los detectores deciden incidentes; el store persiste en JSON
 * (sin dependencias; en un VPS chico SQLite sería otra dependencia nativa).
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export type IncidentKind =
  | 'disk-filling'
  | 'disk-critical'
  | 'memory-pressure'
  | 'cpu-sustained'
  | 'service-down'
  | 'ssh-bruteforce'
  | 'wp-file-changed'
  | 'plugin-outdated'
  | 'plugin-vulnerable'
  | 'cert-expiring'
  | 'backup-stale'
  | 'http-errors';

export interface Incident {
  id: string;
  kind: IncidentKind;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  /** Causa raíz probable, no solo el síntoma. */
  rootCause: string;
  evidence: string;
  firstSeenAt: string;
  lastSeenAt: string;
  occurrences: number;
  status: 'open' | 'resolved';
  resolvedAt: string | null;
}

export interface Snapshot {
  at: string;
  disk: { mount: string; usedPct: number; freeGb: number };
  memory: { totalMb: number; availableMb: number };
  load: { load1: number; cpus: number };
  services: { name: string; active: boolean }[];
  /** Intentos SSH fallidos en la ventana reciente, por IP. */
  sshFailures: { ip: string; count: number }[];
  /** Hashes actuales de archivos vigilados de WordPress. */
  wpFileHashes: Record<string, string>;
  plugins: { slug: string; version: string; latestVersion: string | null; vulnerable: boolean }[];
  certDaysLeft: number | null;
  backupAgeHours: number | null;
  /** Errores 5xx recientes en el log de Nginx y la ruta más repetida. */
  http5xx: { count: number; topPath: string | null };
}

export interface AgentState {
  snapshots: Snapshot[];
  incidents: Incident[];
  /** Línea base de hashes WP aprobada por el dueño. */
  wpBaseline: Record<string, string>;
}

export const emptyState = (): AgentState => ({ snapshots: [], incidents: [], wpBaseline: {} });

/** Store JSON con escritura atómica (tmp + rename): un corte no corrompe. */
export class JsonStore {
  constructor(private path: string) {}
  load(): AgentState {
    if (!existsSync(this.path)) return emptyState();
    try {
      const raw = JSON.parse(readFileSync(this.path, 'utf8')) as AgentState;
      return { snapshots: raw.snapshots ?? [], incidents: raw.incidents ?? [], wpBaseline: raw.wpBaseline ?? {} };
    } catch {
      return emptyState();
    }
  }
  save(state: AgentState): void {
    mkdirSync(dirname(this.path), { recursive: true });
    const tmp = `${this.path}.tmp`;
    writeFileSync(tmp, JSON.stringify(state, null, 2));
    renameSync(tmp, this.path);
  }
}

export function hashContent(content: string | Buffer): string {
  return createHash('sha256').update(content).digest('hex');
}

/** Parsea líneas de auth.log: cuenta "Failed password" por IP. */
export function parseSshFailures(logText: string): { ip: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const line of logText.split('\n')) {
    const m = line.match(/Failed password .* from (\d{1,3}(?:\.\d{1,3}){3})/);
    if (m) counts.set(m[1], (counts.get(m[1]) ?? 0) + 1);
  }
  return [...counts.entries()].map(([ip, count]) => ({ ip, count })).sort((a, b) => b.count - a.count);
}

/** Parsea access.log de Nginx: cuenta 5xx y la ruta más repetida. */
export function parseHttp5xx(logText: string): { count: number; topPath: string | null } {
  const paths = new Map<string, number>();
  let count = 0;
  for (const line of logText.split('\n')) {
    const m = line.match(/"\w+ ([^ ]+) [^"]*" (5\d\d) /);
    if (m) {
      count++;
      paths.set(m[1], (paths.get(m[1]) ?? 0) + 1);
    }
  }
  const top = [...paths.entries()].sort((a, b) => b[1] - a[1])[0];
  return { count, topPath: top ? top[0] : null };
}

interface Draft { kind: IncidentKind; severity: Incident['severity']; title: string; rootCause: string; evidence: string; key: string }

/**
 * Detectores: snapshot actual + historia -> borradores de incidente.
 * La historia es la clave: tendencias, no fotos sueltas.
 */
export function detect(snapshot: Snapshot, history: Snapshot[], baseline: Record<string, string>): Draft[] {
  const out: Draft[] = [];
  const s = snapshot;

  if (s.disk.usedPct >= 95) {
    out.push({ kind: 'disk-critical', severity: 'critical', key: 'disk',
      title: `Disco casi lleno: ${s.disk.usedPct}% en ${s.disk.mount}`,
      rootCause: 'Queda tan poco espacio que la base de datos y los logs pueden dejar de escribir; el sitio puede caerse sin aviso.',
      evidence: `${s.disk.freeGb.toFixed(1)} GB libres` });
  } else if (s.disk.usedPct >= 85) {
    // Tendencia: comparar con el snapshot más viejo de la ventana.
    const old = history[0];
    let trend = '';
    if (old && old.disk.usedPct < s.disk.usedPct) {
      const days = Math.max(1, (Date.parse(s.at) - Date.parse(old.at)) / 86400000);
      const perDay = (s.disk.usedPct - old.disk.usedPct) / days;
      if (perDay > 0) {
        const daysLeft = Math.floor((100 - s.disk.usedPct) / perDay);
        trend = ` Subió de ${old.disk.usedPct}% a ${s.disk.usedPct}% en ${days.toFixed(1)} días: a este ritmo se llena en ~${daysLeft} días.`;
      }
    }
    out.push({ kind: 'disk-filling', severity: 'warning', key: 'disk',
      title: `Disco llenándose: ${s.disk.usedPct}% en ${s.disk.mount}`,
      rootCause: `Crecimiento sostenido del disco.${trend} Causas típicas: logs sin rotar, respaldos acumulados o subidas sin limpiar.`,
      evidence: `${s.disk.freeGb.toFixed(1)} GB libres` });
  }

  const memPct = s.memory.totalMb > 0 ? (s.memory.availableMb / s.memory.totalMb) * 100 : 100;
  if (memPct < 10) {
    out.push({ kind: 'memory-pressure', severity: 'warning', key: 'mem',
      title: `Memoria al límite: ${s.memory.availableMb} MB disponibles de ${s.memory.totalMb} MB`,
      rootCause: 'Con tan poca RAM libre, Linux puede matar procesos (OOM) empezando por PHP o MariaDB; el sitio responde lento o con 502.',
      evidence: `${memPct.toFixed(0)}% disponible` });
  }

  if (s.load.cpus > 0 && s.load.load1 > s.load.cpus * 2) {
    out.push({ kind: 'cpu-sustained', severity: 'warning', key: 'cpu',
      title: `CPU saturada: carga ${s.load.load1.toFixed(1)} con ${s.load.cpus} núcleo(s)`,
      rootCause: 'Carga sostenida por encima del doble de núcleos: suele ser un proceso descontrolado, un bot golpeando el sitio o PHP sin caché.',
      evidence: `load1=${s.load.load1.toFixed(2)}` });
  }

  for (const svc of s.services) {
    if (!svc.active) {
      out.push({ kind: 'service-down', severity: 'critical', key: `svc-${svc.name}`,
        title: `Servicio caído: ${svc.name}`,
        rootCause: `${svc.name} no está activo. Si es nginx/php-fpm/mariadb, el sitio está caído o a medias ahora mismo.`,
        evidence: 'systemctl is-active != active' });
    }
  }

  for (const f of s.sshFailures) {
    if (f.count >= 20) {
      out.push({ kind: 'ssh-bruteforce', severity: 'warning', key: `ssh-${f.ip}`,
        title: `Fuerza bruta SSH desde ${f.ip}: ${f.count} intentos fallidos`,
        rootCause: 'Un bot está probando contraseñas contra SSH. Con llave y sin password el riesgo es bajo, pero conviene bloquear la IP y confirmar que el login por contraseña está desactivado.',
        evidence: `${f.count} "Failed password" de ${f.ip}` });
    }
  }

  for (const [file, hash] of Object.entries(s.wpFileHashes)) {
    const base = baseline[file];
    if (base && base !== hash) {
      out.push({ kind: 'wp-file-changed', severity: 'critical', key: `wp-${file}`,
        title: `Archivo de WordPress modificado: ${file}`,
        rootCause: 'El archivo cambió respecto a la línea base aprobada. Puede ser una actualización legítima o una inyección; hay que revisarlo antes de aceptarlo como nuevo normal.',
        evidence: `hash ${base.slice(0, 8)} -> ${hash.slice(0, 8)}` });
    }
  }

  for (const p of s.plugins) {
    if (p.vulnerable) {
      out.push({ kind: 'plugin-vulnerable', severity: 'critical', key: `plug-${p.slug}`,
        title: `Plugin vulnerable: ${p.slug} ${p.version}`,
        rootCause: 'La versión instalada tiene una vulnerabilidad conocida; es la puerta de entrada más común a sitios WordPress de negocios chicos.',
        evidence: p.latestVersion ? `hay ${p.latestVersion} disponible` : 'sin versión segura conocida' });
    } else if (p.latestVersion && p.latestVersion !== p.version) {
      out.push({ kind: 'plugin-outdated', severity: 'info', key: `plug-${p.slug}`,
        title: `Plugin desactualizado: ${p.slug} ${p.version} -> ${p.latestVersion}`,
        rootCause: 'Actualizar a tiempo evita que una vulnerabilidad futura te agarre con la versión vieja.',
        evidence: `${p.version} instalada, ${p.latestVersion} disponible` });
    }
  }

  if (s.certDaysLeft !== null && s.certDaysLeft <= 14) {
    out.push({ kind: 'cert-expiring', severity: s.certDaysLeft <= 3 ? 'critical' : 'warning', key: 'cert',
      title: `Certificado SSL vence en ${s.certDaysLeft} día(s)`,
      rootCause: 'Si la renovación automática falló, el navegador mostrará "no seguro" y los clientes no entrarán. Hay que renovar y revisar por qué no renovó solo.',
      evidence: `${s.certDaysLeft} días restantes` });
  }

  if (s.backupAgeHours === null || s.backupAgeHours > 48) {
    out.push({ kind: 'backup-stale', severity: 'warning', key: 'backup',
      title: s.backupAgeHours === null ? 'Sin respaldo encontrado' : `Respaldo viejo: ${Math.round(s.backupAgeHours)} h sin respaldar`,
      rootCause: 'Sin respaldo reciente, cualquier arreglo o ataque se vuelve pérdida permanente. El respaldo es lo que hace seguro todo lo demás.',
      evidence: s.backupAgeHours === null ? 'ningún respaldo localizado' : `${Math.round(s.backupAgeHours)} h` });
  }

  if (s.http5xx.count >= 20) {
    out.push({ kind: 'http-errors', severity: 'warning', key: 'http5xx',
      title: `${s.http5xx.count} errores 5xx recientes${s.http5xx.topPath ? `, sobre todo en ${s.http5xx.topPath}` : ''}`,
      rootCause: 'Errores del servidor repetidos: suele ser PHP cayendo, un plugin roto tras actualizar o la base de datos sin responder.',
      evidence: s.http5xx.topPath ?? 'sin ruta dominante' });
  }

  return out;
}

/**
 * Fusiona borradores con la memoria: incidentes repetidos suben de conteo,
 * los que ya no aparecen se resuelven. Devuelve los NUEVOS (para avisar).
 */
export function mergeIncidents(state: AgentState, drafts: Draft[], now: string): Incident[] {
  const fresh: Incident[] = [];
  const seenKeys = new Set<string>();
  for (const d of drafts) {
    const id = `${d.kind}:${d.key}`;
    seenKeys.add(id);
    const existing = state.incidents.find((i) => i.id === id && i.status === 'open');
    if (existing) {
      existing.lastSeenAt = now;
      existing.occurrences++;
      existing.severity = d.severity;
      existing.title = d.title;
      existing.rootCause = d.rootCause;
      existing.evidence = d.evidence;
    } else {
      const inc: Incident = { id, kind: d.kind, severity: d.severity, title: d.title, rootCause: d.rootCause,
        evidence: d.evidence, firstSeenAt: now, lastSeenAt: now, occurrences: 1, status: 'open', resolvedAt: null };
      state.incidents.push(inc);
      fresh.push(inc);
    }
  }
  for (const inc of state.incidents) {
    if (inc.status === 'open' && !seenKeys.has(inc.id)) {
      inc.status = 'resolved';
      inc.resolvedAt = now;
    }
  }
  return fresh;
}
