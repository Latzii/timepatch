/**
 * Colectores por SSH (SOLO LECTURA).
 *
 * Principio de seguridad: Timepatch nunca escribe en el servidor durante la
 * recolección. Todos los comandos de este archivo son de lectura
 * (df, uptime, php -v, wp ... list, openssl s_client, ls).
 * Cualquier cambio real pasa por el flujo de aprobación + ejecutor
 * (src/executor.ts) y queda en la auditoría.
 *
 * Si WP-CLI no está instalado en el servidor, WordPress/plugins/temas
 * quedan marcados como "no disponible" en lugar de fallar todo el chequeo.
 */
import { Client } from 'ssh2';
import type { ServerReport, SshTarget } from '../types';
import { daysUntil, parseDf, parsePhpVersion, parseSslEndDate, parseUptime, parseWpPluginList, parseWpThemeList } from './parsers';
import { quoteIfNeeded, readPrivateKey, validateSshTargetOrThrow } from '../ssh-hardening';

/** Versiones de PHP que ya llegaron a fin de vida (lista corta, actualizable). */
const PHP_EOL = new Set(['7.4', '8.0', '8.1']);

function phpIsEol(version: string): boolean {
  return PHP_EOL.has(version.split('.').slice(0, 2).join('.'));
}

function execSsh(conn: Client, command: string): Promise<{ stdout: string; stderr: string; code: number }> {
  return new Promise((resolve, reject) => {
    conn.exec(command, (err, stream) => {
      if (err) return reject(err);
      let stdout = '';
      let stderr = '';
      stream.on('data', (d: Buffer) => (stdout += d.toString()));
      stream.stderr.on('data', (d: Buffer) => (stderr += d.toString()));
      stream.on('close', (code: number) => resolve({ stdout, stderr, code }));
    });
  });
}

function connect(target: SshTarget): Promise<Client> {
  // R11: la configuración se valida antes de conectar (root rechazado,
  // rutas y dominio sin metacaracteres); la llave debe ser 600/400.
  validateSshTargetOrThrow(target);
  return new Promise((resolve, reject) => {
    const conn = new Client();
    conn
      .on('ready', () => resolve(conn))
      .on('error', reject)
      .connect({
        host: target.host,
        port: target.port ?? 22,
        username: target.username,
        privateKey: target.privateKeyPath ? readPrivateKey(target.privateKeyPath) : undefined,
      });
  });
}

/**
 * Recolecta el estado de un servidor real por SSH.
 * Lanza Error si no se puede conectar o si los comandos base fallan.
 */
export async function collectViaSsh(target: SshTarget): Promise<ServerReport> {
  const conn = await connect(target);
  try {
    const df = await execSsh(conn, 'df -k /');
    const up = await execSsh(conn, 'uptime');
    const nproc = await execSsh(conn, 'nproc');
    const php = await execSsh(conn, 'php -v');
    const ssl = await execSsh(
      conn,
      `echo | openssl s_client -connect ${quoteIfNeeded(target.domain + ':443')} -servername ${quoteIfNeeded(target.domain)} 2>/dev/null | openssl x509 -noout -enddate`,
    );
    const backup = await execSsh(
      conn,
      `ls -t ${quoteIfNeeded(target.backupDir)} 2>/dev/null | head -1 | xargs -I{} stat -c %Y ${quoteIfNeeded(target.backupDir)}/{} 2>/dev/null || echo none`,
    );

    // WordPress vía WP-CLI (opcional: si no existe, se marca como no disponible).
    const wpCore = await execSsh(conn, `wp core version --path=${quoteIfNeeded(target.wpPath)} 2>/dev/null || echo unavailable`);
    const wpPlugins = await execSsh(conn, `wp plugin list --format=json --path=${quoteIfNeeded(target.wpPath)} 2>/dev/null || echo []`);
    const wpThemes = await execSsh(conn, `wp theme list --format=json --path=${quoteIfNeeded(target.wpPath)} 2>/dev/null || echo []`);

    // Detección de staging (R10, solo lectura): ruta *-staging o subdominio
    // staging/dev que responda HTTP 200. Si no hay staging, el plan sube el
    // riesgo de los pasos de actualización.
    const stagingPaths = await execSsh(
      conn,
      `ls -d ${quoteIfNeeded(target.wpPath + '-staging')} ${quoteIfNeeded(target.wpPath + '/staging')} ${quoteIfNeeded('/var/www/staging.' + target.domain)} 2>/dev/null || true`,
    );
    const stagingHttp = await execSsh(
      conn,
      `curl -s -o /dev/null -w '%{http_code}' --max-time 5 ${quoteIfNeeded('https://staging.' + target.domain)} || echo 000`,
    );
    const stagingPathFound = stagingPaths.stdout.trim().length > 0;
    const stagingHttpOk = stagingHttp.stdout.trim() === '200';
    const stagingDetected = stagingPathFound || stagingHttpOk;
    const stagingDetail = stagingDetected
      ? `Staging detectado: ${stagingPathFound ? `ruta (${stagingPaths.stdout.trim().split('\n')[0]})` : ''}${stagingPathFound && stagingHttpOk ? ' y ' : ''}${stagingHttpOk ? 'staging.' + target.domain + ' responde HTTP 200' : ''}.`
      : `Sin staging: no existe ruta *-staging ni responde staging.${target.domain}.`;

    const disk = parseDf(df.stdout);
    const uptime = parseUptime(up.stdout);
    const phpVersion = php.code === 0 ? parsePhpVersion(php.stdout) : 'desconocida';
    const sslExpires = ssl.code === 0 && ssl.stdout.includes('notAfter') ? parseSslEndDate(ssl.stdout) : null;

    const backupTs = Number(backup.stdout.trim());
    const backupAgeHours =
      Number.isFinite(backupTs) && backupTs > 0 ? Math.round((Date.now() / 1000 - backupTs) / 3600) : null;

    const coreVersion = wpCore.stdout.trim();
    const pluginsRaw = parseWpPluginList(wpPlugins.stdout.trim() || '[]');
    const themesRaw = parseWpThemeList(wpThemes.stdout.trim() || '[]');

    return {
      serverId: target.host,
      host: target.host,
      collectedAt: new Date().toISOString(),
      source: 'ssh',
      disk: { mount: '/', ...disk },
      load: { load1: uptime.load1, load5: uptime.load5, load15: uptime.load15, cpus: Number(nproc.stdout.trim()) || 1 },
      uptime: { seconds: uptime.seconds, human: `${Math.round(uptime.seconds / 86400)} días` },
      wordpress: {
        coreVersion: coreVersion === 'unavailable' ? 'no detectado (sin WP-CLI)' : coreVersion,
        latestCoreVersion: null, // se resuelve contra wordpress.org en el diagnóstico
        coreUpdateAvailable: false,
        siteUrl: `https://${target.domain}`,
        wpPath: target.wpPath,
      },
      plugins: pluginsRaw.map((p) => ({ ...p, latestVersion: null })),
      themes: themesRaw.map((t) => ({ ...t, latestVersion: null })),
      php: { version: phpVersion, eol: phpIsEol(phpVersion) },
      ssl: {
        domain: target.domain,
        expiresAt: sslExpires,
        daysLeft: sslExpires ? daysUntil(sslExpires) : null,
        valid: sslExpires ? daysUntil(sslExpires) > 0 : false,
      },
      backup: { lastBackupAt: backupAgeHours !== null ? new Date(Date.now() - backupAgeHours * 3600_000).toISOString() : null, ageHours: backupAgeHours, ok: backupAgeHours !== null && backupAgeHours <= 48 },
      staging: { detected: stagingDetected, detail: stagingDetail },
    };
  } finally {
    conn.end();
  }
}
