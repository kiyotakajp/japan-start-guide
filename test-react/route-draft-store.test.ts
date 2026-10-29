import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { captureDraft, createRouteStore, draftKey, restoreForm, resultKey } from '../frontend/route/draft-store';

test('route store preserves malformed JSON and nested records; failures never masquerade as confirmed saves', () => {
  const values = new Map([[draftKey, '{broken'], [resultKey, JSON.stringify({ budget: null, studyPlan: { custom: { text: 'keep' } } })]]);
  let writes = 0, warnings = 0, fail = '';
  const store = createRouteStore(() => ({
    getItem: key => { if (fail === 'read') throw Error('denied'); return values.get(key) ?? null; },
    setItem: (key, value) => { if (fail === 'write') throw Error('quota'); writes++; values.set(key, value); },
    removeItem: key => { if (fail === 'remove') throw Error('denied'); values.delete(key); },
  }), () => warnings++);
  assert.equal(store.read(draftKey), null); assert.equal(values.get(draftKey), '{broken'); assert.equal(writes, 0);
  assert.deepEqual(store.read(resultKey), { budget: null, studyPlan: { custom: { text: 'keep' } } });
  fail = 'read'; assert.equal(store.read(resultKey), null);
  fail = 'write'; assert.equal(store.write(resultKey, { changed: true }), false);
  fail = 'remove'; assert.equal(store.remove(resultKey), false); assert.ok(values.has(resultKey)); assert.equal(warnings, 3);
  fail = ''; assert.equal(store.write(draftKey, { __question: 'budget', budget: '0', budgetUnknown: 'false' }), true);
  assert.equal(store.remove(draftKey), true); assert.equal(values.has(draftKey), false); assert.ok(values.has(resultKey));
});
test('denied storage access and unserializable values are reported without modifying an existing record', () => {
  let warnings = 0;
  const denied = createRouteStore(() => { throw Error('getter denied'); }, () => warnings++);
  assert.equal(denied.read(draftKey), null); assert.equal(denied.write(draftKey, {}), false); assert.equal(denied.remove(resultKey), false); assert.equal(warnings, 3);
  const values = new Map([[draftKey, 'unchanged']]), store = createRouteStore(() => ({ getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => { values.delete(key); } }), () => warnings++);
  const cycle: Record<string, unknown> = {}; cycle.self = cycle;
  assert.equal(store.write(draftKey, cycle), false); assert.equal(store.write(draftKey, undefined), false); assert.equal(values.get(draftKey), 'unchanged');
});
test('draft capture and form restore keep native fields, flags, filters and zero without restoring objects or files', t => {
  const dom = new JSDOM('<form><input name="goal" type="radio" value="study"><input name="goal" type="radio" value="work"><input name="budget" type="number"><input name="budgetUnknown" type="hidden"><input name="languageSchoolCity" type="hidden"><input name="targetDate" type="month"><textarea name="note"></textarea><input name="upload" type="file"><input name="__proto__"><input name="constructor"></form>');
  const w = dom.window; t.after(() => w.close());
  for (const key of ['window', 'document', 'FormData', 'RadioNodeList', 'HTMLInputElement', 'HTMLSelectElement', 'HTMLTextAreaElement'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  const form = w.document.querySelector('form')!;
  assert.equal(restoreForm(form, { goal: 'work', budget: 0, budgetUnknown: false, languageSchoolCity: 'kyoto', targetDate: null, note: '<script>text only</script>', upload: 'not-a-file', constructor: 'do not restore' }), true);
  assert.equal(new w.FormData(form).get('goal'), 'work'); assert.equal(form.querySelector<HTMLInputElement>('[name="budget"]')?.value, '0');
  const captured = captureDraft(form, 'budget');
  assert.equal(captured.budgetUnknown, 'false'); assert.equal(captured.languageSchoolCity, 'kyoto'); assert.equal(captured.__question, 'budget'); assert.equal(captured.upload, undefined);
  assert.equal(Object.hasOwn(captured, '__proto__'), false); assert.equal(Object.hasOwn(captured, 'constructor'), false);
  restoreForm(form, { budget: { nested: true }, note: ['bad'] }); assert.equal(captureDraft(form, 'budget').budget, '0');
  assert.equal(restoreForm(form, ['bad']), false); assert.equal(restoreForm(form, null), false);
});
