import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { loadSnapshot } from '../frontend/guide/practical-api';
import { sampleSalary } from '../frontend/guide/practical-calculations';
import { findSavedItem } from '../frontend/lib/account-api';

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });
const auth = () => json({ user: { id: 'fixture-user' }, csrfToken: 'fixture-csrf' });
const item = () => ({ itemType: 'study', itemKey: 'tool:salary', metadata: { version: 1, values: sampleSalary } });

test('saved salary snapshots can be restored from a later page without writing anything', async () => {
  const calls: string[] = [];
  globalThis.fetch = async (input, init) => {
    calls.push(String(input)); assert.notEqual(init?.method, 'POST');
    if (String(input) === '/api/auth/me') return auth();
    return String(input).includes('cursor=') ? json({ savedItems: [item()], nextCursor: null }) : json({ savedItems: [], nextCursor: 'next-page' });
  };
  const result = await loadSnapshot('salary');
  assert.equal(result.status, 'loaded'); assert.deepEqual(result.values, sampleSalary);
  assert.deepEqual(calls, ['/api/auth/me', '/api/saved-items', '/api/saved-items?cursor=next-page']);
});

test('broken and repeated pagination fail explicitly rather than falsely reporting an empty account', async () => {
  for (const nextCursor of ['repeated', '../external', 123]) {
    let requests = 0;
    globalThis.fetch = async input => { if (String(input) === '/api/auth/me') return auth(); requests++; return json({ savedItems: [], nextCursor }); };
    assert.equal((await loadSnapshot('salary')).status, 'failed');
    assert.ok(requests <= 2);
  }
});

test('expired sessions on later pages return login and never reuse partial results', async () => {
  globalThis.fetch = async input => String(input) === '/api/auth/me' ? auth() : String(input).includes('cursor=') ? json({}, 401) : json({ savedItems: [], nextCursor: 'next' });
  assert.equal((await loadSnapshot('salary')).status, 'login');
});

test('shared saved-item reads reject malformed responses and stop after bounded pagination', async () => {
  for (const payload of [null, {}, { savedItems: {} }]) {
    globalThis.fetch = async input => String(input) === '/api/auth/me' ? auth() : json(payload);
    assert.equal((await findSavedItem('study', 'tool:salary')).status, 'failed');
  }
  let pages = 0;
  globalThis.fetch = async input => String(input) === '/api/auth/me' ? auth() : json({ savedItems: [], nextCursor: `page-${++pages}` });
  assert.equal((await findSavedItem('study', 'tool:salary')).status, 'failed'); assert.ok(pages <= 21);
});

test('aborting a read prevents a late saved result from being returned', async () => {
  const controller = new AbortController();
  globalThis.fetch = async input => {
    if (String(input) === '/api/auth/me') return auth();
    controller.abort(); return json({ savedItems: [item()] });
  };
  assert.equal((await findSavedItem('study', 'tool:salary', controller.signal)).status, 'failed');
});
