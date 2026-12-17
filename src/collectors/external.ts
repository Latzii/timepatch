/**
 * Colector externo (fase 4): vigila CUALQUIER web pública por HTTP,
 * sin SSH ni VPS.
 *
 * Qué mide, todo con peticiones públicas:
 *   - Disponibilidad HTTP: status, latencia hasta los encabezados, URL final.
 *   - Certificado SSL: emisor y fecha de expiración, leídos por TLS.
 *   - WordPress: meta generator, wp-content/wp-includes, readme.html y
 *     la última versión pública en api.wordpress.org.
 *   - Cabeceras de seguridad básicas presentes/ausentes.
 *   - Exposición pública: versión de WP visible (generator/readme/assets),
 *     versión del servidor en la cabecera Server, XML-RPC activo y
 *     enumeración de autor (/?author=1).
 *
 * Qué NO mide (límites honestos): disco, carga, PHP, plugins/temas
 * instalados, respaldos, uptime histórico. Para eso sigue haciendo falta
 * el colector SSH (src/collectors/ssh.ts).
 *
 * Solo lectura y solo peticiones públicas: el colector no envía
 * credenciales ni modifica nada en el sitio. La URL se valida antes de
 * pedirla (solo http/https, sin credenciales embebidas, sin localhost).
 * `fetchImpl` y `tlsProbe` son inyectables para que los tests no
 * dependan de la red.
 */
import * as net from 'node:net';
import * as tls from 'node:tls';
import type { ExternalReport } from '../types';
import { daysUntil } from './parsers';

/** Cabeceras de seguridad básicas que se revisan en la respuesta. */
export const SECURITY_HEADERS = [
  'strict-transport-security',
  'content-security-policy',
  'x-content-type-options',
  'x-frame-options',
  'referrer-policy',
] as const;

export const DEFAULT_TIMEOUT_MS = 10_000;
const README_TIMEOUT_MS = 5_000;
const PROBE_TIMEOUT_MS = 5_000;
const LATEST_WP_TIMEOUT_MS = 5_000;
const WP_VERSION_CHECK_URL = 'https://api.wordpress.org/core/version-check/1.7/';
const USER_AGENT = 'Timepatch/0.1 (+https://timepatch.dev)';

/** Lo que devuelve la sonda TLS: fecha de expiración y emisor. */
export interface TlsCertificateInfo {
  /** Ej: "Feb 26 12:00:00 2027 GMT" (formato de X509Certificate.valid_to). */
  validTo: string;
  issuer: string;
}

export type TlsProbe = (host: string, timeoutMs: number) => Promise<TlsCertificateInfo>;

export interface ExternalCollectorOptions {
  fetchImpl?: typeof fetch;
  tlsProbe?: TlsProbe;
  timeoutMs?: number;
}

/** Compara dos versiones "x.y.z": -1 si a < b, 0 si iguales, 1 si a > b. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((n) => Number(n) || 0);
  const pb = b.split('.').map((n) => Number(n) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const x = pa[i] ?? 0;
    const y = pb[i] ?? 0;
    if (x < y) return -1;
    if (x > y) return 1;
  }
  return 0;
}

/** Normaliza y valida la URL pedida. Lanza Error si no es apta. */
export function normalizeExternalUrl(input: string): URL {
  const trimmed = input.trim();
  if (!trimmed) throw new Error('Falta la URL: timepatch check <url>');
  const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new Error(`URL no válida: ${input}`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`Solo se vigilan URLs http/https, no ${url.protocol}`);
  }
  if (url.username || url.password) {
    throw new Error('La URL no puede llevar credenciales embebidas.');
  }
  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) {
    throw new Error('No se vigilan hosts locales, solo webs públicas.');
  }
  return url;
}

function fetchWithTimeout(fetchImpl: typeof fetch, url: string, timeoutMs: number, init?: RequestInit): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  return fetchImpl(url, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

/**
 * Proxy HTTP(S) configurado por entorno (HTTPS_PROXY/https_proxy).
 * Muchas redes (incluida esta VM) solo dejan salir por un proxy: el
 * fetch de Node lo respeta, pero una conexión TLS directa no. La sonda
 * TLS usa entonces un túnel HTTP CONNECT a través del proxy.
 */
export function proxyForHost(host: string): URL | null {
  const raw = process.env.HTTPS_PROXY ?? process.env.https_proxy;
  if (!raw) return null;
  const noProxy = (process.env.NO_PROXY ?? process.env.no_proxy ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (hostBypassesProxy(host, noProxy)) return null;
  try {
    const proxy = new URL(raw);
    if (proxy.protocol !== 'http:' && proxy.protocol !== 'https:') return null;
    return proxy;
  } catch {
    return null;
  }
}

/** ¿El host está en NO_PROXY? (coincidencia exacta o por sufijo .dominio). */
export function hostBypassesProxy(host: string, noProxyList: string[]): boolean {
  const h = host.toLowerCase();
  return noProxyList.some((entry) => {
    const e = entry.startsWith('.') ? entry.slice(1) : entry;
    return h === e || h.endsWith(`.${e}`);
  });
}

/** Petición HTTP CONNECT para abrir el túnel hacia host:port. */
export function buildConnectRequest(host: string, port: number, proxy: URL): string {
  const lines = [`CONNECT ${host}:${port} HTTP/1.1`, `Host: ${host}:${port}`];
  if (proxy.username || proxy.password) {
    const creds = Buffer.from(`${decodeURIComponent(proxy.username)}:${decodeURIComponent(proxy.password)}`).toString('base64');
    lines.push(`Proxy-Authorization: Basic ${creds}`);
  }
  lines.push('', '');
  return lines.join('\r\n');
}

/** Abre un túnel TCP hacia host:port a través del proxy HTTP. */
function connectViaProxy(proxy: URL, host: string, port: number, timeoutMs: number): Promise<net.Socket> {
  return new Promise((resolve, reject) => {
    const socket = net.connect(Number(proxy.port || 80), proxy.hostname);
    const timer = setTimeout(() => {
      socket.destroy(new Error(`tiempo agotado conectando al proxy ${proxy.hostname}`));
    }, timeoutMs);
    let buffer = '';
    let settled = false;
    const done = (err?: Error, sock?: net.Socket) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (err) {
        socket.destroy();
        reject(err);
      } else {
        resolve(sock as net.Socket);
      }
    };
    socket.on('connect', () => {
      socket.write(buildConnectRequest(host, port, proxy));
    });
    socket.on('data', (chunk: Buffer) => {
      buffer += chunk.toString('latin1');
      const end = buffer.indexOf('\r\n\r\n');
      if (end === -1) return;
      const statusLine = buffer.slice(0, buffer.indexOf('\r\n'));
      if (/^HTTP\/\d+(?:\.\d+)? 200\b/.test(statusLine)) {
        socket.removeAllListeners('data');
        done(undefined, socket);
      } else {
        done(new Error(`el proxy rechazó el túnel CONNECT: ${statusLine}`));
      }
    });
    socket.on('error', (err) => done(err));
    socket.on('timeout', () => done(new Error('tiempo agotado esperando al proxy')));
  });
}

/** Lee el certificado del par de un socket TLS ya conectado. */
function readCertFromTlsSocket(socket: tls.TLSSocket, timeoutMs: number): Promise<TlsCertificateInfo> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.destroy(new Error('tiempo agotado leyendo el certificado TLS'));
    }, timeoutMs);
    socket.once('secureConnect', () => {
      clearTimeout(timer);
      try {
        const cert = socket.getPeerCertificate();
        socket.destroy();
        if (!cert || !cert.valid_to) {
          reject(new Error('el servidor no entregó certificado'));
          return;
        }
        const issuer = cert.issuer as { O?: string | string[]; CN?: string | string[] } | undefined;
        const org = Array.isArray(issuer?.O) ? issuer.O[0] : issuer?.O;
        const cn = Array.isArray(issuer?.CN) ? issuer.CN[0] : issuer?.CN;
        resolve({ validTo: cert.valid_to, issuer: org ?? cn ?? 'desconocido' });
      } catch (err) {
        socket.destroy();
        reject(err instanceof Error ? err : new Error(String(err)));
      }
    });
    socket.once('error', (err) => {
      clearTimeout(timer);
      socket.destroy();
      reject(err);
    });
  });
}

/**
 * Sonda TLS real: conecta al puerto 443 y lee el certificado del par.
 * `rejectUnauthorized: false` a propósito: queremos leer la fecha de
 * expiración incluso de un certificado vencido o autofirmado, y decidir
 * nosotros si es válido (no que el handshake nos lo impida).
 * Si hay un proxy HTTPS_PROXY configurado (y el host no está en
 * NO_PROXY), el TLS va por un túnel HTTP CONNECT a través del proxy.
 * `port` solo existe para los tests (servidor TLS local); en producción
 * siempre es 443.
 */
export async function probeTlsCertificate(host: string, timeoutMs: number, port = 443): Promise<TlsCertificateInfo> {
  const proxy = proxyForHost(host);
  if (proxy) {
    const tunnel = await connectViaProxy(proxy, host, port, timeoutMs);
    const secure = tls.connect({ socket: tunnel, servername: host, rejectUnauthorized: false });
    return readCertFromTlsSocket(secure, timeoutMs);
  }
  const socket = tls.connect({ host, port, servername: host, rejectUnauthorized: false });
  return readCertFromTlsSocket(socket, timeoutMs);
}

/** Versión del meta generator: <meta name="generator" content="WordPress 6.8"> */
export function parseGeneratorVersion(html: string): string | null {
  const m = html.match(/<meta[^>]*name=["']generator["'][^>]*content=["']WordPress\s+([\d.]+)/i)
    ?? html.match(/<meta[^>]*content=["']WordPress\s+([\d.]+)[^"']*["'][^>]*name=["']generator["']/i);
  return m ? m[1] : null;
}

/** ¿La cabecera Server trae número de versión? "nginx/1.24.0 (Ubuntu)", "Apache/2.4.58". */
export function serverHeaderExposesVersion(header: string | null): boolean {
  if (!header) return false;
  return /[A-Za-z][\w.-]*\/\d+\.\d+/.test(header);
}

/** Slug revelado por una redirección /author/<slug>/ (enumeración de autor). */
export function parseAuthorSlug(location: string | null): string | null {
  if (!location) return null;
  const m = location.match(/\/author\/([^/?#]+)/i);
  return m ? decodeURIComponent(m[1]) : null;
}

/** Versión del readme.html de WordPress: "Version 6.8" cerca del inicio. */
export function parseReadmeVersion(html: string): string | null {
  const m = html.match(/Version\s+(\d+\.\d+(?:\.\d+)?)/i);
  return m ? m[1] : null;
}

function parseLatestWpVersion(json: unknown): string | null {
  if (typeof json !== 'object' || json === null) return null;
  const offers = (json as { offers?: { version?: string }[] }).offers;
  if (!Array.isArray(offers) || offers.length === 0) return null;
  const v = offers[0].version;
  return typeof v === 'string' && /^\d+\.\d+/.test(v) ? v : null;
}

/**
 * Recolecta el estado de una web pública. Nunca lanza por un sitio caído
 * o con errores: esos casos quedan registrados en el propio reporte
 * (http.ok = false, ssl.error, etc.) para que el diagnóstico los vea.
 * Solo lanza si la URL en sí no es válida.
 */
export async function collectExternal(input: string, opts: ExternalCollectorOptions = {}): Promise<ExternalReport> {
  const url = normalizeExternalUrl(input);
  const fetchImpl = opts.fetchImpl ?? fetch;
  const tlsProbe = opts.tlsProbe ?? probeTlsCertificate;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const collectedAt = new Date().toISOString();
  const isHttps = url.protocol === 'https:';

  // 1. Disponibilidad HTTP (la petición que todo lo demás necesita).
  let httpStatus: number | null = null;
  let latencyMs = 0;
  let finalUrl: string | null = null;
  let httpError: string | null = null;
  let homepageHtml = '';
  let headerNames: string[] = [];
  let serverHeader: string | null = null;
  const start = Date.now();
  try {
    const res = await fetchWithTimeout(fetchImpl, url.toString(), timeoutMs, {
      headers: { 'User-Agent': USER_AGENT },
      redirect: 'follow',
    });
    latencyMs = Date.now() - start;
    httpStatus = res.status;
    finalUrl = res.url || url.toString();
    headerNames = [...res.headers.keys()].map((h) => h.toLowerCase());
    serverHeader = res.headers.get('server');
    if (res.status >= 200 && res.status < 400) {
      homepageHtml = await res.text();
    }
  } catch (err) {
    // Sin respuesta: la latencia es el tiempo que tardó en fallar.
    latencyMs = Date.now() - start;
    httpError = err instanceof Error ? err.message : String(err);
  }

  const headersPresent = SECURITY_HEADERS.filter((h) => headerNames.includes(h));
  const headersMissing = SECURITY_HEADERS.filter((h) => !headerNames.includes(h));

  // 2. Certificado SSL (solo HTTPS; si no hubo respuesta HTTP, se intenta
  // igual: el TLS puede responder aunque el HTTP falle).
  let sslPresent = false;
  let sslValid = false;
  let sslIssuer: string | null = null;
  let sslExpiresAt: string | null = null;
  let sslDaysLeft: number | null = null;
  let sslError: string | null = null;
  if (isHttps) {
    try {
      const cert = await tlsProbe(url.hostname, timeoutMs);
      const expires = new Date(cert.validTo);
      if (Number.isNaN(expires.getTime())) throw new Error(`fecha de expiración no legible: ${cert.validTo}`);
      sslPresent = true;
      sslExpiresAt = expires.toISOString();
      sslDaysLeft = daysUntil(sslExpiresAt);
      sslValid = sslDaysLeft >= 0;
      sslIssuer = cert.issuer;
    } catch (err) {
      sslError = err instanceof Error ? err.message : String(err);
    }
  } else {
    sslError = 'El sitio usa HTTP, sin certificado SSL.';
  }

  // 3. Detección de WordPress (solo si la página principal respondió).
  const signals: string[] = [];
  const exposureSources: string[] = [];
  let wpVersion: string | null = null;
  let latestVersion: string | null = null;
  if (homepageHtml) {
    const generatorVersion = parseGeneratorVersion(homepageHtml);
    if (generatorVersion) {
      signals.push('meta generator');
      exposureSources.push('meta generator');
      wpVersion = generatorVersion;
    }
    if (/wp-content\//i.test(homepageHtml)) signals.push('wp-content');
    if (/wp-includes\//i.test(homepageHtml)) signals.push('wp-includes');
    if (/\/wp-json\//i.test(homepageHtml)) signals.push('wp-json');
    // Assets del core con ?ver=x.y: la versión viaja en cada CSS/JS.
    if (/wp-(?:content|includes)\/[^"']*[?&]ver=\d+\.\d+/i.test(homepageHtml)) {
      exposureSources.push('assets ?ver=');
    }
    if (signals.length > 0) {
      // readme.html se revisa siempre que hay WP: además de ser la
      // segunda fuente de versión, su sola accesibilidad la expone.
      try {
        const readmeUrl = new URL('/readme.html', url.origin).toString();
        const readmeRes = await fetchWithTimeout(fetchImpl, readmeUrl, README_TIMEOUT_MS, {
          headers: { 'User-Agent': USER_AGENT },
          redirect: 'follow',
        });
        if (readmeRes.status === 200) {
          const readmeHtml = await readmeRes.text();
          const readmeVersion = parseReadmeVersion(readmeHtml);
          // El readme accesible ya es exposición, traiga o no la
          // línea "Version x.y" (las versiones nuevas de WP no la traen).
          if (readmeVersion || /WordPress/i.test(readmeHtml)) {
            if (!signals.includes('readme.html')) signals.push('readme.html');
            exposureSources.push('readme.html');
            if (!wpVersion && readmeVersion) wpVersion = readmeVersion;
          }
        }
      } catch {
        // readme.html no disponible: no es un error, solo una señal menos.
      }
    }
  }
  const wpDetected = signals.length > 0;
  const wpVersionExposed = wpDetected && wpVersion !== null && exposureSources.length > 0;

  // 3b. XML-RPC y enumeración de autor (solo si hay WordPress; GET
  // públicos de solo lectura, sin seguir redirecciones que oculten
  // la evidencia).
  let xmlrpcActive: boolean | null = null;
  let authorEnumeration: boolean | null = null;
  let authorSlug: string | null = null;
  if (wpDetected) {
    try {
      const xmlrpcRes = await fetchWithTimeout(fetchImpl, new URL('/xmlrpc.php', url.origin).toString(), PROBE_TIMEOUT_MS, {
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'manual',
      });
      const body = xmlrpcRes.status === 200 ? await xmlrpcRes.text() : '';
      xmlrpcActive =
        xmlrpcRes.status === 405 ||
        /XML-RPC server accepts POST requests only/i.test(body);
    } catch {
      xmlrpcActive = null; // no se pudo probar: no se acusa ni se absuelve
    }
    try {
      const authorRes = await fetchWithTimeout(fetchImpl, new URL('/?author=1', url.origin).toString(), PROBE_TIMEOUT_MS, {
        headers: { 'User-Agent': USER_AGENT },
        redirect: 'manual',
      });
      authorSlug = parseAuthorSlug(authorRes.headers.get('location'));
      if (authorSlug) {
        authorEnumeration = true;
      } else if (authorRes.status === 200) {
        // Sin redirección pero con archivo de autor servido en 200.
        const body = await authorRes.text();
        authorEnumeration = /\/author\/[^/"']+/i.test(body) || /class=["'][^"']*\bauthor\b/i.test(body);
      } else {
        authorEnumeration = false;
      }
    } catch {
      authorEnumeration = null;
    }
  }

  // 4. Última versión pública de WordPress (solo si se detectó WP).
  if (wpDetected) {
    try {
      const latestRes = await fetchWithTimeout(fetchImpl, WP_VERSION_CHECK_URL, LATEST_WP_TIMEOUT_MS, {
        headers: { 'User-Agent': USER_AGENT },
      });
      if (latestRes.status === 200) {
        latestVersion = parseLatestWpVersion(await latestRes.json());
      }
    } catch {
      latestVersion = null; // sin la última versión, no se acusa desactualización
    }
  }

  return {
    url: url.toString(),
    host: url.hostname,
    collectedAt,
    source: 'external',
    http: { ok: httpStatus !== null, status: httpStatus, latencyMs, finalUrl, error: httpError },
    ssl: { present: sslPresent, valid: sslValid, issuer: sslIssuer, expiresAt: sslExpiresAt, daysLeft: sslDaysLeft, error: sslError },
    wordpress: { detected: wpDetected, version: wpVersion, latestVersion, signals, versionExposed: wpVersionExposed, exposureSources },
    exposure: {
      serverHeader,
      serverVersionExposed: serverHeaderExposesVersion(serverHeader),
      xmlrpcActive,
      authorEnumeration,
      authorSlug,
    },
    headers: { present: [...headersPresent], missing: [...headersMissing] },
  };
}
