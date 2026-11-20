/**
 * Auditoría append-only (JSONL).
 *
 * Cada chequeo, propuesta, aprobación y ejecución queda registrada con
 * fecha, actor y detalle. El archivo solo crece: nunca se reescribe ni
 * se borran líneas. Es la prueba para el cliente de que nada se hizo
 * sin su permiso.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AuditEvent, AuditEventType } from './types';

export function defaultDataDir(): string {
  return process.env.TIMEPATCH_DATA_DIR ?? join(process.cwd(), 'data');
}

export class AuditLog {
  private file: string;

  constructor(dataDir: string = defaultDataDir()) {
    mkdirSync(dataDir, { recursive: true });
    this.file = join(dataDir, 'audit.jsonl');
    if (!existsSync(this.file)) appendFileSync(this.file, '');
  }

  append(type: AuditEventType, serverId: string, detail: string, planId: string | null = null, actor = 'timepatch'): AuditEvent {
    const event: AuditEvent = { ts: new Date().toISOString(), type, serverId, planId, actor, detail };
    appendFileSync(this.file, JSON.stringify(event) + '\n');
    return event;
  }

  readAll(): AuditEvent[] {
    const raw = readFileSync(this.file, 'utf-8').trim();
    if (!raw) return [];
    return raw.split('\n').map((line) => JSON.parse(line) as AuditEvent);
  }

  /** Ruta del archivo, útil para el CLI. */
  get path(): string {
    return this.file;
  }
}

export function plansFile(dataDir: string = defaultDataDir()): string {
  mkdirSync(dataDir, { recursive: true });
  return join(dataDir, 'plans.json');
}
