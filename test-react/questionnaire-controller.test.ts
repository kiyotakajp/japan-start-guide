import test from 'node:test';
import assert from 'node:assert/strict';
import { createQuestionnaire } from '../frontend/route/questionnaire-controller';
import type { QuestionnaireContext } from '../frontend/route/questionnaire-controller';
import { guardedQuestion, questionSequence } from '../frontend/route/questionnaire';

const initial: QuestionnaireContext = {
  answers: { goal: 'work', workTarget: 'ssw', japanese: 'n4' }, campus: { languageSchoolCity: null, institutionCity: null },
  guards: { educationBlocked: false, institutionSelected: true, requiresSchool: false, languageSchoolSelected: false, languagePath: '' },
};
test('navigation state is independent of answers and preserves forward/back, edit, restored and retired questions', () => {
  const context = structuredClone(initial), before = JSON.stringify(context), navigation = createQuestionnaire(() => context);
  assert.equal(navigation.snapshot().first, true); navigation.go(-1); assert.equal(navigation.current(), 'goal');
  navigation.go(1); assert.equal(navigation.current(), 'workTarget'); navigation.go(1); assert.equal(navigation.current(), 'workSector');
  navigation.go(-1); assert.equal(navigation.current(), 'workTarget'); navigation.restore('budget'); assert.equal(navigation.current(), 'budget');
  navigation.go(1000); assert.equal(navigation.snapshot().last, true); assert.equal(navigation.current(), 'companions');
  navigation.go(NaN); assert.equal(navigation.current(), 'companions');
  navigation.restore('removed-question'); assert.equal(navigation.current(), 'goal');
  navigation.restore({ malicious: true }); assert.equal(navigation.current(), 'goal');
  navigation.restore('japanese'); navigation.reset(); assert.equal(navigation.current(), 'goal');
  assert.equal(JSON.stringify(context), before);
});
test('dynamic branches and mandatory checks cannot be bypassed by restoring or repeatedly advancing a late question', () => {
  const context = structuredClone(initial), navigation = createQuestionnaire(() => context);
  context.guards.requiresSchool = true;
  navigation.restore('companions'); assert.equal(navigation.current(), 'japanese'); assert.equal(navigation.preparationBlock(), 'japanese');
  for (let i = 0; i < 5; i++) { navigation.go(1); assert.equal(navigation.current(), 'japanese'); }
  context.answers.languagePath = context.guards.languagePath = 'school';
  navigation.go(1); assert.equal(navigation.current(), 'languageSchool'); assert.equal(navigation.preparationBlock(), 'languageSchool');
  context.guards.languageSchoolSelected = true; context.campus.languageSchoolCity = 'Kyoto'; context.answers.city = 'kyoto';
  assert.equal(navigation.preparationBlock(), null); navigation.go(1); assert.equal(navigation.current(), 'education');
  assert.equal(navigation.sequence().includes('city'), false);
  context.answers.goal = 'travel'; navigation.snapshot(); assert.equal(navigation.current(), 'goal');
  assert.equal(navigation.sequence().includes('workSector'), false); assert.equal(navigation.preparationBlock(), null);
});
test('education decisions retain their priority and do not treat missing institutions as selected', () => {
  const context: QuestionnaireContext = { ...structuredClone(initial), answers: { goal: 'study', studyTarget: 'college', educationWorkTarget: 'company', studyTeaching: 'japanese' } };
  const navigation = createQuestionnaire(() => context); context.guards.educationBlocked = true; context.guards.institutionSelected = false;
  navigation.restore('budget'); assert.equal(navigation.current(), 'education'); assert.equal(navigation.educationBlock(), 'education');
  context.guards.educationBlocked = false; navigation.restore('budget');
  assert.equal(navigation.current(), 'educationInstitution'); assert.equal(navigation.educationBlock(), 'educationInstitution');
  context.guards.institutionSelected = true; assert.equal(navigation.educationBlock(), null);
  navigation.restore('budget'); assert.equal(navigation.current(), 'budget');
  context.answers.studyTeaching = 'english'; assert.equal(navigation.sequence().includes('educationInstitution'), false);
});
test('typed state matches the previous navigation algorithm across profiles, guards and action sequences', () => {
  let steps = 0;
  for (const goal of ['study', 'work', 'move', 'travel']) for (const target of ['language', 'college', 'university']) for (const languagePath of ['', 'school']) for (const blocked of [false, true]) {
    const context: QuestionnaireContext = { ...structuredClone(initial), answers: { goal, studyTarget: target, workTarget: 'ssw', languagePath }, guards: { ...initial.guards, requiresSchool: goal !== 'travel' && blocked, languagePath } };
    const navigation = createQuestionnaire(() => context); let reference = 'goal';
    for (const action of ['next', 'next', 'budget', 'previous', 'companions', 'languageSchool', 'next', 'goal', 'previous', 'retired', 'next']) {
      const list = questionSequence(context.answers, context.campus);
      if (action === 'next' || action === 'previous') {
        reference = list[Math.max(0, Math.min(list.length - 1, list.indexOf(reference as typeof list[number]) + (action === 'next' ? 1 : -1)))] ?? 'goal';
        navigation.go(action === 'next' ? 1 : -1);
      } else { reference = list.find(id => id === action) ?? 'goal'; navigation.restore(action); }
      reference = guardedQuestion(list, reference, context.guards);
      assert.equal(navigation.current(), reference); steps++;
    }
  }
  assert.equal(steps, 528);
});
