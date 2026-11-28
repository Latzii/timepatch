/**
 * Endurecimiento SSH (R11: mínimo privilegio).
 *
 * Tres piezas:
 *
 *  1. `shellQuote` / `quoteIfNeeded`: entrecomillado POSIX para cualquier
 *     valor que se interpole en un comando remoto. Los datos que vienen del
 *     servidor (p. ej. nombres de archivo listados por `ls`) nunca se
 *     concatenan sin entrecomillar.
 *  2. `validateSshTarget`: validación de la configuración de conexión
 *     ANTES de conectar. Rechaza root (el usuario SSH nunca es root),
 *     hosts/dominios con caracteres no permitidos, puertos fuera de rango
 *     y rutas con metacaracteres de shell o `..`. La validación es la
 *     primera línea de defensa; el entrecomillado, la segunda.
 *  3. `readPrivateKey` y `buildAuthorizedKeysLine`: la llave privada debe
 *     existir y tener permisos 600 o 400 (como hace `ssh`); la línea de
 *     `authorized_keys` del servidor ata la llave al guard
 *     (`forced command`, ver `scripts/timepatch-ssh-guard.sh`) con
 *     `no-port-forwarding,no-agent-forwarding,no-X11-forwarding,no-pty`.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import type { SshTarget } from './types';

/** Ruta por defecto del guard en el servidor (forced command). */
export const SSH_GUARD_DEFAULT_PATH = '/usr/local/bin/timepatch-ssh-guard';

/** Caracteres que no necesitan entrecomillado en shell POSIX. */
const SAFE_SHELL_CHARS = /^[A-Za-z0-9_@%+=:,./-]+$/;

/**
 * Entrecomilla un valor para shell POSIX: comillas simples, y cada
 * comilla simple interna se escapa como '\''. Funciona con cualquier
 * contenido, incluidos espacios, `$`, backticks y saltos de línea.
 */
export function shellQuote(value: string): string {
  return "'" + value.replace(/'/g, `'\\''`) + "'";
}

/**
 * Devuelve el valor tal cual si solo tiene caracteres seguros; si no,
 * entrecomillado. Para valores normales (rutas, dominios) no cambia nada;
 * para valores raros, evita la inyección.
 */
export function quoteIfNeeded(value: string): string {
  return SAFE_SHELL_CHARS.test(value) ? value : shellQuote(value);
}

export interface TargetValidation {
  ok: boolean;
  /** Por qué se rechazó (vacío si ok). */
  reason: string;
}

const HOSTNAME_RE =
  /^(?=.{1,253}$)(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
const IPV4_RE = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const USERNAME_RE = /^[a-z_][a-z0-9_-]{0,31}$/;
/** Caracteres de control o metacaracteres de shell que nunca van en una ruta del servidor. */
const UNSAFE_PATH_RE = /[\x00-\x1f\x7f;&|<>$`"'\\!#~*?(){}[\]]/;

/** Valida un hostname o IPv4 (sin esquema, sin puerto, sin metacaracteres). */
function isValidHost(value: string): boolean {
  return HOSTNAME_RE.test(value) || IPV4_RE.test(value);
}

/** Valida una ruta absoluta del servidor (sin `..`, sin metacaracteres de shell). */
function serverPathError(value: string, label: string): string | null {
  if (!value.startsWith('/')) return `${label} debe ser una ruta absoluta (empieza por /)`;
  if (value.split('/').includes('..')) return `${label} no puede contener ".."`;
  if (UNSAFE_PATH_RE.test(value)) return `${label} contiene caracteres no permitidos para shell`;
  return null;
}

/**
 * Valida la configuración SSH antes de conectar (R11). Rechaza root:
 * Timepatch se conecta con un usuario dedicado sin privilegios; el
 * usuario root nunca es necesario (los pasos del plan no usan sudo).
 */
export function validateSshTarget(target: SshTarget): TargetValidation {
  if (!target.host || !isValidHost(target.host)) {
    return { ok: false, reason: `host SSH no válido: ${JSON.stringify(target.host)}` };
  }
  if (target.port !== undefined && (!Number.isInteger(target.port) || target.port < 1 || target.port > 65535)) {
    return { ok: false, reason: `puerto SSH no válido: ${target.port}` };
  }
  if (!target.username || !USERNAME_RE.test(target.username)) {
    return { ok: false, reason: `usuario SSH no válido: ${JSON.stringify(target.username)}` };
  }
  if (target.username === 'root') {
    return {
      ok: false,
      reason:
        'usuario SSH "root" rechazado (R11: mínimo privilegio). Crea un usuario dedicado sin privilegios (ver docs/ssh-minimo-privilegio.md) y conéctate con él.',
    };
  }
  const wpErr = serverPathError(target.wpPath, 'wpPath');
  if (wpErr) return { ok: false, reason: wpErr };
  if (!target.domain || !isValidHost(target.domain)) {
    return { ok: false, reason: `dominio no válido: ${JSON.stringify(target.domain)}` };
  }
  const backupErr = serverPathError(target.backupDir, 'backupDir');
  if (backupErr) return { ok: false, reason: backupErr };
  return { ok: true, reason: '' };
}

/** Como `validateSshTarget`, pero lanza Error con el motivo (R11). */
export function validateSshTargetOrThrow(target: SshTarget): void {
  const v = validateSshTarget(target);
  if (!v.ok) throw new Error(`Configuración SSH rechazada (R11): ${v.reason}`);
}

/**
 * Lee una llave privada SSH exigiendo permisos 600 o 400, como hace el
 * cliente `ssh` (una llave legible por otros usuarios es un riesgo).
 */
export function readPrivateKey(privateKeyPath: string): Buffer {
  if (!existsSync(privateKeyPath)) {
    throw new Error(
      `La llave privada SSH no existe: ${privateKeyPath}. Genera una llave dedicada (ssh-keygen -t ed25519) y define TIMEPATCH_SSH_KEY con su ruta.`,
    );
  }
  const mode = statSync(privateKeyPath).mode & 0o777;
  if ((mode & 0o177) !== 0) {
    throw new Error(
      `La llave privada ${privateKeyPath} tiene permisos demasiado abiertos (${mode.toString(8)}). Debe ser 600 o 400: chmod 600 ${privateKeyPath}`,
    );
  }
  return readFileSync(privateKeyPath);
}

const PUBLIC_KEY_RE =
  /^(ssh-(rsa|ed25519|dss)|ecdsa-sha2-nistp(256|384|521)|sk-ssh-ed25519@openssh\.com|sk-ecdsa-sha2-nistp256@openssh\.com) [A-Za-z0-9+/=]+( .*)?$/;

/**
 * Construye la línea de `authorized_keys` del servidor para la llave de
 * Timepatch: forced command al guard + sin reenvíos. La llave solo puede
 * ejecutar lo que el guard permite; aunque se filtre, no sirve para abrir
 * una shell ni para reenviar puertos.
 */
export function buildAuthorizedKeysLine(publicKeyLine: string, guardPath: string = SSH_GUARD_DEFAULT_PATH): string {
  const line = publicKeyLine.trim();
  if (!PUBLIC_KEY_RE.test(line)) {
    throw new Error('La llave pública no tiene formato OpenSSH válido (tipo + base64 + comentario opcional).');
  }
  const guardErr = serverPathError(guardPath, 'ruta del guard');
  if (guardErr) throw new Error(`Ruta del guard no válida: ${guardErr}`);
  return `command="${guardPath}",no-port-forwarding,no-agent-forwarding,no-X11-forwarding,no-pty ${line}`;
}
