/**
 * Parsers de la salida de los comandos de solo lectura que se corren por SSH.
 * Funciones puras y testeables: entran strings, salen datos estructurados.
 */

/** `df -k /` -> { usedPct, totalGb, freeGb } */
export function parseDf(output: string): { usedPct: number; totalGb: number; freeGb: number } {
  const lines = output.trim().split('\n');
  const data = lines[lines.length - 1].trim().split(/\s+/);
  // Filesystem 1K-blocks Used Available Use% Mounted on
  if (data.length < 5) {
    throw new Error(`No se pudo interpretar la salida de df: ${JSON.stringify(output)}`);
  }
  const totalKb = Number(data[1]);
  const freeKb = Number(data[3]);
  const usedPct = Number(data[4].replace('%', ''));
  if (!Number.isFinite(totalKb) || !Number.isFinite(freeKb) || !Number.isFinite(usedPct)) {
    throw new Error(`No se pudo interpretar la salida de df: ${JSON.stringify(output)}`);
  }
  return {
    usedPct,
    totalGb: Math.round((totalKb / 1024 / 1024) * 10) / 10,
    freeGb: Math.round((freeKb / 1024 / 1024) * 10) / 10,
  };
}

/** `uptime` -> { seconds, load1, load5, load15 } */
export function parseUptime(output: string): { seconds: number; load1: number; load5: number; load15: number } {
  const loadMatch = output.match(/load average:\s*([\d.]+),\s*([\d.]+),\s*([\d.]+)/);
  if (!loadMatch) throw new Error(`No se pudo interpretar uptime: ${JSON.stringify(output)}`);
  let seconds = 0;
  const dayMatch = output.match(/up\s+(\d+)\s+days?,\s*(\d+):(\d+)/);
  const minMatch = output.match(/up\s+(\d+)\s+min/);
  const hourMatch = output.match(/up\s+(\d+):(\d+)/);
  if (dayMatch) {
    seconds = Number(dayMatch[1]) * 86400 + Number(dayMatch[2]) * 3600 + Number(dayMatch[3]) * 60;
  } else if (minMatch) {
    seconds = Number(minMatch[1]) * 60;
  } else if (hourMatch) {
    seconds = Number(hourMatch[1]) * 3600 + Number(hourMatch[2]) * 60;
  }
  return {
    seconds,
    load1: Number(loadMatch[1]),
    load5: Number(loadMatch[2]),
    load15: Number(loadMatch[3]),
  };
}

/** `php -v` -> "8.3.10" */
export function parsePhpVersion(output: string): string {
  const m = output.match(/PHP\s+(\d+\.\d+\.\d+)/);
  if (!m) throw new Error(`No se pudo interpretar php -v: ${JSON.stringify(output)}`);
  return m[1];
}

/** `wp plugin list --format=json` (WP-CLI) -> lista de plugins. */
export function parseWpPluginList(
  output: string,
): { name: string; slug: string; version: string; updateAvailable: boolean; active: boolean }[] {
  const raw = JSON.parse(output) as { name: string; version: string; update: string; status: string }[];
  return raw.map((p) => ({
    name: p.name,
    slug: p.name,
    version: p.version,
    updateAvailable: p.update !== 'none',
    active: p.status === 'active',
  }));
}

/** `wp theme list --format=json` (WP-CLI) -> lista de temas. */
export function parseWpThemeList(
  output: string,
): { name: string; slug: string; version: string; updateAvailable: boolean; active: boolean }[] {
  const raw = JSON.parse(output) as { name: string; version: string; update: string; status: string }[];
  return raw.map((t) => ({
    name: t.name,
    slug: t.name,
    version: t.version,
    updateAvailable: t.update !== 'none',
    active: t.status === 'active',
  }));
}

/** Salida de `openssl x509 -noout -enddate` -> fecha ISO. Ej: "notAfter=Jan 19 12:00:00 2027 GMT" */
export function parseSslEndDate(output: string): string {
  const m = output.match(/notAfter=(.+)/);
  if (!m) throw new Error(`No se pudo interpretar la fecha del certificado: ${JSON.stringify(output)}`);
  const d = new Date(m[1].trim());
  if (Number.isNaN(d.getTime())) throw new Error(`Fecha de certificado inválida: ${m[1]}`);
  return d.toISOString();
}

/** Días que faltan entre ahora y una fecha ISO. */
export function daysUntil(isoDate: string, now = new Date()): number {
  const diff = new Date(isoDate).getTime() - now.getTime();
  return Math.floor(diff / 86_400_000);
}
