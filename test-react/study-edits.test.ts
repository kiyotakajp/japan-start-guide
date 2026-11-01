import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from '../test/helpers/study-budget-source.js';
import { runInNewContext } from 'node:vm';
import { createStudyEdits } from '../frontend/route/study-edits';
import type { StudyEditEffects, StudyEditField, StudyEditState } from '../frontend/route/study-edits';

const source = await readFile(new URL('../assets/js/study-plan.js', import.meta.url), 'utf8');
const numeric = runInNewContext('const limit=100000000; (' + source.match(/const numeric = (.+);/)![1] + ')') as (value: string) => number | null;
const base = (): StudyEditState => ({ school: 'language-0', city: 'Tokyo', confirmed: true, residenceCity: '', rent: 57000, setup: 200000, tuition: 900000, housingReference: { id: 'quote' }, living: 64000, months: 12, reserve: 15, start: '', budgetOptions: { extras: 1000 } });
function fixture(state: StudyEditState, handled = false) {
  const calls: unknown[] = [];
  const effects: StudyEditEffects = {
    numeric, referenceRent: city => city === 'Tokyo' ? 57000 : 41000,
    schoolCities: () => state.school === 'language-10' ? ['Kyoto'] : state.school === 'language-0' ? ['Tokyo'] : [],
    budgetChange(field) { calls.push(['budget', field.name, field.value]); if (handled) state.budgetOptions = { explicit: field.value }; return handled; },
    resetFees() { calls.push(['fees']); }, tariffChange(key) { calls.push(['tariff', key]); if (key === 'school') state.tuition = 123456; },
    write(name, value) { calls.push(['write', name, value === null ? '' : String(value)]); }, schoolLink() { calls.push(['link']); },
    update() { calls.push(['update']); }, notify(value) { assert.notEqual(value, state); calls.push(['notify', JSON.stringify(value)]); },
  };
  return { effects, calls };
}
// Frozen pre-migration transition reference for parity, not application logic.
function reference(state: StudyEditState, e: StudyEditEffects, field: StudyEditField) {
  const key = field.name;
  if (['rent', 'housing', 'city', 'school', 'residenceCity'].includes(key)) state.housingReference = null;
  if (e.budgetChange(field)) { e.update(); e.notify({ ...state }); return; }
  state[key] = ['tuition', 'rent', 'living', 'flight', 'setup', 'funds', 'months', 'reserve'].includes(key) ? e.numeric(field.value) : field.value;
  if (key === 'residenceCity') { state.rent = null; state.setup = null; e.write('rent', null); e.write('setup', null); }
  if (key === 'school') state.confirmed = Boolean(state.school && e.schoolCities().includes(state.city));
  if (key === 'city') { state.school = ''; state.confirmed = false; if (!state.residenceCity) state.rent = state.city === 'Tokyo' ? 57000 : 41000; }
  if (['school', 'city'].includes(key)) e.schoolLink();
  if (['school', 'months', 'city'].includes(key)) { state.tuition = null; e.write('tuition', null); e.write('rent', state.rent); }
  if (['school', 'months', 'city', 'start', 'feeOption'].includes(key)) e.resetFees();
  e.tariffChange(key); e.update(); e.notify({ ...state });
}
test('typed study transitions preserve the old state, quote invalidations and effect order across 1056 projections', () => {
  const names = ['tuition','rent','living','flight','setup','funds','months','reserve','school','city','start','housing','residenceCity','feeOption','budgetStartup','budgetExtras','budgetLivingMode','budget-food','budget-utilities','budget-transport','budget-health','budget-personal'];
  let checked = 0;
  for (const name of names) for (const value of ['', '0', '-1', '123', 'Kyoto', 'language-10']) for (const city of ['Tokyo', 'Kyoto']) for (const residenceCity of ['', 'Osaka']) for (const handled of [false, true]) {
    const old = { ...base(), city, residenceCity }, next = structuredClone(old), oldEffects = fixture(old, handled), effects = fixture(next, handled), field = { name, value };
    reference(old, oldEffects.effects, field); assert.equal(createStudyEdits(next, effects.effects, () => true).change(field), true);
    assert.deepEqual(next, old, `${name}:${value}`); assert.deepEqual(effects.calls, oldEffects.calls); checked++;
  }
  assert.equal(checked, 1056);
});
test('unknown/prototype fields, invalid field packets and retired/live locks cannot mutate or notify', () => {
  const state = base(), before = structuredClone(state), effects = fixture(state); let live = false;
  const control = createStudyEdits(state, effects.effects, () => live);
  assert.equal(control.change({ name: 'rent', value: '0' }), false); live = true;
  for (const name of ['__proto__', 'constructor', 'prototype', 'budget-unknown', '', 'notes']) assert.equal(control.change({ name, value: 'bad' }), false);
  for (const value of [null, {}, { name: 'rent', value: 1 }]) assert.equal(control.change(value as StudyEditField), false);
  control.destroy(); assert.equal(control.change({ name: 'city', value: 'Kyoto' }), false); assert.deepEqual(state, before); assert.deepEqual(effects.calls, []);
});
test('the borrowed parser/reference model and one canonical state retain zero, unknown and explicit budget handoffs', () => {
  const state = base(), effects = fixture(state), control = createStudyEdits(state, { ...effects.effects, referenceRent: () => 43210 }, () => true);
  control.change({ name: 'city', value: 'Osaka' }); assert.equal(state.rent, 43210); assert.equal(state.tuition, null);
  control.change({ name: 'rent', value: '0' }); assert.equal(state.rent, 0); control.change({ name: 'rent', value: '-1' }); assert.equal(state.rent, null);
  const handled = fixture(state, true); createStudyEdits(state, handled.effects, () => true).change({ name: 'budgetExtras', value: '' });
  assert.deepEqual(state.budgetOptions, { explicit: '' }); assert.equal(handled.calls.some(call => Array.isArray(call) && call[0] === 'tariff'), false);
});
