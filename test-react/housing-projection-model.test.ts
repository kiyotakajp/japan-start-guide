import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from '../test/helpers/study-budget-source.js';
import { createContext, runInContext, runInNewContext } from 'node:vm';
import { projectJourneyHousing } from '../frontend/route/housing-projection-model';
import type { HousingProjectionAnswers, HousingProjectionModels, HousingProjectionStages, HousingProjectionStudy, HousingProjectionContinuation, HousingProjectionSchool } from '../frontend/route/housing-projection-model';
import { calculateJourneyHousingStage, calculateJourneyMoving, journeyHousingDuration } from '../frontend/route/housing-stage-model';
import type { HousingStageModels, HousingStagePolicy, JourneyMovingPolicy } from '../frontend/route/housing-stage-model';

const read = (file: string) => readFile(new URL('../' + file, import.meta.url), 'utf8');
const frozen = runInNewContext(await read('test-react/fixtures/housing-projection-reference.js')) as (models: HousingProjectionModels, stages: HousingProjectionStages) => (answers: HousingProjectionAnswers) => ReturnType<typeof projectJourneyHousing>;
const plain = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const freeze = <T,>(value: T): T => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };
const context = createContext({});
for (const name of ['guide-catalog', 'institution-data', 'college-data', 'school-fees', 'school-profiles', 'tuition-estimate', 'study-plan', 'route-budget', 'study-continuation', 'housing-data', 'journey-plan', 'journey-housing']) runInContext(await read(`assets/js/${name}.js`), context);
type Models = HousingProjectionModels & HousingStageModels & { JSGStudyPlan: HousingProjectionModels['JSGStudyPlan'] & { cities: (school: HousingProjectionSchool) => string[] } };
const models = context as unknown as Models;
const oldStages = (runInNewContext(await read('test-react/fixtures/housing-stage-reference.js')) as (root: HousingStageModels) => HousingProjectionStages & { groups: JourneyMovingPolicy['groups']; source: string; osakaDorm: HousingStagePolicy['osakaDorm'] })(models);
const stagePolicy: HousingStagePolicy = { osakaDorm: oldStages.osakaDorm, moving: (from, to, start) => calculateJourneyMoving(from, to, start, oldStages) };
const stagesModel: HousingProjectionStages = { duration: journeyHousingDuration, stage: value => calculateJourneyHousingStage(value, models, stagePolicy) };
const oldProject = frozen(models, oldStages);
const schools = models.JSGStudyPlan.schools(models.JSGGuideCatalog);
const selected = (prefix: string) => { const school = schools.find(item => item.id.startsWith(prefix)); assert.ok(school); return school; };
const firstSchool = selected('language-'), college = selected('college-'), university = selected('university-');
function base(school = firstSchool): HousingProjectionAnswers {
  return { studyPlan: { school: school.id, city: models.JSGStudyPlan.cities(school)[0]!, confirmed: true, months: 12, start: '2028-04', housing: 'dorm', rent: 123, living: 64000, setup: 123, tuition: 780000, feeMode: 'manual', feeOption: 'invoice', flight: 80000, reserve: 15, funds: 1500000, residenceCity: 'Osaka', budgetOptions: { arrivalMonths: 3 }, marker: 'retained' } };
}
function compare(answers: HousingProjectionAnswers, ports = models, stages = stagesModel) {
  freeze(answers); const before = JSON.stringify(answers);
  const next = projectJourneyHousing(answers, ports, stages), previous = frozen(ports, stages)(answers);
  assert.deepEqual(plain(next), plain(previous)); assert.deepEqual(Object.keys(next), Object.keys(previous));
  assert.deepEqual(Object.keys(next.first), Object.keys(previous.first)); assert.equal(JSON.stringify(answers), before);
  assert.notEqual(next.first, answers.studyPlan); assert.notEqual(next.first.budgetOptions, answers.studyPlan.budgetOptions);
  return next;
}

test('cross-stage projection matches the frozen model across every catalogue campus, housing choice, continuation, living mode, date and work buffer', t => {
  let checked = 0;
  for (const school of schools) for (const city of models.JSGStudyPlan.cities(school)) for (const housing of ['dorm', 'share', 'apartment']) for (const next of [null, { enabled: false }, { enabled: true }, { enabled: true, school: college.id, city: models.JSGStudyPlan.cities(college)[0]!, type: 'college', months: 24, start: '2030-04', startMode: 'manual' }, { enabled: true, school: university.id, city: models.JSGStudyPlan.cities(university)[0]!, type: 'university', months: 48, start: '2030-04', startMode: 'manual', transitionScope: 'exams', transition: 5000 }]) for (const workMonths of [undefined, '1', 3, 6, 12, 24, 2]) {
    const answers = base(school); answers.studyPlan.city = city; answers.studyPlan.housing = housing; answers.studyPlan.start = checked % 2 ? '' : '2028-04';
    answers.studyPlan.months = [12, 24, 48][checked % 3]!;
    answers.studyPlan.continuation = next;
    if (checked % 3 === 0) answers.studyPlan.budgetOptions = { livingParts: { food: 30000, utilities: 8000, other: 26000 }, marker: 'categories' };
    else if (checked % 3 === 1) answers.studyPlan.living = null;
    answers.journeyPlan = { first: { housing }, second: { housing: checked % 2 ? 'share' : '' }, work: { months: workMonths, housing: checked % 2 ? 'dorm' : '' } };
    answers.careerPlan = checked % 4 === 0 ? { enabled: false, city: 'Tokyo' } : { enabled: true, city: checked % 4 === 1 ? 'Tokyo' : checked % 4 === 2 ? city : 'not-a-city' };
    freeze(answers); const before = JSON.stringify(answers);
    assert.deepEqual(plain(projectJourneyHousing(answers, models, stagesModel)), plain(oldProject(answers)));
    assert.equal(JSON.stringify(answers), before); checked++;
  }
  assert.ok(checked > 1000); t.diagnostic('Catalogue housing-route projections: ' + checked);
});

test('projected fixed degree duration clears only stale tuition selections, leaving saved answers and matching-duration invoices intact', () => {
  for (const [school, months] of [[college, 24], [university, 48]] as const) {
    const answers = base(school), next = compare(answers);
    assert.equal(next.first.months, months); assert.equal(next.first.tuition, null); assert.equal(next.first.feeMode, ''); assert.equal(next.first.feeOption, '');
    assert.equal(answers.studyPlan.months, 12); assert.equal(answers.studyPlan.tuition, 780000);
    const same = base(school); same.studyPlan.months = months;
    const projected = compare(same); assert.equal(projected.first.tuition, 780000); assert.equal(projected.first.feeMode, 'manual');
    assert.equal(projected.first.residenceCity, ''); assert.equal(same.studyPlan.residenceCity, 'Osaka');
  }
});

test('aggregate and categorized living replace utilities once without mutating nested saved parts or counting upfront twice', () => {
  for (const living of [null, undefined, '', 0, '7000', 8000, 64000, '100000', 'invalid']) {
    const answers = base(); answers.studyPlan.living = living;
    const value = compare(answers), home = value.stages[0]!;
    assert.equal(value.first.living, Math.max(0, (models.JSGHousingData.money(living) ?? 64000) - 8000) + home.utilities);
    assert.equal(value.first.rent, home.rent + home.management); assert.equal(value.first.setup, home.setup + home.renewal);
  }
  const answers = base(); answers.studyPlan.budgetOptions = { livingParts: { food: 31000, utilities: 8000, transport: 5000 }, buffer: 2 }; answers.studyPlan.living = 87000;
  const value = compare(answers), parts = value.first.budgetOptions!.livingParts;
  assert.equal(parts!.utilities, value.stages[0]!.utilities); assert.equal(parts!.food, 31000); assert.equal(value.first.living, 87000);
  assert.notEqual(parts, answers.studyPlan.budgetOptions.livingParts); assert.equal(answers.studyPlan.budgetOptions.livingParts!.utilities, 8000);
});

function withNext(scope?: string): HousingProjectionAnswers {
  const value = base(); value.studyPlan.continuation = { enabled: true, school: college.id, city: models.JSGStudyPlan.cities(college)[0]!, type: 'college', months: 24, start: '2030-04', startMode: 'manual', transition: 155000, ...(scope ? { transitionScope: scope } : {}) };
  value.careerPlan = { enabled: true, city: 'Tokyo' }; return value;
}
test('continuation scope, automatic dates and post-study start preserve live model rules without changing original transition costs', () => {
  for (const scope of [undefined, 'old', 'exams']) {
    const answers = withNext(scope), value = compare(answers);
    assert.deepEqual(value.stages.map(stage => stage.key), ['first', 'second', 'work']);
    assert.equal(value.first.continuation!.transition, scope === 'exams' ? 155000 : null); assert.equal(answers.studyPlan.continuation!.transition, 155000);
    assert.notEqual(value.first.continuation, answers.studyPlan.continuation);
    assert.equal(value.stages[2]!.start, value.stages[1]!.end); assert.equal(value.stages[2]!.months, 3);
  }
  const automatic = withNext(); automatic.studyPlan.continuation!.startMode = 'auto';
  const value = compare(automatic); assert.equal(value.stages[1]!.start, '2029-04'); assert.equal(automatic.studyPlan.continuation!.start, '2030-04');
});

test('missing next school and invalid work city never create a phantom stage or date; direct-study work follows its actual final stage', () => {
  const pending = base(); pending.studyPlan.continuation = { enabled: true }; pending.careerPlan = { enabled: true, city: 'Tokyo' };
  const value = compare(pending); assert.deepEqual(value.stages.map(stage => stage.key), ['first', 'work']); assert.equal(value.stages[1]!.start, ''); assert.equal(value.stages[1]!.end, null);
  const unknown = withNext(); unknown.careerPlan!.city = 'retired-or-invalid-city'; assert.deepEqual(compare(unknown).stages.map(stage => stage.key), ['first', 'second']);
  const direct = base(university); direct.careerPlan = { enabled: true, city: direct.studyPlan.city };
  const same = compare(direct); assert.deepEqual(same.stages.map(stage => stage.key), ['first', 'work']); assert.equal(same.stages[1]!.start, same.stages[0]!.end); assert.equal(same.stages[1]!.moving!.total, 0);
  const undated = base(); undated.studyPlan.start = ''; undated.careerPlan = { enabled: true, city: 'Tokyo' };
  assert.equal(compare(undated).stages[1]!.start, ''); assert.equal(undated.studyPlan.start, '');
});

test('work-buffer coercion and optional settings preserve defaults, zero/truthiness and original callback order', () => {
  for (const months of [null, undefined, '', 0, '1', '3', '6', '12', '24', 2, 'invalid']) {
    const answers = base(); answers.careerPlan = { enabled: true, city: 'Tokyo' }; answers.journeyPlan = { work: { months } };
    const value = compare(answers); assert.equal(value.stages.at(-1)!.months, [1, 3, 6, 12, 24].includes(Number(months)) ? Number(months) : 3);
  }
  const trace = () => {
    const calls: string[] = [];
    const ports: HousingProjectionModels = { ...models, JSGStudyPlan: { schools(catalog) { calls.push('catalogue'); assert.equal(catalog, models.JSGGuideCatalog); return schools; } },
      JSGHousingData: { ...models.JSGHousingData, money(value) { calls.push('money'); return models.JSGHousingData.money(value); }, cityKey(value) { calls.push('city'); return models.JSGHousingData.cityKey(value); } },
      JSGStudyContinuation: { eligible(first) { calls.push('eligible'); assert.equal(first.residenceCity, ''); return true; }, normalize(value, first) { calls.push('normalize'); assert.equal(first.setup, 1); return { ...value, school: college.id, city: 'Osaka', months: 24, start: '2030-04' }; } } };
    const hooks: HousingProjectionStages = { duration(school) { calls.push('duration'); return journeyHousingDuration(school); }, stage(input) { calls.push(input.key + ':' + String(input.start)); const result = stagesModel.stage(input); return { ...result, setup: 1, renewal: 0 }; } };
    return { calls, ports, hooks };
  };
  const next = trace(), old = trace();
  const args = withNext(); args.journeyPlan = { work: { months: { valueOf() { return 6; } } } };
  assert.deepEqual(plain(projectJourneyHousing(args, next.ports, next.hooks)), plain(frozen(old.ports, old.hooks)(args))); assert.deepEqual(next.calls, old.calls);
  assert.deepEqual(next.calls, ['catalogue', 'duration', 'first:2028-04', 'money', 'eligible', 'normalize', 'second:2030-04', 'money', 'city', 'work:2032-04']);
});

test('absent or null optional branches keep the first stage only, preserve unknown fields and clone its budget envelope', () => {
  for (const budgetOptions of [undefined, null, {}, { livingParts: null }, { livingParts: {} }]) for (const journeyPlan of [undefined, null, {}, { first: null, second: null, work: null }]) for (const careerPlan of [undefined, null, { enabled: false }]) {
    const answers = base(); answers.studyPlan.budgetOptions = budgetOptions; answers.journeyPlan = journeyPlan; answers.careerPlan = careerPlan;
    const value = compare(answers); assert.deepEqual(value.stages.map(stage => stage.key), ['first']); assert.equal(value.first.marker, 'retained');
  }
});

test('catalogue, continuation normalization and stage ports are read afresh, retaining normalization extras rather than caching or reimplementing them', () => {
  const answers = withNext(), seen: HousingProjectionStudy[] = [];
  const normalized: HousingProjectionContinuation = { enabled: true, school: college.id, city: 'Osaka', months: 24, start: '', transition: 123, transitionScope: 'exams', living: 64000, budgetOptions: { livingParts: { utilities: 8000, food: 40000 } }, missingSchool: true };
  const ports: HousingProjectionModels = { ...models, JSGStudyContinuation: { eligible: () => true, normalize(_value, first) { seen.push(first); return normalized; } } };
  freeze(answers); freeze(normalized);
  const value = projectJourneyHousing(answers, ports, stagesModel);
  assert.equal(seen[0], value.first); assert.equal(value.first.continuation!.missingSchool, true); assert.equal(value.first.continuation!.transition, 123);
  assert.equal(value.first.continuation!.budgetOptions!.livingParts!.utilities, value.stages[1]!.utilities);
  assert.equal(normalized.budgetOptions!.livingParts!.utilities, 8000); assert.notEqual(value.first.continuation, normalized);
  assert.equal(value.stages[2]!.start, '');
  ports.JSGStudyContinuation = { eligible: () => false, normalize() { throw Error('Must not normalize ineligible first stage'); } };
  assert.deepEqual(projectJourneyHousing(answers, ports, stagesModel).stages.map(stage => stage.key), ['first', 'work']);
  ports.JSGStudyPlan = { schools: () => [{ ...university, id: firstSchool.id }] };
  const changed = projectJourneyHousing(answers, ports, { ...stagesModel, duration: school => school?.name === university.name ? 48 : null });
  assert.equal(changed.first.months, 48);
});
