/**
 * Colectores en modo demo: datos simulados realistas.
 *
 * Dos servidores:
 *  - "sano": todo en verde, para probar el camino feliz.
 *  - "problemas": disco al 92%, plugin desactualizado, SSL por vencer,
 *    PHP cerca de fin de vida y respaldo viejo. Es el caso que el
 *    diagnóstico debe detectar.
 *
 * Los datos se generan relativos a "ahora" para que los umbrales
 * (días de SSL, edad del respaldo) siempre sean correctos.
 */
import type { ServerReport } from '../types';

function isoMinus(hours: number): string {
  return new Date(Date.now() - hours * 3600_000).toISOString();
}

function isoPlus(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

export const DEMO_SERVERS = ['sano', 'problemas'] as const;
export type DemoServerId = (typeof DEMO_SERVERS)[number];

export function collectDemo(serverId: DemoServerId): ServerReport {
  const now = new Date().toISOString();
  if (serverId === 'sano') {
    return {
      serverId: 'sano',
      host: 'demo-sano.timepatch.local',
      collectedAt: now,
      source: 'demo',
      disk: { mount: '/', usedPct: 41, totalGb: 80, freeGb: 47.2 },
      load: { load1: 0.42, load5: 0.38, load15: 0.31, cpus: 2 },
      uptime: { seconds: 2_592_000, human: '30 días' },
      wordpress: {
        coreVersion: '6.8.1',
        latestCoreVersion: '6.8.1',
        coreUpdateAvailable: false,
        siteUrl: 'https://tienda-ejemplo.mx',
        wpPath: '/var/www/tienda-ejemplo.mx',
      },
      plugins: [
        { name: 'WooCommerce', slug: 'woocommerce', version: '9.1.2', latestVersion: '9.1.2', updateAvailable: false, active: true },
        { name: 'Yoast SEO', slug: 'wordpress-seo', version: '24.5', latestVersion: '24.5', updateAvailable: false, active: true },
        { name: 'Wordfence Security', slug: 'wordfence', version: '8.0.3', latestVersion: '8.0.3', updateAvailable: false, active: true },
      ],
      themes: [
        { name: 'Astra', slug: 'astra', version: '4.8.2', latestVersion: '4.8.2', updateAvailable: false, active: true },
      ],
      php: { version: '8.3.10', eol: false },
      ssl: { domain: 'tienda-ejemplo.mx', expiresAt: isoPlus(58), daysLeft: 58, valid: true },
      backup: { lastBackupAt: isoMinus(6), ageHours: 6, ok: true },
      staging: { detected: true, detail: 'staging.tienda-ejemplo.mx responde HTTP 200; ruta /var/www/tienda-ejemplo.mx-staging presente.' },
    };
  }

  // Servidor con problemas
  return {
    serverId: 'problemas',
    host: 'demo-problemas.timepatch.local',
    collectedAt: now,
    source: 'demo',
    disk: { mount: '/', usedPct: 92, totalGb: 40, freeGb: 3.2 },
    load: { load1: 2.9, load5: 2.4, load15: 1.8, cpus: 2 },
    uptime: { seconds: 1_209_600, human: '14 días' },
    wordpress: {
      coreVersion: '6.7.2',
      latestCoreVersion: '6.8.1',
      coreUpdateAvailable: true,
      siteUrl: 'https://negocio-ejemplo.mx',
      wpPath: '/var/www/negocio-ejemplo.mx',
    },
    plugins: [
      { name: 'Contact Form 7', slug: 'contact-form-7', version: '5.8', latestVersion: '6.0.1', updateAvailable: true, active: true },
      { name: 'Elementor', slug: 'elementor', version: '3.24.0', latestVersion: '3.24.0', updateAvailable: false, active: true },
      { name: 'UpdraftPlus', slug: 'updraftplus', version: '1.24.7', latestVersion: '1.24.7', updateAvailable: false, active: true },
    ],
    themes: [
      { name: 'Hello Elementor', slug: 'hello-elementor', version: '3.0.1', latestVersion: '3.1.0', updateAvailable: true, active: true },
    ],
    php: { version: '8.1.29', eol: true },
    ssl: { domain: 'negocio-ejemplo.mx', expiresAt: isoPlus(9), daysLeft: 9, valid: true },
    backup: { lastBackupAt: isoMinus(72), ageHours: 72, ok: false },
    staging: { detected: false, detail: 'Sin staging: no existe ruta *-staging ni responde staging.negocio-ejemplo.mx.' },
  };
}
