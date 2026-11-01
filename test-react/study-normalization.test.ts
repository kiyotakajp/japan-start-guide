import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { normalizeStudyPlan } from '../frontend/route/study-normalization';
import type { StudyNormalizationAnswers, StudyNormalizationModels, StudyNormalizationRules, StudyNormalizedPlan, StudyPlanSource } from '../frontend/route/study-normalization';

const schools = [
  { id: 'language-0', name: 'Language school', type: 'language', city: 'Tokyo / Kyoto' },
  { id: 'college-0', name: 'College', type: 'college', city: 'Osaka' },
  { id: 'university-0', name: 'University', type: 'university', city: 'Tokyo' },
];
const rules: StudyNormalizationRules = {
  schools: () => schools, cities: school => school.city?.split(' / ') || [], durations: [6, 12, 15, 18, 21, 24, 36, 48, 60, 72],
  numeric: value => ['number', 'string'].includes(typeof value) && String(value).trim() !== '' && Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 100000000 ? Number(value) : null,
  referenceRent: city => city === 'Tokyo' ? 57000 : 41000,
  selectCity: (value, locations, answers) => locations.includes(value?.city as string) ? value!.city as string : locations.find(city => city.toLowerCase() === answers.city) || '',
  feeMode: value => ['manual', 'official'].includes(value?.feeMode as string) ? value!.feeMode as string : '',
};
const answers: StudyNormalizationAnswers = { city: 'tokyo', targetDate: '2028-04', budget: 1500000, studyTarget: 'college' };
const base = (): StudyPlanSource => ({ school: 'language-0', city: 'Tokyo', confirmed: true, months: 12, start: '', housing: 'dorm', reserve: 15, tuition: 800000, rent: 57000, living: 64000, flight: 0, setup: 0, funds: 1500000, feeOption: 'official-1', feeMode: 'official' });
const plain = (value: unknown) => JSON.parse(JSON.stringify(value)) as unknown;
const frozen = await readFile(new URL('./fixtures/study-normalization-reference.js', import.meta.url), 'utf8');
const reference = runInNewContext(frozen) as typeof normalizeStudyPlan;
function models(trace?: string[]): StudyNormalizationModels {
  return {
    JSGJourneyHousing: { duration: school => { trace?.push('duration:' + school?.id); return school?.type === 'college' ? 24 : school?.type === 'university' ? 48 : null; } },
    JSGHousingData: { cityKey: value => { trace?.push('residence'); return value === 'Kyoto' ? 'Kyoto' : ''; }, reference: (_value, state) => { trace?.push('housing:' + state.city + ':' + state.months + ':' + state.feeMode); return { city: state.city }; } },
    JSGSchoolFees: { list: name => { trace?.push('fees:' + name); return name ? [{ id: 'official-1' }] : []; } },
    JSGRouteBudget: { normalize: value => { trace?.push('budget'); return { value: value ?? null }; } },
    JSGStudyContinuation: { normalize: (_value, state, target) => { trace?.push('continuation:' + state.city + ':' + target); return { enabled: true }; } },
    JSGRouteLanguages: { considersEnglish: () => { trace?.push('english'); return true; } },
  };
}

test('typed normalization matches the frozen model across 9216 school, city, duration, quote and plugin combinations', () => {
  let checked = 0;
  for (const school of ['language-0', 'college-0', 'university-0', 'retired']) for (const city of ['Tokyo', 'Kyoto', 'Retired City', '<img src=x>']) for (const months of [12, 24, 48, 13]) for (const tuition of [null, 0, '800000', -1]) for (const feeMode of ['', 'official', 'invalid']) for (const start of ['', '2028-04', 'bad']) for (const confirmed of [true, 1]) for (const plugins of [false, true]) {
    const value = Object.freeze({ ...base(), school, city, months, tuition, feeMode, start, confirmed }), before = JSON.stringify(value);
    const next = normalizeStudyPlan(value, answers, null, rules, plugins ? models() : {}), old = reference(value, answers, null, rules, plugins ? models() : {});
    assert.deepEqual(plain(next), plain(old)); assert.deepEqual(Object.keys(next), Object.keys(old)); assert.equal(JSON.stringify(value), before); checked++;
  }
  assert.equal(checked, 9216);
});
test('defaults distinguish a new plan, an empty saved plan, unknown quotes, explicit zero and an undated start', () => {
  for (const value of [undefined, null, {}, base()]) assert.deepEqual(plain(normalizeStudyPlan(value, answers, null, rules, {})), plain(reference(value, answers, null, rules, {})));
  const initial = normalizeStudyPlan(null, answers, null, rules, {});
  assert.equal(initial.rent, 57000); assert.equal(initial.living, 64000); assert.equal(initial.funds, 1500000); assert.equal(initial.tuition, null);
  const empty = normalizeStudyPlan({}, answers, null, rules, {}); assert.equal(empty.rent, null); assert.equal(empty.funds, null);
  const restored = normalizeStudyPlan(base(), answers, null, rules, {}); assert.equal(restored.start, ''); assert.equal(restored.flight, 0); assert.equal(restored.confirmed, true);
  assert.equal(normalizeStudyPlan({ ...base(), confirmed: 1 }, answers, null, rules, {}).confirmed, false);
});
test('fixed-duration changes clear stale tariff data while missing optional models create no fabricated fields', () => {
  const result = normalizeStudyPlan({ ...base(), school: 'college-0', city: 'Osaka', months: 12 }, answers, null, rules, models());
  assert.equal(result.months, 24); assert.equal(result.tuition, null); assert.equal(result.feeMode, ''); assert.equal(result.feeOption, '');
  assert.equal(normalizeStudyPlan({ ...base(), months: 48 }, answers, null, rules, {}).months, 48);
  const plainPlan = normalizeStudyPlan(base(), answers, null, rules, {});
  for (const key of ['budgetOptions', 'housingReference', 'continuation']) assert.equal(Object.hasOwn(plainPlan, key), false);
});
test('borrowed models observe the original order and housing gets a copy using the residence city', () => {
  const nextCalls: string[] = [], oldCalls: string[] = [], value = { ...base(), residenceCity: 'Kyoto' };
  const next = normalizeStudyPlan(value, answers, null, rules, models(nextCalls)), old = reference(value, answers, null, rules, models(oldCalls));
  assert.deepEqual(nextCalls, oldCalls); assert.deepEqual(plain(next), plain(old));
  assert.equal(next.city, 'Tokyo'); assert.deepEqual(next.housingReference, { city: 'Kyoto' }); assert.equal(next.continuation?.enabled, false);
  assert.equal(Object.hasOwn(value, 'housingReference'), false);
});
test('host policies can preserve a retired city and invalidate its fee mode without changing the shared algorithm', () => {
  const recovery: StudyNormalizationRules = { ...rules,
    selectCity: (value, locations, input) => value && Object.hasOwn(value, 'city') ? typeof value.city === 'string' && /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(value.city.trim()) ? value.city.trim() : '' : rules.selectCity(value, locations, input),
    feeMode: (value, school) => school ? rules.feeMode(value, school) : '',
  };
  const value = { ...base(), city: 'Retired City', tuition: 800000 }, next = normalizeStudyPlan(value, answers, null, recovery, models());
  assert.equal(next.city, 'Retired City'); assert.equal(next.school, ''); assert.equal(next.confirmed, false); assert.equal(next.tuition, null); assert.equal(next.feeMode, '');
  assert.equal(normalizeStudyPlan({ ...value, city: '<img src=x>' }, answers, null, recovery, {}).city, '');
  assert.equal(value.tuition, 800000);
});
test('each call borrows the current model ports rather than retaining normalized state or global services', () => {
  const ports: StudyNormalizationModels = {}, first = normalizeStudyPlan(base(), answers, null, rules, ports);
  ports.JSGJourneyHousing = { duration: () => 24 };
  const second: StudyNormalizedPlan = normalizeStudyPlan(base(), answers, null, rules, ports);
  assert.equal(first.months, 12); assert.equal(first.tuition, 800000); assert.equal(second.months, 24); assert.equal(second.tuition, null); assert.notEqual(first, second);
});
