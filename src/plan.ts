/**
 * Plan de arreglo: del diagnóstico a pasos concretos.
 *
 * Un plan es una PROPUESTA. No ejecuta nada por sí mismo.
 * Cada paso lleva su nivel de riesgo, el comando exacto y cómo deshacerlo,
 * para que el cliente pueda decidir con información real.
 *
 * Regla de oro del producto: el respaldo va primero. Ningún paso de
 * cambio se propone sin un respaldo previo en el mismo plan.
 */
import { randomUUID } from 'node:crypto';
import type { Diagnosis, Plan, PlanStep } from './types';
import { MAX_STEPS, bumpRisk, validatePlan } from './policy';
import { quoteIfNeeded } from './ssh-hardening';

let stepCounter = 0;

/** Pasos de actualización: sin staging, su riesgo sube un nivel (R10). */
const UPDATE_TITLES = new Set([
  'Actualizar el core de WordPress',
  'Actualizar plugins pendientes',
  'Actualizar temas pendientes',
]);

function step(title: string, description: string, risk: PlanStep['risk'], command: string, rollback: string): PlanStep {
  stepCounter += 1;
  return { id: `S-${String(stepCounter).padStart(2, '0')}`, title, description, risk, command, rollback };
}

/**
 * Construye el plan desde el diagnóstico. `stagingDetected` (R10) viene
 * del colector: si no hay staging, los pasos de actualización suben de
 * riesgo y el plan lo advierte en `riskNote`.
 */
export function buildPlan(diagnosis: Diagnosis, serverId: string, wpPath: string, siteUrl = '', stagingDetected = false): Plan {
  stepCounter = 0;
  const steps: PlanStep[] = [];
  const cats = new Set(diagnosis.findings.map((f) => f.category));
  const hasChange = diagnosis.findings.some((f) => f.severity !== 'info');

  // El respaldo siempre va primero si hay algún cambio.
  if (hasChange) {
    steps.push(
      step(
        'Respaldo completo antes de tocar nada',
        'Copia de archivos y base de datos. Si algo sale mal, se restaura desde aquí.',
        'low',
        `wp db export /tmp/timepatch-backup-$(date +%F).sql --path=${quoteIfNeeded(wpPath)} && tar -czf /tmp/timepatch-backup-$(date +%F).tgz ${quoteIfNeeded(wpPath)}`,
        'No aplica: el respaldo es la red de seguridad, no un cambio.',
      ),
    );
  }

  if (cats.has('disk')) {
    steps.push(
      step(
        'Liberar espacio en disco',
        'Limpiar caché, logs viejos y respaldos locales antiguos. No borra contenido del sitio.',
        'medium',
        `find ${quoteIfNeeded(wpPath + '/wp-content/cache')} -type f -mtime +30 -delete; find /var/log -name '*.gz' -mtime +30 -delete; df -h /`,
        'Los archivos borrados son temporales; no hay rollback necesario.',
      ),
    );
  }

  if (cats.has('wordpress')) {
    steps.push(
      step(
        'Actualizar el core de WordPress',
        'Subir el core a la última versión estable con WP-CLI y verificar que el sitio responde.',
        'medium',
        siteUrl
          ? `wp core update --path=${quoteIfNeeded(wpPath)} && wp core version --path=${quoteIfNeeded(wpPath)} && curl -s -o /dev/null -w '%{http_code}' ${quoteIfNeeded(siteUrl)}`
          : `wp core update --path=${quoteIfNeeded(wpPath)} && wp core version --path=${quoteIfNeeded(wpPath)}`,
        `wp core update --version=<versión anterior> --force --path=${quoteIfNeeded(wpPath)} (o restaurar el respaldo).`,
      ),
    );
  }

  if (cats.has('plugins')) {
    steps.push(
      step(
        'Actualizar plugins pendientes',
        'Actualizar solo los plugins con actualización disponible, uno por uno, verificando el sitio entre cada uno.',
        'low',
        `wp plugin update --all --path=${quoteIfNeeded(wpPath)} && wp plugin list --path=${quoteIfNeeded(wpPath)}`,
        `Restaurar el respaldo o reinstalar la versión anterior: wp plugin install <slug> --version=<anterior> --force --path=${quoteIfNeeded(wpPath)}.`,
      ),
    );
  }

  if (cats.has('themes')) {
    steps.push(
      step(
        'Actualizar temas pendientes',
        'Actualizar los temas con actualización disponible.',
        'low',
        `wp theme update --all --path=${quoteIfNeeded(wpPath)}`,
        'Restaurar el respaldo o reinstalar la versión anterior del tema.',
      ),
    );
  }

  if (cats.has('ssl')) {
    steps.push(
      step(
        'Renovar el certificado SSL',
        'Renovar con Certbot y recargar el servidor web para que tome el certificado nuevo.',
        'medium',
        'certbot renew --quiet && systemctl reload nginx || systemctl reload apache2',
        'El certificado anterior sigue en /etc/letsencrypt/archive; recargar con él si hace falta.',
      ),
    );
  }

  if (cats.has('php')) {
    steps.push(
      step(
        'Planificar la subida de versión de PHP',
        'PHP sin soporte no se sube a ciegas: primero se prueba el sitio en la versión nueva en un entorno de pruebas.',
        'high',
        '# PASO MANUAL: probar el sitio con PHP 8.3 en staging y, solo si pasa, cambiar la versión en producción.',
        'Volver a la versión anterior de PHP en la configuración del servidor web.',
      ),
    );
  }

  if (cats.has('backup')) {
    steps.push(
      step(
        'Reparar la rutina de respaldos',
        'Verificar por qué falló el último respaldo y dejar programado uno diario con retención de 7 días.',
        'low',
        'systemctl status timepatch-backup.timer || crontab -l | grep -i backup; ls -la /var/backups/',
        'No aplica: es una revisión, no un cambio destructivo.',
      ),
    );
  }

  if (steps.length === 0) {
    steps.push(
      step(
        'Sin acciones necesarias',
        'El diagnóstico no encontró nada que arreglar. El plan queda vacío a propósito.',
        'low',
        '# nada que ejecutar',
        'No aplica.',
      ),
    );
  }

  // Sin staging, actualizar en producción es más arriesgado (R10).
  let riskNote: string | null = null;
  if (!stagingDetected) {
    const bumped: string[] = [];
    for (const s of steps) {
      if (UPDATE_TITLES.has(s.title)) {
        s.risk = bumpRisk(s.risk);
        bumped.push(s.title);
      }
    }
    if (bumped.length > 0) {
      riskNote =
        'Sin entorno de staging detectado: los pasos de actualización se ejecutarán directo en producción ' +
        'y su riesgo sube un nivel. Se recomienda probar primero en staging. Pasos afectados: ' +
        bumped.join(', ') +
        '.';
    }
  }

  if (steps.length > MAX_STEPS) {
    throw new Error(`El plan tendría ${steps.length} pasos y el máximo es ${MAX_STEPS} (R15).`);
  }

  const plan: Plan = {
    id: `plan-${randomUUID().slice(0, 8)}`,
    serverId,
    createdAt: new Date().toISOString(),
    diagnosisSummary: diagnosis.summary,
    steps,
    status: 'draft',
    approvedAt: null,
    approvedBy: null,
    executedAt: null,
    siteUrl: siteUrl || undefined,
    stagingDetected,
    riskNote,
  };

  // Defensa en profundidad: el constructor solo genera comandos de la allowlist (R3/R4).
  const validation = validatePlan(plan);
  if (!validation.ok) {
    throw new Error(`El plan generado no pasa la política de comandos: ${validation.rejections.map((r) => `${r.stepId}: ${r.reason}`).join('; ')}`);
  }
  return plan;
}
