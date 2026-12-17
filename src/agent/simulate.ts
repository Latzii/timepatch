/**
 * Simulaciones de incidentes reales: el agente se prueba contra desastres
 * de mentiras antes de cuidar un servidor de verdad. Cada escenario corre
 * varios ciclos y devuelve los incidentes que el residente detectó.
 */
import { emptyState, hashContent } from './incidents';
import type { AgentState, Snapshot } from './incidents';
import { tick } from './daemon';

export const healthySnapshot = (at: string): Snapshot => ({
  at,
  disk: { mount: '/', usedPct: 42, freeGb: 26 },
  memory: { totalMb: 952, availableMb: 608 },
  load: { load1: 0.3, cpus: 1 },
  services: [
    { name: 'nginx', active: true },
    { name: 'mariadb', active: true },
    { name: 'php8.3-fpm', active: true },
  ],
  sshFailures: [],
  wpFileHashes: { 'wp-config.php': hashContent('config-original'), 'index.php': hashContent('index-original') },
  plugins: [{ slug: 'akismet', version: '5.7.2', latestVersion: '5.7.2', vulnerable: false }],
  certDaysLeft: 89,
  backupAgeHours: 5,
  http5xx: { count: 0, topPath: null },
});

export interface Scenario { name: string; snapshots: Snapshot[] }

const day = (base: string, plusDays: number) => new Date(Date.parse(base) + plusDays * 86400000).toISOString();
const T0 = '2026-12-17T00:00:00.000Z';

export const scenarios: Scenario[] = [
  { name: 'disco-llenandose',
    snapshots: [71, 78, 85, 92].map((pct, i) => ({ ...healthySnapshot(day(T0, i * 2)), disk: { mount: '/', usedPct: pct, freeGb: 45 * (1 - pct / 100) } })) },
  { name: 'servicio-caido',
    snapshots: [healthySnapshot(T0),
      { ...healthySnapshot(day(T0, 0.01)), services: healthySnapshot(T0).services.map((s) => s.name === 'mariadb' ? { ...s, active: false } : s) }] },
  { name: 'plugin-vulnerable',
    snapshots: [{ ...healthySnapshot(T0), plugins: [{ slug: 'contact-form-7', version: '5.9.0', latestVersion: '6.1.0', vulnerable: true }] }] },
  { name: 'fuerza-bruta-ssh',
    snapshots: [{ ...healthySnapshot(T0), sshFailures: [{ ip: '203.0.113.66', count: 412 }] }] },
  { name: 'certificado-por-vencer',
    snapshots: [{ ...healthySnapshot(T0), certDaysLeft: 2 }] },
  { name: 'archivo-wp-modificado',
    snapshots: [healthySnapshot(T0),
      { ...healthySnapshot(day(T0, 1)), wpFileHashes: { 'wp-config.php': hashContent('config-con-inyeccion'), 'index.php': hashContent('index-original') } }] },
  { name: 'sano',
    snapshots: [healthySnapshot(T0), healthySnapshot(day(T0, 1))] },
];

export async function runScenario(scenario: Scenario): Promise<AgentState> {
  const state = emptyState();
  for (const snap of scenario.snapshots) {
    await tick(state, snap, async () => {});
  }
  return state;
}
