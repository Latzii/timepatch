/**
 * Demonio residente: corre EN el servidor del cliente, sin dependencias
 * pesadas (solo Node). Cada ciclo: colecta -> detecta -> recuerda -> avisa
 * solo de incidentes NUEVOS (nada de spam cada 5 minutos).
 *
 * Aviso: webhook (Slack/Discord/Telegram-bot/ lo que sea que acepte POST
 * JSON) y/o correo vía el sendmail local del servidor si existe. Sin
 * webhook ni correo, los incidentes quedan en el store y el panel.
 */
import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { cpus, freemem, loadavg, totalmem } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { detect, hashContent, JsonStore, mergeIncidents, parseHttp5xx, parseSshFailures } from './incidents';
import { latestValidBackupAgeHours } from './backup';
import type { AgentState, Incident, Snapshot } from './incidents';

const exec = promisify(execFile);

export interface AgentConfig {
  statePath: string;
  wpPath: string;
  services: string[];
  intervalMs: number;
  backupDir: string;
  webhookUrl: string | null;
  emailTo: string | null;
  /** Cuántos snapshots de historia guardar (tendencias). */
  historyLimit: number;
}

export const defaultConfig = (): AgentConfig => ({
  statePath: process.env.TIMEPATCH_STATE ?? '/var/lib/timepatch/state.json',
  wpPath: process.env.TIMEPATCH_WP_PATH ?? '/var/www/wordpress',
  services: (process.env.TIMEPATCH_SERVICES ?? 'nginx,mariadb,php8.3-fpm').split(','),
  intervalMs: Number(process.env.TIMEPATCH_INTERVAL_MS ?? 5 * 60 * 1000),
  // Junto al estado, NO en /root: el demonio corre sin privilegios y debe poder leerlo.
  backupDir: process.env.TIMEPATCH_BACKUP_DIR ?? '/var/lib/timepatch/backups',
  webhookUrl: process.env.TIMEPATCH_WEBHOOK ?? null,
  emailTo: process.env.TIMEPATCH_EMAIL ?? null,
  historyLimit: 288, // 24 h a 5 min
});

async function sh(cmd: string, args: string[]): Promise<string> {
  try {
    const { stdout } = await exec(cmd, args, { timeout: 15000 });
    return stdout;
  } catch (e) {
    return (e as { stdout?: string }).stdout ?? '';
  }
}

function tail(path: string, bytes = 200_000): string {
  if (!existsSync(path)) return '';
  const buf = readFileSync(path);
  return buf.subarray(Math.max(0, buf.length - bytes)).toString('utf8');
}

/** Colector real del servidor local. Todo de solo lectura. */
export async function collectLocal(cfg: AgentConfig): Promise<Snapshot> {
  const df = await sh('df', ['-P', '/']);
  const dfLine = df.trim().split('\n')[1] ?? '';
  const usedPct = Number((dfLine.match(/(\d+)%/) ?? [])[1] ?? 0);
  const freeKb = Number(dfLine.trim().split(/\s+/)[3] ?? 0);

  const services = [];
  for (const name of cfg.services) {
    const out = await sh('systemctl', ['is-active', name]);
    services.push({ name, active: out.trim() === 'active' });
  }

  const wpFileHashes: Record<string, string> = {};
  for (const f of ['wp-config.php', 'index.php', '.htaccess']) {
    const p = join(cfg.wpPath, f);
    if (existsSync(p)) wpFileHashes[f] = hashContent(readFileSync(p));
  }

  let plugins: Snapshot['plugins'] = [];
  const wpPlugins = await sh('wp', ['plugin', 'list', '--format=json', `--path=${cfg.wpPath}`, '--allow-root']);
  try {
    const parsed = JSON.parse(wpPlugins) as { name: string; version: string; update_version?: string }[];
    plugins = parsed.map((p) => ({ slug: p.name, version: p.version, latestVersion: p.update_version || null, vulnerable: false }));
  } catch { /* sin WP-CLI: lista vacía, no se inventa */ }

  // Solo cuenta un respaldo VERIFICADO (manifiesto + SHA-256): un archivo
  // suelto o corrupto en la carpeta no apaga el incidente.
  const backupAgeHours = latestValidBackupAgeHours(cfg.backupDir);

  return {
    at: new Date().toISOString(),
    disk: { mount: '/', usedPct, freeGb: freeKb / 1048576 },
    memory: { totalMb: Math.round(totalmem() / 1048576), availableMb: Math.round(freemem() / 1048576) },
    load: { load1: loadavg()[0], cpus: cpus().length },
    services,
    sshFailures: parseSshFailures(tail('/var/log/auth.log')),
    wpFileHashes,
    plugins,
    certDaysLeft: null, // lo llena el chequeo externo; aquí no se adivina
    backupAgeHours,
    http5xx: parseHttp5xx(tail('/var/log/nginx/access.log')),
  };
}

export type Notifier = (incidents: Incident[]) => Promise<void>;

export function makeNotifier(cfg: AgentConfig): Notifier {
  return async (incidents) => {
    if (!incidents.length) return;
    const text = incidents.map((i) => `[${i.severity.toUpperCase()}] ${i.title}\n${i.rootCause}\nEvidencia: ${i.evidence}`).join('\n\n');
    if (cfg.webhookUrl) {
      await fetch(cfg.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: 'timepatch', text, incidents }),
      }).catch(() => { /* el aviso falla, el incidente queda en memoria */ });
    }
    if (cfg.emailTo && existsSync('/usr/sbin/sendmail')) {
      const msg = `To: ${cfg.emailTo}\nSubject: Timepatch: ${incidents.length} incidente(s) nuevo(s)\n\n${text}\n`;
      await new Promise<void>((resolve) => {
        const child = execFile('/usr/sbin/sendmail', ['-t'], { timeout: 15000 }, () => resolve());
        child.stdin?.end(msg);
      });
    }
  };
}

/** Un ciclo completo. Inyectable para tests y simulaciones. */
export async function tick(
  state: AgentState,
  snapshot: Snapshot,
  notify: Notifier,
  historyLimit = 288,
): Promise<{ fresh: Incident[]; open: Incident[] }> {
  if (Object.keys(state.wpBaseline).length === 0) {
    state.wpBaseline = { ...snapshot.wpFileHashes }; // primera vez: línea base
  }
  const drafts = detect(snapshot, state.snapshots, state.wpBaseline);
  const fresh = mergeIncidents(state, drafts, snapshot.at);
  state.snapshots.push(snapshot);
  if (state.snapshots.length > historyLimit) state.snapshots.splice(0, state.snapshots.length - historyLimit);
  await notify(fresh);
  return { fresh, open: state.incidents.filter((i) => i.status === 'open') };
}

/** Bucle del demonio. Corre hasta que lo maten (systemd lo revive). */
export async function runDaemon(cfg: AgentConfig): Promise<void> {
  const store = new JsonStore(cfg.statePath);
  const notify = makeNotifier(cfg);
  for (;;) {
    const state = store.load();
    const snapshot = await collectLocal(cfg);
    const { fresh, open } = await tick(state, snapshot, notify, cfg.historyLimit);
    store.save(state);
    console.log(`[timepatch] ${snapshot.at} disco=${snapshot.disk.usedPct}% incidentes abiertos=${open.length} nuevos=${fresh.length}`);
    await new Promise((r) => setTimeout(r, cfg.intervalMs));
  }
}
