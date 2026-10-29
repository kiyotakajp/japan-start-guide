import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { BudgetExtraControls, BudgetLivingControls } from '../frontend/route/BudgetControls';
import type { BudgetControlsData } from '../frontend/route/budget-controls';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://guide.example' });
for (const key of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : dom.window[key], configurable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const { render, fireEvent, cleanup } = await import('@testing-library/react');
const data = (): BudgetControlsData => ({ copy: { startupMonths: 'Arrival buffer', months: 'months', extrasInput: 'Extra school charges', unknown: 'Unknown', extraNote: 'No double counting', details: 'Living costs', bundle: 'One total', categories: 'Categories', categoriesNote: 'Replaces the aggregate', perMonth: 'yen/month', sourceLiving: 'JASSO 2023', food: 'Food', utilities: 'Utilities', transport: 'Transport', health: 'Health', personal: 'Personal' }, source: 'https://www.studyinjapan.go.jp/en/life/cost-of-living/', options: { version: 1, startupMonths: 3, extras: null, livingParts: null }, defaults: { food: 32000, utilities: 8000, transport: 4000, health: 3000, personal: 17000 } });

test('arrival buffer and extras retain native identities, explicit choices, help and unique FormData values', () => {
  const value = data(), ui = render(<form><BudgetExtraControls data={value} /></form>);
  try {
    const select = ui.container.querySelector('select')!, input = ui.container.querySelector('input')!;
    assert.deepEqual([...select.options].map(option => option.value), ['1', '3', '6']); assert.equal(select.value, '3'); assert.equal(input.value, ''); assert.equal(input.required, false);
    assert.equal(input.getAttribute('aria-describedby'), ui.container.querySelector('small')?.id);
    input.focus(); let events = 0; input.form!.addEventListener('input', () => { events++; });
    fireEvent.input(input, { target: { value: '0' } }); assert.equal(events, 1);
    ui.rerender(<form><BudgetExtraControls data={{ ...value, options: { ...value.options, startupMonths: 6, extras: 0 } }} /></form>);
    assert.equal(ui.container.querySelector('input'), input); assert.equal(document.activeElement, input); assert.equal(events, 1);
    const native = new dom.window.FormData(input.form!); assert.deepEqual(native.getAll('budgetStartup'), ['6']); assert.deepEqual(native.getAll('budgetExtras'), ['0']);
  } finally { cleanup(); }
});

test('category inputs are excluded from bundle FormData, then all five become enabled without replacement', () => {
  const value = data(), view = (d: BudgetControlsData) => <form><details><BudgetLivingControls data={d} /></details></form>, ui = render(view(value));
  try {
    const food = ui.container.querySelector<HTMLInputElement>('[name="budget-food"]')!; assert.equal(food.value, '32000'); assert.equal(food.disabled, true);
    assert.equal(new dom.window.FormData(food.form!).has('budget-food'), false);
    const parts = { ...value.defaults, transport: 0, health: null }; ui.rerender(view({ ...value, options: { ...value.options, livingParts: parts } }));
    assert.equal(ui.container.querySelector('[name="budget-food"]'), food); assert.equal(food.disabled, false); assert.equal(ui.container.querySelector<HTMLSelectElement>('select')!.value, 'categories');
    assert.equal(ui.container.querySelector<HTMLElement>('[data-living-parts]')!.hidden, false); assert.equal([...new dom.window.FormData(food.form!).keys()].filter(name => name.startsWith('budget-')).length, 5);
  } finally { cleanup(); }
});

test('invalid native text stays visible and marked until corrected, even when its model amount is null', () => {
  const value = data(), ui = render(<BudgetExtraControls data={value} />);
  try {
    const input = ui.container.querySelector('input')!;
    for (const invalid of ['-1', '1.5', '100000001']) {
      fireEvent.input(input, { target: { value: invalid } }); assert.equal(input.getAttribute('aria-invalid'), 'true');
      ui.rerender(<BudgetExtraControls data={{ ...value, options: { ...value.options, extras: null } }} />);
      assert.equal(input.value, invalid); assert.equal(input.getAttribute('aria-invalid'), 'true');
    }
    fireEvent.input(input, { target: { value: '' } }); assert.equal(input.getAttribute('aria-invalid'), 'false');
    fireEvent.input(input, { target: { value: '0' } }); assert.equal(input.getAttribute('aria-invalid'), 'false');
  } finally { cleanup(); }
});

test('switching modes preserves in-progress native category amounts instead of resetting to starter estimates', () => {
  const value = data(), active = { ...value, options: { ...value.options, livingParts: value.defaults } }, ui = render(<BudgetLivingControls data={active} />);
  try {
    const food = ui.container.querySelector<HTMLInputElement>('[name="budget-food"]')!; fireEvent.input(food, { target: { value: '45000' } });
    ui.rerender(<BudgetLivingControls data={value} />); assert.equal(food.value, '45000'); assert.equal(food.disabled, true);
    ui.rerender(<BudgetLivingControls data={active} />); assert.equal(food.value, '45000'); assert.equal(food.disabled, false);
  } finally { cleanup(); }
});

test('localized rerenders preserve the native disclosure inspection and input focus', () => {
  const value = data(), view = (d: BudgetControlsData) => <details><BudgetLivingControls data={d} /></details>, ui = render(view(value));
  try {
    const details = ui.container.querySelector('details')!, mode = ui.container.querySelector('select')!; details.open = true; mode.focus();
    ui.rerender(view({ ...value, copy: { ...value.copy, details: '生活費を項目別に設定', bundle: '合計金額', categories: '項目別' } }));
    assert.equal(details.open, true); assert.equal(document.activeElement, mode); assert.equal(ui.container.querySelector('summary')?.textContent, '生活費を項目別に設定');
  } finally { cleanup(); }
});

test('copy is text, and only credential-free HTTPS source links can be opened', () => {
  const value = data(), ui = render(<BudgetLivingControls data={value} />);
  try {
    assert.equal(ui.container.querySelector('a')?.rel, 'noopener noreferrer');
    for (const source of ['javascript:alert(1)', '//evil.example', 'https://user:secret@example.com', 'http://example.com']) {
      ui.rerender(<BudgetLivingControls data={{ ...value, source, copy: { ...value.copy, categoriesNote: '<img src=x>' } }} />);
      assert.equal(ui.container.querySelector('a,img,script'), null); assert.match(ui.container.textContent!, /<img src=x>/);
    }
  } finally { cleanup(); }
});
