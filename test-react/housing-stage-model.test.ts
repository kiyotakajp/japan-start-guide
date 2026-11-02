import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from '../test/helpers/study-budget-source.js';
import { createContext, runInContext, runInNewContext } from 'node:vm';
import { calculateJourneyHousingStage, calculateJourneyMoving, journeyHousingDuration, journeyHousingMonth } from '../frontend/route/housing-stage-model';
import type { HousingStageInput, HousingStageModels, HousingStagePolicy, JourneyMovingPolicy } from '../frontend/route/housing-stage-model';

const read = (file: string) => readFile(new URL('../' + file, import.meta.url), 'utf8');
interface FrozenHousing {
  month: typeof journeyHousingMonth; duration: typeof journeyHousingDuration;
  moving: (from: string | null, to: string | null, start: string | null) => ReturnType<typeof calculateJourneyMoving>;
  stage: (input: HousingStageInput) => ReturnType<typeof calculateJourneyHousingStage>;
  groups: JourneyMovingPolicy['groups']; source: string; osakaDorm: HousingStagePolicy['osakaDorm'];
}
const frozen = runInNewContext(await read('test-react/fixtures/housing-stage-reference.js')) as (models: HousingStageModels) => FrozenHousing;
const context = createContext({});
for (const name of ['housing-data', 'journey-plan']) runInContext(await read(`assets/js/${name}.js`), context);
const models = context as unknown as HousingStageModels & { JSGHousingData: HousingStageModels['JSGHousingData'] & { cities: string[] } };
const old = frozen(models), movingPolicy: JourneyMovingPolicy = { groups: old.groups, source: old.source };
const policy: HousingStagePolicy = { osakaDorm: old.osakaDorm, moving: (from, to, start) => calculateJourneyMoving(from, to, start, movingPolicy) };
const plain = (value: unknown) => JSON.parse(JSON.stringify(value)) as unknown;
const base = (): HousingStageInput => ({ key: 'first', city: 'Tokyo', type: 'dorm', months: 12, start: '2028-04', school: { name: 'ISI Japanese Language School' } });

test('moving estimates match every supported origin/destination, unknown city and season without inventing a same-city charge', t => {
  const cities = [null, '', ...models.JSGHousingData.cities, 'Tsukuba']; let checked = 0;
  for (const from of cities) for (const to of cities) for (const start of ['', 'bad', '2028-02', '2028-04', '2028-05', '2028-10']) {
    assert.deepEqual(plain(calculateJourneyMoving(from, to, start, movingPolicy)), plain(old.moving(from, to, start))); checked++;
  }
  assert.equal(checked, cities.length ** 2 * 6); t.diagnostic('Moving projections: ' + checked);
  assert.equal(calculateJourneyMoving('Tokyo', 'Tokyo', '', movingPolicy)!.total, 0);
  assert.equal(calculateJourneyMoving('Tokyo', 'Kyoto', '', movingPolicy)!.peak, true);
});
test('per-stage calculation matches all cities, housing types, durations, dates, school examples and previous-city states', t => {
  const cities = [...models.JSGHousingData.cities, 'Tsukuba', 'Retired City']; let checked = 0;
  for (const city of cities) for (const type of ['dorm', 'share', 'apartment', 'other', undefined]) for (const months of [1, 12, 24, 25, 48, 49, 72]) for (const start of ['', 'bad', '2028-04', '2028-10']) for (const school of [undefined, { name: 'ISI Japanese Language School' }, { name: 'Other school' }]) for (const previousCity of [undefined, 'Tokyo', city]) {
    const value = Object.freeze({ ...base(), city, type, months, start, school, previousCity }), before = JSON.stringify(value);
    const next = calculateJourneyHousingStage(value, models, policy), previous = old.stage(value);
    assert.deepEqual(plain(next), plain(previous)); assert.deepEqual(Object.keys(next), Object.keys(previous)); assert.equal(JSON.stringify(value), before); checked++;
  }
  assert.equal(checked, cities.length * 5 * 7 * 4 * 3 * 3); t.diagnostic('Housing-stage projections: ' + checked);
});
test('one-off fees, deposit, upfront month and renewal boundaries preserve the original accounting', () => {
  for (const [months, renewals] of [[24, 0], [25, 1], [48, 1], [49, 2], [72, 2]] as const) {
    const value = calculateJourneyHousingStage({ ...base(), type: 'apartment', months }, models, policy);
    assert.equal(value.setup, value.fees + value.deposit); assert.equal(value.upfront, value.setup + value.monthly);
    assert.equal(value.renewal, renewals * (value.rent + 15000)); assert.equal(value.total, value.setup + value.monthly * months + value.renewal);
  }
  const dorm = calculateJourneyHousingStage(base(), models, policy); assert.equal(dorm.renewal, 0); assert.equal(dorm.total, dorm.setup + dorm.monthly * 12);
});
test('Osaka dorm planning proxy, applicable operator examples and unsupported cities retain their exact provenance', () => {
  const osaka = calculateJourneyHousingStage({ ...base(), city: 'Osaka' }, models, policy);
  assert.equal(osaka.rent, 40000); assert.equal(osaka.rentBasis, 'osaka-dorm-plan'); assert.equal(osaka.checked, '2026-10-22'); assert.equal(osaka.example, false);
  assert.equal(calculateJourneyHousingStage(base(), models, policy).rent, 55000);
  const other = calculateJourneyHousingStage({ ...base(), school: { name: 'Other school' } }, models, policy); assert.equal(other.rent, 57000); assert.equal(other.example, false);
  const apartment = calculateJourneyHousingStage({ ...base(), type: 'apartment' }, models, policy); assert.equal(apartment.rent, 92000); assert.equal(apartment.example, false);
  const unknown = calculateJourneyHousingStage({ ...base(), city: 'Retired City', type: 'other' }, models, policy); assert.equal(unknown.city, 'Retired City'); assert.equal(unknown.type, 'apartment'); assert.equal(unknown.regional, false);
});
test('month/duration identity coercion and input getter/model call order match the original implementation', () => {
  for (const value of [null, undefined, '', 0, false, '2028-04', '2028-13', '2100-01', ['2028-04'], { toString: () => '2028-04' }]) assert.equal(journeyHousingMonth(value), old.month(value));
  for (const school of [null, undefined, '', 'college-0', 'university-0', 'language-0', { id: 'college-1' }, { id: '', toString: () => 'university-3' }]) assert.equal(journeyHousingDuration(school), old.duration(school));
  const trace = (calls: string[]) => ({ ...models, JSGHousingData: { ...models.JSGHousingData,
    get(city: string, school?: string) { calls.push('get'); return models.JSGHousingData.get(city, school); },
    planning(input: Parameters<HousingStageModels['JSGHousingData']['planning']>[0]) { calls.push('planning'); return models.JSGHousingData.planning(input); },
  }, JSGJourneyPlan: { addMonths(start: string | null, months: number) { calls.push('calendar'); return models.JSGJourneyPlan.addMonths(start, months); } } });
  const tracedInput = (calls: string[]) => Object.defineProperties({}, Object.fromEntries(Object.entries(base()).map(([key, value]) => [key, { get() { calls.push(key); return value; }, enumerable: true }]))) as HousingStageInput;
  const nextCalls: string[] = [], oldCalls: string[] = [];
  assert.deepEqual(plain(calculateJourneyHousingStage(tracedInput(nextCalls), trace(nextCalls), policy)), plain(frozen(trace(oldCalls)).stage(tracedInput(oldCalls))));
  assert.deepEqual(nextCalls, oldCalls);
});
test('catalogue, planning and calendar ports remain live and dates are never filled or written back', () => {
  const value = Object.freeze({ ...base(), start: '' }), before = JSON.stringify(value);
  const first = calculateJourneyHousingStage(value, models, policy); assert.equal(first.start, ''); assert.equal(first.end, null);
  const replacement: HousingStageModels = { ...models, JSGHousingData: { ...models.JSGHousingData, get: () => ({ examples: [], statistic: { amount: 60000 } }) } };
  const next = calculateJourneyHousingStage(value, replacement, policy); assert.equal(next.rent, 60000); assert.equal(first.rent, 55000); assert.equal(JSON.stringify(value), before);
});
