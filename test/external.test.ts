/**
 * Tests de fase 4: chequeo externo de webs públicas.
 *
 * TODO el HTTP y el TLS están mockeados: estos tests no tocan la red.
 * El smoke contra sitios reales vive en scripts/smoke-external.sh.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as net from 'node:net';
import * as tls from 'node:tls';
import { readFileSync } from 'node:fs';
import * as path from 'node:path';
import {
  buildConnectRequest,
  collectExternal,
  compareVersions,
  hostBypassesProxy,
  normalizeExternalUrl,
  parseAuthorSlug,
  parseGeneratorVersion,
  parseReadmeVersion,
  probeTlsCertificate,
  proxyForHost,
  serverHeaderExposesVersion,
  type TlsCertificateInfo,
} from '../src/collectors/external';
import { diagnoseExternal } from '../src/diagnose/external';
import type { ExternalReport } from '../src/types';

const WP_HOMEPAGE = `<!DOCTYPE html><html><head>
<meta name="generator" content="WordPress 6.8.1" />
<link rel="stylesheet" href="/wp-content/themes/astra/style.css" />
<script src="/wp-includes/js/jquery.js"></script>
</head><body><h1>Tienda</h1></body></html>`;

const WP_HOMEPAGE_NO_VERSION = `<!DOCTYPE html><html><head>
<link rel="stylesheet" href="/wp-content/themes/astra/style.css" />
</head><body><h1>Tienda</h1></body></html>`;

const WP_README = `<!DOCTYPE html><html><head><title>WordPress README</title></head>
<body><h1>WordPress</h1><p>Version 6.7.2</p></body></html>`;

const PLAIN_HOMEPAGE = `<!DOCTYPE html><html><head><title>Mi web</title></head>
<body><h1>Hola</h1></body></html>`;

const ALL_HEADERS = {
  'strict-transport-security': 'max-age=63072000',
  'content-security-policy': "default-src 'self'",
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'SAMEORIGIN',
  'referrer-policy': 'strict-origin-when-cross-origin',
};

type Route = { status: number; body: string | object; headers?: Record<string, string>; url?: string };

/** fetch mockeado: responde según el mapa de rutas; registra las URLs pedidas. */
function makeFetch(routes: Record<string, Route | Error>, calls: string[] = []): typeof fetch {
  return (async (input: string | URL | Request, _init?: RequestInit) => {
    const url = String(input);
    calls.push(url);
    // El prefijo más largo gana: la ruta de la portada no debe comerse /readme.html.
    const entries = Object.entries(routes).sort((a, b) => b[0].length - a[0].length);
    for (const [prefix, route] of entries) {
      if (url.startsWith(prefix)) {
        if (route instanceof Error) throw route;
        const headers = new Headers(route.headers ?? {});
        const body = typeof route.body === 'string' ? route.body : JSON.stringify(route.body);
        return {
          status: route.status,
          url: route.url ?? url,
          headers,
          text: async () => body,
          json: async () => JSON.parse(body),
        } as unknown as Response;
      }
    }
    throw new Error(`URL no mockeada en el test: ${url}`);
  }) as unknown as typeof fetch;
}

function fakeCert(daysFromNow: number): TlsCertificateInfo {
  // +12 h de margen: daysUntil redondea hacia abajo y un certificado a
  // exactamente N días leería N-1 por los milisegundos que pasan.
  return {
    validTo: new Date(Date.now() + (daysFromNow + 0.5) * 86_400_000).toUTCString(),
    issuer: 'Test CA',
  };
}

const WP_VERSION_CHECK = { offers: [{ version: '7.1.5' }] };

function wpRoutes(homepage: string, headers: Record<string, string> = ALL_HEADERS): Record<string, Route> {
  return {
    'https://tienda-ejemplo.mx/': { status: 200, body: homepage, headers },
    'https://tienda-ejemplo.mx/readme.html': { status: 404, body: 'nope' },
    'https://tienda-ejemplo.mx/xmlrpc.php': { status: 404, body: 'nope' },
    'https://tienda-ejemplo.mx/?author=1': { status: 404, body: 'nope' },
    'https://api.wordpress.org/core/version-check/1.7/': { status: 200, body: WP_VERSION_CHECK },
  };
}

/** Reporte externo fabricado para probar las reglas sin colector. */
function externalReport(patch: {
  url?: string;
  status?: number | null;
  ok?: boolean;
  latencyMs?: number;
  error?: string | null;
  sslPresent?: boolean;
  sslDaysLeft?: number | null;
  sslValid?: boolean;
  sslError?: string | null;
  wpDetected?: boolean;
  wpVersion?: string | null;
  latestVersion?: string | null;
  headersMissing?: string[];
  headersPresent?: string[];
  wpVersionExposed?: boolean;
  exposureSources?: string[];
  serverHeader?: string | null;
  serverVersionExposed?: boolean;
  xmlrpcActive?: boolean | null;
  authorEnumeration?: boolean | null;
  authorSlug?: string | null;
}): ExternalReport {
  const url = patch.url ?? 'https://tienda-ejemplo.mx/';
  return {
    url,
    host: new URL(url).hostname,
    collectedAt: new Date().toISOString(),
    source: 'external',
    http: {
      ok: patch.ok ?? true,
      status: patch.status ?? 200,
      latencyMs: patch.latencyMs ?? 120,
      finalUrl: url,
      error: patch.error === undefined ? null : patch.error,
    },
    ssl: {
      present: patch.sslPresent ?? true,
      valid: patch.sslValid ?? true,
      issuer: 'Test CA',
      expiresAt: patch.sslDaysLeft != null ? new Date(Date.now() + patch.sslDaysLeft * 86_400_000).toISOString() : null,
      daysLeft: patch.sslDaysLeft === undefined ? 58 : patch.sslDaysLeft,
      error: patch.sslError === undefined ? null : patch.sslError,
    },
    wordpress: {
      detected: patch.wpDetected ?? true,
      version: patch.wpVersion === undefined ? '7.1.5' : patch.wpVersion,
      latestVersion: patch.latestVersion === undefined ? '7.1.5' : patch.latestVersion,
      signals: ['meta generator'],
      versionExposed: patch.wpVersionExposed ?? false,
      exposureSources: patch.exposureSources ?? [],
    },
    exposure: {
      serverHeader: patch.serverHeader === undefined ? 'nginx' : patch.serverHeader,
      serverVersionExposed: patch.serverVersionExposed ?? false,
      xmlrpcActive: patch.xmlrpcActive === undefined ? false : patch.xmlrpcActive,
      authorEnumeration: patch.authorEnumeration === undefined ? false : patch.authorEnumeration,
      authorSlug: patch.authorSlug === undefined ? null : patch.authorSlug,
    },
    headers: {
      present: patch.headersPresent ?? ['strict-transport-security', 'content-security-policy', 'x-content-type-options', 'x-frame-options', 'referrer-policy'],
      missing: patch.headersMissing ?? [],
    },
  };
}

describe('colector externo (HTTP/TLS mockeados)', () => {
  it('detecta WordPress, SSL y cabeceras en un sitio sano', async () => {
    const r = await collectExternal('https://tienda-ejemplo.mx/', {
      fetchImpl: makeFetch(wpRoutes(WP_HOMEPAGE)),
      tlsProbe: async () => fakeCert(58),
    });
    assert.equal(r.source, 'external');
    assert.equal(r.host, 'tienda-ejemplo.mx');
    assert.equal(r.http.ok, true);
    assert.equal(r.http.status, 200);
    assert.ok(r.http.latencyMs >= 0);
    assert.equal(r.ssl.present, true);
    assert.equal(r.ssl.valid, true);
    assert.equal(r.ssl.daysLeft, 58);
    assert.equal(r.ssl.issuer, 'Test CA');
    assert.equal(r.wordpress.detected, true);
    assert.equal(r.wordpress.version, '6.8.1');
    assert.equal(r.wordpress.latestVersion, '7.1.5');
    assert.ok(r.wordpress.signals.includes('meta generator'));
    assert.ok(r.wordpress.signals.includes('wp-content'));
    assert.equal(r.headers.present.length, 5);
    assert.equal(r.headers.missing.length, 0);
  });

  it('usa readme.html cuando el generator no trae versión', async () => {
    const routes = wpRoutes(WP_HOMEPAGE_NO_VERSION);
    routes['https://tienda-ejemplo.mx/readme.html'] = { status: 200, body: WP_README };
    const r = await collectExternal('tienda-ejemplo.mx', {
      fetchImpl: makeFetch(routes),
      tlsProbe: async () => fakeCert(40),
    });
    // Sin esquema, asume https://
    assert.equal(r.url, 'https://tienda-ejemplo.mx/');
    assert.equal(r.wordpress.detected, true);
    assert.equal(r.wordpress.version, '6.7.2');
    assert.ok(r.wordpress.signals.includes('readme.html'));
  });

  it('sitio caído: registra el error sin lanzar', async () => {
    const r = await collectExternal('https://caido-ejemplo.mx/', {
      fetchImpl: makeFetch({ 'https://caido-ejemplo.mx/': new Error('fetch failed') }),
      tlsProbe: async () => {
        throw new Error('connect ECONNREFUSED');
      },
    });
    assert.equal(r.http.ok, false);
    assert.equal(r.http.status, null);
    assert.match(r.http.error ?? '', /fetch failed/);
    assert.equal(r.ssl.present, false);
    assert.match(r.ssl.error ?? '', /ECONNREFUSED/);
    assert.equal(r.wordpress.detected, false);
    assert.equal(r.wordpress.latestVersion, null);
  });

  it('sitio por HTTP: sin SSL', async () => {
    const r = await collectExternal('http://vieja-ejemplo.mx/', {
      fetchImpl: makeFetch({ 'http://vieja-ejemplo.mx/': { status: 200, body: PLAIN_HOMEPAGE, headers: {} } }),
      tlsProbe: async () => {
        throw new Error('no debería llamarse por HTTP');
      },
    });
    assert.equal(r.http.ok, true);
    assert.equal(r.ssl.present, false);
    assert.match(r.ssl.error ?? '', /HTTP/);
  });

  it('sitio no-WordPress: no detecta WP ni consulta la última versión', async () => {
    const calls: string[] = [];
    const r = await collectExternal('https://mi-web.mx/', {
      fetchImpl: makeFetch({ 'https://mi-web.mx/': { status: 200, body: PLAIN_HOMEPAGE, headers: {} } }, calls),
      tlsProbe: async () => fakeCert(90),
    });
    assert.equal(r.wordpress.detected, false);
    assert.equal(r.wordpress.version, null);
    assert.equal(r.wordpress.latestVersion, null);
    assert.ok(!calls.some((u) => u.includes('api.wordpress.org')), 'no debe consultar la última versión si no hay WP');
  });

  it('rechaza URLs no válidas', async () => {
    await assert.rejects(() => collectExternal('ftp://ejemplo.mx/'), /http\/https/);
    await assert.rejects(() => collectExternal('https://localhost:8080/'), /locales/);
    await assert.rejects(() => collectExternal('https://usuario:clave@ejemplo.mx/'), /credenciales/);
    await assert.rejects(() => collectExternal(''), /Falta la URL/);
    // Sin esquema se asume https:// y pasa la validación de esquema.
    assert.equal(normalizeExternalUrl('ejemplo.mx').protocol, 'https:');
  });

  it('compareVersions ordena versiones', () => {
    assert.equal(compareVersions('6.8', '6.8.1'), -1);
    assert.equal(compareVersions('6.8.1', '6.8.1'), 0);
    assert.equal(compareVersions('7.0', '6.9.9'), 1);
    assert.equal(compareVersions('7.1.5', '7.1.5'), 0);
  });

  it('detecta exposición: versión WP, Server, XML-RPC y autor', async () => {
    const routes = wpRoutes(WP_HOMEPAGE, { ...ALL_HEADERS, server: 'nginx/1.24.0 (Ubuntu)' });
    routes['https://tienda-ejemplo.mx/readme.html'] = { status: 200, body: WP_README };
    routes['https://tienda-ejemplo.mx/xmlrpc.php'] = { status: 405, body: 'XML-RPC server accepts POST requests only.' };
    routes['https://tienda-ejemplo.mx/?author=1'] = { status: 301, body: '', headers: { location: 'https://tienda-ejemplo.mx/author/admin/' } };
    const r = await collectExternal('https://tienda-ejemplo.mx/', {
      fetchImpl: makeFetch(routes),
      tlsProbe: async () => fakeCert(58),
    });
    assert.equal(r.wordpress.versionExposed, true);
    assert.ok(r.wordpress.exposureSources.includes('meta generator'));
    assert.ok(r.wordpress.exposureSources.includes('readme.html'));
    assert.equal(r.exposure.serverHeader, 'nginx/1.24.0 (Ubuntu)');
    assert.equal(r.exposure.serverVersionExposed, true);
    assert.equal(r.exposure.xmlrpcActive, true);
    assert.equal(r.exposure.authorEnumeration, true);
    assert.equal(r.exposure.authorSlug, 'admin');
  });

  it('sitio endurecido: sin exposición que acusar', async () => {
    const routes = wpRoutes(WP_HOMEPAGE_NO_VERSION, { ...ALL_HEADERS, server: 'nginx' });
    const r = await collectExternal('https://tienda-ejemplo.mx/', {
      fetchImpl: makeFetch(routes),
      tlsProbe: async () => fakeCert(58),
    });
    assert.equal(r.wordpress.versionExposed, false);
    assert.equal(r.exposure.serverVersionExposed, false);
    assert.equal(r.exposure.xmlrpcActive, false);
    assert.equal(r.exposure.authorEnumeration, false);
    assert.equal(r.exposure.authorSlug, null);
  });

  it('serverHeaderExposesVersion y parseAuthorSlug', () => {
    assert.equal(serverHeaderExposesVersion('nginx/1.24.0 (Ubuntu)'), true);
    assert.equal(serverHeaderExposesVersion('Apache/2.4.58 (Ubuntu)'), true);
    assert.equal(serverHeaderExposesVersion('nginx'), false);
    assert.equal(serverHeaderExposesVersion('cloudflare'), false);
    assert.equal(serverHeaderExposesVersion(null), false);
    assert.equal(parseAuthorSlug('https://ejemplo.mx/author/admin/'), 'admin');
    assert.equal(parseAuthorSlug('/author/isaac/'), 'isaac');
    assert.equal(parseAuthorSlug('https://ejemplo.mx/'), null);
    assert.equal(parseAuthorSlug(null), null);
  });

  it('parseGeneratorVersion y parseReadmeVersion extraen versiones', () => {
    assert.equal(parseGeneratorVersion(WP_HOMEPAGE), '6.8.1');
    assert.equal(parseGeneratorVersion(PLAIN_HOMEPAGE), null);
    assert.equal(parseReadmeVersion(WP_README), '6.7.2');
    assert.equal(parseReadmeVersion('sin versión aquí'), null);
  });
});

describe('sonda TLS (servidor TLS local, certificado autofirmado de fixtures)', () => {
  // Los tests corren compilados desde dist/test; las fixtures viven en test/fixtures.
  const fixturesDir = path.join(__dirname, '..', '..', 'test', 'fixtures');
  const certPem = readFileSync(path.join(fixturesDir, 'localhost-cert.pem'));
  const keyPem = readFileSync(path.join(fixturesDir, 'localhost-key.pem'));

  /** Servidor TLS local con el certificado de fixtures; devuelve su puerto. */
  async function startTlsServer(): Promise<{ port: number; close: () => Promise<void> }> {
    const server = tls.createServer({ cert: certPem, key: keyPem }, (socket) => socket.end('ok'));
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as net.AddressInfo).port;
    return { port, close: () => new Promise<void>((resolve) => server.close(() => resolve())) };
  }

  /** Proxy CONNECT falso: responde 200 y conecta el túnel al servidor TLS local. */
  async function startFakeProxy(tlsPort: number): Promise<{ port: number; close: () => Promise<void> }> {
    const server = net.createServer((client) => {
      let buf = Buffer.alloc(0);
      client.once('data', (chunk: Buffer) => {
        buf = Buffer.concat([buf, chunk]);
        if (!buf.toString('latin1').includes('\r\n\r\n')) return;
        client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
        const upstream = net.connect(tlsPort, '127.0.0.1');
        client.pipe(upstream);
        upstream.pipe(client);
      });
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as net.AddressInfo).port;
    return { port, close: () => new Promise<void>((resolve) => server.close(() => resolve())) };
  }

  it('lee el certificado por TLS directo', async () => {
    const tlsServer = await startTlsServer();
    try {
      // Sin proxy en el entorno del test: directo.
      const saved = process.env.HTTPS_PROXY;
      delete process.env.HTTPS_PROXY;
      delete process.env.https_proxy;
      try {
        const cert = await probeTlsCertificate('127.0.0.1', 5_000, tlsServer.port);
        assert.match(cert.validTo, /2027/);
        assert.match(cert.issuer, /Timepatch Test/);
      } finally {
        if (saved !== undefined) process.env.HTTPS_PROXY = saved;
      }
    } finally {
      await tlsServer.close();
    }
  });

  it('lee el certificado por túnel CONNECT cuando hay HTTPS_PROXY', async () => {
    const tlsServer = await startTlsServer();
    const proxy = await startFakeProxy(tlsServer.port);
    const savedHttps = process.env.HTTPS_PROXY;
    const savedHttpsLower = process.env.https_proxy;
    process.env.HTTPS_PROXY = `http://127.0.0.1:${proxy.port}`;
    delete process.env.https_proxy;
    try {
      const cert = await probeTlsCertificate('ejemplo.mx', 5_000, tlsServer.port);
      assert.match(cert.validTo, /2027/);
      assert.match(cert.issuer, /Timepatch Test/);
    } finally {
      if (savedHttps !== undefined) process.env.HTTPS_PROXY = savedHttps;
      else delete process.env.HTTPS_PROXY;
      if (savedHttpsLower !== undefined) process.env.https_proxy = savedHttpsLower;
      await proxy.close();
      await tlsServer.close();
    }
  });

  it('proxyForHost respeta NO_PROXY y buildConnectRequest incluye la autenticación', () => {
    const saved = { https: process.env.HTTPS_PROXY, no: process.env.NO_PROXY };
    process.env.HTTPS_PROXY = 'http://usuario:clave@proxy.ejemplo:3128';
    process.env.NO_PROXY = 'interno.local, .empresa.mx';
    try {
      assert.equal(proxyForHost('interno.local'), null);
      assert.equal(proxyForHost('app.empresa.mx'), null);
      const proxy = proxyForHost('publico.mx');
      assert.ok(proxy);
      assert.equal(proxy.hostname, 'proxy.ejemplo');
      const req = buildConnectRequest('publico.mx', 443, proxy);
      assert.match(req, /^CONNECT publico\.mx:443 HTTP\/1\.1\r\n/);
      assert.match(req, /Proxy-Authorization: Basic dXN1YXJpbzpjbGF2ZQ==/);
    } finally {
      if (saved.https !== undefined) process.env.HTTPS_PROXY = saved.https;
      else delete process.env.HTTPS_PROXY;
      if (saved.no !== undefined) process.env.NO_PROXY = saved.no;
      else delete process.env.NO_PROXY;
    }
    assert.equal(hostBypassesProxy('app.empresa.mx', ['empresa.mx']), true);
    assert.equal(hostBypassesProxy('empresa.mx', ['empresa.mx']), true);
    assert.equal(hostBypassesProxy('otra.mx', ['empresa.mx']), false);
  });
});

describe('diagnóstico externo por reglas', () => {
  it('el sitio sano no genera hallazgos', () => {
    const d = diagnoseExternal(externalReport({}));
    assert.equal(d.provider, 'rules');
    assert.equal(d.rulesOnly, true);
    assert.equal(d.findings.length, 0);
    assert.match(d.summary, /sana/i);
  });

  it('sitio caído: hallazgo crítico', () => {
    const d = diagnoseExternal(externalReport({ ok: false, status: null, error: 'fetch failed', sslPresent: false, sslDaysLeft: null }));
    const f = d.findings.find((x) => x.title.includes('sin respuesta'));
    assert.ok(f);
    assert.equal(f.severity, 'critical');
    assert.equal(f.category, 'http');
    assert.ok(f.evidence.length > 0);
  });

  it('error 5xx crítico y 4xx advertencia', () => {
    const d500 = diagnoseExternal(externalReport({ status: 500 }));
    assert.ok(d500.findings.some((f) => f.severity === 'critical' && f.category === 'http'));
    const d404 = diagnoseExternal(externalReport({ status: 404 }));
    const w = d404.findings.find((f) => f.category === 'http');
    assert.ok(w);
    assert.equal(w.severity, 'warning');
  });

  it('lentitud: >3 s advertencia, >10 s crítico', () => {
    const dSlow = diagnoseExternal(externalReport({ latencyMs: 4_500 }));
    const w = dSlow.findings.find((f) => f.title.includes('lento'));
    assert.ok(w);
    assert.equal(w.severity, 'warning');
    const dVerySlow = diagnoseExternal(externalReport({ latencyMs: 12_000 }));
    const c = dVerySlow.findings.find((f) => f.title.includes('lento'));
    assert.ok(c);
    assert.equal(c.severity, 'critical');
  });

  it('SSL: <7 días crítico, <30 advertencia, vencido crítico', () => {
    const d7 = diagnoseExternal(externalReport({ sslDaysLeft: 5 }));
    assert.ok(d7.findings.some((f) => f.severity === 'critical' && f.category === 'ssl'));
    const d30 = diagnoseExternal(externalReport({ sslDaysLeft: 20 }));
    const w = d30.findings.find((f) => f.category === 'ssl');
    assert.ok(w);
    assert.equal(w.severity, 'warning');
    const dExpired = diagnoseExternal(externalReport({ sslDaysLeft: -3, sslValid: false }));
    assert.ok(dExpired.findings.some((f) => f.severity === 'critical' && f.title.includes('vencido')));
  });

  it('sin HTTPS: advertencia; certificado ilegible: crítico', () => {
    const dHttp = diagnoseExternal(externalReport({ url: 'http://vieja-ejemplo.mx/', sslPresent: false, sslDaysLeft: null, sslError: 'El sitio usa HTTP, sin certificado SSL.' }));
    assert.ok(dHttp.findings.some((f) => f.severity === 'warning' && f.title.includes('sin HTTPS')));
    const dUnreadable = diagnoseExternal(externalReport({ sslPresent: false, sslDaysLeft: null, sslError: 'connect ECONNREFUSED' }));
    assert.ok(dUnreadable.findings.some((f) => f.severity === 'critical' && f.title.includes('no legible')));
  });

  it('WordPress desactualizado: crítico; al día: sin hallazgo WP', () => {
    const dOld = diagnoseExternal(externalReport({ wpVersion: '6.8.1', latestVersion: '7.1.5' }));
    const f = dOld.findings.find((x) => x.title.includes('WordPress desactualizado'));
    assert.ok(f);
    assert.equal(f.severity, 'critical');
    assert.match(f.evidence, /6\.8\.1 -> 7\.1\.5/);
    const dOk = diagnoseExternal(externalReport({ wpVersion: '7.1.5', latestVersion: '7.1.5' }));
    assert.ok(!dOk.findings.some((x) => x.category === 'wordpress'));
    // Sin última versión conocida, no se acusa desactualización.
    const dUnknown = diagnoseExternal(externalReport({ wpVersion: '6.8.1', latestVersion: null }));
    assert.ok(!dUnknown.findings.some((x) => x.category === 'wordpress'));
  });

  it('cabeceras ausentes: una advertencia que las lista', () => {
    const d = diagnoseExternal(externalReport({ headersMissing: ['content-security-policy', 'x-frame-options'], headersPresent: ['strict-transport-security', 'x-content-type-options', 'referrer-policy'] }));
    const f = d.findings.find((x) => x.category === 'headers');
    assert.ok(f);
    assert.equal(f.severity, 'warning');
    assert.match(f.evidence, /content-security-policy, x-frame-options/);
  });

  it('exposición pública: 4 hallazgos nuevos con evidencia', () => {
    const d = diagnoseExternal(externalReport({
      wpVersionExposed: true,
      exposureSources: ['meta generator', 'readme.html'],
      serverHeader: 'nginx/1.24.0 (Ubuntu)',
      serverVersionExposed: true,
      xmlrpcActive: true,
      authorEnumeration: true,
      authorSlug: 'admin',
    }));
    const wp = d.findings.find((f) => f.title.includes('Versión de WordPress expuesta'));
    assert.ok(wp);
    assert.equal(wp.severity, 'info');
    assert.match(wp.evidence, /meta generator, readme\.html/);
    const srv = d.findings.find((f) => f.title.includes('Versión del servidor expuesta'));
    assert.ok(srv);
    assert.equal(srv.severity, 'info');
    assert.match(srv.evidence, /nginx\/1\.24\.0/);
    const xml = d.findings.find((f) => f.title.includes('XML-RPC activo'));
    assert.ok(xml);
    assert.equal(xml.severity, 'warning');
    const auth = d.findings.find((f) => f.title.includes('Enumeración de autor'));
    assert.ok(auth);
    assert.equal(auth.severity, 'warning');
    assert.match(auth.evidence, /\/author\/admin\//);
  });

  it('sin exposición (o sin probar) no se acusa nada nuevo', () => {
    const d = diagnoseExternal(externalReport({ xmlrpcActive: null, authorEnumeration: null }));
    assert.ok(!d.findings.some((f) => /expuesta|XML-RPC|Enumeración/.test(f.title)));
    assert.equal(d.findings.length, 0);
  });

  it('cada hallazgo cita evidencia concreta', () => {
    const d = diagnoseExternal(externalReport({ status: 500, latencyMs: 5_000, sslDaysLeft: 5, wpVersion: '6.8.1', latestVersion: '7.1.5', headersMissing: ['content-security-policy'] }));
    assert.ok(d.findings.length >= 4);
    for (const f of d.findings) assert.ok(f.evidence.length > 0, `hallazgo sin evidencia: ${f.title}`);
    const critical = d.findings.filter((f) => f.severity === 'critical');
    assert.ok(critical.length >= 2);
  });
});
