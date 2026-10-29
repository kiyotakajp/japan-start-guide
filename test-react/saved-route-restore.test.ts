import test from 'node:test';
import assert from 'node:assert/strict';
import { createSavedRouteRestore } from '../frontend/route/saved-route-restore';

function fixture() {
  let id = 0; const timers = new Map<number, () => void>(), cleared: number[] = [];
  const restore = createSavedRouteRestore({ set: (callback, delay) => { assert.equal(delay, 8000); timers.set(++id, callback); return id; }, clear: handle => { cleared.push(handle); timers.delete(handle); } });
  return { restore, timers, cleared, fire: () => { const callback = [...timers.values()][0]; assert.ok(callback); callback(); } };
}
test('cancelled load cannot accept a late resolve/reject/finally or finish a newer session', () => {
  const f = fixture(), first = f.restore.begin(() => assert.fail('cancelled timer'));
  assert.equal(f.restore.accepts(first), true); assert.equal(f.restore.cancel(), true); assert.equal(f.restore.accepts(first), false);
  const second = f.restore.begin(() => {});
  assert.equal(f.restore.finish(first), false); assert.equal(f.restore.pending(), true); assert.equal(f.restore.accepts(second), true);
  assert.equal(f.restore.finish(second), true); assert.equal(f.restore.finish(second), false); assert.equal(f.timers.size, 0);
});
test('timeout invalidates a generation even if the UI only displays a warning', () => {
  const f = fixture(); let warnings = 0; const token = f.restore.begin(() => warnings++);
  f.fire(); assert.equal(warnings, 1); assert.equal(f.restore.accepts(token), false); assert.equal(f.restore.pending(), false); assert.equal(f.restore.finish(token), false);
  assert.equal(f.timers.size, 0);
});
test('a timed-out callback may open another load without the old cleanup cancelling it', () => {
  const f = fixture(); let next = 0;
  const first = f.restore.begin(() => { next = f.restore.begin(() => {}); });
  f.fire(); assert.equal(f.restore.accepts(first), false); assert.equal(f.restore.accepts(next), true); assert.equal(f.timers.size, 1);
  f.restore.cancel(); assert.equal(f.timers.size, 0);
});
test('synchronously firing clocks cannot leave a stale timer or pending session', () => {
  const cleared: number[] = []; let warned = 0;
  const restore = createSavedRouteRestore({ set: callback => { callback(); return 42; }, clear: handle => cleared.push(handle) });
  const token = restore.begin(() => warned++);
  assert.equal(warned, 1); assert.equal(restore.pending(), false); assert.equal(restore.accepts(token), false); assert.deepEqual(cleared, [42]);
});
