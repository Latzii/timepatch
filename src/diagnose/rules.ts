/**
 * Diagnóstico por reglas (sin IA, $0, siempre disponible).
 *
 * Es el motor por defecto y el respaldo cuando no hay proveedor de IA.
 * Cada hallazgo cita su evidencia numérica; nada se inventa.
 * Las reglas son deliberadamente conservadoras: mejor un aviso de más
 * que un problema ignorado.
 */
import type { Diagnosis, Finding, ServerReport, Severity } from '../types';

const DISK_CRITICAL = 90;
const DISK_WARNING = 80;
const SSL_CRITICAL_DAYS = 14;
const SSL_WARNING_DAYS = 30;
const BACKUP_MAX_HOURS = 48;

let counter = 0;
function finding(severity: Severity, category: Finding['category'], title: string, detail: string, evidence: string): Finding {
  counter += 1;
  return { id: `F-${String(counter).padStart(3, '0')}`, severity, category, title, detail, evidence };
}

export function diagnoseByRules(report: ServerReport): Diagnosis {
  counter = 0;
  const findings: Finding[] = [];

  // Disco
  if (report.disk.usedPct >= DISK_CRITICAL) {
    findings.push(
      finding('critical', 'disk', 'Disco casi lleno',
        `El disco raíz está al ${report.disk.usedPct}% (${report.disk.freeGb} GB libres de ${report.disk.totalGb} GB). ` +
          'Con menos del 10% libre, WordPress puede dejar de escribir (caché, subidas, respaldos) y el servidor puede caerse.',
        `df: ${report.disk.usedPct}% usado, ${report.disk.freeGb} GB libres`),
    );
  } else if (report.disk.usedPct >= DISK_WARNING) {
    findings.push(
      finding('warning', 'disk', 'Disco alto',
        `El disco está al ${report.disk.usedPct}%. Todavía funciona, pero conviene limpiar antes de que llegue al ${DISK_CRITICAL}%.`,
        `df: ${report.disk.usedPct}% usado`),
    );
  }

  // Carga
  if (report.load.load1 > report.load.cpus * 1.5) {
    findings.push(
      finding('warning', 'load', 'Carga alta del sistema',
        `La carga a 1 minuto es ${report.load.load1} con ${report.load.cpus} CPU. El servidor está trabajando por encima de su capacidad y la web puede ir lenta.`,
        `uptime: load ${report.load.load1} / ${report.load.cpus} CPU`),
    );
  }

  // WordPress core
  if (report.wordpress.coreUpdateAvailable) {
    findings.push(
      finding('critical', 'wordpress', 'WordPress desactualizado',
        `El core está en ${report.wordpress.coreVersion} y la última versión es ${report.wordpress.latestCoreVersion ?? 'más reciente'}. ` +
          'Las versiones viejas acumulan vulnerabilidades conocidas.',
        `wp core: ${report.wordpress.coreVersion} -> ${report.wordpress.latestCoreVersion}`),
    );
  }

  // Plugins
  for (const p of report.plugins) {
    if (p.updateAvailable) {
      findings.push(
        finding('warning', 'plugins', `Plugin desactualizado: ${p.name}`,
          `${p.name} está en ${p.version} y hay una actualización a ${p.latestVersion ?? 'una versión más reciente'}. ` +
            'Actualizar plugins es la primera línea de defensa de WordPress.',
          `${p.slug}: ${p.version} -> ${p.latestVersion}`),
      );
    }
  }

  // Temas
  for (const t of report.themes) {
    if (t.updateAvailable) {
      findings.push(
        finding('info', 'themes', `Tema desactualizado: ${t.name}`,
          `${t.name} está en ${t.version} y hay una actualización a ${t.latestVersion ?? 'una versión más reciente'}.`,
          `${t.slug}: ${t.version} -> ${t.latestVersion}`),
      );
    }
  }

  // PHP
  if (report.php.eol) {
    findings.push(
      finding('warning', 'php', `PHP ${report.php.version} sin soporte`,
        `PHP ${report.php.version} ya llegó a fin de vida: no recibe parches de seguridad. ` +
          'Subir de versión requiere probar el sitio antes.',
        `php -v: ${report.php.version} (EOL)`),
    );
  }

  // SSL
  if (report.ssl.daysLeft !== null) {
    if (report.ssl.daysLeft <= SSL_CRITICAL_DAYS) {
      findings.push(
        finding('critical', 'ssl', 'Certificado SSL por vencer',
          `El certificado de ${report.ssl.domain} vence en ${report.ssl.daysLeft} días. ` +
            'Si vence, los navegadores marcarán la web como no segura y los visitantes se irán.',
          `SSL expira: ${report.ssl.expiresAt} (${report.ssl.daysLeft} días)`),
      );
    } else if (report.ssl.daysLeft <= SSL_WARNING_DAYS) {
      findings.push(
        finding('warning', 'ssl', 'Certificado SSL vence pronto',
          `El certificado de ${report.ssl.domain} vence en ${report.ssl.daysLeft} días. Conviene renovarlo con tiempo.`,
          `SSL expira: ${report.ssl.expiresAt} (${report.ssl.daysLeft} días)`),
      );
    }
  } else if (!report.ssl.valid) {
    findings.push(
      finding('critical', 'ssl', 'Certificado SSL no válido o no legible',
        `No se pudo verificar el certificado de ${report.ssl.domain}. Puede estar vencido o mal instalado.`,
        'SSL: sin fecha de expiración legible'),
    );
  }

  // Respaldos
  if (report.backup.ageHours === null) {
    findings.push(
      finding('warning', 'backup', 'No se encontró ningún respaldo',
        'No hay registro de respaldo reciente. Sin respaldo, cualquier arreglo es arriesgado.',
        'backup: ninguno encontrado'),
    );
  } else if (report.backup.ageHours > BACKUP_MAX_HOURS) {
    findings.push(
      finding('warning', 'backup', 'Respaldo desactualizado',
        `El último respaldo tiene ${report.backup.ageHours} h (más de ${BACKUP_MAX_HOURS} h). ` +
          'Si algo se rompe hoy, se perderían días de cambios.',
        `backup: ${report.backup.ageHours} h de antigüedad`),
    );
  }

  const critical = findings.filter((f) => f.severity === 'critical').length;
  const warning = findings.filter((f) => f.severity === 'warning').length;
  const summary =
    findings.length === 0
      ? 'Servidor sano: no se detectaron problemas. Todo dentro de los umbrales.'
      : `Se detectaron ${findings.length} hallazgo(s): ${critical} crítico(s), ${warning} advertencia(s). ` +
        (critical > 0 ? 'Hay problemas que conviene atender pronto.' : 'Nada urgente, pero hay mantenimiento pendiente.');

  return {
    serverId: report.serverId,
    generatedAt: new Date().toISOString(),
    provider: 'rules',
    rulesOnly: true,
    summary,
    findings,
  };
}
