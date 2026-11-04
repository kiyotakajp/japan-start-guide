import {createElement} from 'react';
import {createPortal} from 'react-dom';
import {joinTravelTree} from './view-tree';
import {budgetText} from './budget-currency';
import {renderCurrencyContent,renderBudgetCurrency} from './CurrencyView';
import type {BudgetCurrencyState,BudgetCurrencyProps} from './CurrencyView';
export type {CurrencyTargets,BudgetCurrencyState,BudgetCurrencyProps,CurrencyContent} from './CurrencyView';

export const currencyRuntime={createElement,createPortal,joinTravelTree,budgetText};
/** Public source facade; source ESM and compatibility entries share the JSX. */
export function currencyContent(state:BudgetCurrencyState){return renderCurrencyContent(currencyRuntime,state);}
export function BudgetCurrency(props:BudgetCurrencyProps){return renderBudgetCurrency(currencyRuntime,props);}
