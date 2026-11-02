import test from 'node:test';
import assert from 'node:assert/strict';
import { createContext, runInContext, runInNewContext } from 'node:vm';
import { readStudyFixtureFile as readFile } from '../test/helpers/study-budget-source.js';
import { calculateJourneyPlan, normalizeJourneyPlan } from '../frontend/route/journey-plan-model';
import type { JourneyAnswers, JourneyModels, JourneyRules, JourneyBudget, JourneyPath, JourneySchool } from '../frontend/route/journey-plan-model';

const read = (file: string) => readFile(new URL('../' + file, import.meta.url), 'utf8');
type Frozen = JourneyRules & { normalize: (input: unknown) => ReturnType<typeof normalizeJourneyPlan>; calculate: (answers: JourneyAnswers | null | undefined) => ReturnType<typeof calculateJourneyPlan> };
const reference = runInNewContext(await read('test-react/fixtures/journey-model-reference.js')) as (root: JourneyModels) => Frozen;
const context = createContext({});
for (const name of ['guide-catalog', 'institution-data', 'college-data', 'school-fees', 'school-profiles', 'tuition-estimate', 'study-plan', 'route-budget', 'study-continuation', 'housing-data', 'work-explorer', 'work-guide', 'study-career', 'journey-plan', 'journey-housing']) runInContext(await read(`assets/js/${name}.js`), context);
runInContext("globalThis.JSGRouteLanguages={normalizeWorkRegions:value=>value?.field?value:{field:'undecided',specialty:'any'}}", context);
type Models = JourneyModels & { JSGStudyPlan: JourneyModels['JSGStudyPlan'] & { cities: (school: JourneySchool) => string[] } };
const models = context as unknown as Models, old = reference(models), rules: JourneyRules = old;
const plain = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const freeze = <T,>(value: T): T => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
const schools = models.JSGStudyPlan.schools(models.JSGGuideCatalog);
function base(): JourneyAnswers {
  return { goal: 'study', studyPlan: { confirmed: true, school: 'language-5', city: 'Kyoto', months: 12, start: '2028-04', feeMode: 'manual', tuition: 800000, rent: 41000, living: 64000, flight: 80000, setup: 100000, reserve: 15, funds: 500000, continuation: { enabled: false } }, careerPlan: { enabled: false } };
}
function compare(answers: JourneyAnswers, ports: JourneyModels = models) {
  freeze(answers); const before = JSON.stringify(answers), previous = reference(ports).calculate(answers), next = calculateJourneyPlan(answers, ports, rules);
  assert.deepEqual(plain(next), plain(previous)); if (next && previous) assert.deepEqual(Object.keys(next), Object.keys(previous)); assert.equal(JSON.stringify(answers), before); return next;
}
const withoutHousing = (): JourneyModels => { const { JSGJourneyHousing: _housing, ...rest } = models; return rest; };

test('v2 settings normalization matches the frozen rules for city/housing identity, unsafe money, work buffers and dates', t => {
  let checked = 0;
  for (const city of ['', 'kyoto', 'TOKYO', 'Osaka', 'Retired City']) for (const housing of [null, '', 'dorm', 'share', 'apartment', 'other', 'invalid']) for (const money of [null, undefined, '', 0, '0', 123, '45000', -1, 100000001, 1.5, true, 'invalid']) for (const months of [null, 0, 1, '3', 6, 12, 24, 2]) for (const start of ['', '2028-04', 'bad', '2099-12']) {
    const input = freeze({ version: 99, first: { housing }, second: { city, housing, moving: money, setup: money }, work: { city, housing, moving: money, setup: money, rent: money, living: money, months, start }, total: 1 });
    const before = JSON.stringify(input), next = normalizeJourneyPlan(input, rules), previous = old.normalize(input);
    assert.deepEqual(plain(next), plain(previous)); assert.deepEqual(Object.keys(next.work), Object.keys(previous.work)); assert.equal(JSON.stringify(input), before); checked++;
  }
  assert.equal(checked, 13440); t.diagnostic('Journey settings projections: ' + checked);
  for (const input of [undefined, null, {}, { first: null, second: null, work: null }]) assert.deepEqual(plain(normalizeJourneyPlan(input, rules)), plain(old.normalize(input)));
});

test('combined calculation matches every catalogue campus with automatic/manual housing, next-stage states, dates and work choices', t => {
  const automatic = models, manual = withoutHousing(); let checked = 0;
  for (const school of schools) for (const city of models.JSGStudyPlan.cities(school)) for (const ports of [manual, automatic]) for (const continuation of [{ enabled: false }, { enabled: true }, { enabled: true, type: 'college', school: 'college-0', city: 'Kyoto', months: 24, start: '2029-04', startMode: 'manual', fullTuition: 2600000, rent: 41000, living: 64000, transition: 0, transitionScope: 'exams' }, { enabled: true, type: 'university', school: 'university-12', city: 'Kyoto', months: 48, start: '2028-10', startMode: 'manual' }]) for (const careerPlan of [{ enabled: false }, { enabled: true, city: 'nagoya', regions: { field: 'software', specialty: 'embedded' } }, { enabled: true, city: 'kyoto', regions: { field: 'software', specialty: 'embedded' } }, { enabled: true, city: 'any', regions: { field: 'undecided', specialty: 'any' } }]) for (const start of ['', '2028-04', '2028-10']) {
    const answers = base(); answers.studyPlan = { ...answers.studyPlan!, school: school.id, city, start, months: school.id.startsWith('college-') ? 24 : school.id.startsWith('university-') ? 48 : 12, continuation };
    answers.careerPlan = careerPlan;
    answers.journeyPlan = { second: { moving: checked % 2 ? 20000 : null, setup: 80000 }, work: { months: [1, 3, 6, 12, 24][checked % 5], start: checked % 3 === 0 ? '2031-07' : '', rent: 70000, living: 60000, moving: 40000, setup: 200000 } };
    if (checked % 4 === 0) answers.studyPlan.funds = null;
    if (checked % 7 === 0) answers.studyPlan.tuition = null;
    compare(answers, ports); checked++;
  }
  assert.ok(checked > 1000); t.diagnostic('Catalogue combined journeys: ' + checked);
});

function stub(path: JourneyPath | null = null) {
  const budget: JourneyBudget = { complete: true, total: 1000000, totalLow: 900000, monthly: 100000, end: '2029-04', dateKnown: true, monthsLeft: 24 };
  const ports: JourneyModels = { ...withoutHousing(), JSGRouteBudget: { calculate: () => budget }, JSGStudyContinuation: { calculate: () => path }, JSGStudyCareer: { normalize: () => ({ enabled: true, city: 'Nagoya', regions: { field: 'software' } }) } };
  return { budget, ports };
}
test('one chosen post-study period, gap, reserve and funding shortfall are composed once and preserve range and source identities', () => {
  const { budget, ports } = stub(), answers = base();
  answers.journeyPlan = { work: { start: '2029-07', months: 6, rent: 70000, living: 60000, moving: 40000, setup: 200000 } };
  const value = compare(answers, ports)!;
  assert.equal(value.budget, budget); assert.equal(value.path, null); assert.equal(value.extraBase, 1320000); assert.equal(value.reserve, 198000);
  assert.equal(value.total, 2518000); assert.equal(value.totalLow, 2418000); assert.equal(value.fundingGap, 2018000); assert.equal(value.monthlySavings, 84084);
  assert.equal(value.work!.gapMonths, 3); assert.equal(value.work!.gap, 300000); assert.equal(value.end, '2030-01'); assert.equal(value.months, 21);
  assert.deepEqual(value.lines.map(line => line.key), ['rent', 'living', 'moving', 'setup', 'gap']);
  const path: JourneyPath = { status: 'ready', complete: true, total: 3000000, totalLow: 2700000, monthly: 120000, end: '2031-04', marker: 'original' };
  const next = base(); next.studyPlan!.continuation = { city: 'Osaka', start: '2029-04' }; next.journeyPlan = { second: { moving: 0, setup: 0 }, work: { start: '2031-04', months: 1, rent: 0, living: 0, moving: 0, setup: 0 } };
  const result = compare(next, stub(path).ports)!; assert.equal(result.path, path); assert.equal(result.total, 3000000); assert.equal(result.lines.some(line => line.key === 'gap'), false);
});

test('unknown/overlapping dates, unfinished continuation and missing work location or field never produce a complete total', () => {
  for (const path of [null, { status: 'choose', complete: false, total: null }, { status: 'dates', complete: false, total: null }, { status: 'overlap', complete: false, total: null, end: '2028-10' }] as const) for (const start of ['', '2028-10', '2099-12']) {
    const { ports } = stub(path); const answers = base(); answers.journeyPlan = { work: { start, months: 24 } };
    const value = compare(answers, ports)!; assert.equal(value.complete, false); assert.equal(value.fundingGap, null);
    if (path || start !== '') assert.equal(value.total, null);
  }
  const { ports } = stub(); ports.JSGStudyCareer = { normalize: () => ({ enabled: true, city: 'invalid-city', regions: { field: 'undecided' } }) };
  const result = compare(base(), ports)!; assert.deepEqual(result.missing.filter(item => item.key === 'location' || item.key === 'field'), [{ key: 'location', stage: 'work' }, { key: 'field', stage: 'work' }]); assert.equal(result.total, null);
});

test('guarded and invalid paths preserve early-return order without consulting unrelated models or creating stages', () => {
  const never = new Proxy({} as JourneyModels, { get() { throw Error('No model should be consulted'); } });
  for (const answers of [undefined, null, {}, { goal: 'work' }, { goal: 'study' }, { goal: 'study', studyPlan: { ...base().studyPlan!, confirmed: false } }]) assert.equal(calculateJourneyPlan(answers, never, rules), null);
  const calls: string[] = [], ports = stub().ports;
  ports.JSGStudyPlan = { schools() { calls.push('schools'); return []; } };
  ports.JSGRouteBudget = { calculate() { throw Error('No budget for unknown school'); } };
  ports.JSGStudyContinuation = { calculate() { calls.push('path'); return null; } };
  ports.JSGStudyCareer = { normalize() { throw Error('No career normalization after missing budget'); } };
  assert.equal(calculateJourneyPlan(base(), ports, rules), null); assert.deepEqual(calls, ['schools', 'path']);
});

test('live housing projection replaces manual move and utility overrides without mutating saved settings, or inventing a missing work stage', () => {
  const answers = base(); answers.careerPlan = { enabled: true, city: 'nagoya', regions: { field: 'software', specialty: 'embedded' } };
  answers.journeyPlan = { second: { city: 'Tokyo', moving: 1, setup: 2 }, work: { city: 'Tokyo', start: '2040-01', months: 6, rent: 1, living: 2, moving: 3, setup: 4 } };
  const value = compare(answers)!; const housing = value.housing.find(item => item.key === 'work')!;
  assert.equal(value.state.work.city, ''); assert.equal(value.state.work.start, ''); assert.equal(value.state.work.rent, housing.rent + housing.management);
  assert.equal(value.state.work.living, 56000 + housing.utilities); assert.equal(value.state.work.setup, housing.setup + housing.renewal); assert.equal(value.state.work.moving, housing.moving!.total);
  const { ports } = stub(); ports.JSGJourneyHousing = { project: () => ({ first: answers.studyPlan!, stages: [] }) };
  const pending = compare(answers, ports)!; assert.equal(pending.state.work.rent, null); assert.equal(pending.state.work.moving, null); assert.equal(pending.complete, false);
});

test('calculation reads current ports once in the original order, does not cache results, and retains unknown first-only dates', () => {
  const trace = () => {
    const calls: string[] = [], { budget, ports } = stub();
    ports.JSGRouteBudget = { calculate() { calls.push('budget'); return budget; } };
    ports.JSGStudyContinuation = { calculate() { calls.push('path'); return null; } };
    ports.JSGStudyCareer = { normalize() { calls.push('career'); return { enabled: false, city: '', regions: { field: 'undecided' } }; } };
    ports.JSGStudyPlan = { schools(catalog) { calls.push('schools'); assert.equal(catalog, ports.JSGGuideCatalog); return schools; } };
    const localRules: JourneyRules = { ...rules, city(value) { calls.push('city'); return rules.city(value); }, number(value) { calls.push('number'); return rules.number(value); } };
    return { calls, ports, budget, localRules };
  };
  const one = trace(), answers = freeze(base());
  const next = calculateJourneyPlan(answers, one.ports, one.localRules)!;
  assert.deepEqual(one.calls, ['schools', 'budget', 'path', 'city', 'number', 'number', 'city', 'number', 'number', 'number', 'number', 'career', 'city', 'number', 'number']);
  one.budget.total = 2000000; assert.equal(calculateJourneyPlan(answers, one.ports, rules)!.total, 2000000); assert.equal(next.total, 1000000);
  const blank = base(); blank.studyPlan!.start = ''; one.budget.dateKnown = false; one.budget.end = null;
  const undated = calculateJourneyPlan(blank, one.ports, rules)!; assert.equal(undated.total, 2000000); assert.equal(undated.datesReady, true); assert.equal(undated.end, null); assert.equal(undated.months, null);
});
