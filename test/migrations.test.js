import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { runMigrations } from '../server/migrate.js';

const directory = new URL('../db/migrations/', import.meta.url);
const filenames = (await readdir(directory)).filter(filename => filename.endsWith('.sql')).sort();
const firstFilename = filenames[0];
assert.ok(firstFilename, 'production migration fixtures must exist');
const firstSql = await readFile(new URL(firstFilename, directory), 'utf8');
const lock = 'SELECT pg_advisory_lock($1)', unlock = 'SELECT pg_advisory_unlock($1)';
const lookup = 'SELECT 1 FROM schema_migrations WHERE filename = $1';
const insert = 'INSERT INTO schema_migrations(filename) VALUES ($1)';
const timeout = () => new Error('Connection terminated due to connection timeout');

function fixture({ connectErrors = [], pending = false, failSql, queryError = timeout() } = {}) {
    const queries = [], waits = [], notices = [];
    let attempts = 0, releases = 0;
    const client = {
        async query(sql, values) {
            queries.push({ sql, values });
            if (sql === failSql) throw queryError;
            return { rowCount: sql === lookup && pending && values[0] === firstFilename ? 0 : 1, rows: [] };
        },
        release() { releases++; }
    };
    const pool = { async connect() { const error = connectErrors[attempts++]; if (error) throw error; return client; } };
    const options = { wait: async milliseconds => { waits.push(milliseconds); }, onRetry: notice => { notices.push(notice); } };
    return { pool, options, queries, waits, notices, queryError, attempts: () => attempts, releases: () => releases };
}

test('migration runner retains sorted SQL filenames, advisory lock and release for an up-to-date database', async () => {
    const f = fixture(); await runMigrations(f.pool, f.options);
    assert.deepEqual(f.queries[0], { sql: lock, values: [82736491] });
    assert.match(f.queries[1].sql, /CREATE TABLE IF NOT EXISTS schema_migrations/);
    assert.deepEqual(f.queries.filter(query => query.sql === lookup).map(query => query.values[0]), filenames);
    assert.deepEqual(f.queries.at(-1), { sql: unlock, values: [82736491] });
    assert.equal(f.attempts(), 1); assert.equal(f.releases(), 1);
    assert.ok(!f.queries.some(query => query.sql === 'BEGIN'));
});

test('startup connection retry happens before any migration SQL and SQL is not duplicated', async () => {
    const f = fixture({ connectErrors: [timeout(), timeout()] });
    const wait = f.options.wait;
    f.options.wait = async milliseconds => { assert.deepEqual(f.queries, []); await wait(milliseconds); };
    await runMigrations(f.pool, f.options);
    assert.equal(f.attempts(), 3); assert.deepEqual(f.waits, [1000,2000]);
    assert.equal(f.queries.filter(query => query.sql === lock).length, 1);
    assert.equal(f.queries.filter(query => query.sql === lookup).length, filenames.length);
    assert.equal(f.releases(), 1);
});

test('even a transient-looking SQL failure is not retried as an acquisition', async () => {
    const f = fixture({ failSql: lock });
    await assert.rejects(runMigrations(f.pool, f.options), error => error === f.queryError);
    assert.equal(f.attempts(), 1); assert.deepEqual(f.waits, []); assert.equal(f.releases(), 1);
    assert.deepEqual(f.queries.map(query => query.sql), [lock, unlock]);
});

test('pending migration executes the exact existing SQL once in the original transaction order', async () => {
    const f = fixture({ pending: true }); await runMigrations(f.pool, f.options);
    const start = f.queries.findIndex(query => query.sql === 'BEGIN');
    assert.deepEqual(f.queries.slice(start, start + 4), [
        { sql: 'BEGIN', values: undefined }, { sql: firstSql, values: undefined },
        { sql: insert, values: [firstFilename] }, { sql: 'COMMIT', values: undefined }
    ]);
    assert.equal(f.queries.filter(query => query.sql === firstSql).length, 1);
    assert.equal(f.attempts(), 1); assert.equal(f.releases(), 1);
});

test('migration SQL failure rolls back and never reconnects or replays a write', async () => {
    const f = fixture({ pending: true, failSql: firstSql });
    await assert.rejects(runMigrations(f.pool, f.options), error => error === f.queryError);
    assert.equal(f.queries.filter(query => query.sql === firstSql).length, 1);
    assert.deepEqual(f.queries.slice(-2).map(query => query.sql), ['ROLLBACK', unlock]);
    assert.ok(!f.queries.some(query => query.sql === insert || query.sql === 'COMMIT'));
    assert.equal(f.attempts(), 1); assert.equal(f.releases(), 1); assert.deepEqual(f.waits, []);
});

test('migration record failure rolls back without retrying the transaction', async () => {
    const f = fixture({ pending: true, failSql: insert });
    await assert.rejects(runMigrations(f.pool, f.options), error => error === f.queryError);
    assert.equal(f.queries.filter(query => query.sql === firstSql).length, 1);
    assert.deepEqual(f.queries.slice(-2).map(query => query.sql), ['ROLLBACK', unlock]);
    assert.ok(!f.queries.some(query => query.sql === 'COMMIT'));
    assert.equal(f.attempts(), 1); assert.equal(f.releases(), 1);
});

test('advisory unlock failure still releases the acquired client once', async () => {
    const f = fixture({ failSql: unlock }); await runMigrations(f.pool, f.options);
    assert.equal(f.releases(), 1); assert.equal(f.attempts(), 1); assert.deepEqual(f.waits, []);
});

test('fatal connection errors stop before any SQL or client release', async () => {
    const error = Object.assign(new Error('authentication failed'), { code: '28P01' });
    const f = fixture({ connectErrors: [error] });
    await assert.rejects(runMigrations(f.pool, f.options), actual => actual === error);
    assert.equal(f.attempts(), 1); assert.equal(f.releases(), 0); assert.deepEqual(f.queries, []); assert.deepEqual(f.waits, []);
});

test('exhausted startup connections propagate failure without touching schema or data', async () => {
    const errors = [timeout(),timeout(),timeout(),timeout()], f = fixture({ connectErrors: errors });
    await assert.rejects(runMigrations(f.pool, f.options), error => error === errors[3]);
    assert.equal(f.attempts(), 4); assert.equal(f.releases(), 0); assert.deepEqual(f.queries, []);
    assert.deepEqual(f.waits, [1000,2000,4000]);
});
