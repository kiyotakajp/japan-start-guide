import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { SchoolPicker } from '../frontend/route/SchoolPicker';
import { schoolPickerSchema } from '../frontend/route/school-choice';
import type { SchoolPickerData } from '../frontend/route/school-choice';

const initial = schoolPickerSchema.parse({
  kind: 'language', value: '', filter: '', disabled: false, required: false, title: 'School', requiredMessage: 'Choose preparation',
  cities: [{ value: 'kyoto', label: 'Kyoto' }],
  choices: [{ value: 'language-1:Kyoto', schoolId: 'language-1', type: 'language', city: 'Kyoto', name: '<img src=x onerror=alert(1)>', cityLabel: 'Kyoto', url: 'https://school.example/' }],
  copy: { city: 'City', allCities: 'All', pending: 'Choose a school', later: 'Later', empty: 'No schools', website: 'Official website', chosen: 'Chosen', change: 'Change type' },
});
async function fixture(t: TestContext) {
  const dom = new JSDOM('<form><div id="root"></div></form>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'HTMLSelectElement', 'Event', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const host = w.document.getElementById('root')!, root = createRoot(host), chosen: string[] = [], filters: string[] = [];
  let changes = 0, parentChanges = 0;
  w.document.querySelector('form')!.addEventListener('change', () => parentChanges++);
  const render = async (patch: Partial<SchoolPickerData> = {}) => { await act(async () => root.render(<SchoolPicker data={{ ...initial, ...patch }} onChoose={value => chosen.push(value)} onFilter={value => filters.push(value)} onChangeType={() => changes++} />)); };
  const click = async (selector: string) => { await act(async () => host.querySelector<HTMLButtonElement>(selector)!.click()); };
  t.after(() => { act(() => root.unmount()); dom.window.close(); });
  return { host, w, chosen, filters, render, click, changes: () => changes, parentChanges: () => parentChanges };
}
test('React school picker has labelled controls, text-safe names, safe links and explicit selection only', async t => {
  const f = await fixture(t); await f.render();
  assert.equal(f.host.querySelector('label')?.htmlFor, 'quizSchoolCity');
  assert.equal(f.host.querySelector('img'), null); assert.ok(f.host.textContent?.includes('<img src=x'));
  assert.equal(f.host.querySelectorAll('[aria-pressed="true"]').length, 0);
  const link = f.host.querySelector('a')!; assert.equal(link.target, '_blank'); assert.match(link.rel, /noopener/);
  const select = f.host.querySelector('select')!;
  await act(async () => { select.value = 'kyoto'; select.dispatchEvent(new f.w.Event('change', { bubbles: true })); });
  assert.deepEqual(f.filters, ['kyoto']); assert.deepEqual(f.chosen, []);
  assert.equal(f.parentChanges(), 0, 'native UI event does not duplicate the host draft transaction');
  await f.click('[data-quiz-school]'); assert.deepEqual(f.chosen, ['language-1:Kyoto']);
  assert.equal(f.w.document.activeElement, f.host.querySelector('[data-quiz-school]'));
  await f.render({ value: 'language-1:Kyoto' }); assert.equal(f.host.querySelector('[data-quiz-school]')?.getAttribute('aria-pressed'), 'true');
});
test('required preparation and disabled controls cannot be skipped or clicked through', async t => {
  const f = await fixture(t); await f.render({ required: true });
  const later = f.host.querySelector<HTMLButtonElement>('[data-quiz-school-later]')!;
  assert.equal(later.hidden, true); assert.equal(later.disabled, true);
  assert.equal(f.host.querySelector('[role="group"]')?.getAttribute('aria-invalid'), 'true');
  assert.equal(f.host.querySelector('[role="status"]')?.textContent, 'Choose preparation');
  await f.click('[data-quiz-school-later]'); assert.deepEqual(f.chosen, []);
  await f.render({ disabled: true }); await f.click('[data-quiz-school]'); await f.click('[data-quiz-school-later]');
  assert.deepEqual(f.chosen, []); assert.equal(f.host.querySelector('select')?.disabled, true);
  await f.render(); await f.click('[data-quiz-school-later]'); assert.deepEqual(f.chosen, ['later']);
});
test('institution picker never offers language-school deferral, and exposes a real change-type action', async t => {
  const f = await fixture(t);
  const choice = initial.choices[0]!;
  await f.render({ kind: 'university', required: true, choices: [{ ...choice, type: 'university', schoolId: 'university-1', value: 'university-1:Kyoto', url: null }] });
  assert.equal(f.host.querySelector('[data-quiz-school-later]'), null);
  assert.equal(f.host.querySelector('[data-quiz-school]'), null); assert.equal(f.host.querySelector('a'), null);
  await f.click('[data-quiz-institution]'); assert.deepEqual(f.chosen, ['university-1:Kyoto']);
  await f.click('.btn-secondary'); assert.equal(f.changes(), 1);
});
