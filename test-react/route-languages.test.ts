import test from 'node:test';
import assert from 'node:assert/strict';
import { normalize, considersEnglish, exploresEnglish, copy } from '../frontend/route/languages';
import { matchingProgrammes } from '../frontend/route/language-entry';

test('language preferences are independent, optional for legacy routes and never exam scores', () => {
  assert.deepEqual(normalize({}), { english: 'unknown', studyTeaching: 'any' });
  assert.deepEqual(normalize({ english: 'bad', studyTeaching: 'bad' }), normalize({}));
  for (const japanese of ['none', 'n5', 'n3', 'n2', 'unknown']) {
    for (const english of ['unknown', 'beginner', 'intermediate', 'advanced']) {
      const answers = { goal: 'study', studyTarget: 'university', studyTeaching: 'english', japanese, english };
      assert.ok(exploresEnglish(answers));
      assert.ok(considersEnglish({ ...answers, languagePath: 'school' }));
      assert.equal(exploresEnglish({ ...answers, languagePath: 'school' }), false);
      assert.equal(considersEnglish({ ...answers, goal: 'work' }), false);
      assert.equal(considersEnglish({ ...answers, studyTarget: 'language' }), false);
    }
  }
  for (const language of ['ru', 'en', 'jp'] as const) {
    for (const field of ['japanese', 'english', 'studyTeaching'] as const) {
      const options = copy[language].options[field];
      assert.equal(new Set(options.map(([id]) => id)).size, options.length);
      assert.ok(copy[language].questions[field].every(Boolean));
    }
  }
});

test('English matches require a specific valid programme, exact campus city and correct category', () => {
  const programme = { id: 'example', schoolId: 'university-1', name: 'Example', cities: ['Kyoto'],
    summary: { ru: 'Пример', en: 'Example', jp: '例' }, admissions: 'https://example.edu/apply', teaching: 'english', degree: 'bachelor' };
  const answers = { goal: 'study', studyTarget: 'university', studyTeaching: 'english', city: 'kyoto' };
  assert.equal(matchingProgrammes([programme], answers).length, 1);
  assert.equal(matchingProgrammes([programme], { ...answers, city: 'tokyo' }).length, 0);
  assert.equal(matchingProgrammes([programme], { ...answers, studyTarget: 'college' }).length, 0);
  assert.equal(matchingProgrammes([programme], { ...answers, studyTeaching: 'both' }).length, 1);
  assert.equal(matchingProgrammes([{ ...programme, admissions: 'javascript:alert(1)' }], answers).length, 0);
  assert.equal(matchingProgrammes([{ ...programme, teaching: 'japanese' }], answers).length, 0);
  assert.equal(matchingProgrammes(null, answers).length, 0);
});
