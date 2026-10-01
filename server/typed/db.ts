import pg from 'pg';
import type { Pool, PoolClient } from 'pg';
import type { AppConfig } from './config.js';

export function createPool(config: Pick<AppConfig, 'databaseUrl' | 'databaseSsl'>): Pool {
  const pool = new pg.Pool({
    connectionString: config.databaseUrl,
    ssl: config.databaseSsl ? { rejectUnauthorized: true } : false,
    max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000,
    statement_timeout: 8_000, query_timeout: 10_000,
    application_name: 'japan-start-guide',
  });
  pool.on('error', error => { console.error('Unexpected PostgreSQL pool error', error); });
  return pool;
}

export async function withTransaction<T>(pool: Pick<Pool, 'connect'>, callback: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
