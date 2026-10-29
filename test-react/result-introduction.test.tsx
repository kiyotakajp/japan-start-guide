import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { ResultHeading, ResultFacts, ResultReasons, ResultSource, resultHref, resultIntroductionSchema, resultFactPatchSchema } from '../frontend/route/ResultIntroduction';
import type { ResultIntroductionData } from '../frontend/route/ResultIntroduction';
import type { Language } from '../frontend/route/languages';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://guide.example' });
for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : dom.window[key], configurable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const { render, fireEvent, cleanup } = await import('@testing-library/react');
const data = (language: Language = 'ru'): ResultIntroductionData => ({
  language, copy: { resultKicker: 'Route', scoreLabel: 'Plan assembled', scoreHint: 'Not an eligibility check', why: 'Why', nextActions: 'Next actions', source: 'Check the source:' },
  recommendation: { title: { ru: 'Твой маршрут', en: 'Your route', jp: 'あなたのルート' }[language], summary: 'Keep selected dates', reasons: ['Language', 'Budget'], actions: [['Study', 'move.html#study'], ['Budget', 'account.html?route=study#budget'], ['Official', 'https://www.studyinjapan.go.jp/en/']] },
  facts: { date: { label: 'Date', value: 'April 2028' }, city: { label: 'City', value: 'Tokyo' }, budget: { label: 'Budget', value: '0 ¥' }, context: { label: 'Context', value: 'Unknown' } },
  source: ['Study in Japan', 'https://www.studyinjapan.go.jp/en/'],
});
function Introduction({ value }: { value: ResultIntroductionData }) {
  return <><div className="route-result-head"><ResultHeading data={value} /></div><div className="route-facts"><ResultFacts facts={value.facts} language={value.language} /></div><div className="route-result-grid"><ResultReasons data={value} /></div><p className="route-source-note"><ResultSource data={value} /></p></>;
}
for (const language of ['ru', 'en', 'jp'] as const) test(`result introduction preserves native structure, facts, actions and accessible progress (${language})`, () => {
  const value = data(language), view = render(<Introduction value={value} />);
  try {
    assert.equal(view.container.querySelector('h2')?.textContent, value.recommendation.title);
    assert.equal(view.container.querySelector('progress')?.getAttribute('aria-label'), value.copy.scoreLabel);
    assert.equal(view.container.querySelector('progress')?.value, 100);
    assert.equal(view.container.querySelectorAll('.route-fact').length, 4); assert.equal(view.container.querySelectorAll('.route-reasons li').length, 2);
    assert.deepEqual([...view.container.querySelectorAll('.route-next a')].map(link => link.getAttribute('href')), value.recommendation.actions.map(([, href]) => href));
    assert.equal(view.container.querySelector('.route-source-note a')?.getAttribute('target'), '_blank');
    assert.equal(view.container.querySelector('.route-source-note a')?.getAttribute('rel'), 'noopener noreferrer');
    assert.equal(view.container.querySelector('[data-result-fact="budget"] strong')?.textContent, '0 ¥');
    assert.equal(view.container.querySelectorAll('.visitor-price').length, 1);
  } finally { cleanup(); }
});
test('result links reject executable schemes, protocol-relative URLs, credentials and obfuscated separators', () => {
  for (const href of ['javascript:alert(1)', 'data:text/html,bad', 'http://unsafe.example', '//evil.example', 'https://user:pass@school.example/', 'move.html\n#study', 'move.html\\evil', '/\\evil.example', '#bad/anchor', '', 'https://\tevil.example', '../account.html']) assert.equal(resultHref(href), null, href);
  for (const href of ['account.html#saved', 'guide.html?topic=work#visa-work', 'map.html', '#work-requirements', '#work-search', '#work-documents', 'https://www.japan.travel/en/']) assert.equal(resultHref(href), href);
  assert.equal(resultHref('guide.html', false), null);
  assert.equal(resultHref('#work-requirements', false), null);
});
test('untrusted titles, facts and source labels are text; an invalid URL keeps its label without a link', () => {
  const value = data(), html = '<img src=x onerror=alert(1)>';
  value.recommendation = { title: html, summary: html, reasons: [html], actions: [[html, 'javascript:alert(1)']] };
  value.facts.city.value = html; value.source = [html, 'data:text/html,bad'];
  const view = render(<Introduction value={value} />);
  try { assert.equal(view.container.querySelector('img,script,a'), null); assert.equal(view.container.querySelector('h2')?.textContent, html); assert.match(view.container.querySelector('.route-source-note')!.textContent!, /<img/); }
  finally { cleanup(); }
});
test('facts update declaratively and currency conversion sends the unchanged displayed value and real trigger', () => {
  const value = data(), view = render(<ResultFacts facts={value.facts} language="ru" />), events: unknown[] = [];
  const record = (event: Event) => events.push((event as CustomEvent<unknown>).detail);
  window.addEventListener('jsg:convert-yen', record);
  try {
    const originalCity = view.container.querySelector('[data-result-fact="city"]');
    const button = view.container.querySelector<HTMLButtonElement>('.visitor-price')!;
    fireEvent.click(button); assert.deepEqual(events, [{ text: '0 ¥', trigger: button }]);
    const facts = { ...value.facts, date: { label: 'Date', value: 'April 2030' }, city: { label: 'City', value: 'Kyoto' }, budget: { label: 'Budget', value: 'Unknown' } };
    view.rerender(<ResultFacts facts={facts} language="jp" />);
    assert.equal(view.container.querySelector('[data-result-fact="city"]'), originalCity);
    assert.equal(originalCity?.querySelector('strong')?.textContent, 'Kyoto'); assert.equal(view.container.querySelector('[data-result-fact="date"] strong')?.textContent, 'April 2030');
    assert.equal(view.container.querySelector('.visitor-price'), null); assert.equal(view.container.querySelector('[data-result-fact="budget"] strong')?.textContent, 'Unknown');
  } finally { window.removeEventListener('jsg:convert-yen', record); cleanup(); }
});
test('presentation schema requires actual strings and complete fact identities; patches cannot add arbitrary fields', () => {
  assert.deepEqual(resultIntroductionSchema.parse(data()), data()); assert.deepEqual(resultFactPatchSchema.parse({ city: '', budget: '0 ¥' }), { city: '', budget: '0 ¥' });
  assert.throws(() => resultFactPatchSchema.parse({ city: 0 })); assert.throws(() => resultFactPatchSchema.parse({ other: 'unknown' }));
  const value = data(); assert.throws(() => resultIntroductionSchema.parse({ ...value, facts: { ...value.facts, date: undefined } }));
});
