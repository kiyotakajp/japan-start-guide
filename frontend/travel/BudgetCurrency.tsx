import { createPortal } from 'react-dom';
import { budgetText, currencies } from './budget-currency';
import type { Currency, CurrencyPresentation } from './budget-currency';
import type { BudgetCopyKey } from './budget-copy';
import type { Language } from '../lib/i18n';

interface Target { key: string; host: Element }
export interface CurrencyTargets {
  labels: (Target & { copy: BudgetCopyKey })[];
  amounts: (Target & { amount: string })[];
  icons: (Target & { symbol: string })[];
  controls: Record<keyof CurrencyContent, HTMLElement>;
}
export interface BudgetCurrencyState {
  language: Language; view: CurrencyPresentation;
  defaults: { currency: Currency; disabled: boolean };
}
export interface BudgetCurrencyProps extends BudgetCurrencyState { targets: CurrencyTargets }
const currencySymbols = ['¥', '$', '₽', '€', '₸', '₴', '£', '¥', '₩'] as const;

/** Authored controls/text without mounting targets. The portal adapter and a
 * direct/SSR page consume these same nodes, not independently copied markup. */
export function currencyContent({ language, view, defaults }: BudgetCurrencyState) {
  const text = (key: BudgetCopyKey) => budgetText(key, language);
  return {
    currency: <select id="tripCurrencySelect" defaultValue={defaults.currency} disabled={defaults.disabled}>
      {currencies.map((code,index) => <option key={code} value={code}>{code} · {currencySymbols[index]}</option>)}
    </select>,
    'manual-summary': text('ownRate'), 'manual-label': view.manualLabel, 'manual-hint': text('rateHint'),
    status: <>{view.message}{view.source && <> · <a href="https://frankfurter.dev/" target="_blank" rel="noopener noreferrer">{text('source')}</a></>}</>,
    retry: <button type="button" id="tripCurrencyRetry" data-budget-copy="retry" hidden={view.retryHidden} disabled={view.retryDisabled}>{text('retry')}</button>,
    date: view.dateBadge,
  };
}
export type CurrencyContent = ReturnType<typeof currencyContent>;

/** Only target routing lives here. Portal keys stay stable across every update. */
export function BudgetCurrency({ targets, language, view, defaults }: BudgetCurrencyProps) {
  const parts=currencyContent({language,view,defaults});
  return [
    ...targets.labels.map(target => createPortal(target.copy === 'private' ? view.draft : budgetText(target.copy,language), target.host, target.key)),
    ...targets.amounts.map(target => createPortal(view.converted[target.amount] ?? '—', target.host, target.key)),
    ...targets.icons.map(target => createPortal(<use href={`#${target.symbol}`}/>, target.host, target.key)),
    ...(Object.keys(parts) as (keyof CurrencyContent)[]).map(key => createPortal(parts[key],targets.controls[key],key)),
  ];
}
