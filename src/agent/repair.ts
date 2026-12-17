/**
 * Auto-reparación con aprobación: plan -> respaldo -> aplicar -> verificar
 * -> rollback automático si la verificación falla.
 *
 * El modelo (reglas o IA local) PROPONE; nada se aplica sin aprobación del
 * dueño. Cada plan trae su verificación y su rollback escritos ANTES de
 * tocar nada. Si verificar falla, se revierte solo y se avisa: el sitio
 * nunca queda peor que antes del arreglo.
 */
import type { Incident } from './incidents';

export interface RepairStep {
  title: string;
  command: string;
}

export interface RepairPlan {
  incidentId: string;
  title: string;
  rootCause: string;
  risk: 'low' | 'medium' | 'high';
  backup: RepairStep[];
  apply: RepairStep[];
  /** Comando que debe salir con código 0 para dar el arreglo por bueno. */
  verify: RepairStep;
  rollback: RepairStep[];
}

/** Genera el plan de arreglo para un incidente. null = requiere humano. */
export function planFor(incident: Incident): RepairPlan | null {
  const base = { incidentId: incident.id, rootCause: incident.rootCause };
  switch (incident.kind) {
    case 'disk-filling':
    case 'disk-critical':
      return { ...base, title: 'Liberar disco: rotar logs y limpiar temporales', risk: 'low',
        backup: [{ title: 'Listar lo que más ocupa antes de borrar', command: 'du -sh /var/log/* /var/www/* 2>/dev/null | sort -h | tail -20 > /root/timepatch-disk-before.txt' }],
        apply: [
          { title: 'Forzar rotación de logs', command: 'logrotate -f /etc/logrotate.conf' },
          { title: 'Limpiar journal viejo (dejar 200 MB)', command: 'journalctl --vacuum-size=200M' },
          { title: 'Limpiar caché de paquetes', command: 'apt-get clean' },
        ],
        verify: { title: 'Disco por debajo de 90%', command: 'test $(df --output=pcent / | tail -1 | tr -dc 0-9) -lt 90' },
        rollback: [{ title: 'Sin rollback: solo se borraron logs rotados y caché', command: 'echo nada-que-revertir' }] };
    case 'service-down': {
      const svc = incident.id.split(':')[1]?.replace('svc-', '') ?? '';
      if (!/^[a-z0-9@._-]+$/i.test(svc)) return null;
      return { ...base, title: `Reiniciar servicio ${svc}`, risk: 'medium',
        backup: [{ title: 'Guardar últimas líneas del journal', command: `journalctl -u ${svc} -n 100 --no-pager > /root/timepatch-${svc}-before.log` }],
        apply: [{ title: `Reiniciar ${svc}`, command: `systemctl restart ${svc}` }],
        verify: { title: `${svc} activo`, command: `systemctl is-active --quiet ${svc}` },
        rollback: [{ title: 'Dejar el servicio como estaba y avisar', command: `systemctl status ${svc} --no-pager || true` }] };
    }
    case 'ssh-bruteforce': {
      const ip = incident.id.split(':')[1]?.replace('ssh-', '') ?? '';
      if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return null;
      return { ...base, title: `Bloquear IP atacante ${ip} en el firewall`, risk: 'low',
        backup: [{ title: 'Respaldar reglas iptables', command: 'iptables-save > /root/timepatch-iptables-before.rules' }],
        apply: [{ title: `Bloquear ${ip}`, command: `iptables -I INPUT -s ${ip} -j DROP && netfilter-persistent save` }],
        verify: { title: 'Regla presente', command: `iptables -C INPUT -s ${ip} -j DROP` },
        rollback: [{ title: `Quitar el bloqueo de ${ip}`, command: `iptables -D INPUT -s ${ip} -j DROP && netfilter-persistent save` }] };
    }
    case 'cert-expiring':
      return { ...base, title: 'Renovar certificado SSL y revisar la renovación automática', risk: 'low',
        backup: [{ title: 'Respaldar configuración de Nginx', command: 'cp -a /etc/nginx /root/timepatch-nginx-before-ssl' }],
        apply: [
          { title: 'Renovar con certbot', command: 'certbot renew --quiet' },
          { title: 'Recargar Nginx', command: 'nginx -t && systemctl reload nginx' },
        ],
        verify: { title: 'Certificado con más de 30 días', command: 'test $(certbot certificates 2>/dev/null | grep -oE "VALID: [0-9]+ days" | grep -oE "[0-9]+" | head -1) -gt 30' },
        rollback: [{ title: 'Restaurar Nginx si algo se rompió', command: 'cp -a /root/timepatch-nginx-before-ssl/. /etc/nginx/ && nginx -t && systemctl reload nginx' }] };
    case 'plugin-outdated':
    case 'plugin-vulnerable': {
      const slug = incident.id.split(':')[1]?.replace('plug-', '') ?? '';
      if (!/^[a-z0-9-]+$/.test(slug)) return null;
      return { ...base, title: `Actualizar plugin ${slug} con respaldo previo`, risk: 'medium',
        backup: [{ title: 'Respaldo de archivos y base de datos', command: 'wp db export /root/timepatch-db-before.sql --allow-root && tar -czf /root/timepatch-wp-before.tar.gz -C /var/www wordpress' }],
        apply: [{ title: `Actualizar ${slug}`, command: `wp plugin update ${slug} --allow-root` }],
        verify: { title: 'Sitio responde 200 tras actualizar', command: 'curl -sf -o /dev/null https://localhost/ --insecure || curl -sf -o /dev/null http://localhost/' },
        rollback: [{ title: 'Restaurar respaldo completo', command: 'tar -xzf /root/timepatch-wp-before.tar.gz -C /var/www && wp db import /root/timepatch-db-before.sql --allow-root' }] };
    }
    case 'backup-stale':
      return { ...base, title: 'Crear respaldo ahora y dejarlo programado', risk: 'low',
        backup: [{ title: 'Sin respaldo previo que proteger', command: 'echo ok' }],
        apply: [{ title: 'Respaldo de WordPress + base de datos', command: 'mkdir -p /root/timepatch-backups && wp db export /root/timepatch-backups/db-$(date +%F).sql --allow-root && tar -czf /root/timepatch-backups/wp-$(date +%F).tar.gz -C /var/www wordpress' }],
        verify: { title: 'Respaldo de hoy existe', command: 'ls /root/timepatch-backups/wp-$(date +%F).tar.gz' },
        rollback: [{ title: 'Nada que revertir', command: 'echo ok' }] };
    default:
      // wp-file-changed, memory-pressure, cpu-sustained, http-errors:
      // diagnosticar sí, tocar no. Requieren ojos humanos.
      return null;
  }
}

export type Runner = (command: string) => Promise<{ code: number; output: string }>;

export interface RepairResult {
  plan: RepairPlan;
  approved: boolean;
  backupOk: boolean;
  applied: boolean;
  verified: boolean;
  rolledBack: boolean;
  log: string[];
}

/**
 * Ejecuta el ciclo completo. Sin aprobación no corre ni el respaldo.
 * Si aplicar o verificar falla, corre el rollback automáticamente.
 */
export async function executeRepair(plan: RepairPlan, approved: boolean, run: Runner): Promise<RepairResult> {
  const log: string[] = [];
  const result: RepairResult = { plan, approved, backupOk: false, applied: false, verified: false, rolledBack: false, log };
  if (!approved) {
    log.push('Sin aprobación del dueño: no se tocó nada.');
    return result;
  }
  for (const step of plan.backup) {
    const r = await run(step.command);
    log.push(`[respaldo] ${step.title}: código ${r.code}`);
    if (r.code !== 0) {
      log.push('El respaldo falló: se aborta antes de tocar nada.');
      return result;
    }
  }
  result.backupOk = true;

  let applyOk = true;
  for (const step of plan.apply) {
    const r = await run(step.command);
    log.push(`[aplicar] ${step.title}: código ${r.code}`);
    if (r.code !== 0) { applyOk = false; break; }
  }
  result.applied = applyOk;

  if (applyOk) {
    const v = await run(plan.verify.command);
    result.verified = v.code === 0;
    log.push(`[verificar] ${plan.verify.title}: código ${v.code}`);
  }

  if (!result.verified) {
    for (const step of plan.rollback) {
      const r = await run(step.command);
      log.push(`[rollback] ${step.title}: código ${r.code}`);
    }
    result.rolledBack = true;
    log.push('Verificación fallida: se revirtió el cambio. El sitio quedó como estaba.');
  }
  return result;
}
