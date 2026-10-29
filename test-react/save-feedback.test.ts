import test from 'node:test';
import assert from 'node:assert/strict';
import { createSaveFeedback } from '../frontend/route/save-feedback';

test('feedback starts local, blocks duplicate begin/reset/edits while pending and keeps an immutable snapshot', () => {
  const feedback = createSaveFeedback(); assert.equal(feedback.begin(), false);
  feedback.reset('study'); const local = feedback.snapshot(); assert.ok(Object.isFrozen(local));
  assert.equal(feedback.begin(), true); assert.equal(feedback.begin(), false); assert.equal(feedback.reset('work'), false); assert.equal(feedback.dirty('late edit'), false);
  feedback.notice('late validation'); assert.equal(feedback.snapshot().notice, null); assert.equal(local.phase, 'local');
  assert.equal(feedback.finish('saved', 'career'), true); assert.equal(feedback.finish('failed'), false); assert.equal(feedback.begin(), false);
  assert.equal(feedback.snapshot().phase, 'saved'); assert.equal(feedback.snapshot().kind, 'career');
});
test('login, failure and partial outcomes are retryable without a false success receipt', () => {
  for (const phase of ['login', 'failed', 'partial'] as const) {
    const feedback = createSaveFeedback(); feedback.reset('travel'); feedback.begin(); feedback.finish(phase);
    assert.equal(feedback.snapshot().phase, phase); assert.equal(feedback.begin(), true); feedback.finish('saved', 'travel');
    assert.equal(feedback.snapshot().phase, 'saved'); assert.equal(feedback.snapshot().kind, 'travel');
  }
});
test('locale replacement clears free-form localized notices but preserves known save states and goal', () => {
  const feedback = createSaveFeedback(); feedback.reset('work'); feedback.notice('RU validation'); feedback.localize(); assert.equal(feedback.snapshot().notice, null);
  feedback.begin(); feedback.localize(); assert.equal(feedback.snapshot().phase, 'saving');
  feedback.finish('failed'); feedback.localize(); assert.equal(feedback.snapshot().phase, 'failed');
  feedback.begin(); feedback.finish('saved', 'work'); feedback.localize(); assert.equal(feedback.snapshot().phase, 'saved'); assert.equal(feedback.snapshot().goal, 'work');
});
test('committed edits clear success/login state while explicit goal reset clears all presentation state', () => {
  const feedback = createSaveFeedback(); feedback.reset('study'); feedback.begin(); feedback.finish('saved', 'study');
  feedback.dirty('Local edit'); assert.equal(feedback.snapshot().phase, 'local'); assert.equal(feedback.snapshot().notice, 'Local edit');
  feedback.begin(); feedback.finish('login'); feedback.dirty('Updated'); assert.equal(feedback.snapshot().phase, 'local');
  feedback.reset('move'); assert.deepEqual(feedback.snapshot(), { goal: 'move', phase: 'local', kind: 'general', notice: null });
  feedback.dirty('Storage denied', false); feedback.localize(); assert.equal(feedback.snapshot().phase, 'storage'); assert.equal(feedback.begin(), true);
});
test('subscribers receive only changed snapshots and retired subscribers cannot be reattached by a transition', () => {
  const feedback = createSaveFeedback(); let calls = 0; const unsubscribe = feedback.subscribe(() => { calls++; });
  feedback.reset('move'); feedback.reset('move'); assert.equal(calls, 1);
  feedback.notice('Notice'); assert.equal(calls, 2); unsubscribe(); unsubscribe(); feedback.begin(); feedback.finish('partial'); assert.equal(calls, 2);
});
