/**
 * Diagnóstico por reglas para chequeos externos (fase 4, sin IA, $0).
 *
 * Mismo contrato que diagnoseByRules pero sobre un ExternalReport:
 * cada hallazgo cita su evidencia concreta y nada se inventa. Solo
 * diagnostica y propone: este módulo no ejecuta nada y no genera
 * comandos; el plan de arreglo (si lo hay) sigue pasando por el flujo
 * de aprobación del cliente.
 *
 * Umbrales:
 *   - Sitio caído (sin respuesta) o error 5xx: crítico.
 *   - Error 4xx: advertencia (la web responde, pero esa página falla).
 *   - Lento: > 3 s advertencia, > 10 s crítico.
 *   - SSL: vencido o < 7 días crítico; < 30 días advertencia; sin HTTPS
 *     advertencia; certificado ilegible por TLS crítico.
 *   - WordPress desactualizado (versión detectada < última pública): crítico.
 *   - Cabeceras de seguridad básicas ausentes: una advertencia que las lista.
 *   - Exposición pública: versión de WP visible (info, aunque esté al
 *     día), versión del servidor en Server (info), XML-RPC activo
 *     (advertencia), enumeración de autor (advertencia).
 */
import type { Diagnosis, ExternalReport, Finding, Severity } from '../types';
import { compareVersions } from '../collectors/external';

const SLOW_WARNING_MS = 3_000;
const SLOW_CRITICAL_MS = 10_000;
const SSL_CRITICAL_DAYS = 7;
const SSL_WARNING_DAYS = 30;

let counter = 0;
function finding(severity: Severity, category: Finding['category'], title: string, detail: string, evidence: string): Finding {
  counter += 1;
  return { id: `X-${String(counter).padStart(3, '0')}`, severity, category, title, detail, evidence };
}

export function diagnoseExternal(report: ExternalReport): Diagnosis {
  counter = 0;
  const findings: Finding[] = [];
  const { http, ssl, wordpress, headers, exposure } = report;

  // Disponibilidad
  if (!http.ok) {
    findings.push(
      finding('critical', 'http', 'Sitio sin respuesta',
        `${report.host} no respondió a la petición HTTP. La web puede estar caída, el dominio puede no resolver o el servidor puede estar bloqueando la conexión.`,
        `HTTP: sin respuesta (${http.error ?? 'error desconocido'})`),
    );
  } else if (http.status !== null && http.status >= 500) {
    findings.push(
      finding('critical', 'http', 'Sitio con error del servidor',
        `${report.host} responde HTTP ${http.status}. El servidor está fallando y los visitantes ven un error.`,
        `HTTP ${http.status} en ${report.url}`),
    );
  } else if (http.status !== null && http.status >= 400) {
    findings.push(
      finding('warning', 'http', 'La página principal responde con error',
        `${report.host} responde HTTP ${http.status} en su página principal. No es una caída total, pero la portada no carga bien.`,
        `HTTP ${http.status} en ${report.url}`),
    );
  }

  // Lentitud (solo si hubo respuesta)
  if (http.ok) {
    if (http.latencyMs > SLOW_CRITICAL_MS) {
      findings.push(
        finding('critical', 'http', 'Sitio muy lento',
          `La página principal tardó ${(http.latencyMs / 1000).toFixed(1)} s en responder. Con esa espera, gran parte de los visitantes se va antes de ver nada.`,
          `latencia: ${http.latencyMs} ms`),
      );
    } else if (http.latencyMs > SLOW_WARNING_MS) {
      findings.push(
        finding('warning', 'http', 'Sitio lento',
          `La página principal tardó ${(http.latencyMs / 1000).toFixed(1)} s en responder. No está caído, pero va lento y eso cuesta visitas y posicionamiento.`,
          `latencia: ${http.latencyMs} ms`),
      );
    }
  }

  // SSL
  if (report.url.startsWith('http://')) {
    findings.push(
      finding('warning', 'ssl', 'Sitio sin HTTPS',
        `${report.host} sirve por HTTP sin cifrar. Los navegadores marcan la web como no segura y cualquier dato viaja en claro.`,
        'URL http:// sin certificado SSL'),
    );
  } else if (!ssl.present) {
    findings.push(
      finding('critical', 'ssl', 'Certificado SSL no legible',
        `No se pudo leer el certificado TLS de ${report.host}. Puede estar mal instalado o el servidor puede no estar entregándolo.`,
        `TLS: ${report.ssl.error ?? 'sin certificado'}`),
    );
  } else if (ssl.daysLeft !== null && ssl.daysLeft < 0) {
    findings.push(
      finding('critical', 'ssl', 'Certificado SSL vencido',
        `El certificado de ${report.host} venció hace ${-ssl.daysLeft} día(s). Los navegadores bloquean la web como no segura.`,
        `SSL expiró: ${ssl.expiresAt} (${ssl.daysLeft} días)`),
    );
  } else if (ssl.daysLeft !== null && ssl.daysLeft < SSL_CRITICAL_DAYS) {
    findings.push(
      finding('critical', 'ssl', 'Certificado SSL por vencer en menos de 7 días',
        `El certificado de ${report.host} vence en ${ssl.daysLeft} día(s). Si vence, los navegadores marcarán la web como no segura.`,
        `SSL expira: ${ssl.expiresAt} (${ssl.daysLeft} días)`),
    );
  } else if (ssl.daysLeft !== null && ssl.daysLeft < SSL_WARNING_DAYS) {
    findings.push(
      finding('warning', 'ssl', 'Certificado SSL vence pronto',
        `El certificado de ${report.host} vence en ${ssl.daysLeft} días. Conviene renovarlo con tiempo.`,
        `SSL expira: ${ssl.expiresAt} (${ssl.daysLeft} días)`),
    );
  }

  // WordPress desactualizado (solo si se conocen ambas versiones)
  if (wordpress.detected && wordpress.version && wordpress.latestVersion) {
    if (compareVersions(wordpress.version, wordpress.latestVersion) < 0) {
      findings.push(
        finding('critical', 'wordpress', 'WordPress desactualizado',
          `El sitio corre WordPress ${wordpress.version} y la última versión pública es ${wordpress.latestVersion}. Las versiones viejas acumulan vulnerabilidades conocidas.`,
          `WordPress ${wordpress.version} -> ${wordpress.latestVersion}`),
      );
    }
  }

  // Versión de WordPress expuesta (aunque esté al día, regala el dato
  // a quien busca sitios con una vulnerabilidad de esa versión).
  if (wordpress.detected && wordpress.versionExposed && wordpress.version) {
    findings.push(
      finding('info', 'wordpress', 'Versión de WordPress expuesta',
        `${report.host} muestra su versión exacta de WordPress (${wordpress.version}) a cualquier visitante. Estar al día es lo importante, pero esconder el número reduce el reconocimiento automático de ataques.`,
        `WordPress ${wordpress.version} visible vía: ${wordpress.exposureSources.join(', ')}`),
    );
  }

  // Versión del servidor web en la cabecera Server.
  if (exposure.serverVersionExposed && exposure.serverHeader) {
    findings.push(
      finding('info', 'headers', 'Versión del servidor expuesta',
        `La cabecera Server de ${report.host} anuncia el software y su versión exacta. Ocultarla (server_tokens off en Nginx, ServerTokens Prod en Apache) es un endurecimiento básico.`,
        `Server: ${exposure.serverHeader}`),
    );
  }

  // XML-RPC activo: superficie clásica de fuerza bruta y pingback.
  if (exposure.xmlrpcActive === true) {
    findings.push(
      finding('warning', 'wordpress', 'XML-RPC activo',
        `${report.host} responde en /xmlrpc.php. Si no se usa (apps móviles viejas, Jetpack), conviene desactivarlo: es una vía clásica de fuerza bruta contra contraseñas y de abuso de pingbacks.`,
        'GET /xmlrpc.php -> activo (405 / «XML-RPC server accepts POST requests only»)'),
    );
  }

  // Enumeración de autor: revela nombres de usuario para fuerza bruta.
  if (exposure.authorEnumeration === true) {
    findings.push(
      finding('warning', 'wordpress', 'Enumeración de autor posible',
        `${report.host} permite descubrir nombres de usuario${exposure.authorSlug ? ` (p. ej. «${exposure.authorSlug}»)` : ''} con /?author=1. Con el usuario conocido, un atacante solo necesita adivinar la contraseña.`,
        `GET /?author=1${exposure.authorSlug ? ` -> /author/${exposure.authorSlug}/` : ' -> archivo de autor (200)'}`),
    );
  }

  // Cabeceras de seguridad (solo si la web respondió)
  if (http.ok && headers.missing.length > 0) {
    findings.push(
      finding('warning', 'headers', 'Cabeceras de seguridad ausentes',
        `A la respuesta de ${report.host} le faltan ${headers.missing.length} cabecera(s) básica(s) de seguridad: ${headers.missing.join(', ')}. Sin ellas, el navegador no aplica protecciones contra clickjacking, sniffing de contenido o inyección de scripts.`,
        `faltan: ${headers.missing.join(', ')}`),
    );
  }

  const critical = findings.filter((f) => f.severity === 'critical').length;
  const warning = findings.filter((f) => f.severity === 'warning').length;
  const info = findings.filter((f) => f.severity === 'info').length;
  const summary =
    findings.length === 0
      ? `Web sana desde fuera: ${report.host} responde, el certificado está vigente y no faltan cabeceras básicas.`
      : `Chequeo externo de ${report.host}: ${findings.length} hallazgo(s): ${critical} crítico(s), ${warning} advertencia(s), ${info} informativo(s). ` +
        (critical > 0 ? 'Hay problemas que conviene atender pronto.' : 'Nada urgente, pero hay mantenimiento pendiente.');

  return {
    serverId: report.host,
    generatedAt: new Date().toISOString(),
    provider: 'rules',
    rulesOnly: true,
    summary,
    findings,
  };
}
