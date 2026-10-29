import test from 'node:test';
import assert from 'node:assert/strict';
import { guardedQuestion, questionSequence } from '../frontend/route/questionnaire';
import type { CampusSelection, QuestionnaireAnswers, QuestionGuards } from '../frontend/route/questionnaire';

// Frozen reference for the pre-migration branching, independent of the new model.
function reference(a: QuestionnaireAnswers, campus: CampusSelection) {
  const goal = a.goal, school = goal !== 'travel' && a.languagePath === 'school';
  const degree = goal === 'study' && a.studyTarget !== 'language';
  const profile = goal === 'travel' ? ['travelStyle', 'tripDays'] : [
    ...(goal === 'work' ? ['workTarget', ...(a.workTarget === 'ssw' ? ['workSector'] : [])] : []),
    ...(goal === 'study' ? ['studyTarget'] : []), 'japanese', ...(degree ? ['studyTeaching'] : []),
    ...(school ? ['languageSchool'] : []), ...(degree ? ['english'] : []), 'education',
    ...(goal === 'study' && a.educationWorkTarget === 'company' && ['college', 'university'].includes(a.studyTarget ?? '') && !(a.studyTarget !== 'language' && ['english', 'both'].includes(a.studyTeaching ?? '')) ? ['educationInstitution'] : []),
    ...(goal === 'study' ? [] : ['experience']), 'age',
  ];
  const chosen = school ? campus.languageSchoolCity : goal === 'study' && a.educationWorkTarget === 'company' && profile.includes('educationInstitution') ? campus.institutionCity : null;
  return ['goal', ...profile, ...(!(chosen && a.city === chosen.toLowerCase()) ? ['city'] : []), 'targetDate', 'budget', 'companions'];
}
test('typed questionnaire preserves all legacy branches, including incomplete drafts and English exceptions', () => {
  let checked = 0;
  for (const goal of ['', 'study', 'work', 'move', 'travel'])
    for (const studyTarget of ['', 'undecided', 'language', 'college', 'university'])
      for (const workTarget of ['', 'company', 'ssw'])
        for (const languagePath of ['', 'school', 'direct'])
          for (const studyTeaching of ['', 'any', 'japanese', 'english', 'both'])
            for (const educationWorkTarget of ['', 'company', 'undecided'])
              for (const campus of [{ languageSchoolCity: null, institutionCity: null }, { languageSchoolCity: 'Tokyo', institutionCity: 'Kyoto' }, { languageSchoolCity: 'Kyoto', institutionCity: 'Tokyo' }]) {
                const answers = { goal, studyTarget, workTarget, languagePath, studyTeaching, educationWorkTarget, city: 'tokyo' };
                assert.deepEqual(questionSequence(answers, campus), reference(answers, campus)); checked++;
              }
  assert.equal(checked, 10125);
});
test('restoring a later step cannot bypass education, institution or language-school checks', () => {
  const questions = questionSequence({ goal: 'study', studyTarget: 'college', educationWorkTarget: 'company', languagePath: 'school' }, { languageSchoolCity: null, institutionCity: null });
  const guards: QuestionGuards = { educationBlocked: false, institutionSelected: true, requiresSchool: false, languageSchoolSelected: true, languagePath: 'school' };
  assert.equal(guardedQuestion(questions, 'retired-question', guards), 'goal');
  assert.equal(guardedQuestion(questions, 'budget', guards), 'budget');
  assert.equal(guardedQuestion(questions, 'budget', { ...guards, educationBlocked: true }), 'education');
  assert.equal(guardedQuestion(questions, 'budget', { ...guards, institutionSelected: false }), 'educationInstitution');
  assert.equal(guardedQuestion(questions, 'budget', { ...guards, requiresSchool: true, languagePath: 'direct' }), 'japanese');
  assert.equal(guardedQuestion(questions, 'budget', { ...guards, requiresSchool: true, languageSchoolSelected: false }), 'languageSchool');
  assert.equal(guardedQuestion(questions, 'goal', { ...guards, educationBlocked: true, requiresSchool: true }), 'goal');
});
