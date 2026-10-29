import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { mountQuestionnaireForm } from '../frontend/route/questionnaire-form';
import { questionnaireFields } from '../frontend/route/questionnaire-policy';
import type { QuestionId } from '../frontend/route/questionnaire';
import type { CollectedAnswers } from '../frontend/route/answers';

function fixture(t: TestContext) {
  const select = (name: string, options: string[]) => `<label><select name="${name}">${options.map(value => `<option value="${value}">${value}</option>`).join('')}</select></label>`;
  const fields = ['goal', 'age', 'education', 'japanese', 'experience', 'studyTarget', 'workTarget', 'workSector', 'studyTeaching', 'english', 'travelStyle', 'tripDays'];
  const dom = new JSDOM(`<form><fieldset>${['study', 'work', 'move', 'travel'].map(value => `<input type="radio" name="goal" value="${value}" ${value === 'study' ? 'checked' : ''}>`).join('')}</fieldset>
    ${select('age', ['', 'unknown'])}<section data-relocation-profile>${['education', 'japanese', 'experience', 'workTarget', 'workSector', 'studyTeaching', 'english', 'studyTarget'].map(name => select(name, ['', 'unknown', 'company', 'ssw', 'language', 'university', 'english', 'japanese'])).join('')}</section>
    <section data-travel-profile>${select('travelStyle', ['', 'classic'])}<input type="number" name="tripDays" min="1" max="60"></section>
    ${questionnaireFields.filter(name => !fields.includes(name)).map(name => `<input name="${name}" ${name === 'budget' ? 'type="number" min="0"' : ''}>`).join('')}</form>`, { url: 'https://guide.example', pretendToBeVisual: true });
  t.after(() => dom.window.close()); const w = dom.window, form = w.document.querySelector('form')!, counts = { drafts: 0, capture: 0, complete: 0, render: 0, invalid: 0 }, state = { question: 'goal' as QuestionId, active: true };
  const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
  const quiz = { render() { counts.render++; }, restore(value: QuestionId) { state.question = value; }, reset() { state.question = 'goal'; }, current: () => state.question,
    go: (delta: number) => { state.question = delta > 0 ? 'budget' : 'goal'; }, last: () => state.question === 'companions', focus() {}, invalidFocus() {}, validatePreparation: () => true, validateEducation: () => true,
    fields: () => state.question === 'goal' ? [...form.querySelectorAll<HTMLInputElement>('[name=goal]')] : [field(state.question)] };
  const ports = { active: () => state.active, continueLocal: () => { counts.capture++; }, advice() {}, clearError() {}, invalid() { counts.invalid++; }, draft() { counts.drafts++; }, links() {}, answers: (): CollectedAnswers => { throw Error('No implicit completion'); }, valid: () => true, complete() { counts.complete++; }, prefersEnglish: () => false };
  const runtime = mountQuestionnaireForm(form, quiz, ports)!;
  return { w, form, field, runtime, quiz, ports, counts, state };
}

test('native form bridge preserves radio groups, required flags, inactive answers and explicit zero', t => {
  const f = fixture(t); f.field('studyTarget').value = 'university'; f.field('workTarget').value = 'company'; f.field('studyTeaching').value = 'english'; f.runtime.profile();
  assert.equal(f.field('age').required, true); assert.equal(f.field('experience').disabled, true); assert.equal(f.field('english').required, true); assert.equal(f.field('workTarget').disabled, true);
  const travel = f.form.querySelector<HTMLInputElement>('[name=goal][value=travel]')!; travel.click();
  assert.equal(f.field('age').disabled, true); assert.equal(f.field('tripDays').disabled, false); assert.equal(f.field('tripDays').required, true); assert.equal(f.field('studyTeaching').value, 'english', 'disabled answers remain available for a later explicit route');
  assert.equal(f.form.querySelector<HTMLElement>('[data-relocation-profile]')!.hidden, true); assert.equal(f.counts.drafts, 2, 'one native input and one native change, without duplicate listeners');
  f.field('budgetUnknown').value = 'true'; f.field('budget').value = '0'; f.field('budget').dispatchEvent(new f.w.Event('input', { bubbles: true })); assert.equal(f.field('budgetUnknown').value, 'false'); assert.equal(f.field('budget').value, '0');
  f.field('targetUnknown').value = 'true'; f.form.dispatchEvent(new f.w.Event('change', { bubbles: true })); assert.equal(f.field('targetUnknown').value, 'true');
});

test('native validation and submit reuse one live coordinator without duplicated listeners or manufactured answers', t => {
  const f = fixture(t); assert.equal(mountQuestionnaireForm(f.form, f.quiz, f.ports), f.runtime); assert.equal(f.counts.drafts, 0);
  f.form.dispatchEvent(new f.w.Event('submit', { bubbles: true, cancelable: true })); assert.equal(f.state.question, 'budget'); assert.equal(f.counts.drafts, 1);
  f.field('budget').required = true; f.field('budget').value = ''; f.form.dispatchEvent(new f.w.Event('submit', { cancelable: true })); assert.equal(f.state.question, 'budget'); assert.equal(f.counts.invalid, 1); assert.equal(f.counts.drafts, 1);
  f.field('budget').value = '0'; f.form.dispatchEvent(new f.w.Event('submit', { cancelable: true })); assert.equal(f.counts.invalid, 1); assert.equal(f.counts.drafts, 2); assert.equal(f.field('budget').value, '0');
});

test('capture cancels late restore before handling an edit; hidden/inert/detached/retired forms cannot navigate or save', t => {
  const f = fixture(t); f.form.setAttribute('inert', ''); f.field('budget').dispatchEvent(new f.w.Event('input', { bubbles: true })); assert.equal(f.counts.capture, 1); assert.equal(f.counts.drafts, 0);
  f.form.removeAttribute('inert'); f.form.hidden = true; f.form.dispatchEvent(new f.w.Event('submit', { cancelable: true })); assert.equal(f.counts.drafts, 0); f.form.hidden = false;
  f.form.remove(); f.runtime.advance(); assert.equal(f.counts.drafts, 0); f.w.document.body.append(f.form);
  const before = f.counts.capture; f.runtime.destroy(); f.runtime.destroy(); f.field('budget').dispatchEvent(new f.w.Event('change', { bubbles: true })); f.form.dispatchEvent(new f.w.Event('submit', { cancelable: true }));
  assert.equal(f.counts.capture, before); assert.equal(f.counts.drafts, 0); assert.equal(mountQuestionnaireForm(f.form, f.quiz, f.ports), null); assert.equal(f.runtime.preparation('school'), false);
});

test('a legitimate edit may abandon an outstanding restore before the live guard is evaluated', t => {
  const fresh = fixture(t); fresh.form.hidden = true; fresh.form.setAttribute('inert', '');
  // This models the existing restore cancellation callback, not an automatic choice.
  fresh.ports.continueLocal = () => { fresh.form.hidden = false; fresh.form.removeAttribute('inert'); fresh.counts.capture++; };
  fresh.field('budget').value = '0'; fresh.field('budget').dispatchEvent(new fresh.w.Event('input', { bubbles: true }));
  assert.equal(fresh.form.hidden, false); assert.equal(fresh.counts.drafts, 1); assert.equal(fresh.field('budget').value, '0');
});
