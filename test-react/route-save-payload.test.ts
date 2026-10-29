import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareRouteSave } from '../frontend/route/route-save-payload';
import type { RouteSaveContext, RouteSaveModels } from '../frontend/route/route-save-payload';

const context = (): RouteSaveContext => ({ recommendation: { title: 'Choose your basis', planKey: 'foundation', actions: [['Compare', 'move.html'], ['Plan', 'account.html#budget']] }, study: null, work: null, trip: null });
const budget = { version: 1, total: null, totalLow: 0, complete: false, missing: ['tuition'] };
const models = (): RouteSaveModels => ({
  JSGGuideCatalog: { cityLabel: city => city },
  JSGStudyPlan: { schools: () => [{ id: 'language-1', name: 'School' }], calculate: () => ({ ...budget, monthly: 41000 }) },
  JSGRouteMatcher: { match: () => ({ items: [{ id: 'language-1', kind: 'school' }] }) },
  JSGStudyCareer: { accountNote: () => 'Career plan', tasks: () => [], copy: { ru: { budget: 'Расчёт' }, en: { budget: 'Budget' }, jp: { budget: '概算' } } },
  JSGTripBudget: { calculate: () => ({ ...budget, route: { id: 'kyoto' } }) },
  JSGWorkBudget: { calculate: () => budget },
});
test('move payload preserves unknown/zero/nested answers, URLs, keys and explicit clock without live references', () => {
  const answers = { goal: 'move', budget: 0, targetDate: '', targetUnknown: true, note: { text: 'keep me' } }, ctx = context();
  const request = prepareRouteSave(answers, 'en', ctx, models(), '2026-10-29T00:00:00.000Z');
  answers.note.text = 'later'; ctx.recommendation = { ...ctx.recommendation, title: 'Changed' };
  assert.deepEqual(request.item.metadata.answers.note, { text: 'keep me' }); assert.equal(request.item.metadata.answers.budget, 0);
  assert.equal(request.item.metadata.url, 'personal-route.html?saved=move#result'); assert.equal(request.item.metadata.generatedAt, '2026-10-29T00:00:00.000Z');
  assert.equal(request.item.itemKey, 'personal:move'); assert.equal(request.item.title, 'Choose your basis');
  assert.deepEqual(request.tasks.map(item => item.itemKey), ['personal-route:move:foundation:1', 'personal-route:move:foundation:2']);
  assert.equal(request.item.metadata.studyBudget, undefined);
});
test('study payload uses existing calculators, official fees and bounded journey/housing projection', () => {
  const m = models(), ctx = context(), source = { url: 'https://school.example/fees', checked: '2026-10-29' };
  ctx.study = { title: 'School · 24 months', tasks: ['Apply', 'Prepare'] };
  m.JSGRouteBudget = { calculate: (_state, school) => { assert.equal(school?.id, 'language-1'); return { total: 10 }; } };
  m.JSGStudyContinuation = { calculate: () => ({ total: 20 }) };
  m.JSGJourneyPlan = { calculate: () => ({ version: 1, budget, path: { total: 30 }, total: null, totalLow: 0, housing: [{ key: 'first', city: 'Osaka', months: 24, monthly: 41000, total: 984000, catalogue: new Array(1000).fill('not duplicated') }], catalogue: 'not duplicated' }) };
  m.JSGSchoolFees = { quote: () => ({ status: 'available', option: { source }, version: 2, parts: { tuition: 123 }, total: 123, low: 120 }) };
  m.JSGStudyCareer.tasks = () => [{ category: 'personal-route', itemKey: 'personal-route:study:career:stage:1', title: 'Career', completed: false, dueDate: null }];
  const request = prepareRouteSave({ goal: 'study', studyPlan: { school: 'language-1', feeMode: 'official', continuation: { months: 24 } }, careerPlan: { enabled: true } }, 'ru', ctx, m);
  assert.deepEqual(request.item.metadata.studyBudget, budget); assert.deepEqual(request.item.metadata.studyPathBudget, { total: 30 });
  assert.deepEqual(request.item.metadata.journeyBudget, { version: 1, total: null, totalLow: 0, housing: [{ key: 'first', city: 'Osaka', months: 24, monthly: 41000, total: 984000 }] });
  assert.deepEqual(request.item.metadata.studyFees, { source, version: 2, parts: { tuition: 123 }, total: 123, low: 120 }); assert.equal(request.item.metadata.note, 'Career plan');
  assert.deepEqual(request.item.metadata.recommendations, [{ id: 'language-1', kind: 'school' }]);
  assert.deepEqual(request.tasks.map(item => item.itemKey), ['personal-route:study:language-1:stage:1', 'personal-route:study:language-1:stage:2', 'personal-route:study:career:stage:1']);
  assert.ok(Buffer.byteLength(JSON.stringify(request.item)) < 32768);
});
test('work/travel use controller titles/tasks, short budgets and no unrelated school recommendations', () => {
  for (const goal of ['work', 'travel'] as const) {
    const ctx = context(), tasks = [{ category: 'personal-route', itemKey: `personal-route:${goal}:plan:v1:1`, title: 'Prepare', completed: false, dueDate: null }];
    ctx[goal === 'travel' ? 'trip' : 'work'] = { title: `${goal} plan`, tasks };
    const request = prepareRouteSave({ goal, workPlan: {}, tripPlan: {} }, 'jp', ctx, models());
    assert.equal(request.item.title, `${goal} plan`); assert.deepEqual(request.tasks, tasks);
    assert.deepEqual(request.item.metadata[goal === 'travel' ? 'tripBudget' : 'workBudget'], budget);
    assert.deepEqual(request.item.metadata.recommendations, goal === 'travel' ? [{ id: 'kyoto', kind: 'route' }] : []);
    tasks[0]!.title = 'Edited'; assert.equal(request.tasks[0]!.title, 'Prepare'); assert.equal(request.item.metadata.studyBudget, undefined);
  }
});
test('English exploration clears generic school recommendations; manual/unavailable fees are not official', () => {
  const ctx = context(), m = models();
  assert.deepEqual(prepareRouteSave({ goal: 'study', studyTarget: 'university', studyTeaching: 'english' }, 'en', ctx, m).item.metadata.recommendations, []);
  ctx.study = { title: 'School', tasks: [] };
  for (const feeMode of ['manual', 'official']) {
    m.JSGSchoolFees = { quote: () => ({ status: 'unavailable', option: { source: {} }, version: 1, parts: {}, total: 0, low: 0 }) };
    assert.equal(prepareRouteSave({ goal: 'study', studyPlan: { school: 'language-1', feeMode } }, 'en', ctx, m).item.metadata.studyFees, undefined);
  }
});
test('invalid or unserializable answers fail before any account write rather than inventing a goal', () => {
  const circular: Record<string, unknown> = { goal: 'move' }; circular.self = circular;
  for (const value of [null, [], { goal: 'invalid' }, { goal: 'study', studyPlan: {} }, circular]) assert.throws(() => prepareRouteSave(value, 'ru', context(), models()));
});
