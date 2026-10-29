import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { GoalPicker, goals } from '../frontend/route/GoalPicker';
import type { GoalCopy } from '../frontend/route/GoalPicker';

const copy: GoalCopy = { goalLegend: 'Main goal', goalStudy: 'Study', goalStudyHint: 'School', goalWork: 'Work', goalWorkHint: 'Find a job', goalMove: 'Move', goalMoveHint: 'Explore options', goalTravel: 'Travel', goalTravelHint: 'Plan a trip' };
async function fixture(t: TestContext) {
  const dom = new JSDOM('<form><fieldset id="root"></fieldset></form>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Event', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const host = w.document.getElementById('root')!, form = w.document.querySelector('form')!, root = createRoot(host), changes: string[] = [];
  form.addEventListener('change', event => changes.push((event.target as HTMLInputElement).value));
  const render = async (value: string, patch: Partial<GoalCopy> = {}, disabled = false) => { await act(async () => root.render(<GoalPicker value={value} copy={{ ...copy, ...patch }} disabled={disabled} />)); };
  t.after(() => { act(() => root.unmount()); dom.window.close(); });
  return { host, form, w, changes, render };
}
test('React goals keep native radios, label/image activation, single selection and one browser change event', async t => {
  const f = await fixture(t); await f.render('');
  assert.equal(new f.w.FormData(f.form).get('goal'), null);
  for (const goal of goals) {
    const card = f.host.querySelector<HTMLLabelElement>(`.route-goal-card--${goal}`)!, radio = card.querySelector('input')!;
    assert.equal(radio.required, true); assert.equal(radio.nextElementSibling?.className, 'route-goal-surface');
    await act(async () => card.querySelector<HTMLImageElement>('img')!.click());
    assert.equal(new f.w.FormData(f.form).get('goal'), goal); assert.equal(f.host.querySelectorAll('input:checked').length, 1);
    assert.equal(f.changes.at(-1), goal);
  }
  assert.deepEqual(f.changes, goals);
});
test('host restores and translations synchronize without resetting a clicked goal or emitting another change', async t => {
  const f = await fixture(t); await f.render('work');
  await f.render('work', { goalWork: '就職' }); assert.equal(f.host.querySelector<HTMLInputElement>('[value="work"]')?.checked, true);
  const input = f.host.querySelector<HTMLInputElement>('[value="travel"]')!;
  input.checked = true; await f.render('travel');
  assert.equal(new f.w.FormData(f.form).get('goal'), 'travel'); assert.equal(f.changes.length, 0);
  await f.render(''); assert.equal(f.host.querySelectorAll('input:checked').length, 0);
  await f.render('invalid'); assert.equal(f.host.querySelectorAll('input:checked').length, 0);
});
test('disabled goal cards cannot change the form and all pictures stay local, decorative and dimensioned', async t => {
  const f = await fixture(t); await f.render('study', { goalWork: '<img src=x onerror=alert(1)>' }, true);
  await act(async () => f.host.querySelector<HTMLElement>('.route-goal-card--work strong')!.click());
  assert.equal(new f.w.FormData(f.form).get('goal'), null, 'disabled radios are not successful form controls');
  assert.equal(f.host.querySelector<HTMLInputElement>('[value="study"]')?.checked, true); assert.equal(f.changes.length, 0);
  assert.equal(f.host.querySelectorAll('img').length, 4); assert.ok(f.host.textContent?.includes('<img src=x'));
  for (const img of f.host.querySelectorAll('img')) {
    assert.match(img.getAttribute('src')!, /^assets\/images\/route-goals\/(study|work|move|travel)-v1\.webp$/);
    assert.equal(img.alt, ''); assert.equal(img.width, 768); assert.equal(img.height, 512); assert.equal(img.parentElement?.getAttribute('aria-hidden'), 'true');
  }
});
