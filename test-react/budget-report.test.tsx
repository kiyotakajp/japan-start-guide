import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { BudgetReport, LegacyBudgetReport } from '../frontend/route/BudgetReport';
import { budgetReportCopySchema, presentBudgetReport, legacyBudgetReportSchema } from '../frontend/route/budget-report';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://guide.example' });
for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : dom.window[key], configurable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const { render, fireEvent, cleanup } = await import('@testing-library/react');
const copy = () => budgetReportCopySchema.parse(Object.fromEntries(['start', 'total', 'partial', 'estimate', 'startNote', 'missing', 'unknown', 'tuition', 'extras', 'rent', 'living', 'food', 'utilities', 'transport', 'health', 'personal', 'flight', 'setup', 'reserve', 'official', 'reference', 'manual', 'scenario', 'monthly', 'gap', 'caution', 'insurance', 'range', 'source'].map(key => [key, key === 'startNote' ? 'First {n} months are part of the total' : key])));
const budget = () => ({ complete: true, startupLow: 100, startup: 200, startupMonths: 3, totalLow: 1000, total: 2000, contingencyLow: 10, contingency: 20, monthly: 50, gap: 0, missing: [], lines: [{ key: 'tuition', low: 900, high: 1900, status: 'reference' }, { key: 'flight', low: 0, high: 0, status: 'manual' }], tuition: { low: 900, high: 1900, insurance: true, sources: [{ url: 'https://school.example/fees' }] } });

test('report keeps exact ranges, partial/official/reference labels, reserve and startup-subset explanation', () => {
  const data = presentBudgetReport(budget(), 'en', copy(), 'School · Kyoto · 24 months'), ui = render(<BudgetReport data={data} breakdown={null} />);
  try {
    assert.equal(ui.container.querySelector('.route-budget-context')?.textContent, 'School · Kyoto · 24 months');
    assert.match(ui.container.querySelector('.route-budget-total:last-child strong')!.textContent!, /¥1,000 – ¥2,000/);
    assert.match(ui.container.querySelector('.route-budget-assumption')!.textContent!, /First 3 months/);
    assert.match(ui.container.querySelector('.study-breakdown')!.textContent!, /reference/); assert.match(ui.container.querySelector('.study-breakdown')!.textContent!, /reserve/);
    assert.match(ui.container.textContent!, /insurance/); assert.match(ui.container.textContent!, /range/);
    assert.equal(ui.container.querySelector('.route-budget-source')?.getAttribute('rel'), 'noopener noreferrer');
  } finally { cleanup(); }
});

test('unknown line values stay unknown, known zero has its own amount and unknown savings have no gap row', () => {
  const raw = { ...budget(), complete: false, missing: ['tuition'], gap: null, monthly: null, lines: [{ key: 'tuition', low: null, high: null, status: 'unknown' }, { key: 'flight', low: 0, high: 0, status: 'manual' }] };
  const ui = render(<BudgetReport data={presentBudgetReport(raw, 'en', copy())} breakdown="Breakdown" />);
  try {
    assert.match(ui.container.querySelector('.route-budget-total small')!.textContent!, /partial/); assert.equal(ui.container.querySelector('.study-stats')?.children.length, 1);
    const rows = ui.container.querySelectorAll('.study-breakdown > div'); assert.equal(rows[0]?.querySelector('dd')?.textContent, 'unknown'); assert.equal(rows[0]?.querySelector('button'), null);
    assert.match(rows[1]?.querySelector('dd')?.textContent ?? '', /¥0/); assert.ok(rows[1]?.querySelector('button')); assert.match(ui.container.querySelector('.study-missing')!.textContent!, /tuition/);
  } finally { cleanup(); }
});

test('React breakdown keeps its native disclosure inspection across live report updates', () => {
  const ui = render(<BudgetReport data={presentBudgetReport(budget(), 'en', copy())} breakdown="Breakdown" />);
  try {
    const details = ui.container.querySelector('details')!; details.open = true;
    ui.rerender(<BudgetReport data={presentBudgetReport({ ...budget(), gap: 100 }, 'en', copy())} breakdown="Updated label" />);
    assert.equal(ui.container.querySelector('details'), details); assert.equal(details.open, true); assert.equal(details.querySelector('summary')?.textContent, 'Updated label'); assert.match(ui.container.querySelector('.study-stats')!.textContent!, /¥100/);
  } finally { cleanup(); }
});

test('currency conversion receives the exact range through the shared event, without changing report data', () => {
  const data = presentBudgetReport(budget(), 'en', copy()), before = structuredClone(data), ui = render(<BudgetReport data={data} breakdown={null} />);
  const events: CustomEvent<{ text: string; trigger: HTMLButtonElement }>[] = [], listen = (event: Event) => events.push(event as CustomEvent<{ text: string; trigger: HTMLButtonElement }>);
  window.addEventListener('jsg:convert-yen', listen);
  try {
    const button = ui.container.querySelector<HTMLButtonElement>('.route-budget-total .visitor-price')!; fireEvent.click(button);
    assert.equal(events.length, 1); assert.equal(events[0]?.detail.text, '¥100 – ¥200'); assert.equal(events[0]?.detail.trigger, button); assert.deepEqual(data, before);
  } finally { window.removeEventListener('jsg:convert-yen', listen); cleanup(); }
});

test('text remains text and unsafe or credentialed source URLs are not rendered as links', () => {
  const c = copy(); c.caution = '<img src=x>'; const raw = budget(); raw.tuition.sources = ['javascript:alert(1)', 'http://school.example', 'https://user:secret@school.example', '//school.example'].map(url => ({ url }));
  const ui = render(<BudgetReport data={presentBudgetReport(raw, 'en', c, '<script>bad</script>')} breakdown={null} />);
  try { assert.equal(ui.container.querySelector('img,script,a'), null); assert.match(ui.container.textContent!, /<script>bad<\/script>/); assert.match(ui.container.textContent!, /<img src=x>/); }
  finally { cleanup(); }
});

test('legacy fallback keeps its existing date/unknown/complete savings rules, without a second calculator', () => {
  const data = legacyBudgetReportSchema.parse({ language: 'en', title: 'Legacy total', total: 1000, school: 'School', period: 'Arrival not chosen', missing: '', rows: [{ label: 'Tuition', value: null }], monthly: null, complete: true, gap: 0, savings: null, copy: { monthly: 'Monthly', gap: 'Gap', savings: 'Savings', unknown: 'Unknown' }, note: 'Choose a date' });
  const ui = render(<LegacyBudgetReport data={data} breakdown="Details" />);
  try { assert.equal(ui.container.querySelector('.study-stats')?.children.length, 3); assert.equal(ui.container.querySelector('.study-stats > div:first-child strong')?.textContent, '—'); assert.match(ui.container.querySelector('.study-stats > div:nth-child(2) strong')!.textContent!, /¥0/); assert.equal(ui.container.querySelector('.study-stats > div:last-child strong')?.textContent, '—'); assert.match(ui.container.textContent!, /Choose a date/); }
  finally { cleanup(); }
});
