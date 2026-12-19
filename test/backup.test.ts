import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  createBackup, latestValidBackupAgeHours, listBackups, pruneBackups, realRunner, verifyBackup,
  type CommandRunner,
} from '../src/agent/backup';

function fixtureWp(): { root: string; wpPath: string; backupDir: string } {
  const root = mkdtempSync(join(tmpdir(), 'timepatch-backup-'));
  const wpPath = join(root, 'wordpress');
  mkdirSync(join(wpPath, 'wp-content'), { recursive: true });
  writeFileSync(join(wpPath, 'wp-config.php'), "<?php // config de prueba\n");
  writeFileSync(join(wpPath, 'index.php'), "<?php // front\n");
  return { root, wpPath, backupDir: join(root, 'backups') };
}

/** wp falso que exporta una BD plausible; tar corre de verdad. */
const fakeWp = (sql: string): CommandRunner => async (cmd, args) => {
  if (cmd === 'wp') {
    writeFileSync(args[2], sql);
    return { code: 0, stdout: '', stderr: '' };
  }
  return realRunner(cmd, args);
};

const GOOD_SQL = '-- dump\nCREATE TABLE wp_posts (id bigint);\nINSERT INTO wp_posts VALUES (1);\n';

test('respaldo: crea, verifica manifiesto y cuenta como reciente', async () => {
  const { wpPath, backupDir } = fixtureWp();
  const now = new Date('2026-12-19T12:00:00Z');
  const info = await createBackup({ wpPath, backupDir, now, run: fakeWp(GOOD_SQL) });
  assert.equal(info.valid, true);
  assert.equal(info.name, 'backup-20261219-120000');
  assert.ok(info.manifest && info.manifest.files.length === 2);
  assert.ok(info.manifest.totalBytes > 0);
  const age = latestValidBackupAgeHours(backupDir, new Date('2026-12-19T18:00:00Z'));
  assert.equal(age, 6);
});

test('respaldo: un archivo suelto en la carpeta NO cuenta como respaldo', () => {
  const { backupDir } = fixtureWp();
  mkdirSync(backupDir, { recursive: true });
  writeFileSync(join(backupDir, 'wp-ayer.tar.gz'), 'no soy un respaldo verificado');
  assert.equal(latestValidBackupAgeHours(backupDir), null);
  assert.equal(listBackups(backupDir).length, 0);
});

test('respaldo: corrupto tras crearse deja de contar (hash no coincide)', async () => {
  const { wpPath, backupDir } = fixtureWp();
  const info = await createBackup({ wpPath, backupDir, now: new Date('2026-12-19T12:00:00Z'), run: fakeWp(GOOD_SQL) });
  appendFileSync(join(info.dir, 'db.sql'), 'basura');
  const check = verifyBackup(info.dir);
  assert.equal(check.valid, false);
  assert.equal(latestValidBackupAgeHours(backupDir), null);
});

test('respaldo: BD vacía o sin tablas aborta sin dejar respaldo válido', async () => {
  const { wpPath, backupDir } = fixtureWp();
  await assert.rejects(
    createBackup({ wpPath, backupDir, now: new Date('2026-12-19T12:00:00Z'), run: fakeWp('-- solo comentarios\n') }),
    /no contiene tablas/,
  );
  assert.equal(latestValidBackupAgeHours(backupDir), null);
  // Ni staging ni carpeta final a medias.
  assert.deepEqual(existsSync(backupDir) ? readdirSync(backupDir) : [], []);
});

test('respaldo: si wp db export falla, no queda nada a medias', async () => {
  const { wpPath, backupDir } = fixtureWp();
  const failing: CommandRunner = async (cmd, args) =>
    cmd === 'wp' ? { code: 1, stdout: '', stderr: 'Error: no conecta' } : realRunner(cmd, args);
  await assert.rejects(
    createBackup({ wpPath, backupDir, now: new Date('2026-12-19T12:00:00Z'), run: failing }),
    /wp db export falló/,
  );
  assert.deepEqual(existsSync(backupDir) ? readdirSync(backupDir) : [], []);
});

test('respaldo: retención conserva los últimos N y nunca borra el más reciente', async () => {
  const { wpPath, backupDir } = fixtureWp();
  for (let d = 10; d <= 13; d++) {
    await createBackup({
      wpPath, backupDir, keep: 99,
      now: new Date(`2026-12-${d}T12:00:00Z`), run: fakeWp(GOOD_SQL),
    });
  }
  assert.equal(listBackups(backupDir).length, 4);
  const removed = pruneBackups(backupDir, 2);
  assert.equal(removed.length, 2);
  const left = listBackups(backupDir);
  assert.equal(left.length, 2);
  assert.equal(left[0].name, 'backup-20261213-120000');
  // keep=0 no puede dejar al servidor sin ningún respaldo.
  pruneBackups(backupDir, 0);
  assert.equal(listBackups(backupDir).length, 1);
});
