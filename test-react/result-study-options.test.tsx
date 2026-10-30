import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { ResultStudyOptions } from '../frontend/route/ResultStudyOptions';
import { matchingProgrammes, presentStudyOptions } from '../frontend/route/result-study-options';
import { copy } from '../frontend/route/languages';
import type { Language } from '../frontend/route/languages';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://guide.example' });
for (const key of ['window','document','HTMLElement','Node','Event','CustomEvent','MouseEvent','navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : dom.window[key], configurable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const { render, fireEvent, cleanup } = await import('@testing-library/react');
const programme = (id = 'example', city = 'Kyoto') => ({ id, schoolId: 'university-1', name: id, cities: [city], summary: { ru: 'Пример', en: 'Example', jp: '例' }, admissions: 'https://school.example/admission', teaching: 'english', degree: 'bachelor' });
const answers = { goal: 'study', studyTarget: 'university', japanese: 'unknown', english: 'unknown', studyTeaching: 'both', city: 'kyoto' };
const packet = (language: Language = 'en', catalogue: unknown = [programme()]) => ({ kind: 'english', language, answers, catalogue, schoolNames: { 'university-1': 'Example University' } });

test('catalogue selector preserves order and exact cities, skips invalid/duplicate records and never substitutes a college', () => {
  const values = [programme('first'), programme('other', 'Tokyo'), programme('last'), programme('first')], before = structuredClone(values);
  assert.deepEqual(matchingProgrammes(values, answers).map(item => item.id), ['first','last']); assert.deepEqual(values, before);
  for (const patch of [{ city: 'nagano' }, { studyTarget: 'college' }, { studyTarget: 'language' }, { goal: 'work' }, { studyTeaching: 'japanese' }]) assert.equal(matchingProgrammes(values, { ...answers, ...patch }).length, 0);
  assert.deepEqual(matchingProgrammes(values, { ...answers, city: 'any' }).map(item => item.id), ['first','other','last']);
});
test('unsafe source URLs and wrong programme categories cannot become admission links', () => {
  for (const admissions of ['javascript:alert(1)','data:text/html,bad','http://school.example','//evil.example','https://name:pass@school.example','https://school.example/\napply']) assert.equal(matchingProgrammes([{ ...programme(), admissions }], answers).length, 0);
  for (const patch of [{ teaching: 'japanese' }, { degree: 'master' }, { id: '' }, { schoolId: '' }]) assert.equal(matchingProgrammes([{ ...programme(), ...patch }], answers).length, 0);
});
test('view projection is readonly and contains no finances/private notes; wrong-mode packets fail at the boundary', () => {
  const value = { ...packet(), answers: { ...answers, budget: 123456, notes: 'private', studyPlan: { tuition: 1 } } }, before = structuredClone(value), result = presentStudyOptions(value);
  assert.equal(result.kind, 'english'); if (result.kind !== 'english') throw new Error('Wrong view');
  assert.deepEqual(result.answers, answers); assert.equal('catalogue' in result, false); assert.deepEqual(value, before);
  for (const patch of [{ kind: 'bad' }, { language: 'fr' }, { schoolNames: { school: 1 } }, { answers: { ...answers, goal: 'work' } }, { answers: { ...answers, languagePath: 'school' } }]) assert.throws(() => presentStudyOptions({ ...packet(), ...patch }));
  assert.deepEqual(presentStudyOptions({ kind: 'none' }), { kind: 'none' });
});
for (const language of ['ru','en','jp'] as const) test(`programme view reuses copy, disclosures, exact matches and scoped map navigation (${language})`, () => {
  const data = presentStudyOptions(packet(language, [programme('one'),programme('two'),programme('three'),programme('four')])), calls: string[] = [];
  const view = render(<ResultStudyOptions data={data} disabled={false} onChoose={value => calls.push(value)} onJapanese={() => calls.push('japanese')} />);
  try {
    assert.equal(view.container.querySelector('h3')?.textContent, copy[language].programmes);
    assert.equal(view.container.querySelectorAll('section > .route-catalog-grid > article').length, 3); assert.equal(view.container.querySelectorAll('[data-english-programme]').length, 4);
    assert.ok(view.container.textContent?.includes(copy[language].fees));
    const disclosure = view.container.querySelector<HTMLDetailsElement>('details')!; disclosure.open = true;
    view.rerender(<ResultStudyOptions data={data} disabled={true} onChoose={value => calls.push(value)} onJapanese={() => calls.push('japanese')} />);
    assert.equal(view.container.querySelector('details'), disclosure); assert.equal(disclosure.open, true); fireEvent.click(view.container.querySelector('button')!); assert.deepEqual(calls, []);
    const href = view.container.querySelector('.route-catalog-actions a')!.getAttribute('href')!; assert.match(href, /map\.html/); assert.match(href, /city=kyoto/); assert.match(href, /teaching=both/); assert.doesNotMatch(href, /budget|japanese|english=|notes/);
    const source = view.container.querySelector('article a')!; assert.equal(source.getAttribute('rel'), 'noopener noreferrer'); assert.equal(source.getAttribute('target'), '_blank');
  } finally { cleanup(); }
});
test('choice view never chooses automatically, respects disabled state and escapes unknown school identifiers', () => {
  const calls: string[] = [], view = render(<ResultStudyOptions data={{ kind: 'choice', language: 'en' }} disabled={false} onChoose={value => calls.push(value)} onJapanese={() => {}} />);
  try {
    assert.deepEqual(calls, []); fireEvent.click(view.container.querySelector('[data-study-target="college"]')!); assert.deepEqual(calls, ['college']);
    const data = presentStudyOptions(packet('en', [{ ...programme(), schoolId: 'constructor', name: '<img src=x onerror=alert(1)>' }]));
    view.rerender(<ResultStudyOptions data={data} disabled={false} onChoose={() => {}} onJapanese={() => {}} />);
    assert.match(view.container.querySelector('.route-catalog-meta')!.textContent!, /constructor/); assert.equal(view.container.querySelector('img'), null);
    view.rerender(<ResultStudyOptions data={presentStudyOptions(packet('en', []))} disabled={false} onChoose={() => {}} onJapanese={() => {}} />);
    assert.equal(view.container.querySelector('[role="status"]')?.textContent, copy.en.empty);
  } finally { cleanup(); }
});
