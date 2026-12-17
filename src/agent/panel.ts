/**
 * Panel mínimo: un HTML autocontenido con el estado y los incidentes.
 * Sin framework, sin CDN, sin emojis: se genera desde el store y se puede
 * servir con `timepatch agent panel` o guardar como archivo y mandarlo.
 */
import { createServer } from 'node:http';
import type { AgentState } from './incidents';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function renderPanel(state: AgentState, host: string): string {
  const open = state.incidents.filter((i) => i.status === 'open');
  const resolved = state.incidents.filter((i) => i.status === 'resolved').slice(-10).reverse();
  const last = state.snapshots[state.snapshots.length - 1];
  const sevColor = { critical: '#DC2626', warning: '#D97706', info: '#2563EB' } as const;
  const row = (i: (typeof open)[number]) => `
    <tr>
      <td><span style="color:${sevColor[i.severity]};font-weight:600">${i.severity.toUpperCase()}</span></td>
      <td><strong>${esc(i.title)}</strong><br><span style="color:#555">${esc(i.rootCause)}</span><br><code>${esc(i.evidence)}</code></td>
      <td>${esc(i.firstSeenAt.slice(0, 16).replace('T', ' '))}<br>x${i.occurrences}</td>
    </tr>`;
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Timepatch — ${esc(host)}</title>
<style>body{font-family:system-ui,sans-serif;margin:2rem auto;max-width:900px;padding:0 1rem;color:#111}
table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #e5e5e5;padding:.6rem;text-align:left;vertical-align:top}
.ok{background:#ECFDF5;border:1px solid #22C55E;padding:1rem;border-radius:8px}
.bad{background:#FEF2F2;border:1px solid #DC2626;padding:1rem;border-radius:8px}</style></head>
<body>
<h1>Timepatch — ${esc(host)}</h1>
<p>Última revisión: ${last ? esc(last.at.slice(0, 16).replace('T', ' ')) : 'sin datos'} ·
Disco: ${last ? `${last.disk.usedPct}%` : '—'} ·
RAM libre: ${last ? `${last.memory.availableMb} MB` : '—'} ·
Servicios: ${last ? last.services.map((s) => `${esc(s.name)} ${s.active ? 'activo' : 'CAÍDO'}`).join(', ') : '—'}</p>
<div class="${open.length ? 'bad' : 'ok'}"><strong>${open.length ? `${open.length} incidente(s) abierto(s)` : 'Sin incidentes abiertos. Tu servidor está cuidado.'}</strong></div>
${open.length ? `<h2>Incidentes abiertos</h2><table><tr><th>Nivel</th><th>Qué pasa y por qué</th><th>Desde</th></tr>${open.map(row).join('')}</table>` : ''}
${resolved.length ? `<h2>Resueltos recientes</h2><table><tr><th>Nivel</th><th>Qué pasó</th><th>Desde</th></tr>${resolved.map(row).join('')}</table>` : ''}
<p style="color:#666">Timepatch propone cada arreglo antes de aplicarlo, con respaldo y rollback. Nada se toca sin tu aprobación.</p>
</body></html>`;
}

/** Sirve el panel en localhost (detrás de SSH tunnel o proxy con auth). */
export function servePanel(state: AgentState, host: string, port = 8787): ReturnType<typeof createServer> {
  const server = createServer((_req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(renderPanel(state, host));
  });
  server.listen(port, '127.0.0.1');
  return server;
}
