import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { quizCopy } from '../frontend/route/quiz-copy';
import { quizSchoolChoices, selectedQuizSchool, selectedQuizInstitution } from '../frontend/route/quiz-models';
import type { QuizModels, QuizSchool } from '../frontend/route/quiz-models';

function fixture() {
  const language: QuizSchool = Object.freeze({ id: 'language', type: 'language', fees: { years: [1, 2] }, custom: 'keep' });
  const college: QuizSchool = Object.freeze({ id: 'college', type: 'college' }), university: QuizSchool = Object.freeze({ id: 'university', type: 'university' });
  let schools: readonly QuizSchool[] = [language, college, university];
  const catalogue: QuizModels['JSGGuideCatalog'] = { schoolCities: school => school === language ? ['Tokyo', 'Osaka'] : ['Kyoto'],
    campusName: school => school.id, campusUrl: () => 'https://school.example', cityLabel: city => city };
  const models: QuizModels = { JSGGuideCatalog: catalogue, JSGStudyPlan: { schools: current => { assert.equal(current, catalogue); return schools; } },
    JSGWorkExplorer: { workChoiceData() {}, sectorChoiceData() {} }, JSGWorkGuide: { questions: () => ({ workTarget: ['Work', 'Path'], workSector: ['Sector', 'Choice'] }) },
    JSGRoutePath: { preparationGate: () => null } };
  return { models, language, college, university, replace: (value: readonly QuizSchool[]) => { schools = value; } };
}

test('typed questionnaire copy is byte-for-byte equivalent to the retired RU/EN/JP data', () => {
  assert.equal(createHash('sha256').update(JSON.stringify(quizCopy)).digest('hex'), 'ccc6e5fce5751a40e535d8b311fe808124fe189a5bb8010cb86076a46c31193a');
  assert.deepEqual(Object.keys(quizCopy), ['ru', 'en', 'jp']);
});
test('campus projection keeps all exact identities and original metadata without mutations', () => {
  const f = fixture(), before = JSON.stringify(f.language), choices = quizSchoolChoices(f.models);
  assert.deepEqual(choices.map(({ value, city }) => [value, city]), [['language:Tokyo', 'Tokyo'], ['language:Osaka', 'Osaka']]);
  assert.equal(choices[0]?.school, f.language); assert.equal(choices[1]?.school, f.language);
  assert.equal(JSON.stringify(f.language), before); assert.equal(selectedQuizSchool(f.models, 'language:Osaka')?.school.custom, 'keep');
});
test('saved school/campus identity never guesses a city or accepts a forged draft object', () => {
  const f = fixture();
  for (const value of ['', 'later', 'language', 'language:tokyo', 'language:Unknown', 'college:Kyoto', null, 0, { value: 'language:Tokyo', url: 'https://evil.example' }]) assert.equal(selectedQuizSchool(f.models, value), null);
});
test('institutions are resolved only for the explicitly requested college or university type', () => {
  const f = fixture();
  assert.equal(selectedQuizInstitution(f.models, 'college:Kyoto', 'college')?.school, f.college);
  assert.equal(selectedQuizInstitution(f.models, 'university:Kyoto', 'university')?.school, f.university);
  for (const [value, type] of [['college:Kyoto', 'university'], ['language:Tokyo', 'college'], ['college:Kyoto', 'language'], ['college:Kyoto', null], [null, 'college']]) assert.equal(selectedQuizInstitution(f.models, value, type), null);
});
test('catalogue edits are re-read; retired schools cannot be resurrected by cached draft identities', () => {
  const f = fixture(); assert.ok(selectedQuizSchool(f.models, 'language:Tokyo'));
  f.replace([f.university]); assert.equal(selectedQuizSchool(f.models, 'language:Tokyo'), null); assert.equal(selectedQuizInstitution(f.models, 'college:Kyoto', 'college'), null);
  assert.equal(selectedQuizInstitution(f.models, 'university:Kyoto', 'university')?.school, f.university);
});
