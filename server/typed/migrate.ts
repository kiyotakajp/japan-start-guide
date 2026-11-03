import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import type { Pool, PoolClient } from 'pg';
import { acquireStartupClient } from './startup-connection.js';
import type { StartupConnectionOptions } from './startup-connection.js';

// This module is emitted to dist/server; migrations remain in the repository's
// db directory in both local and Docker runtime layouts.
const migrationsDirectory = fileURLToPath(new URL('../../db/migrations/', import.meta.url));

export async function runMigrations(pool: Pick<Pool, 'connect'>, options?: StartupConnectionOptions): Promise<void> {
  const client = await acquireStartupClient<PoolClient>(pool, options);
  try {
    await client.query('SELECT pg_advisory_lock($1)', [82736491]);
    await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                filename text PRIMARY KEY,
                applied_at timestamptz NOT NULL DEFAULT now()
            )
        `);
    const migrationFiles = (await readdir(migrationsDirectory))
      .filter(filename => filename.endsWith('.sql'))
      .sort();
    for (const filename of migrationFiles) {
      const existing = await client.query('SELECT 1 FROM schema_migrations WHERE filename = $1', [filename]);
      if (existing.rowCount) continue;
      const sql = await readFile(join(migrationsDirectory, filename), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations(filename) VALUES ($1)', [filename]);
        await client.query('COMMIT');
        console.log(`Applied migration ${filename}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [82736491]).catch(() => {});
    client.release();
  }
}
