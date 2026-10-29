import test from 'node:test';
import assert from 'node:assert/strict';
import { createRouteAccountSave } from '../frontend/route/route-account-save';
import type { RouteAccount } from '../frontend/route/route-account-save';
import type { PreparedRouteSave } from '../frontend/route/route-save-payload';

const payload = (): PreparedRouteSave => ({ item: { itemType: 'route', itemKey: 'personal:move', title: 'Move', metadata: { goal: 'move', answers: { goal: 'move' } } }, tasks: [{ category: 'personal-route', itemKey: 'personal-route:move:foundation:1', title: 'Choose a basis', completed: false, dueDate: null }] });
const deferred = <T,>() => { let resolve!: (value: T) => void; const promise = new Promise<T>(done => { resolve = done; }); return { resolve, promise }; };
test('account save captures before auth resolves, rejects concurrent saves and sends route before tasks', async () => {
  const operation = createRouteAccountSave(), auth = deferred<boolean>(), route = deferred<boolean>(), events: string[] = [], request = payload();
  const account: RouteAccount = { ready: auth.promise, saveItem: item => { events.push(item.itemKey); return route.promise; }, saveChecklistItems: async tasks => { events.push(tasks[0]!.itemKey); return true; } };
  let captures = 0;
  const first = operation.save(account, () => { captures++; return request; });
  assert.equal(captures, 1); assert.equal(operation.busy, true); assert.deepEqual(events, []);
  assert.deepEqual(await operation.save(account, () => { throw new Error('must not prepare twice'); }), { status: 'busy' });
  auth.resolve(true); await Promise.resolve(); assert.deepEqual(events, ['personal:move']);
  route.resolve(true); const result = await first;
  assert.equal(result.status, 'saved'); assert.equal(operation.busy, false); assert.equal(captures, 1);
  assert.deepEqual(events, ['personal:move', 'personal-route:move:foundation:1']);
});
test('guest, rejected auth and rejected preparation never write and always unlock', async () => {
  for (const ready of [false, 'throw', 'absent', 'prepare'] as const) {
    const operation = createRouteAccountSave(); let writes = 0;
    const account: RouteAccount = { ready: Promise.resolve(false), saveItem: async () => { writes++; return true; }, saveChecklistItems: async () => { writes++; return true; } };
    if (ready === 'throw') account.ready = { then: () => { throw new Error('session unavailable'); } };
    const result = await operation.save(ready === 'absent' ? undefined : account, () => { if (ready === 'prepare') throw new Error('invalid draft'); return payload(); });
    assert.equal(result.status, ready === 'throw' || ready === 'prepare' ? 'failed' : 'login'); assert.equal(writes, 0); assert.equal(operation.busy, false);
  }
});
test('route false/reject short-circuits checklist and does not claim partial success', async () => {
  for (const throws of [false, true]) {
    const operation = createRouteAccountSave(); let tasks = 0;
    const result = await operation.save({ ready: Promise.resolve(true), saveItem: async () => { if (throws) throw new Error('offline'); return false; }, saveChecklistItems: async () => { tasks++; return true; } }, payload);
    assert.equal(result.status, 'failed'); assert.equal(tasks, 0); assert.equal(operation.busy, false);
  }
});
test('checklist false/reject reports partial success and retry keeps the existing stable keys', async () => {
  for (const throws of [false, true]) {
    const operation = createRouteAccountSave(), keys: string[] = []; let fail = true;
    const account: RouteAccount = { ready: Promise.resolve(true), saveItem: async item => { keys.push(item.itemKey); return true; }, saveChecklistItems: async tasks => { keys.push(tasks[0]!.itemKey); if (fail && throws) throw new Error('offline'); return !fail; } };
    assert.equal((await operation.save(account, payload)).status, 'partial'); assert.equal(operation.busy, false);
    fail = false; assert.equal((await operation.save(account, payload)).status, 'saved');
    assert.deepEqual(keys.slice(0, 2), keys.slice(2));
  }
});
