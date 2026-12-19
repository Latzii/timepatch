/**
 * Respaldo verificado de WordPress + base de datos.
 *
 * Un respaldo que nadie verificó no es un respaldo: es una esperanza.
 * Aquí cada respaldo es una carpeta `backup-YYYYMMDD-HHmmss/` con
 * `db.sql`, `files.tar.gz` y `manifest.json` (tamaño + SHA-256 de cada
 * archivo). Solo cuenta como respaldo válido si el manifiesto existe,
 * los archivos están, pesan > 0 y su hash coincide. Un tar corrupto o
 * un db.sql vacío NO apagan el incidente "sin respaldo".
 *
 * Creación atómica: se arma en `.staging-*`, se verifica (la BD trae
 * tablas, el tar lista wp-config.php) y solo entonces se renombra.
 * Si algo falla, no queda ningún respaldo a medias contando como bueno.
 * Retención: se conservan los últimos N; el más reciente nunca se borra.
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);

export interface BackupFileEntry { name: string; sizeBytes: number; sha256: string }
export interface BackupManifest {
  createdAt: string;
  wpPath: string;
  files: BackupFileEntry[];
  totalBytes: number;
}
export interface BackupInfo {
  dir: string;
  name: string;
  valid: boolean;
  reason: string;
  manifest: BackupManifest | null;
}

export const BACKUP_DIR_PATTERN = /^backup-\d{8}-\d{6}$/;
export const DEFAULT_KEEP = 7;

export function backupName(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `backup-${now.getUTCFullYear()}${p(now.getUTCMonth() + 1)}${p(now.getUTCDate())}-${p(now.getUTCHours())}${p(now.getUTCMinutes())}${p(now.getUTCSeconds())}`;
}

function sha256File(path: string): string {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

/** Verifica una carpeta de respaldo contra su manifiesto. */
export function verifyBackup(dir: string): BackupInfo {
  const name = basename(dir);
  const bad = (reason: string): BackupInfo => ({ dir, name, valid: false, reason, manifest: null });
  const manifestPath = join(dir, 'manifest.json');
  if (!existsSync(manifestPath)) return bad('sin manifest.json');
  let manifest: BackupManifest;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as BackupManifest;
  } catch {
    return bad('manifest.json ilegible');
  }
  if (!manifest.createdAt || !Array.isArray(manifest.files) || manifest.files.length === 0) {
    return bad('manifiesto incompleto');
  }
  for (const entry of manifest.files) {
    const p = join(dir, entry.name);
    if (!existsSync(p)) return { dir, name, valid: false, reason: `falta ${entry.name}`, manifest };
    const size = statSync(p).size;
    if (size === 0) return { dir, name, valid: false, reason: `${entry.name} está vacío`, manifest };
    if (size !== entry.sizeBytes) return { dir, name, valid: false, reason: `${entry.name} cambió de tamaño`, manifest };
    if (sha256File(p) !== entry.sha256) return { dir, name, valid: false, reason: `${entry.name} no coincide con su SHA-256 (corrupto o alterado)`, manifest };
  }
  return { dir, name, valid: true, reason: 'manifiesto y hashes verificados', manifest };
}

/** Lista respaldos (válidos e inválidos), del más nuevo al más viejo. */
export function listBackups(backupDir: string): BackupInfo[] {
  if (!existsSync(backupDir)) return [];
  return readdirSync(backupDir)
    .filter((n) => BACKUP_DIR_PATTERN.test(n))
    .sort()
    .reverse()
    .map((n) => verifyBackup(join(backupDir, n)));
}

/**
 * Edad en horas del respaldo VÁLIDO más reciente; null si no hay ninguno
 * válido. Esto alimenta el detector: un archivo suelto o corrupto en la
 * carpeta ya no cuenta como respaldo.
 */
export function latestValidBackupAgeHours(backupDir: string, now: Date = new Date()): number | null {
  const valid = listBackups(backupDir).find((b) => b.valid && b.manifest);
  if (!valid?.manifest) return null;
  const age = (now.getTime() - Date.parse(valid.manifest.createdAt)) / 3600000;
  return Number.isFinite(age) ? Math.max(0, age) : null;
}

/** Borra respaldos viejos dejando los `keep` más recientes. Nunca el último. */
export function pruneBackups(backupDir: string, keep: number = DEFAULT_KEEP): string[] {
  const all = listBackups(backupDir); // nuevo -> viejo
  const removed: string[] = [];
  for (const old of all.slice(Math.max(1, keep))) {
    rmSync(old.dir, { recursive: true, force: true });
    removed.push(old.name);
  }
  return removed;
}

export type CommandRunner = (cmd: string, args: string[]) => Promise<{ code: number; stdout: string; stderr: string }>;

export const realRunner: CommandRunner = async (cmd, args) => {
  try {
    const { stdout, stderr } = await exec(cmd, args, { timeout: 10 * 60 * 1000, maxBuffer: 64 * 1024 * 1024 });
    return { code: 0, stdout, stderr };
  } catch (e) {
    const err = e as { code?: number; stdout?: string; stderr?: string };
    return { code: typeof err.code === 'number' ? err.code : 1, stdout: err.stdout ?? '', stderr: err.stderr ?? '' };
  }
};

export interface CreateBackupOptions {
  wpPath: string;
  backupDir: string;
  keep?: number;
  now?: Date;
  run?: CommandRunner;
  /** Argumentos extra para wp-cli (ej. --allow-root cuando corre root). */
  wpCliArgs?: string[];
}

/**
 * Crea y verifica un respaldo completo. Lanza Error si cualquier paso
 * falla; en ese caso no queda respaldo parcial válido.
 */
export async function createBackup(opts: CreateBackupOptions): Promise<BackupInfo & { pruned: string[] }> {
  const now = opts.now ?? new Date();
  const run = opts.run ?? realRunner;
  const name = backupName(now);
  const finalDir = join(opts.backupDir, name);
  if (existsSync(finalDir)) throw new Error(`Ya existe un respaldo de este segundo: ${name}`);
  mkdirSync(opts.backupDir, { recursive: true, mode: 0o700 });
  const staging = join(opts.backupDir, `.staging-${name}`);
  rmSync(staging, { recursive: true, force: true });
  mkdirSync(staging, { recursive: true, mode: 0o700 });

  try {
    // 1) Base de datos vía WP-CLI (usa las credenciales de wp-config).
    const dbPath = join(staging, 'db.sql');
    const db = await run('wp', ['db', 'export', dbPath, `--path=${opts.wpPath}`, ...(opts.wpCliArgs ?? [])]);
    if (db.code !== 0) throw new Error(`wp db export falló (código ${db.code}): ${db.stderr.trim().slice(0, 300)}`);
    if (!existsSync(dbPath) || statSync(dbPath).size === 0) throw new Error('wp db export no produjo db.sql o quedó vacío');
    const dbHead = readFileSync(dbPath, 'utf8').slice(0, 200_000);
    if (!/CREATE TABLE|INSERT INTO/i.test(dbHead)) {
      throw new Error('db.sql no contiene tablas (sin CREATE TABLE ni INSERT): respaldo de BD no confiable');
    }

    // 2) Archivos de WordPress.
    const tarPath = join(staging, 'files.tar.gz');
    const tar = await run('tar', ['-czf', tarPath, '-C', dirname(opts.wpPath), basename(opts.wpPath)]);
    if (tar.code !== 0) throw new Error(`tar falló (código ${tar.code}): ${tar.stderr.trim().slice(0, 300)}`);
    if (!existsSync(tarPath) || statSync(tarPath).size === 0) throw new Error('tar no produjo files.tar.gz o quedó vacío');

    // 3) El tar debe listar wp-config.php: si no, no es el WordPress.
    const list = await run('tar', ['-tzf', tarPath]);
    if (list.code !== 0) throw new Error('files.tar.gz no se puede listar: archivo corrupto');
    const entries = list.stdout.split('\n');
    if (!entries.some((e) => e.endsWith('/wp-config.php') || e === 'wp-config.php')) {
      throw new Error('files.tar.gz no contiene wp-config.php: no parece el WordPress esperado');
    }

    // 4) Manifiesto con hashes y publicación atómica.
    const files: BackupFileEntry[] = ['db.sql', 'files.tar.gz'].map((f) => {
      const p = join(staging, f);
      chmodSync(p, 0o600);
      return { name: f, sizeBytes: statSync(p).size, sha256: sha256File(p) };
    });
    const manifest: BackupManifest = {
      createdAt: now.toISOString(),
      wpPath: opts.wpPath,
      files,
      totalBytes: files.reduce((a, f) => a + f.sizeBytes, 0),
    };
    writeFileSync(join(staging, 'manifest.json'), JSON.stringify(manifest, null, 2), { mode: 0o600 });
    renameSync(staging, finalDir);
  } catch (err) {
    rmSync(staging, { recursive: true, force: true });
    throw err;
  }

  const info = verifyBackup(finalDir);
  if (!info.valid) throw new Error(`El respaldo recién creado no verificó: ${info.reason}`);
  const pruned = pruneBackups(opts.backupDir, opts.keep ?? DEFAULT_KEEP);
  return { ...info, pruned };
}
