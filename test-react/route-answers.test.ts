import test from 'node:test';
import assert from 'node:assert/strict';
import { collectAnswers, validAnswers } from '../frontend/route/answers';
import type { AnswerModels, AnswerOptions, FormValues } from '../frontend/route/answers';

const models: AnswerModels = {
  JSGGuideCatalog: {},
  JSGWorkGuide: { normalize: a => ({ workTarget: ['company', 'ssw'].includes(a.workTarget ?? '') ? a.workTarget! : 'undecided', workSector: a.workTarget === 'ssw' && a.workSector === 'care' ? 'care' : 'undecided' }) },
  JSGRouteQuiz: {
    selectedSchool: value => value === 'language-1:Kyoto' ? { value, city: 'Kyoto', school: { id: 'language-1' } } : null,
    selectedInstitution: (value, type) => value === `${type}-2:Tokyo` ? { value, city: 'Tokyo', school: { id: `${type}-2` } } : null,
  },
  JSGStudyPlan: { normalize: state => ({ ...state, version: 2, funds: 123, tuition: null }) },
  JSGStudyCareer: { normalize: state => ({ ...state, city: '' }) },
  JSGStudyContinuation: { normalize: state => ({ ...state, months: state.type === 'university' ? 48 : 24 }) },
};
const base: FormValues = { goal: 'study', age: '20-29', city: 'kyoto', companions: 'solo', education: 'bachelor', japanese: 'n3', studyTarget: 'college', studyTeaching: 'japanese', english: 'unknown', budget: '0', targetDate: '2028-04', tripDays: '7' };
const options: AnswerOptions = { city: ['kyoto', 'tokyo', 'any'], companions: ['solo', 'unknown'], age: ['20-29', 'unknown'], education: ['bachelor', 'school', 'school9', 'unknown'], japanese: ['none', 'n3', 'unknown'], experience: ['none', 'unknown'], travelStyle: ['classic', 'any'] };
test('answer normalization retains zero, unknowns and independent languages without changing the source', () => {
  const raw = { ...base, workTarget: 'company', workSector: 'care', languagePath: 'school', languageSchool: 'language-1:Kyoto' }, before = JSON.stringify(raw);
  const answers = collectAnswers(raw, models);
  assert.equal(answers.budget, 0); assert.equal(answers.budgetUnknown, false); assert.equal(answers.studyTeaching, 'japanese');
  assert.equal(answers.workSector, 'undecided'); assert.equal(answers.studyPlan?.school, 'language-1'); assert.equal(JSON.stringify(raw), before);
  const unknown = collectAnswers({ ...raw, budgetUnknown: 'true', targetUnknown: 'true', tripDaysUnknown: 'true' }, models);
  assert.equal(unknown.budget, null); assert.equal(unknown.targetDate, ''); assert.equal(unknown.tripDays, null);
  assert.equal(collectAnswers({ ...base, studyTeaching: '', english: 'advanced' }, models).studyTeaching, 'any', 'proficiency does not choose a teaching language');
  assert.equal(collectAnswers({ ...base, goal: 'travel', languagePath: 'school', languageSchool: 'language-1:Kyoto' }, models).studyPlan, undefined);
});
test('only a real school/campus matching the explicit destination confirms the first stage', () => {
  for (const languageSchool of ['', 'later', 'language-1:Tokyo', 'language-999:Kyoto']) assert.equal(collectAnswers({ ...base, languagePath: 'school', languageSchool }, models).studyPlan, undefined);
  assert.equal(collectAnswers({ ...base, city: 'tokyo', languagePath: 'school', languageSchool: 'language-1:Kyoto' }, models).studyPlan, undefined);
  assert.equal(collectAnswers({ ...base, languagePath: 'skip', languageSchool: 'language-1:Kyoto' }, models).languageSchool, undefined);
});
test('college/university handoffs preserve an earlier language school and use existing model adapters', () => {
  for (const studyTarget of ['college', 'university']) {
    const values = { ...base, studyTarget, educationWorkTarget: 'company', educationInstitution: `${studyTarget}-2:Tokyo` };
    const direct = collectAnswers(values, models);
    assert.equal(direct.studyPlan?.school, `${studyTarget}-2`); assert.equal(direct.studyPlan?.months, studyTarget === 'university' ? 48 : 24);
    const withSchool = collectAnswers({ ...values, languagePath: 'school', languageSchool: 'language-1:Kyoto' }, models);
    assert.equal(withSchool.studyPlan?.school, 'language-1'); assert.equal(withSchool.studyPlan?.city, 'Kyoto');
    assert.equal(withSchool.studyPlan?.continuation?.school, `${studyTarget}-2`); assert.equal(withSchool.careerPlan?.enabled, true);
    const blocked = collectAnswers({ ...values, education: 'school9' }, models);
    assert.equal(blocked.studyPlan, undefined, 'missing secondary education is not upgraded by choosing a college');
  }
});
// Frozen base-envelope rules from the previous host. Nested saved settings remain untouched.
function reference(value: Record<string, unknown>) {
  const groups = ['city', 'companions', ...(value.goal === 'travel' ? ['travelStyle'] : ['age', 'education', 'japanese', ...(value.goal === 'study' ? [] : ['experience'])])];
  return ['study', 'work', 'move', 'travel'].includes(String(value.goal)) && groups.every(group => options[group]?.some(id => id === value[group]))
    && (value.budget === null && value.budgetUnknown === true || typeof value.budget === 'number' && Number.isSafeInteger(value.budget) && value.budget >= 0 && value.budget <= 50000000)
    && (value.targetDate === '' && value.targetUnknown === true || typeof value.targetDate === 'string' && /^20\d{2}-(0[1-9]|1[0-2])$/.test(value.targetDate))
    && (value.goal !== 'travel' || value.tripDays === null && value.tripDaysUnknown === true || typeof value.tripDays === 'number' && Number.isInteger(value.tripDays) && value.tripDays >= 1 && value.tripDays <= 60);
}
test('typed saved-answer validation matches the old envelope across bounds, unknown flags and legacy education', () => {
  let checked = 0;
  for (const goal of ['study', 'work', 'move', 'travel', 'invalid']) for (const budget of [null, 0, -1, 50000000, 50000001, .5, '100', NaN])
    for (const budgetUnknown of [true, false]) for (const targetDate of ['', '2028-04', '2028-13', 'bad']) for (const targetUnknown of [true, false])
      for (const tripDays of [null, 1, 60, 61, 0, '7']) for (const tripDaysUnknown of [true, false]) {
        const value = { goal, budget, budgetUnknown, targetDate, targetUnknown, tripDays, tripDaysUnknown, age: '20-29', city: 'kyoto', companions: 'solo', education: 'school', japanese: 'n3', experience: 'none', travelStyle: 'classic', studyPlan: { custom: 'retained' } };
        assert.equal(validAnswers(value, options), reference(value)); checked++;
      }
  assert.equal(checked, 7680);
  for (const value of [null, undefined, [], 'not JSON', 5]) assert.equal(validAnswers(value, options), false);
});
