import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { BudgetCurrency } from './BudgetCurrency';
import type { CurrencyTargets, BudgetCurrencyProps } from './BudgetCurrency';
import { budgetCopyKey, budgetLanguage, currencyAmountIds, currencyStorageName, currencyPresentation, isCurrency, lineSymbols, readRateState } from './budget-currency';

export interface TravelCurrencyApi {
  getRateState: () => unknown;
  parseYen: (text: string) => unknown;
  requestRates: (force?: boolean) => unknown;
}
const bindings = new WeakMap<HTMLElement, BudgetCurrencyBinding>();
const retiredRoots = new WeakSet<HTMLElement>();
type Control = HTMLSelectElement | HTMLInputElement | HTMLButtonElement;
export interface BudgetCurrencyBinding { refresh: () => boolean; retire: () => void; active: () => boolean }

export function mountBudgetCurrency(root: HTMLElement, api: TravelCurrencyApi, language: () => unknown): BudgetCurrencyBinding | null {
  if (retiredRoots.has(root) || !root.isConnected) return null;
  const previous = bindings.get(root);
  if (previous) { previous.refresh(); return previous; }
  const doc = root.ownerDocument, nativeWindow = doc.defaultView;
  if (!nativeWindow) return null;
  const win = nativeWindow;
  const find = <T extends HTMLElement>(id: string) => {
    const target = doc.getElementById(id);
    if (!target || !root.contains(target)) throw Error(`Missing travel budget target: ${id}`);
    return target as T;
  };
  // Read everything that must survive replacement before touching the scaffold.
  const oldSelect = find<HTMLSelectElement>('tripCurrencySelect'), oldManual = find<HTMLInputElement>('tripManualRateInput');
  const manual = find<HTMLDetailsElement>('tripManualRate'), status = find('tripCurrencyStatus'), date = find('tripDateBadge');
  const oldRetry = find<HTMLButtonElement>('tripCurrencyRetry'), details = find<HTMLDetailsElement>('tripBudgetDetails');
  const form = find<HTMLFormElement>('tripBudgetForm');
  const start = find<HTMLInputElement>('tripStartDate'), end = find<HTMLInputElement>('tripEndDate');
  const manualSummary = manual.querySelector<HTMLElement>('summary'), manualLabel = find('tripManualLabel');
  const manualHint = manual.querySelector<HTMLElement>('[data-budget-copy="rateHint"]');
  if (!manualSummary || !manualHint) throw Error('Missing manual rate text targets');
  const manualTargets = { manualSummary, manualLabel, manualHint };
  const focusCurrency = doc.activeElement === oldSelect, focusRetry = doc.activeElement === oldRetry;
  let currency = isCurrency(oldSelect.value) ? oldSelect.value : 'USD';
  try {
    const saved = win.localStorage.getItem(currencyStorageName);
    // Do not overwrite a choice made while the page's other scripts were loading.
    if (oldSelect.value === [...oldSelect.options].find(option => option.defaultSelected)?.value && isCurrency(saved)) currency = saved;
  } catch { /* Optional preference, never a trip-storage failure. */ }
  const defaults: BudgetCurrencyProps['defaults'] = { currency, disabled: oldSelect.disabled };
  const holder = (old: HTMLElement) => {
    const host = doc.createElement('span'); host.style.display = 'contents'; host.dataset.travelCurrencyOwned = '';
    old.before(host); old.remove(); return host;
  };
  const select = holder(oldSelect), retry = holder(oldRetry);
  manual.dataset.travelCurrencyOwned = '';
  manualSummary.replaceChildren(); manualLabel.replaceChildren(); manualHint.replaceChildren();
  status.replaceChildren(); status.dataset.travelCurrencyOwned = '';
  date.replaceChildren(); date.dataset.travelCurrencyOwned = '';
  const labels: CurrencyTargets['labels'] = [];
  for (const target of root.querySelectorAll<HTMLElement>('[data-budget-copy]')) {
    if (!manual.contains(target) && budgetCopyKey(target.dataset.budgetCopy)) {
      target.replaceChildren(); labels.push({ host: target, key: `copy:${labels.length}`, copy: target.dataset.budgetCopy });
    }
  }
  const renderHost = doc.createElement('span'); renderHost.hidden = true; renderHost.dataset.travelCurrencyRoot = ''; root.append(renderHost);
  const reactRoot = createRoot(renderHost), identities = new WeakMap<Element, string>();
  let nextIdentity = 0, retired = false, requestFailed = false;
  const key = (target: Element) => { let value = identities.get(target); if (!value) { value = `target:${++nextIdentity}`; identities.set(target, value); } return value; };
  const active = () => !retired && root.isConnected && root.contains(renderHost);
  const controls = () => ({ currency: find<HTMLSelectElement>('tripCurrencySelect'), manual: find<HTMLInputElement>('tripManualRateInput') });
  const enabled = (control: Control) => active() && control.isConnected && root.contains(control) && !control.disabled && !control.closest('[inert],fieldset[disabled]');
  const parse = (raw: string) => { try { return api.parseYen(raw); } catch { return null; } };
  function refresh() {
    if (!active()) return false;
    let state;
    try { state = readRateState(api.getRateState()); } catch { state = readRateState(null); }
    if (requestFailed) state = { ...state, failed: true };
    const input = doc.getElementById('tripManualRateInput') as HTMLInputElement | null;
    const choice = doc.getElementById('tripCurrencySelect') as HTMLSelectElement | null;
    const code = choice && root.contains(choice) && isCurrency(choice.value) ? choice.value : defaults.currency;
    const amounts: Record<string, unknown> = {}, amountTargets: CurrencyTargets['amounts'] = [], icons: CurrencyTargets['icons'] = [];
    for (const id of currencyAmountIds) {
      const yen = doc.getElementById(id);
      if (!yen || !root.contains(yen)) continue;
      amounts[id] = parse(yen.textContent ?? '');
      let out = root.querySelector<HTMLElement>(`[data-trip-converted="${id}"]`);
      if (!out) { out = doc.createElement('small'); out.dataset.tripConverted = id; yen.parentElement?.append(out); }
      if (!identities.has(out)) out.replaceChildren();
      out.dataset.summaryRoot = ''; amountTargets.push({ host: out, key: key(out), amount: id });
    }
    for (const [id, symbol] of Object.entries(lineSymbols)) {
      const row = doc.getElementById(id)?.parentElement;
      if (!row || !root.contains(row)) continue;
      let icon = row.querySelector<SVGElement>('.tb-line-icon');
      if (!icon) { icon = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'); icon.setAttribute('class', 'tl-icon tb-line-icon'); icon.setAttribute('aria-hidden', 'true'); row.prepend(icon); }
      if (!identities.has(icon)) icon.replaceChildren();
      icons.push({ host: icon, key: key(icon), symbol });
    }
    const info = root.querySelector('#tripBudgetTips p');
    if (info) {
      let icon = info.querySelector<SVGElement>('svg');
      if (!icon) { icon = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'); icon.setAttribute('class', 'tl-icon tb-line-icon'); icon.setAttribute('aria-hidden', 'true'); info.prepend(icon); }
      if (!identities.has(icon)) icon.replaceChildren();
      icons.push({ host: icon, key: key(icon), symbol: 'tb-info' });
    }
    let lang;
    try { lang = budgetLanguage(language()); } catch { lang = budgetLanguage(null); }
    const view = currencyPresentation({ language: lang, currency: code, state, amounts,
      manual: input && root.contains(input) ? input.value : oldManual.value, badInput: input?.validity.badInput ?? false,
      start: start.value, end: end.value, draftStatus: form.dataset.draftStatus });
    for (const target of amountTargets) target.host.toggleAttribute('hidden', code === 'JPY');
    manual.hidden = view.manualHidden;
    oldManual.setAttribute('aria-invalid', String(view.manualInvalid));
    for (const target of labels) target.host.setAttribute('data-summary-root', '');
    flushSync(() => reactRoot.render(<BudgetCurrency targets={{ labels: labels.filter(item => root.contains(item.host)), amounts: amountTargets, icons, select, ...manualTargets, status, retry, date }} language={lang} view={view} defaults={defaults}/>));
    return true;
  }
  function load(force = false) {
    if (!active()) return;
    const fields = controls();
    if (fields.currency.value === 'JPY' || fields.manual.value !== '') return;
    requestFailed = false;
    try {
      const requested = api.requestRates(force);
      // A cache hit returns void; it needs no extra asynchronous render. Observe
      // actual requests so a failed adapter cannot leave an unhandled rejection.
      if (requested && (typeof requested === 'object' || typeof requested === 'function') && 'then' in requested && typeof requested.then === 'function') {
        Promise.resolve(requested).then(() => { if (active()) refresh(); }, () => { if (active()) { requestFailed = true; refresh(); } });
      }
    } catch { requestFailed = true; refresh(); }
  }
  const edit = (event: Event) => {
    if (!active()) return;
    const fields = controls(), target = event.target;
    if (event.type === 'change' && target === fields.currency && enabled(fields.currency) && isCurrency(fields.currency.value)) {
      fields.manual.value = ''; manual.open = false;
      try { win.localStorage.setItem(currencyStorageName, fields.currency.value); } catch { /* Optional preference only. */ }
      refresh(); load();
    } else if (event.type === 'input' && target === fields.manual && enabled(fields.manual) && !fields.manual.readOnly) refresh();
  };
  const retryLoad = (event: Event) => {
    if (!active()) return;
    const button = doc.getElementById('tripCurrencyRetry');
    if (button instanceof win.HTMLButtonElement && event.target === button && enabled(button)) load(true);
  };
  const toggle = () => { if (active() && details.open) { refresh(); load(); } };
  const pagehide = (event: PageTransitionEvent) => { if (!event.persisted) retire(); };
  function retire() {
    if (retired) return;
    retired = true; retiredRoots.add(root); bindings.delete(root);
    root.removeEventListener('change', edit, true); root.removeEventListener('input', edit, true); root.removeEventListener('click', retryLoad, true);
    details.removeEventListener('toggle', toggle);
    for (const name of ['languageChanged', 'jsg:trip-budget-updated', 'jsg:trip-draft-updated', 'jsg:exchange-rates-updated', 'pageshow']) win.removeEventListener(name, refresh);
    win.removeEventListener('pagehide', pagehide); reactRoot.unmount(); renderHost.remove();
  }
  const binding = { refresh, retire, active };
  bindings.set(root, binding);
  root.addEventListener('change', edit, true); root.addEventListener('input', edit, true); root.addEventListener('click', retryLoad, true);
  details.addEventListener('toggle', toggle);
  for (const name of ['languageChanged', 'jsg:trip-budget-updated', 'jsg:trip-draft-updated', 'jsg:exchange-rates-updated', 'pageshow']) win.addEventListener(name, refresh);
  win.addEventListener('pagehide', pagehide);
  refresh();
  if (focusCurrency) controls().currency.focus({ preventScroll: true });
  if (focusRetry) find<HTMLButtonElement>('tripCurrencyRetry').focus({ preventScroll: true });
  if (details.open) load();
  return binding;
}
export function unmountBudgetCurrency(root: HTMLElement) { bindings.get(root)?.retire(); }
