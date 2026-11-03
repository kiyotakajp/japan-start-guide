import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { acquireStartupClient } from '../dist/server/startup-connection.js';

const timeout = () => new Error('Connection terminated due to connection timeout', {
    cause: new Error('Connection terminated unexpectedly')
});
const coded = code => Object.assign(new Error('Sensitive connection details must not be logged'), { code });
function fixture(errors = []) {
    const client = {}, waits = [], notices = [];
    let attempts = 0;
    return {
        client, waits, notices,
        source: { connect: async () => { const error = errors[attempts++]; if (error) throw error; return client; } },
        options: { wait: async milliseconds => { waits.push(milliseconds); }, onRetry: notice => { notices.push(notice); } },
        attempts: () => attempts
    };
}

test('startup connection returns the first client without waiting or logging', async () => {
    const f = fixture();
    assert.equal(await acquireStartupClient(f.source, f.options), f.client);
    assert.equal(f.attempts(), 1);
    assert.deepEqual(f.waits, []); assert.deepEqual(f.notices, []);
});

test('startup retries recognized network and PostgreSQL connection-state errors', async () => {
    for (const code of ['ETIMEDOUT','ECONNRESET','ECONNREFUSED','EPIPE','EAI_AGAIN','08000','08001','08003','08006','57P01','57P02','57P03']) {
        const f = fixture([coded(code)]);
        assert.equal(await acquireStartupClient(f.source, f.options), f.client, code);
        assert.equal(f.attempts(), 2); assert.deepEqual(f.waits, [1000]);
    }
});

test('startup recognizes exact pg-pool code-less acquisition messages', async () => {
    for (const message of ['Connection terminated due to connection timeout','Connection terminated unexpectedly','timeout exceeded when trying to connect']) {
        const f = fixture([new Error(message)]);
        assert.equal(await acquireStartupClient(f.source, f.options), f.client);
        assert.equal(f.attempts(), 2);
    }
});

test('the exact Render timeout with a nested disconnect cause is retried', async () => {
    const f = fixture([timeout()]);
    assert.equal(await acquireStartupClient(f.source, f.options), f.client);
    assert.deepEqual(f.notices, [{ attempt: 1, nextAttempt: 2, delayMs: 1000 }]);
});

test('startup stops after four failed acquisitions and bounded 1/2/4-second backoff', async () => {
    const errors = [timeout(), timeout(), timeout(), timeout(), timeout()], f = fixture(errors);
    await assert.rejects(acquireStartupClient(f.source, f.options), error => error === errors[3]);
    assert.equal(f.attempts(), 4); assert.deepEqual(f.waits, [1000,2000,4000]);
    assert.equal(f.notices.length, 3);
});

test('startup can succeed on the final permitted attempt', async () => {
    const f = fixture([timeout(), timeout(), timeout()]);
    assert.equal(await acquireStartupClient(f.source, f.options), f.client);
    assert.equal(f.attempts(), 4); assert.deepEqual(f.waits, [1000,2000,4000]);
});

test('a fatal second attempt is propagated unchanged without more retries', async () => {
    const fatal = coded('28P01'), f = fixture([timeout(), fatal]);
    await assert.rejects(acquireStartupClient(f.source, f.options), error => error === fatal);
    assert.equal(f.attempts(), 2); assert.deepEqual(f.waits, [1000]);
});

test('authentication, TLS, missing database and SQL errors fail immediately', async () => {
    for (const code of ['28P01','28000','3D000','23505','40001','53300','ENOTFOUND','CERT_HAS_EXPIRED','DEPTH_ZERO_SELF_SIGNED_CERT','ERR_TLS_CERT_ALTNAME_INVALID']) {
        const error = coded(code), f = fixture([error]);
        await assert.rejects(acquireStartupClient(f.source, f.options), actual => actual === error);
        assert.equal(f.attempts(), 1); assert.deepEqual(f.waits, []);
    }
});

test('fatal or unknown causes override a transient outer error', async () => {
    for (const cause of [coded('28P01'), coded('CERT_HAS_EXPIRED'), new Error('TLS negotiation failed'), 'unknown', null]) {
        const error = new Error('Connection terminated due to connection timeout', { cause }), f = fixture([error]);
        await assert.rejects(acquireStartupClient(f.source, f.options), actual => actual === error);
        assert.equal(f.attempts(), 1);
    }
});

test('unknown, malformed, cyclic and overlong cause chains fail closed', async () => {
    const cycle = timeout(); cycle.cause = cycle;
    let deep = timeout(); for (let i = 0; i < 9; i++) deep = new Error('Connection terminated unexpectedly', { cause: deep });
    for (const error of [new Error('arbitrary timeout'), { code: 'UNKNOWN', message: 'Connection terminated unexpectedly' }, {}, cycle, deep, 'timeout']) {
        const f = fixture([error]);
        await assert.rejects(acquireStartupClient(f.source, f.options), actual => actual === error);
        assert.equal(f.attempts(), 1);
    }
});

test('a failed backoff is not treated as another connection failure', async () => {
    const failure = new Error('cancelled wait'), f = fixture([timeout()]);
    await assert.rejects(acquireStartupClient(f.source, { ...f.options, wait: async () => { throw failure; } }), error => error === failure);
    assert.equal(f.attempts(), 1);
});

test('a failed retry observer cannot trigger an extra acquisition', async () => {
    const failure = new Error('observer failed'), f = fixture([timeout()]);
    await assert.rejects(acquireStartupClient(f.source, { ...f.options, onRetry: () => { throw failure; } }), error => error === failure);
    assert.equal(f.attempts(), 1); assert.deepEqual(f.waits, []);
});

test('default startup warning exposes only attempt and delay, never error details', async () => {
    const lines = [], logger = mock.method(console, 'warn', (...args) => lines.push(args));
    try {
        const f = fixture([coded('ECONNRESET')]);
        await acquireStartupClient(f.source, { wait: f.options.wait });
        assert.deepEqual(lines, [['Startup database connection unavailable; retry 2/4 in 1000ms.']]);
        assert.doesNotMatch(JSON.stringify(lines), /Sensitive|postgres|password|ECONNRESET/);
    } finally { logger.mock.restore(); }
});

test('synchronous connection throws are subject to the same bounded policy', async () => {
    let attempts = 0;
    const f = fixture();
    const source = { connect() { attempts++; if (attempts === 1) throw timeout(); return Promise.resolve(f.client); } };
    assert.equal(await acquireStartupClient(source, f.options), f.client);
    assert.equal(attempts, 2); assert.deepEqual(f.waits, [1000]);
});
