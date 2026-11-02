import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { act } from 'react';
import { budgetCopy } from '../frontend/travel/budget-copy';
import { budgetCopyKey, budgetLanguage, budgetText, currencies, currencyAmountIds, currencyStorageName, currencyPresentation, isCurrency, readRateState } from '../frontend/travel/budget-currency';
import type { CurrencyInput, RateState } from '../frontend/travel/budget-currency';
import type { Language } from '../frontend/lib/i18n';
import { mountBudgetCurrency, unmountBudgetCurrency } from '../frontend/travel/budget-currency-binding';
import type { TravelCurrencyApi } from '../frontend/travel/budget-currency-binding';

const html = await readFile('travel.html', 'utf8');
const rates: RateState = { loading: false, failed: false, stale: false, rates: { USD: { rate: 0.006, date: '2026-11-02' }, RUB: { rate: 0.5, date: '2026-11-02' } } };
const input = (overrides: Partial<CurrencyInput> = {}): CurrencyInput => ({ language: 'ru', currency: 'USD', manual: '', badInput: false, state: structuredClone(rates), amounts: { total: [10000, 20000], zero: [0], same: [100, 100] }, start: '', end: '', draftStatus: undefined, ...overrides });

test('travel presentation copy is complete in three languages and has no untyped lookup fallback', () => {
  assert.equal(createHash('sha256').update(JSON.stringify(budgetCopy)).digest('hex'), '054bbfd40b66a989b651d03e2851da3302feb867f15fd6583c054ce24cb90fff', 'all localized copy is preserved from the legacy presentation');
  for (const key of Object.keys(budgetCopy)) {
    assert.equal(budgetCopyKey(key), true);
    for (const language of ['ru', 'en', 'jp'] as const) {
      const value = budgetText(key as keyof typeof budgetCopy, language);
      assert.ok(value.length > 0); if (language !== 'ru') assert.doesNotMatch(value, /[А-Яа-яЁё]/);
    }
  }
  for (const key of ['__proto__', 'constructor', '<img>', null]) assert.equal(budgetCopyKey(key), false);
  assert.equal(budgetLanguage('ja'), 'ru'); assert.equal(budgetLanguage('jp'), 'jp');
  assert.equal(isCurrency('JPY'), true); assert.equal(isCurrency('<script>'), false);
});

test('untrusted exchange records reject strings, unsafe rates and markup without mutating a cache', () => {
  const malformed = { loading: true, failed: false, stale: true, rates: {
    USD: { rate: 0.006, date: '2026-11-02' }, RUB: { rate: '0.5', date: '2026-11-02' }, EUR: { rate: -1, date: '2026-11-02' },
    GBP: { rate: Infinity, date: '2026-11-02' }, CNY: { rate: 1e7, date: '2026-11-02' }, KRW: { rate: 1, date: '<img>' },
  } };
  const before = structuredClone(malformed), view = readRateState(malformed);
  assert.deepEqual(view.rates, { USD: { rate: 0.006, date: '2026-11-02' } }); assert.deepEqual(malformed, before);
  view.rates.USD!.rate = 999; assert.equal(malformed.rates.USD.rate, 0.006);
  for (const value of [undefined, null, [], { rates: [] }]) assert.deepEqual(readRateState(value), { loading: false, failed: true, stale: false, rates: {} });
});

for (const language of ['ru', 'en', 'jp'] as const) test(`reference, manual, offline and yen-only views remain estimates (${language})`, () => {
  const source = input({ language }), before = structuredClone(source), view = currencyPresentation(source);
  const format = (value: number) => new Intl.NumberFormat({ ru: 'ru-RU', en: 'en-US', jp: 'ja-JP' }[language], { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
  assert.equal(view.converted.total, `≈ ${format(60)} – ${format(120)}`); assert.equal(view.converted.zero, `≈ ${format(0)}`);
  assert.equal(view.converted.same, `≈ ${format(0.6)}`); assert.equal(view.source, true); assert.equal(view.retryHidden, true);
  assert.deepEqual(source, before);
  const stale = currencyPresentation(input({ language, state: { ...rates, stale: true } }));
  assert.match(stale.message, new RegExp(budgetText('stale', language))); assert.equal(stale.retryHidden, false);
  const manual = currencyPresentation(input({ language, manual: '0.01' }));
  assert.equal(manual.source, false); assert.equal(manual.retryHidden, true); assert.equal(manual.manualInvalid, false);
  for (const value of ['0', '-1', '1000001', 'NaN', 'Infinity']) {
    const invalid = currencyPresentation(input({ language, manual: value }));
    assert.equal(invalid.manualInvalid, true); assert.equal(invalid.converted.total, '—');
  }
  assert.equal(currencyPresentation(input({ language, manual: '', badInput: true })).converted.total, '—');
  const yen = currencyPresentation(input({ language, currency: 'JPY', manual: '-1' }));
  assert.equal(yen.message, budgetText('yenOnly', language)); assert.equal(yen.manualHidden, true); assert.equal(yen.source, false); assert.equal(yen.converted.total, '—');
  const offline = currencyPresentation(input({ language, state: { failed: true, loading: false, stale: false, rates: {} } }));
  assert.equal(offline.message, budgetText('unavailable', language)); assert.equal(offline.converted.total, '—');
  const loading = currencyPresentation(input({ language, state: { failed: false, loading: true, stale: false, rates: {} } }));
  assert.equal(loading.message, budgetText('loading', language)); assert.equal(loading.retryDisabled, true);
});

test('currency range projection never invents values from malformed, negative or overflowing amounts', () => {
  for (const value of [null, '100', [], [NaN], [-1], [10, 20, 30], [1e308, 1e308]]) {
    assert.equal(currencyPresentation(input({ manual: '1000000', amounts: { invalid: value } })).converted.invalid, '—');
  }
  for (const currency of currencies) {
    const view = currencyPresentation(input({ currency }));
    assert.equal(view.source, ['USD', 'RUB'].includes(currency));
    if (!['USD', 'RUB'].includes(currency)) assert.equal(view.converted.total, '—');
  }
});

async function fixture(t: TestContext, setup: (w: JSDOM['window']) => void = () => {}) {
  const dom = new JSDOM(html, { url: 'https://guide.example/travel.html', pretendToBeVisual: true }), w = dom.window, d = w.document;
  for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) {
    Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true });
  }
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const root = d.getElementById('tripBudgetCalculator')!;
  const tips = d.getElementById('tripBudgetTips')!;
  tips.innerHTML = '<div><b id="tripPerPersonRange">¥10,000–20,000</b></div><div><b id="tripPerDayRange">¥1,000–2,000</b></div><p>Estimate only.</p>';
  for (const id of currencyAmountIds) d.getElementById(id)!.textContent = '¥10,000–20,000';
  setup(w);
  let language: Language = 'ru', state: unknown = structuredClone(rates);
  const loads: boolean[] = [], errors: unknown[] = [];
  w.addEventListener('error', event => errors.push(event.error));
  let request: TravelCurrencyApi['requestRates'] = force => { loads.push(force ?? false); };
  const api: TravelCurrencyApi = { getRateState: () => state, parseYen: text => text === '—' ? null : [10000, 20000], requestRates: force => request(force) };
  let binding!: NonNullable<ReturnType<typeof mountBudgetCurrency>>;
  act(() => { binding = mountBudgetCurrency(root, api, () => language)!; });
  const notify = (name = 'jsg:trip-budget-updated') => act(() => w.dispatchEvent(new w.Event(name)));
  t.after(() => { act(() => unmountBudgetCurrency(root)); assert.deepEqual(errors, []); w.close(); });
  return { w, d, root, tips, binding, api, loads, notify, errors,
    setLanguage(value: Language) { language = value; notify('languageChanged'); },
    setState(value: unknown) { state = value; notify('jsg:exchange-rates-updated'); },
    setRequest(value: TravelCurrencyApi['requestRates']) { request = value; },
    edit(id: string, value: string, type = 'change') { act(() => { const field = d.getElementById(id) as HTMLInputElement; field.value = value; field.dispatchEvent(new w.Event(type)); }); },
  };
}

test('one render tree retains raw manual drafts, native trip settings, focus and open details on translation', async t => {
  let originalManual!: HTMLInputElement;
  const f = await fixture(t, w => { originalManual = w.document.getElementById('tripManualRateInput') as HTMLInputElement; originalManual.value = '0.015'; });
  const manual = f.d.getElementById('tripManualRateInput') as HTMLInputElement, details = f.d.getElementById('tripManualRate') as HTMLDetailsElement;
  assert.equal(manual, originalManual); manual.focus(); details.open = true;
  const form = f.d.getElementById('tripBudgetForm')!, yen = f.d.getElementById('tripTotalRange')!, before = yen.textContent;
  f.edit('tripStartDate', '2027-04-01'); f.edit('tripTravelers', '3');
  for (const language of ['en', 'jp', 'ru'] as const) {
    f.setLanguage(language); assert.equal(f.d.getElementById('tripManualRateInput'), manual);
    assert.equal(manual.value, '0.015'); assert.equal(f.d.activeElement, manual); assert.equal(details.open, true);
    assert.equal(f.d.getElementById('tripBudgetForm'), form); assert.equal(yen.textContent, before);
    assert.equal((f.d.getElementById('tripStartDate') as HTMLInputElement).value, '2027-04-01');
    assert.equal(f.root.querySelectorAll('[data-trip-converted]').length, 10);
    assert.equal(f.root.querySelectorAll('[data-travel-currency-root]').length, 1);
  }
  let same: ReturnType<typeof mountBudgetCurrency>;
  act(() => { same = mountBudgetCurrency(f.root, f.api, () => 'ru'); }); assert.equal(same!, f.binding);
  assert.equal(f.loads.length, 0);
});

test('raw bad-input validity is never replaced by a valid reference-rate result', async t => {
  let original!: HTMLInputElement;
  const f = await fixture(t, w => {
    original = w.document.getElementById('tripManualRateInput') as HTMLInputElement;
    // jsdom cannot represent the browser's unfinished numeric text; preserve its
    // native validity contract rather than pretending it is an ordinary empty field.
    Object.defineProperty(original, 'validity', { get: () => ({ badInput: true }), configurable: true });
  });
  assert.equal(f.d.getElementById('tripManualRateInput'), original);
  assert.equal(original.getAttribute('aria-invalid'), 'true');
  assert.equal(f.root.querySelector('[data-trip-converted="tripTotalRange"]')!.textContent, '—');
  f.setLanguage('jp'); assert.equal(original.getAttribute('aria-invalid'), 'true');
});

test('reference rates load only on disclosure, currency edit or retry; changing currency clears only the manual rate', async t => {
  const f = await fixture(t), details = f.d.getElementById('tripBudgetDetails') as HTMLDetailsElement;
  assert.deepEqual(f.loads, []);
  act(() => { details.open = true; details.dispatchEvent(new f.w.Event('toggle')); });
  assert.ok(f.loads.length > 0);
  f.edit('tripManualRateInput', '0.01', 'input');
  const count = f.loads.length; f.edit('tripCurrencySelect', 'JPY');
  assert.equal(f.loads.length, count); assert.equal((f.d.getElementById('tripManualRateInput') as HTMLInputElement).value, '');
  assert.equal((f.d.getElementById('tripManualRate') as HTMLDetailsElement).hidden, true);
  assert.equal(f.w.localStorage.getItem(currencyStorageName), 'JPY');
  f.edit('tripCurrencySelect', 'EUR'); assert.ok(f.loads.length > count);
  f.setState({ loading: false, failed: true, stale: false, rates: {} });
  act(() => f.d.getElementById('tripCurrencyRetry')!.click()); assert.equal(f.loads.at(-1), true);
  const select = f.d.getElementById('tripCurrencySelect') as HTMLSelectElement;
  select.disabled = true; const previous = f.w.localStorage.getItem(currencyStorageName); f.edit(select.id, 'RUB');
  assert.equal(f.w.localStorage.getItem(currencyStorageName), previous);
});

test('removed calculated rows retire their own portals without duplicate icons, lost input or changed yen totals', async t => {
  const f = await fixture(t), manual = f.d.getElementById('tripManualRateInput')!;
  for (let index = 0; index < 6; index++) {
    f.tips.innerHTML = '<div><b id="tripPerPersonRange">¥10,000–20,000</b></div><div><b id="tripPerDayRange">¥1,000–2,000</b></div><p>Estimate only.</p>';
    f.notify();
    assert.equal(f.root.querySelectorAll('[data-trip-converted]').length, 10);
    assert.equal(f.tips.querySelectorAll('.tb-line-icon').length, 3);
    assert.equal(f.d.getElementById('tripManualRateInput'), manual);
  }
  f.d.getElementById('tripTotalRange')!.textContent = '—'; f.notify();
  assert.equal(f.root.querySelector('[data-trip-converted="tripTotalRange"]')!.textContent, '—');
});

test('draft notices are localized, preferences cannot erase trip storage and source links stay safe', async t => {
  const f = await fixture(t, w => {
    w.localStorage.setItem('jsg-travel-budget-draft-v1', '{untouched'); w.localStorage.setItem(currencyStorageName, 'RUB');
  });
  assert.equal((f.d.getElementById('tripCurrencySelect') as HTMLSelectElement).value, 'RUB');
  for (const status of ['saved', 'restored', 'cleared', 'unavailable', 'invalid', 'unknown']) {
    f.d.getElementById('tripBudgetForm')!.dataset.draftStatus = status;
    for (const language of ['ru', 'en', 'jp'] as const) {
      f.setLanguage(language); const text = f.root.querySelector('[data-budget-copy="private"]')!.textContent!;
      assert.ok(text.length > 0); if (language !== 'ru') assert.doesNotMatch(text, /[А-Яа-яЁё]/);
    }
  }
  f.edit('tripCurrencySelect', 'USD'); assert.equal(f.w.localStorage.getItem('jsg-travel-budget-draft-v1'), '{untouched');
  const link = f.d.querySelector<HTMLAnchorElement>('#tripCurrencyStatus a')!;
  assert.equal(link.href, 'https://frankfurter.dev/'); assert.equal(link.target, '_blank'); assert.equal(link.rel, 'noopener noreferrer');
});

test('an early user currency choice wins over a stored preference, including blocked preference storage', async t => {
  const f = await fixture(t, w => {
    w.localStorage.setItem(currencyStorageName, 'RUB'); (w.document.getElementById('tripCurrencySelect') as HTMLSelectElement).value = 'EUR';
    w.Storage.prototype.setItem = () => { throw Error('Storage blocked'); };
  });
  assert.equal((f.d.getElementById('tripCurrencySelect') as HTMLSelectElement).value, 'EUR');
  f.edit('tripCurrencySelect', 'USD'); assert.match(f.d.getElementById('tripCurrencyStatus')!.textContent!, /2026-11-02/);
});

test('retirement rejects late events and pending rates, while bfcache pagehide retains the live form', async t => {
  const f = await fixture(t);
  act(() => f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide', { persisted: true })));
  assert.equal(f.binding.active(), true); f.notify('pageshow');
  let resolve!: () => void;
  f.setRequest(() => new Promise<void>(yes => { resolve = yes; }));
  f.edit('tripCurrencySelect', 'EUR');
  act(() => f.binding.retire()); assert.equal(f.binding.active(), false);
  const before = f.root.innerHTML; await act(async () => { resolve(); await Promise.resolve(); });
  f.notify(); assert.equal(f.root.innerHTML, before); assert.equal(f.binding.refresh(), false);
  assert.equal(mountBudgetCurrency(f.root, f.api, () => 'ru'), null);
});

test('incomplete native scaffolds are rejected before controls or text are replaced', () => {
  const dom = new JSDOM(html), d = dom.window.document, root = d.getElementById('tripBudgetCalculator')!;
  try {
    d.getElementById('tripEndDate')!.remove(); const before = root.innerHTML;
    assert.throws(() => mountBudgetCurrency(root, { getRateState() {}, parseYen() {}, requestRates() {} }, () => 'en'), /tripEndDate/);
    assert.equal(root.innerHTML, before); assert.equal(root.querySelector('[data-travel-currency-root]'), null);
  } finally { dom.window.close(); }
});

test('throwing or rejected rate loaders stay recoverable and detached targets cannot request or save preferences', async t => {
  const f = await fixture(t);
  f.setRequest(() => { throw Error('Synchronous failure'); });
  f.edit('tripCurrencySelect', 'EUR'); assert.match(f.d.getElementById('tripCurrencyStatus')!.textContent!, /недоступен/);
  f.setRequest(() => Promise.reject(Error('Async failure')));
  await act(async () => { f.d.getElementById('tripCurrencyRetry')!.click(); await Promise.resolve(); });
  assert.equal(f.d.getElementById('tripCurrencyRetry')!.hidden, false);
  const stored = f.w.localStorage.getItem(currencyStorageName), before = f.root.innerHTML;
  const select = f.d.getElementById('tripCurrencySelect') as HTMLSelectElement;
  f.root.remove(); act(() => { select.value = 'RUB'; select.dispatchEvent(new f.w.Event('change')); }); f.notify();
  assert.equal(f.w.localStorage.getItem(currencyStorageName), stored);
  assert.equal(f.root.querySelector('[data-trip-converted="tripTotalRange"]')!.textContent, '—');
  assert.equal(f.root.innerHTML, before);
});
