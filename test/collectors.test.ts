import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { collectDemo } from '../src/collectors/demo';
import { parseDf, parsePhpVersion, parseSslEndDate, parseUptime, parseWpPluginList, daysUntil } from '../src/collectors/parsers';

describe('colectores en modo demo', () => {
  it('el servidor sano trae datos estructurados con timestamp', () => {
    const r = collectDemo('sano');
    assert.equal(r.source, 'demo');
    assert.ok(!Number.isNaN(Date.parse(r.collectedAt)));
    assert.equal(r.disk.usedPct, 41);
    assert.equal(r.php.version, '8.3.10');
    assert.equal(r.ssl.daysLeft, 58);
    assert.equal(r.backup.ok, true);
    assert.equal(r.plugins.length, 3);
    assert.equal(r.wordpress.coreUpdateAvailable, false);
  });

  it('el servidor con problemas trae los problemas esperados', () => {
    const r = collectDemo('problemas');
    assert.equal(r.disk.usedPct, 92);
    assert.equal(r.disk.freeGb, 3.2);
    assert.equal(r.ssl.daysLeft, 9);
    assert.equal(r.php.eol, true);
    assert.equal(r.backup.ok, false);
    assert.equal(r.backup.ageHours, 72);
    const cf7 = r.plugins.find((p) => p.slug === 'contact-form-7');
    assert.ok(cf7);
    assert.equal(cf7.updateAvailable, true);
    assert.equal(cf7.version, '5.8');
    assert.equal(cf7.latestVersion, '6.0.1');
    assert.equal(r.wordpress.coreUpdateAvailable, true);
  });
});

describe('parsers de salida SSH', () => {
  it('parseDf interpreta df -k', () => {
    const out = 'Filesystem  1K-blocks      Used Available Use% Mounted on\n/dev/sda1    41152832  37224448   1839104  92% /\n';
    const d = parseDf(out);
    assert.equal(d.usedPct, 92);
    assert.equal(d.totalGb, 39.2);
    assert.equal(d.freeGb, 1.8);
  });

  it('parseDf rechaza salida inválida', () => {
    assert.throws(() => parseDf('basura'), /No se pudo interpretar/);
  });

  it('parseUptime interpreta carga y días', () => {
    const u = parseUptime(' 14:31:48 up 30 days,  2:15,  1 user,  load average: 0.42, 0.38, 0.31');
    assert.equal(u.load1, 0.42);
    assert.equal(u.seconds, 30 * 86400 + 2 * 3600 + 15 * 60);
  });

  it('parsePhpVersion extrae la versión', () => {
    assert.equal(parsePhpVersion('PHP 8.1.29 (cli) (built: Jun  6 2024)'), '8.1.29');
  });

  it('parseWpPluginList interpreta el JSON de WP-CLI', () => {
    const plugins = parseWpPluginList(
      JSON.stringify([
        { name: 'contact-form-7', version: '5.8', update: 'available', status: 'active' },
        { name: 'elementor', version: '3.24.0', update: 'none', status: 'active' },
      ]),
    );
    assert.equal(plugins[0].updateAvailable, true);
    assert.equal(plugins[1].updateAvailable, false);
  });

  it('parseSslEndDate y daysUntil calculan días restantes', () => {
    const iso = parseSslEndDate('notAfter=Jan 19 12:00:00 2027 GMT');
    assert.equal(iso.slice(0, 10), '2027-01-19');
    assert.equal(daysUntil('2027-01-19T12:00:00.000Z', new Date('2027-01-10T12:00:00.000Z')), 9);
  });
});
