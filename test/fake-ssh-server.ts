/**
 * Servidor SSH falso local (fixture) para los tests end-to-end de SSH.
 *
 * Levanta un servidor ssh2 real en 127.0.0.1 en un puerto efímero y
 * responde con salidas enlatadas en los formatos exactos que esperan
 * los parsers de src/collectors/parsers.ts. Acepta autenticación
 * publickey sin verificar (fixture local, nunca en producción).
 *
 * Uso:
 *   const server = new FakeSshServer();
 *   const { port } = await server.start();
 *   // ... server.commands recoge todos los comandos recibidos, en orden
 *   server.failOn = 'wp core update'; // opcional: ese comando devuelve 1
 *   await server.stop();
 */
import { generateKeyPairSync } from 'node:crypto';
import { Server, type Connection } from 'ssh2';

export interface FakeSshResponse {
  stdout: string;
  code: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Fecha estilo `openssl x509 -noout -enddate`: "Dec 7 12:00:00 2026 GMT". */
function sslDate(daysFromNow: number): string {
  const d = new Date(Date.now() + daysFromNow * 86_400_000);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(
    d.getUTCSeconds(),
  )} ${d.getUTCFullYear()} GMT`;
}

export class FakeSshServer {
  /** Todos los comandos recibidos, en orden. */
  readonly commands: string[] = [];
  /**
   * Si no es null, cualquier comando que contenga este texto responde
   * con código de salida 1 (simula un paso que falla en el servidor).
   */
  failOn: string | null = null;

  private server: Server;
  private clients = new Set<Connection>();
  private port: number | null = null;

  constructor() {
    // Llave de host RSA 2048 generada en el momento.
    // NOTA: el contrato pedía PEM pkcs8, pero ssh2 1.17 rechaza
    // "BEGIN PRIVATE KEY" (pkcs8) tanto en el servidor como en el cliente
    // ("Cannot parse privateKey: Unsupported key format"); solo acepta
    // el formato tradicional pkcs1 ("BEGIN RSA PRIVATE KEY").
    const { privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
    });
    this.server = new Server({ hostKeys: [privateKey] }, (client: Connection) => {
      this.clients.add(client);
      client.on('close', () => this.clients.delete(client));
      client.on('authentication', (ctx) => {
        // Fixture local: se acepta cualquier publickey sin verificar.
        if (ctx.method === 'publickey') ctx.accept();
        else ctx.reject();
      });
      client.on('ready', () => {
        client.on('session', (accept) => {
          const session = accept();
          session.on('exec', (acceptExec, _rejectExec, info) => {
            const stream = acceptExec();
            const command = info.command;
            this.commands.push(command);
            const { stdout, code } = this.respond(command);
            if (stdout) stream.write(stdout);
            stream.exit(code);
            stream.end();
          });
        });
      });
    });
  }

  start(): Promise<{ port: number }> {
    return new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(0, '127.0.0.1', () => {
        const addr = this.server.address();
        if (!addr || typeof addr === 'string') {
          reject(new Error('No se pudo obtener el puerto del servidor SSH falso'));
          return;
        }
        this.port = addr.port;
        resolve({ port: addr.port });
      });
    });
  }

  async stop(): Promise<void> {
    for (const c of [...this.clients]) c.end();
    this.clients.clear();
    if (this.port === null) return;
    await new Promise<void>((resolve) => {
      this.server.close(() => resolve());
    });
    this.port = null;
  }

  /** Respuesta enlatada según el comando. Orden importa: lo específico primero. */
  private respond(command: string): FakeSshResponse {
    const ok = (stdout = ''): FakeSshResponse => ({ stdout, code: 0 });
    // Paso configurado para fallar (tiene prioridad sobre todo lo demás).
    if (this.failOn && command.includes(this.failOn)) {
      return { stdout: '', code: 1 };
    }
    // R8 real: verificación del respaldo (ver approval.ts verifyBackupViaSsh).
    // El archivo puede venir entrecomillado con comillas simples.
    if (command.includes('tar -tzf')) return ok('OK\n');
    if (command.includes('ls -t /tmp/timepatch-backup-')) return ok('/tmp/timepatch-backup-2026-11-28.tgz\n');
    // Recolección (collectors/ssh.ts).
    if (command.startsWith('df -k')) {
      // Disco al 92% usado, como el demo 'problemas' (40 GB, 3.2 GB libres).
      const totalKb = 41_943_040;
      const freeKb = 3_355_443;
      const usedKb = totalKb - freeKb;
      return ok(
        'Filesystem     1K-blocks      Used Available Use% Mounted on\n' +
          `/dev/sda1     ${totalKb}  ${usedKb}   ${freeKb}  92% /\n`,
      );
    }
    if (command.startsWith('uptime')) {
      return ok(' 01:51:19 up 14 days,  2:30,  1 user,  load average: 2.90, 2.40, 1.80\n');
    }
    if (command.startsWith('nproc')) return ok('2\n');
    if (command.startsWith('php -v')) {
      return ok('PHP 8.1.29 (cli) (built: Jun  6 2024 18:00:00) (NTS)\nCopyright (c) The PHP Group\nZend Engine v4.1.29\n');
    }
    if (command.includes('openssl s_client')) {
      // 9 días en el futuro + 12 h de margen para que daysUntil() dé 9
      // (sin margen, el floor del cálculo daría 8 por los ms transcurridos).
      return ok(`notAfter=${sslDate(9.5)}\n`);
    }
    if (command.startsWith('ls -t')) {
      // `ls -t <backupDir> ... | xargs ... stat -c %Y ...`: último respaldo
      // hace 72 h (como el demo 'problemas': ageHours 72, ok false).
      return ok(`${Math.floor(Date.now() / 1000) - 72 * 3600}\n`);
    }
    // WP-CLI: el paso de actualización contiene también el `version`/`list`
    // en el mismo comando, así que la actualización va primero.
    if (command.includes('wp core update')) return ok('');
    if (command.includes('wp core version')) return ok('6.7.2\n');
    if (command.includes('wp plugin update')) return ok('');
    if (command.includes('wp plugin list')) {
      return ok(
        JSON.stringify([
          { name: 'contact-form-7', version: '5.8', update: 'available', status: 'active' },
          { name: 'elementor', version: '3.24.0', update: 'none', status: 'active' },
          { name: 'updraftplus', version: '1.24.7', update: 'none', status: 'active' },
        ]) + '\n',
      );
    }
    if (command.includes('wp theme update')) return ok('');
    if (command.includes('wp theme list')) {
      return ok(JSON.stringify([{ name: 'hello-elementor', version: '3.0.1', update: 'available', status: 'active' }]) + '\n');
    }
    if (command.includes('wp db export')) return ok('');
    // Staging (R10): sin rutas de staging y staging.* no responde.
    if (command.startsWith('ls -d')) return ok('');
    if (command.includes('curl') && command.includes('staging.')) return ok('000');
    // Cualquier otro comando: código 0 con salida vacía.
    return ok('');
  }
}
