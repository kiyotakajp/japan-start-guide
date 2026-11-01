import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { studyDurations, studyMoneyLimit, studyLanguageStage, studyDurationOptions, validStudyDuration, studyNumeric, referenceStudyRent, isStudyStartMonth } from '../frontend/route/study-rules';
import type { StudyDurationModels, StudyDurationState } from '../frontend/route/study-rules';
import { calculateStudyBudget } from '../frontend/route/study-budget-model';
import type { StudyBudgetInput, StudyBudgetRules } from '../frontend/route/study-budget-model';
import { normalizeStudyPlan } from '../frontend/route/study-normalization';
import type { StudyNormalizationRules, StudyPlanSource } from '../frontend/route/study-normalization';

interface FrozenRules {
  durations: number[]; languageStage: typeof studyLanguageStage; durationOptions: (school: unknown) => number[];
  validDuration: (state: StudyDurationState | null | undefined) => boolean; numeric: typeof studyNumeric;
  referenceRent: typeof referenceStudyRent; validStart: typeof isStudyStartMonth;
}
const read = (file: string) => readFile(new URL(file, import.meta.url), 'utf8');
const frozen = runInNewContext(await read('./fixtures/study-rules-reference.js')) as (models: StudyDurationModels) => FrozenRules;
const old = frozen({}), plain = (value: unknown) => JSON.parse(JSON.stringify(value)) as unknown;

test('money parsing retains integer limits, zero/unknown, coercion and rejection without clamping', () => {
  const values: unknown[] = [undefined, null, '', ' ', '\n\t', false, true, [], [0], {}, new Number(1), 0, -0, '0', '-0', 1, '1', ' 1 ', 1.5, '1.5', -1, '-1', 100000000, '100000000', 100000001, '100000001', Number.MAX_SAFE_INTEGER, Infinity, -Infinity, NaN, 'NaN', 'Infinity', '1e3', '0x10', '0b10', '01', '1,000', '１００', '<script>', 1n, Symbol('amount')];
  for (const value of values) assert.equal(studyNumeric(value), old.numeric(value), String(value));
  assert.equal(studyMoneyLimit, 100000000); assert.equal(studyNumeric(''), null); assert.equal(studyNumeric('0'), 0);
  assert.ok(Object.is(studyNumeric('-0'), -0)); assert.equal(studyNumeric(100000001), null);
});
test('duration rules match the frozen host across 504 school, month and fixed-duration combinations', () => {
  let checked = 0;
  for (const fixed of [null, 24, 48]) {
    const models: StudyDurationModels = fixed ? { JSGJourneyHousing: { duration: () => fixed } } : {}, reference = frozen(models);
    for (const school of [undefined, null, '', 'language-0', 'language-extra', 'college-0', 'university-0', { type: 'language' }, { type: 'college' }, { type: 'university' }, 0, {}]) {
      assert.equal(studyLanguageStage(school), reference.languageStage(school));
      assert.deepEqual(studyDurationOptions(school, models), Array.from(reference.durationOptions(school)));
      for (const months of [undefined, null, '', 0, 6, 12, '12', 24, 36, 48, 72, 13, NaN, Infinity]) {
        const state = Object.freeze({ school, months });
        assert.equal(validStudyDuration(state, input => studyDurationOptions(input, models)), reference.validDuration(state)); checked++;
      }
    }
  }
  assert.equal(checked, 504); assert.deepEqual([...studyDurations], Array.from(old.durations));
  assert.equal(validStudyDuration(null, () => { throw Error('Must short circuit'); }), false);
});
test('fixed-duration ports are read live in the original two-call order and returned options are independent', () => {
  const nextCalls: unknown[] = [], oldCalls: unknown[] = [], school = { type: 'college' };
  const nextModels: StudyDurationModels = { JSGJourneyHousing: { duration: value => { nextCalls.push(value); return nextCalls.length === 1 ? 24 : 48; } } };
  const oldModels: StudyDurationModels = { JSGJourneyHousing: { duration: value => { oldCalls.push(value); return oldCalls.length === 1 ? 24 : 48; } } };
  assert.deepEqual(studyDurationOptions(school, nextModels), Array.from(frozen(oldModels).durationOptions(school)));
  assert.deepEqual(nextCalls, oldCalls); assert.equal(nextCalls.length, 2);
  nextModels.JSGJourneyHousing = { duration: () => 72 }; assert.deepEqual(studyDurationOptions(school, nextModels), [72]);
  const options = studyDurationOptions('language-0', {}); options.push(72); assert.deepEqual(studyDurationOptions('language-0', {}), [6, 12, 15, 18, 21, 24]);
});
test('start-month matching keeps exact legacy year/month bounds and RegExp coercion', () => {
  for (const value of [undefined, null, '', '2028-01', '2000-12', '2099-12', '1999-12', '2100-01', '2028-00', '2028-13', '2028-1', ' 2028-04', '2028-04 ', '2028-04\n', 202804, ['2028-04'], { toString: () => '2028-04' }]) assert.equal(isStudyStartMonth(value), old.validStart(value));
  assert.throws(() => isStudyStartMonth(Symbol('month')), TypeError);
  assert.throws(() => old.validStart(Symbol('month')));
});
test('reference rent is still an explicit Tokyo proxy, not a normalized city or a school quote', () => {
  for (const city of ['Tokyo', 'tokyo', 'Kyoto', '', null, undefined, 0, {}]) assert.equal(referenceStudyRent(city), old.referenceRent(city));
  assert.equal(referenceStudyRent('Tokyo'), 57000); assert.equal(referenceStudyRent('tokyo'), 41000);
});
test('compiled rules compose with the budget model without changing 4410 real-validation outcomes', async () => {
  const reference = runInNewContext(await read('./fixtures/study-budget-reference.js')) as typeof calculateStudyBudget;
  const rules: StudyBudgetRules = { numeric: studyNumeric, validDuration: state => validStudyDuration(state, school => studyDurationOptions(school, {})) };
  const previous: StudyBudgetRules = { numeric: old.numeric, validDuration: old.validDuration };
  let checked = 0;
  for (const school of ['language-0', 'college-0', 'university-0']) for (const months of [6, 12, 15, 24, 48, 72, 13]) for (const tuition of [null, 0, '800000', -1, 100000001, '', '1e3']) for (const reserve of [null, 0, 15, 100, 101]) for (const start of ['', '2026-01', '2028-04', '2028-13', '2099-12', '2100-01']) {
    const state: StudyBudgetInput = Object.freeze({ school, months, tuition, reserve, start, rent: 57000, living: 64000, flight: 0, setup: null, funds: 1500000 });
    const now = new Date(2027, 0, 15); assert.deepEqual(plain(calculateStudyBudget(state, now, rules)), plain(reference(state, now, previous))); checked++;
  }
  assert.equal(checked, 4410);
});
test('normalization uses shared month/money rules while keeping unknown amounts and saved invalid durations', async () => {
  const reference = runInNewContext(await read('./fixtures/study-normalization-reference.js')) as typeof normalizeStudyPlan;
  const rules: StudyNormalizationRules = { schools: () => [{ id: 'language-0', name: 'School', city: 'Tokyo' }], cities: () => ['Tokyo'], durations: studyDurations, numeric: studyNumeric, referenceRent: referenceStudyRent,
    selectCity: (value, locations, answers) => locations.includes(value?.city as string) ? value!.city as string : locations.find(city => city.toLowerCase() === answers.city) || '',
    feeMode: value => ['manual', 'official'].includes(value?.feeMode as string) ? value!.feeMode as string : '',
  };
  const previous = { ...rules, durations: old.durations, numeric: old.numeric, referenceRent: old.referenceRent }, answers = { city: 'tokyo', targetDate: '2028-04', budget: 1500000 };
  for (const value of [null, {}, { school: 'language-0', city: 'Tokyo', months: 48, start: '', tuition: '0' }, { school: 'language-0', city: 'Tokyo', start: '2100-01', tuition: -1 }, { tuition: 100000001, reserve: '100', funds: '' }] satisfies (StudyPlanSource | null)[]) assert.deepEqual(plain(normalizeStudyPlan(value, answers, null, rules, {})), plain(reference(value, answers, null, previous, {})));
});
