import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { calculateStudyBudget, studyBudgetMoneyKeys } from '../frontend/route/study-budget-model';
import type { StudyBudgetInput, StudyBudgetResult, StudyBudgetRules } from '../frontend/route/study-budget-model';

const frozen = await readFile(new URL('./fixtures/study-budget-reference.js', import.meta.url), 'utf8');
const reference = runInNewContext(frozen) as (state: StudyBudgetInput, now: Date, rules: StudyBudgetRules) => StudyBudgetResult | null;
const rules: StudyBudgetRules = {
  numeric: value => ['number', 'string'].includes(typeof value) && String(value).trim() !== '' && Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 100000000 ? Number(value) : null,
  validDuration: state => Boolean(state && [6, 12, 15, 18, 21, 24, 36, 48, 60, 72].filter(months => !String(state.school).startsWith('language-') || months <= 24).includes(Number(state.months))),
};
const base = (): StudyBudgetInput => ({ school: 'language-0', months: 24, start: '2028-01', reserve: 15, tuition: 1600000, rent: 57000, living: 64000, flight: 100000, setup: 200000, funds: 1500000 });
const plain = (value: unknown) => JSON.parse(JSON.stringify(value)) as unknown;

test('typed shared calculation matches the frozen legacy result for 17640 cost/date/duration/funding combinations', () => {
  let checked = 0;
  for (const school of ['language-0', 'college-0', 'university-0']) for (const months of [6, 12, 15, 24, 48, 72, 13]) for (const tuition of [null, 0, 100000, '50000', -1, Infinity, NaN]) for (const start of ['', '2026-01', '2028-04', '2028-13']) for (const reserve of [null, 0, 15, 100, 101]) for (const funds of [null, 0, 1500000]) for (const now of [new Date(2027, 0, 15), new Date(2028, 3, 30)]) {
    const state = Object.freeze({ ...base(), school, months, tuition, start, reserve, funds });
    const before = JSON.stringify(state);
    assert.deepEqual(plain(calculateStudyBudget(state, now, rules)), plain(reference(state, now, rules)));
    assert.equal(JSON.stringify(state), before); checked++;
  }
  assert.equal(checked, 17640);
});
test('full-course tuition, living months, rounded reserve and departure savings retain the old accounting', () => {
  const result = calculateStudyBudget(base(), new Date(2027, 0, 15), rules)!;
  assert.equal(result.subtotal, 4804000); assert.equal(result.contingency, 720600); assert.equal(result.total, 5524600);
  assert.equal(result.gap, 4024600); assert.equal(result.monthlySavings, 335384); assert.equal(result.end, '2030-01');
  const short = calculateStudyBudget({ ...base(), months: '12', reserve: '15' }, new Date(2027, 0, 15), rules)!;
  assert.equal(result.total - short.total, 1669800);
  assert.deepEqual(studyBudgetMoneyKeys, ['tuition', 'rent', 'living', 'flight', 'setup', 'funds']);
});
test('unknown amounts, explicit zero, absent dates and past departures keep the legacy distinction', () => {
  const now = new Date(2027, 0, 15);
  const missing = calculateStudyBudget({ ...base(), funds: null, flight: '' }, now, rules)!;
  assert.deepEqual(missing.missing, ['flight', 'funds']); assert.equal(missing.complete, false);
  assert.equal(calculateStudyBudget({ ...base(), funds: 0, flight: 0 }, now, rules)!.complete, true);
  const undated = calculateStudyBudget({ ...base(), start: '' }, now, rules)!;
  assert.equal(undated.dateKnown, false); assert.equal(undated.end, null); assert.equal(undated.monthsLeft, null); assert.equal(undated.monthlySavings, null);
  const past = calculateStudyBudget({ ...base(), start: '2026-12' }, now, rules)!;
  assert.equal(past.monthsLeft, 0); assert.equal(past.monthlySavings, null);
  assert.equal(calculateStudyBudget({ ...base(), funds: 10000000 }, now, rules)!.gap, 0);
});
test('validation is borrowed, called in the original order, and an invalid duration stops before reading amounts', () => {
  const calls: string[] = [];
  const borrowed: StudyBudgetRules = { validDuration: state => { calls.push('duration'); return rules.validDuration(state); }, numeric: value => { calls.push('numeric:' + String(value)); return rules.numeric(value); } };
  calculateStudyBudget(base(), new Date(2027, 0, 15), borrowed);
  assert.equal(calls[0], 'duration'); assert.equal(calls[1], 'numeric:15'); assert.equal(calls.length, 14);
  calls.length = 0;
  assert.equal(calculateStudyBudget({ ...base(), months: 72 }, new Date(2027, 0, 15), borrowed), null); assert.deepEqual(calls, ['duration']);
  assert.equal(calculateStudyBudget(null as unknown as StudyBudgetInput, new Date(), borrowed), null);
  for (const change of [{ start: '2028-00' }, { reserve: 101 }, { reserve: null }]) assert.equal(calculateStudyBudget({ ...base(), ...change }, new Date(), rules), null);
});
