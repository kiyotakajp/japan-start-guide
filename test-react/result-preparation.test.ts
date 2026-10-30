import test from 'node:test';
import assert from 'node:assert/strict';
import { resultAdviceSchema, resultWorkPreparationSchema, workPreparationTitle } from '../frontend/route/result-preparation';

const rent = { city: 'Tokyo', low: 60000, high: 70000, area: 'Example area', checked: '2026-10-01', url: 'https://housing.example/area/' };
test('work preparation projects only its existing profile/rents and normalizes preferences without copying private state', () => {
  const value = { kind: 'work', language: 'en', disabled: false, city: '', value: { field: 'engineering', specialty: 'web' },
    profile: { japanese: 'n5', english: 'advanced', experience: 'none', education: 'bachelor', budget: null, notes: 'private', studyPlan: { tuition: 1 } }, rents: [{ ...rent, secret: 'private' }], notes: 'private' };
  const before = structuredClone(value), parsed = resultWorkPreparationSchema.parse(value);
  assert.equal(parsed.kind, 'work'); if (parsed.kind !== 'work') throw Error('Wrong view');
  assert.deepEqual(parsed.value, { field: 'engineering', specialty: 'any' }); assert.deepEqual(parsed.rents, [rent]);
  assert.equal('notes' in parsed, false); assert.equal('notes' in parsed.profile, false); assert.equal('studyPlan' in parsed.profile, false);
  assert.equal(parsed.profile.budget, null); assert.deepEqual(value, before); assert.deepEqual(resultWorkPreparationSchema.parse({ kind: 'none' }), { kind: 'none' });
});
test('work sources require credential-free HTTPS and real nonnegative ordered amounts', () => {
  const packet = { kind: 'work', language: 'ru', city: '', value: null, disabled: false, rents: [rent] };
  for (const url of ['javascript:alert(1)', 'http://housing.example', '//evil.example', 'https://name:pass@housing.example', 'https://housing.example/\narea']) assert.equal(resultWorkPreparationSchema.safeParse({ ...packet, rents: [{ ...rent, url }] }).success, false);
  for (const patch of [{ low: -1 }, { high: 100 }, { high: NaN }, { high: Infinity }, { low: null }]) assert.equal(resultWorkPreparationSchema.safeParse({ ...packet, rents: [{ ...rent, ...patch }] }).success, false);
  assert.equal(resultWorkPreparationSchema.safeParse({ ...packet, language: 'fr' }).success, false);
});
test('advice boundary retains the required-preparation no-bypass contract and the existing disclosure titles', () => {
  const advice = { kind: 'required', disabled: false, title: 'Prepare', target: null, warning: 'Language', explanation: null, lead: null, details: [], detailsLabel: 'Details', actions: [{ value: 'school', title: 'School', primary: true, pressed: null }], status: null, links: [{ title: 'Official', url: 'https://school.example/' }] };
  assert.deepEqual(resultAdviceSchema.parse({ language: 'jp', advice }), { language: 'jp', advice });
  assert.equal(resultAdviceSchema.safeParse({ language: 'jp', advice: { ...advice, actions: [{ ...advice.actions[0], value: 'skip' }] } }).success, false);
  assert.equal(resultAdviceSchema.safeParse({ language: 'jp', advice: { ...advice, links: [{ title: 'Bad', url: 'https://user:pass@school.example' }] } }).success, false);
  assert.deepEqual(workPreparationTitle, { ru: 'Где работать после языковой подготовки?', en: 'Where to work after language preparation?', jp: '日本語学習後、どこで働く？' });
});
