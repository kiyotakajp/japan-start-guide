import { createPortal } from 'react-dom';
import { budgetText } from './budget-currency';
import type { Currency, CurrencyPresentation } from './budget-currency';
import type { BudgetCopyKey } from './budget-copy';
import type { Language } from '../lib/i18n';

interface Target { key: string; host: Element }
export interface CurrencyTargets {
  labels: (Target & { copy: BudgetCopyKey })[];
  amounts: (Target & { amount: string })[];
  icons: (Target & { symbol: string })[];
  select: HTMLElement; manualSummary: HTMLElement; manualLabel: HTMLElement; manualHint: HTMLElement; status: HTMLElement;
  retry: HTMLElement; date: HTMLElement;
}
export interface BudgetCurrencyProps {
  targets: CurrencyTargets; language: Language; view: CurrencyPresentation;
  defaults: { currency: Currency; disabled: boolean };
}
const currencyLabels = { JPY: 'JPY · ¥', USD: 'USD · $', RUB: 'RUB · ₽', EUR: 'EUR · €', KZT: 'KZT · ₸', UAH: 'UAH · ₴', GBP: 'GBP · £', CNY: 'CNY · ¥', KRW: 'KRW · ₩' } as const;

/** One render tree; legacy code retains only the yen fields and entire native targets. */
export function BudgetCurrency({ targets, language, view, defaults }: BudgetCurrencyProps) {
  const text = (key: BudgetCopyKey) => budgetText(key, language);
  return <>
    {targets.labels.map(target => createPortal(target.copy === 'private' ? view.draft : text(target.copy), target.host, target.key))}
    {targets.amounts.map(target => createPortal(view.converted[target.amount] ?? '—', target.host, target.key))}
    {targets.icons.map(target => createPortal(<use href={`#${target.symbol}`}/>, target.host, target.key))}
    {createPortal(<select id="tripCurrencySelect" defaultValue={defaults.currency} disabled={defaults.disabled}>
      {Object.entries(currencyLabels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
    </select>, targets.select, 'currency')}
    {createPortal(text('ownRate'), targets.manualSummary, 'manual-summary')}
    {createPortal(view.manualLabel, targets.manualLabel, 'manual-label')}
    {createPortal(text('rateHint'), targets.manualHint, 'manual-hint')}
    {createPortal(<>{view.message}{view.source && <> · <a href="https://frankfurter.dev/" target="_blank" rel="noopener noreferrer">{text('source')}</a></>}</>, targets.status, 'status')}
    {createPortal(<button type="button" id="tripCurrencyRetry" data-budget-copy="retry" hidden={view.retryHidden} disabled={view.retryDisabled}>{text('retry')}</button>, targets.retry, 'retry')}
    {createPortal(view.dateBadge, targets.date, 'date')}
  </>;
}
