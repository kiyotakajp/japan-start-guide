import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { practicalEntries, practicalGuides, practicalReading } from '../frontend/guide/practical-content';
import { expandInsuranceSections, healthInsuranceChecked } from '../frontend/guide/health-insurance';
import { practicalChecked } from '../frontend/guide/practical-model';

const entry = practicalEntries.find(item => item.id === 'insurance-pension')!;
const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://guide.example/guide.html', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
const w = dom.window;
for (const key of ['window', 'document', 'Node', 'HTMLElement', 'HTMLInputElement', 'Event', 'MouseEvent', 'FormData', 'StorageEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: w.requestAnimationFrame.bind(w), cancelAnimationFrame: w.cancelAnimationFrame.bind(w) });
w.matchMedia = () => Object.assign(new w.EventTarget(), { matches: false, media: '', onchange: null, addListener() {}, removeListener() {} });
w.HTMLElement.prototype.scrollIntoView = function () {};
const { render, cleanup, fireEvent } = await import('@testing-library/react');
const originalFetch = globalThis.fetch;
afterEach(() => { cleanup(); w.localStorage.clear(); w.history.replaceState(null, '', '/guide.html'); globalThis.fetch = originalFetch; });

test('insurance has a complete sourced journey in three languages and preserves pension sections', () => {
  assert.deepEqual(entry.sections.map(section => section.id), [
    'insurance-purpose', 'coverage-route', 'insurance-enrolment', 'insurance-premiums', 'medical-proof',
    'insurance-visit', 'insurance-coverage', 'insurance-high-cost', 'insurance-problems', 'pension-relief', 'coverage-change', 'insurance-phrases',
  ]);
  assert.throws(() => expandInsuranceSections([]), /Missing insurance section/);
  for (const section of entry.sections) {
    assert.ok(section.sources.length > 0);
    for (const source of section.sources) assert.equal(new URL(source.url).protocol, 'https:');
    const texts = [section.title, ...(section.lead ? [section.lead] : []), ...(section.rows ?? []).flatMap(row => [row.term, row.text]), ...(section.table?.headers ?? []), ...(section.table?.rows.flat() ?? [])];
    for (const text of texts) for (const language of ['ru', 'en', 'jp'] as const) assert.ok(text[language].trim().length > 0);
  }
  assert.equal(entry.sections.find(section => section.id === 'insurance-phrases')!.table!.rows.length, 4);
});

test('only the researched insurance article receives the new review date', () => {
  assert.equal(entry.checked, healthInsuranceChecked);
  assert.equal(practicalReading['insurance-pension'].checked, healthInsuranceChecked);
  assert.equal(practicalGuides.find(item => item.id === entry.id)!.checked, healthInsuranceChecked);
  for (const other of practicalEntries.filter(item => item.id !== entry.id)) {
    assert.equal(practicalReading[other.id].checked, practicalChecked);
    assert.equal(practicalGuides.find(item => item.id === other.id)!.checked, practicalChecked);
  }
});

test('insurance explains proof, payment and urgency without promising reimbursement or collecting health data', () => {
  const ru = JSON.stringify(entry.sections, (key, value) => ['en', 'jp'].includes(key) ? undefined : value);
  for (const pattern of [/Взнос ≠ оплата приёма/, /30%/, /¥3 000/, /14 дней/, /4 дня, включая день выдачи/, /Одного этого уведомления недостаточно/, /не заменяет вступление в страховку/, /не гарантируют 70%/, /119/, /не определяет диагноз/, /не отменяет медицинскую страховку/]) assert.match(ru, pattern);
  assert.match(ru, /августа 2026/);
  assert.match(ru, /Персональные медицинские документы и My Number на этот сайт загружать не нужно/);
});

test('insurance deep link, all contents buttons and the existing tool work in RU, EN and JP without requests', () => {
  let requests = 0;
  globalThis.fetch = async () => { requests++; throw new Error('No automatic account or health requests'); };
  w.history.replaceState(null, '', '/guide.html#insurance-pension');
  const view = render(<App page="guide" />);
  for (const [language, label] of [['ru', 'Русский'], ['en', 'English'], ['jp', '日本語']] as const) {
    fireEvent.click(view.getByRole('button', { name: label }));
    assert.equal(view.getByRole('heading', { level: 1 }).textContent, entry.title[language]);
    assert.equal(view.container.querySelectorAll('.guide-reference-section').length, 12);
    const buttons = view.container.querySelectorAll<HTMLButtonElement>('.guide-toc ol button');
    assert.equal(buttons.length, 12);
    entry.sections.forEach((section, index) => {
      fireEvent.click(buttons[index]!);
      assert.equal(w.document.activeElement?.id, `guide-section-${section.id}`);
      assert.ok(w.document.activeElement?.textContent?.includes(section.title[language]));
    });
    fireEvent.click(view.container.querySelector<HTMLButtonElement>('.guide-toc-download')!);
    assert.equal(w.document.activeElement?.id, 'guide-section-tool');
    assert.equal(view.container.querySelectorAll('.guide-tool').length, 1);
    assert.equal(view.container.querySelector('input[type="file"]'), null);
    const lastSection = view.container.querySelector('#guide-section-insurance-phrases')!;
    assert.ok(lastSection.compareDocumentPosition(view.container.querySelector('.guide-tool')!) & w.Node.DOCUMENT_POSITION_FOLLOWING);
  }
  assert.equal(requests, 0);
});
