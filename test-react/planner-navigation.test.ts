import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlannerNavigation } from '../frontend/route/planner-navigation';

const layouts = [{ school: 0, dates: 1, plan: 2 }, { school: 0, dates: 1, study: 2, work: 2, housing: 3, plan: 4 }, { school: 0, dates: 1, study: 2, work: 3, housing: 4, plan: 5 }];
test('navigation retains valid steps across locale mounts and safely initializes selection/layout changes', () => {
  const state = createPlannerNavigation(); assert.equal(state.current(), null); assert.equal(state.page('school'), null);
  let token = state.configure(6, layouts[2], true); assert.equal(state.current(), 1); assert.equal(state.page('work'), 3);
  state.move(5, token); token = state.configure(6, layouts[2], true); assert.equal(state.current(), 5);
  state.configure(3, layouts[0], true); assert.equal(state.current(), 1); assert.equal(state.active(token), false);
  state.configure(6, layouts[2], false); assert.equal(state.current(), 0);
});
test('invalid target values and prototype page names are ignored without changing the selected step', () => {
  const state = createPlannerNavigation(), token = state.configure(6, layouts[2], true);
  for (const value of [-1, 6, 100, 1.5, NaN, Infinity, '2', null, undefined, {}, []]) { assert.equal(state.canMove(value, token), false); assert.equal(state.move(value, token), false); assert.equal(state.current(), 1); }
  for (const name of ['constructor', '__proto__', 'toString', 'unknown']) assert.equal(state.page(name), null);
});
test('retired mounts and reset invalidate old navigation callbacks', () => {
  const state = createPlannerNavigation(), old = state.configure(6, layouts[2], true), current = state.configure(6, layouts[2], true);
  assert.equal(state.move(5, old), false); assert.equal(state.move(2, current), true); state.reset();
  assert.equal(state.move(1, current), false); assert.equal(state.current(), null); assert.equal(state.page('plan'), null);
});
test('malformed configuration fails atomically and caller mutations cannot change the active page mapping', () => {
  const state = createPlannerNavigation(), pages = { school: 0, dates: 1, plan: 2 }, token = state.configure(3, pages, true); pages.plan = 1;
  assert.equal(state.page('plan'), 2);
  for (const [count, value] of [[1, layouts[0]], [9, layouts[0]], [3, { school: 1, dates: 1, plan: 2 }], [3, { school: 0, dates: 1, plan: 4 }], [3, { school: 0, dates: 1, plan: 2, unknown: 0 }]]) assert.throws(() => state.configure(count as number, value, true));
  assert.equal(state.active(token), true); assert.equal(state.current(), 1);
});
test('valid transition/remount parity covers all three existing layouts and 736 transition sequences', () => {
  let sequences = 0;
  for (const pages of layouts) for (const selected of [true, false]) {
    const count = pages.plan + 1;
    for (let a = 0; a < count; a++) for (let b = 0; b < count; b++) for (let c = 0; c < count; c++) {
      const state = createPlannerNavigation(); let token = state.configure(count, pages, selected), expected = selected ? 1 : 0;
      assert.equal(state.current(), expected);
      for (const value of [a, b, c]) { expected = Math.max(0, Math.min(pages.plan, value)); assert.equal(state.move(value, token), true); assert.equal(state.current(), expected); token = state.configure(count, pages, true); assert.equal(state.current(), expected); }
      sequences++;
    }
  }
  assert.equal(sequences, 736);
});
