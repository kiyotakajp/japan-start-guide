import test from 'node:test';
import assert from 'node:assert/strict';
import { changedAnswerPatch, educationStudyPatch, knownAnswerPatch, preparationPatch, questionnaireProfile, questionnaireFields } from '../frontend/route/questionnaire-policy';
import type { QuestionnaireField, QuestionnaireProfile } from '../frontend/route/questionnaire-policy';
import { createQuestionnaireRuntime } from '../frontend/route/questionnaire-runtime';
import type { QuestionnaireRuntimePorts } from '../frontend/route/questionnaire-runtime';
import type { QuestionId } from '../frontend/route/questionnaire';
import type { CollectedAnswers } from '../frontend/route/answers';

const collected = (): CollectedAnswers => ({ goal: 'work', age: 'unknown', city: 'any', companions: 'unknown', education: 'unknown', educationBasis: '', educationWorkTarget: '', educationInstitution: '', japanese: 'n2', english: 'unknown', studyTeaching: 'any', studyTarget: 'undecided', workTarget: 'company', workSector: 'undecided', languagePath: '', experience: 'unknown', travelStyle: 'any', tripDays: null, tripDaysUnknown: true, budget: 0, budgetUnknown: false, targetDate: '', targetUnknown: true });
function fixture() {
  const values: Partial<Record<QuestionnaireField, string>> = { goal: 'work', workTarget: 'company', studyTarget: 'university', japanese: 'n2', education: 'bachelor', languagePath: 'school', languageSchool: 'language-10:Kyoto', languageSchoolCity: 'Kyoto', educationBasis: 'reviewed', educationWorkTarget: 'company', educationInstitution: 'university-1:Tokyo', studyTeaching: 'japanese', english: 'advanced' };
  const trace: string[] = [], drafts: object[] = [], profiles: QuestionnaireProfile[] = [], completed: CollectedAnswers[] = [];
  const state = { active: true, nativeValid: true, prepValid: true, educationValid: true, valid: true, current: 'goal' as QuestionId, reads: 0 };
  const questions: QuestionId[] = ['goal', 'workTarget', 'japanese', 'education', 'age', 'city', 'targetDate', 'budget', 'companions'];
  const ports: QuestionnaireRuntimePorts = {
    active: () => state.active, values: () => values, patch: patch => { trace.push('patch'); Object.assign(values, patch); },
    profile: profile => { trace.push('profile'); profiles.push(profile); }, advice: () => { trace.push('advice'); }, nativeValid: () => { trace.push('native'); return state.nativeValid; },
    quiz: { render() { trace.push('render'); }, restore(question) { state.current = question; trace.push(`restore:${question}`); }, reset() { state.current = 'goal'; trace.push('reset'); }, current: () => state.current,
      go(delta) { state.current = questions[Math.max(0, Math.min(questions.length - 1, questions.indexOf(state.current) + delta))]!; trace.push(`go:${delta}`); }, last: () => state.current === 'companions', focus() { trace.push('focus'); }, invalidFocus() { trace.push('invalid-focus'); },
      validatePreparation: () => { trace.push('preparation'); return state.prepValid; }, validateEducation: () => { trace.push('education'); return state.educationValid; } },
    clearError: () => { trace.push('clear'); }, invalid: () => { trace.push('invalid'); }, draft: () => { trace.push('draft'); drafts.push({ ...values, question: state.current }); }, links: () => { trace.push('links'); },
    answers: () => { state.reads++; return collected(); }, valid: () => state.valid, complete: answers => { completed.push(answers); }, prefersEnglish: () => values.studyTeaching === 'english' || values.studyTeaching === 'both',
    change: field => { trace.push(`native-change:${field}`); runtime.change(field); },
  };
  const runtime = createQuestionnaireRuntime(ports); return { runtime, ports, values, state, trace, drafts, profiles, completed };
}

test('dependent-answer edits match the previous clearing rules for all native fields, including form-level unknown actions', () => {
  for (const name of [...questionnaireFields, undefined, '__proto__', 'other']) {
    const reference: Record<string, string> = {};
    if (['goal', 'studyTarget', 'workTarget', 'education'].includes(name ?? '')) Object.assign(reference, { educationBasis: '', educationInstitution: '' });
    if (['goal', 'workTarget'].includes(name ?? '')) reference.educationWorkTarget = '';
    if (name === 'budget') reference.budgetUnknown = 'false'; if (name === 'tripDays') reference.tripDaysUnknown = 'false'; if (name === 'targetDate') reference.targetUnknown = 'false';
    if (['goal', 'studyTarget', 'workTarget', 'workSector'].includes(name ?? '')) Object.assign(reference, { languagePath: '', languageSchool: '', languageSchoolCity: '' });
    if (name === 'workTarget') reference.workSector = 'undecided'; assert.deepEqual(changedAnswerPatch(name), reference);
  }
  assert.deepEqual(knownAnswerPatch(undefined), {}); assert.deepEqual(changedAnswerPatch('japanese'), {}); assert.deepEqual(changedAnswerPatch('studyTeaching'), {});
});

test('profile projection preserves every prior disabled/required rule without modifying answers', () => {
  let checked = 0;
  for (const goal of ['', 'study', 'work', 'move', 'travel']) for (const studyTarget of ['', 'undecided', 'language', 'college', 'university']) for (const workTarget of ['', 'company', 'ssw', 'student']) {
    const answers = { goal, studyTarget, workTarget }, before = structuredClone(answers), profile = questionnaireProfile(answers), controls = Object.fromEntries(profile.controls.map(field => [field.name, field]));
    const travel = goal === 'travel', study = goal === 'study'; assert.equal(profile.travel, travel); assert.equal(controls.studyTarget!.disabled, !study); assert.equal(controls.studyTarget!.required, false);
    assert.equal(controls.workTarget!.disabled, goal !== 'work'); assert.equal(controls.workSector!.disabled, goal !== 'work' || workTarget !== 'ssw');
    assert.equal(controls.experience!.required, !travel && !study); assert.equal(controls.age!.disabled, travel);
    for (const name of ['english', 'studyTeaching']) assert.equal(controls[name]!.required, study && studyTarget !== 'language');
    assert.deepEqual(answers, before); checked++;
  }
  assert.equal(checked, 100);
});

test('education and preparation handoffs keep chosen schools and never infer an English course from proficiency', () => {
  const answers = { goal: 'work', workTarget: 'company', studyTeaching: '', english: 'advanced', languageSchool: 'language-10:Kyoto' };
  for (const target of ['college', 'university']) assert.deepEqual(educationStudyPatch(target, answers), { educationWorkTarget: 'company', educationBasis: '', educationInstitution: '', goal: 'study', studyTarget: target, studyTeaching: 'japanese', english: 'advanced' });
  for (const invalid of [null, {}, 'language', 'other']) assert.equal(educationStudyPatch(invalid, answers), null);
  assert.equal(educationStudyPatch('college', { ...answers, goal: 'travel' }), null); assert.equal(educationStudyPatch('college', { ...answers, workTarget: 'ssw' }), null);
  assert.deepEqual(preparationPatch('school', answers), { languagePath: 'school' }); assert.deepEqual(preparationPatch('skip', { ...answers, studyTarget: 'language' }), { languagePath: 'skip', languageSchool: '', studyTarget: 'undecided' });
});

test('one explicit change reconciles dependencies, renders and saves once; rendering never saves or chooses answers', () => {
  const f = fixture(), original = { ...f.values }; f.runtime.profile(); assert.deepEqual(f.values, original); assert.equal(f.drafts.length, 0);
  f.trace.length = 0; f.runtime.change('workTarget'); assert.equal(f.values.workSector, 'undecided'); assert.equal(f.values.languagePath, ''); assert.equal(f.values.educationInstitution, '');
  assert.deepEqual(f.trace, ['patch', 'profile', 'advice', 'render', 'clear', 'draft', 'links']); assert.equal(f.drafts.length, 1);
  Object.assign(f.values, original); f.runtime.change('japanese'); assert.equal(f.values.languageSchool, original.languageSchool); assert.equal(f.values.languagePath, 'school');
});

test('typed zero/unknown handling distinguishes input events from an explicit form-level unknown action', () => {
  const f = fixture(); Object.assign(f.values, { budget: '0', budgetUnknown: 'true', targetDate: '', targetUnknown: 'true' });
  f.runtime.input('budget'); assert.equal(f.values.budget, '0'); assert.equal(f.values.budgetUnknown, 'false'); assert.equal(f.drafts.length, 1);
  f.runtime.change(); assert.equal(f.values.targetUnknown, 'true'); assert.equal(f.values.targetDate, '');
  f.runtime.input('targetDate'); assert.equal(f.values.targetUnknown, 'false'); assert.equal(f.values.targetDate, '');
});

test('validation keeps preparation, education and native-field priority; blocked navigation never saves', () => {
  const f = fixture(); f.state.prepValid = false; assert.equal(f.runtime.advance(), false); assert.deepEqual(f.trace, ['preparation']);
  f.trace.length = 0; f.state.prepValid = true; f.state.educationValid = false; assert.equal(f.runtime.advance(), false); assert.deepEqual(f.trace, ['preparation', 'education']);
  f.trace.length = 0; f.state.educationValid = true; f.state.nativeValid = false; assert.equal(f.runtime.advance(), false); assert.deepEqual(f.trace, ['preparation', 'education', 'native', 'invalid', 'invalid-focus']); assert.equal(f.drafts.length, 0);
});

test('forward/back and final completion reuse the quiz and capture one validated answer snapshot', () => {
  const f = fixture(); assert.equal(f.runtime.back(), false); assert.equal(f.drafts.length, 0);
  f.runtime.advance(); assert.equal(f.state.current, 'workTarget'); assert.equal(f.drafts.length, 1); f.runtime.back(); assert.equal(f.state.current, 'goal');
  f.state.current = 'companions'; f.state.valid = false; assert.equal(f.runtime.advance(), false); assert.equal(f.state.current, 'goal'); assert.equal(f.completed.length, 0);
  f.state.current = 'companions'; f.state.valid = true; f.state.reads = 0; assert.equal(f.runtime.advance(), true); assert.equal(f.state.reads, 1); assert.equal(f.completed.length, 1); assert.equal(f.completed[0]!.budget, 0);
});

test('preparation actions retain native change delivery, cannot bypass education, and accept only explicit known actions', () => {
  const f = fixture(); const original = { ...f.values }; assert.equal(f.runtime.preparation({ toString() { throw Error('Must not coerce'); } }), false); assert.deepEqual(f.values, original);
  f.state.educationValid = false; assert.equal(f.runtime.preparation('school'), false); assert.equal(f.drafts.length, 0);
  f.state.educationValid = true; f.state.prepValid = false; assert.equal(f.runtime.preparation('school'), true); assert.equal(f.state.current, 'languageSchool'); assert.equal(f.values.languageSchool, original.languageSchool);
  assert.equal(f.runtime.preparation('english'), true); assert.equal(f.values.studyTeaching, 'english'); assert.equal(f.state.current, 'studyTeaching'); assert.equal(f.trace.filter(value => value === 'native-change:studyTeaching').length, 1);
});

test('education-to-work intent is retained with a real college/university handoff and existing language choices', () => {
  const f = fixture(); assert.equal(f.runtime.educationStudy('college'), true); assert.equal(f.values.goal, 'study'); assert.equal(f.values.educationWorkTarget, 'company'); assert.equal(f.values.languageSchool, 'language-10:Kyoto'); assert.equal(f.state.current, 'educationInstitution');
  const english = fixture(); english.values.studyTeaching = 'english'; english.runtime.educationStudy('university'); assert.equal(english.state.current, 'studyTeaching');
  const invalid = fixture(); invalid.values.workTarget = 'ssw'; assert.equal(invalid.runtime.educationStudy('college'), false); assert.equal(invalid.drafts.length, 0);
});

test('inactive or retired coordinators cannot edit, navigate, complete or save; restoration may still project inactive profiles', () => {
  const f = fixture(); f.state.active = false; const original = { ...f.values };
  assert.equal(f.runtime.change('goal'), false); assert.equal(f.runtime.input('budget'), false); assert.equal(f.runtime.advance(), false); assert.equal(f.runtime.back(), false); assert.equal(f.runtime.preparation('english'), false); assert.equal(f.runtime.educationStudy('college'), false); assert.deepEqual(f.values, original);
  f.runtime.profile(); assert.equal(f.profiles.length, 1); assert.equal(f.drafts.length, 0); f.runtime.destroy(); f.state.active = true; f.trace.length = 0;
  f.runtime.profile(); f.runtime.change('goal'); f.runtime.advance(); assert.deepEqual(f.trace, []);
});
