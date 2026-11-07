import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { act } from 'react';
import { flushSync } from 'react-dom';
import { createStudyActions } from '../frontend/route/study-actions';
import type { StudyActionEffects, StudyActionState } from '../frontend/route/study-actions';
import { bindStudyActions } from '../frontend/route/study-actions-binding';
import { bindStudyPlanShell } from '../frontend/route/study-plan-shell-binding';

const base = (): StudyActionState => ({ school: 'language-0', city: 'Tokyo', confirmed: false, housing: 'dorm', residenceCity: '', rent: 57000, setup: 200000, tuition: 900000, living: 64000, months: 12, start: '2028-04', housingReference: null, budgetOptions: { extras: 123 } });
function effects(state: StudyActionState) {
  const calls: unknown[] = [];
  const ports: StudyActionEffects = {
    numeric: value => /^\d+$/.test(value) && Number(value) <= 100000000 ? Number(value) : null,
    schoolCities: id => id === 'language-0' ? ['Tokyo'] : id === 'language-1' ? ['Kyoto'] : null,
    reference(value, next) { calls.push(['reference', value, { ...next }]); return { checked: true }; },
    durationAllowed: months => [6, 12, 24].includes(months),
    write(name, value) { calls.push(['write', name, value]); }, edit(name) { calls.push(['edit', name]); return true; },
    focus(name) { calls.push(['focus', name]); }, scroll() { calls.push(['scroll']); }, noticeCity() { calls.push(['notice']); },
    update() { calls.push(['update']); }, notify(next) { assert.notEqual(next, state); calls.push(['notify', { ...next }]); },
  };
  return { ports, calls };
}

test('school confirmation uses the current catalogue/city and sends one shallow snapshot without a second model', () => {
  const state = base(), e = effects(state), actions = createStudyActions(state, e.ports, () => true);
  assert.equal(actions.confirmSchool(), true); assert.equal(state.confirmed, true);
  assert.deepEqual(e.calls, [['update'], ['notify', { ...state }]]);
  assert.equal(actions.confirmSchool(), false); assert.equal(e.calls.length, 2);
  for (const school of ['', 'retired-0', 'language-1']) {
    const invalid = { ...base(), school }, e = effects(invalid);
    assert.equal(createStudyActions(invalid, e.ports, () => true).confirmSchool(), false); assert.equal(invalid.confirmed, false); assert.deepEqual(e.calls, []);
  }
});
test('housing transfer preserves all other costs and delegates source identity using the residence city', () => {
  for (const housing of ['dorm', 'share', 'apartment']) for (const rent of [0, 123456]) for (const residenceCity of ['', 'Osaka']) {
    const state = { ...base(), residenceCity }, before = structuredClone(state), e = effects(state), reference = { id: 'source', rent };
    assert.equal(createStudyActions(state, e.ports, () => true).applyHousing({ housing, rent, reference, setup: 0 }), true);
    assert.deepEqual(state, { ...before, housing, rent, housingReference: { checked: true } });
    assert.deepEqual(e.calls, [['reference', reference, { ...before, housing, rent, city: residenceCity || before.city }], ['write', 'housing', housing], ['write', 'rent', String(rent)], ['update'], ['notify', { ...state }]]);
  }
});
test('malformed housing packets cannot alter state or turn unknown, fractional or negative rent into a quote', () => {
  const state = base(), before = structuredClone(state), e = effects(state), actions = createStudyActions(state, e.ports, () => true);
  for (const value of [null, {}, { housing: 'other', rent: 0 }, ...[null, '', '0', -1, 0.5, NaN, Infinity, 100000001].map(rent => ({ housing: 'share', rent }))]) assert.equal(actions.applyHousing(value), false);
  assert.deepEqual(state, before); assert.deepEqual(e.calls, []);
});
test('card selection keeps the chosen city authoritative; date/duration actions use the existing edit channel', () => {
  const state = base(), e = effects(state), actions = createStudyActions(state, e.ports, () => true);
  for (const id of [null, '', 'retired-0', '__proto__']) assert.equal(actions.selectSchool(id), false);
  assert.deepEqual(e.calls, []); assert.equal(actions.selectSchool('language-1'), false);
  assert.deepEqual(e.calls.splice(0), [['scroll'], ['focus', 'city'], ['notice']]); assert.equal(state.city, 'Tokyo');
  assert.equal(actions.selectSchool('language-0'), true);
  assert.deepEqual(e.calls.splice(0), [['scroll'], ['write', 'school', 'language-0'], ['edit', 'school'], ['focus', 'school']]);
  assert.equal(actions.deferArrival(), true); assert.deepEqual(e.calls.splice(0), [['write', 'start', ''], ['edit', 'start']]);
  for (const value of [null, '12', NaN, Infinity, 0, -1, 12.5, 72]) assert.equal(actions.setDuration(value), false);
  assert.deepEqual(e.calls, []); assert.equal(actions.setDuration(6), true);
  assert.deepEqual(e.calls, [['write', 'months', '6'], ['edit', 'months'], ['focus', 'months']]);
});
test('locked and retired action handles cannot write, focus, calculate or notify', () => {
  const state = base(), before = structuredClone(state), e = effects(state); let live = false;
  const actions = createStudyActions(state, e.ports, () => live);
  const attempt = () => { assert.equal(actions.confirmSchool(), false); assert.equal(actions.applyHousing({ housing: 'share', rent: 0 }), false); assert.equal(actions.selectSchool('language-0'), false); assert.equal(actions.deferArrival(), false); assert.equal(actions.setDuration(6), false); };
  attempt(); live = true; actions.destroy(); actions.destroy(); attempt(); assert.deepEqual(state, before); assert.deepEqual(e.calls, []);
});

async function nativeFixture(t: TestContext) {
  const dom = new JSDOM('<main><div class="route-result-grid"></div></main>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = await import('react-dom/client'), roots = new Map<HTMLElement, ReturnType<typeof createRoot>>(), cleanups = new Map<HTMLElement, () => void>(), container = w.document.querySelector('main')!;
  const state = base(), e = effects(state); let shell!: ReturnType<typeof bindStudyPlanShell>;
  act(() => { shell = bindStudyPlanShell(container, { language: 'en', housing: 'dorm', residence: null, copy: { title: 'Plan', intro: '', selected: 'Selected', school: 'School', basic: 'Study', expenses: 'Costs', housing: 'Housing', housingOptions: ['Dorm', 'Share', 'Apartment', 'Other'], courseNote: '', schoolLink: '', estimate: '', setupNote: '', source: '', feesSource: '', disclaimer: '', print: 'Print', saveNote: '' } }, { onPrint() {} }, { render(host, content) { let root = roots.get(host); if (!root) { root = createRoot(host); roots.set(host, root); } flushSync(() => root.render(content)); }, unmount(host) { cleanups.get(host)?.(); cleanups.delete(host); roots.get(host)?.unmount(); roots.delete(host); }, cleanup(host, fn) { cleanups.set(host, fn); } }); });
  const form = shell.form, fieldset = form.querySelector('fieldset')!;
  for (const name of ['city', 'school', 'months', 'start', 'rent']) {
    const field = name === 'months' ? w.document.createElement('select') : w.document.createElement('input');
    field.name = name;
    if (field instanceof w.HTMLSelectElement) for (const value of ['6', '12', '24']) { const option = w.document.createElement('option'); option.value = value; option.textContent = value; option.disabled = value === '24'; field.append(option); }
    field.value = String(state[name]); fieldset.append(field);
  }
  shell.section.scrollIntoView = () => { e.calls.push(['scroll']); };
  const { numeric, schoolCities, reference, update, notify, noticeCity } = e.ports;
  const ports = { numeric, schoolCities, reference, update, notify, noticeCity };
  const onEdit = (field: HTMLInputElement | HTMLSelectElement) => { e.calls.push(['edit', field.name, field.value]); state[field.name] = field.name === 'months' ? Number(field.value) : field.value; return true; };
  const actions = bindStudyActions(form, state, ports, onEdit);
  const retire = () => act(() => { for (const [host, root] of roots) { cleanups.get(host)?.(); root.unmount(); } roots.clear(); });
  t.after(() => { retire(); w.close(); });
  return { w, shell, form, state, actions, e, ports, onEdit, retire, fieldset };
}
test('native actions respect inherited save locks/inert, current school values and enabled duration options', async t => {
  const f = await nativeFixture(t), before = structuredClone(f.state);
  f.fieldset.disabled = true;
  assert.equal(f.actions.confirmSchool(), false); assert.equal(f.actions.applyHousing({ housing: 'share', rent: 0 }), false); assert.equal(f.actions.selectSchool('language-0'), false); assert.equal(f.actions.deferArrival(), false); assert.equal(f.actions.setDuration(6), false);
  assert.deepEqual(f.state, before); assert.deepEqual(f.e.calls, []); f.fieldset.disabled = false;
  f.shell.section.setAttribute('inert', ''); assert.equal(f.actions.deferArrival(), false); f.shell.section.removeAttribute('inert');
  const school = f.form.elements.namedItem('school') as HTMLInputElement;
  school.disabled = true; assert.equal(f.actions.confirmSchool(), false); school.disabled = false;
  (f.form.elements.namedItem('school') as HTMLInputElement).value = 'language-1'; assert.equal(f.actions.confirmSchool(), false);
  (f.form.elements.namedItem('school') as HTMLInputElement).value = 'language-0'; assert.equal(f.actions.confirmSchool(), true);
  assert.equal(f.actions.setDuration(24), false); assert.equal(f.actions.setDuration(6), true); assert.equal(f.state.months, 6); assert.equal(f.w.document.activeElement, f.form.elements.namedItem('months'));
});
test('native transfer preserves raw unrelated drafts and date/card actions retain edit/focus behavior', async t => {
  const f = await nativeFixture(t), rent = f.form.elements.namedItem('rent') as HTMLInputElement;
  const draft = f.w.document.createElement('input'); draft.name = 'flight'; draft.value = '-1'; f.form.append(draft);
  assert.equal(f.actions.applyHousing({ housing: 'share', rent: 0 }), true); assert.equal(rent.value, '0'); assert.equal((f.form.elements.namedItem('housing') as HTMLSelectElement).value, 'share'); assert.equal(draft.value, '-1');
  assert.equal(f.actions.deferArrival(), true); assert.equal(f.state.start, ''); assert.equal(f.actions.selectSchool('language-0'), true); assert.equal(f.w.document.activeElement, f.form.elements.namedItem('school'));
});
test('native action bindings are singular and cannot outlive the shell or detached form', async t => {
  const f = await nativeFixture(t), before = structuredClone(f.state);
  assert.throws(() => bindStudyActions(f.form, f.state, f.ports, f.onEdit));
  const parent = f.form.parentNode!; f.form.remove(); assert.equal(f.actions.deferArrival(), false); parent.appendChild(f.form);
  f.retire(); assert.equal(f.actions.confirmSchool(), false); assert.equal(f.actions.applyHousing({ housing: 'share', rent: 0 }), false); assert.equal(f.actions.selectSchool('language-0'), false); assert.equal(f.actions.deferArrival(), false); assert.equal(f.actions.setDuration(6), false);
  assert.throws(() => bindStudyActions(f.form, f.state, f.ports, f.onEdit)); f.actions.destroy(); assert.deepEqual(f.state, before); assert.deepEqual(f.e.calls, []);
});
