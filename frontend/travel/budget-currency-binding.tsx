import {currencyRuntime} from './BudgetCurrency';
import {bindBudgetCurrency} from './currency-controller';
import {prepareCurrency} from './currency-presentation';
import type {TravelCurrencyApi} from './currency-controller';
export type {TravelCurrencyApi,BudgetCurrencyBinding} from './currency-controller';
export {unmountBudgetCurrency} from './currency-controller';

export function mountBudgetCurrency(root:HTMLElement,api:TravelCurrencyApi,language:()=>unknown){
  return bindBudgetCurrency(root,api,language,prepareCurrency,currencyRuntime);
}
