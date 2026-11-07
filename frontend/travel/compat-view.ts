import {createElement} from 'react';
import {createPortal} from 'react-dom';
import {joinTravelTree} from './view-tree';
import {budgetText} from './budget-currency';
import {bindBudgetCurrency} from './currency-controller';
import type {PrepareCurrency,TravelCurrencyApi} from './currency-controller';

// The classic core retains the same public surface and renderer. Only the
// presentation adapter is borrowed from the already-loaded calculator chunk.
export {unmountBudgetCurrency} from './currency-controller';
export {mountReadyRoutes,unmountReadyRoutes} from './ready-routes-binding';
export {mountTravelCities,unmountTravelCities} from './cities-binding';
export {mountCustomPlaces,unmountCustomPlaces,mountMapFeedback,composeMapPanels} from './custom-places-binding';
export {joinTravelTree,createElement,createPortal,budgetText};
export {mountAccountLimitNotice} from '../account/limit-travel-binding';
export {createVisitorEnhancements} from '../visitor/enhancement-runtime';
const runtime={createElement,createPortal,joinTravelTree,budgetText};
export function mountBudgetCurrency(root:HTMLElement,api:TravelCurrencyApi,language:()=>unknown){
  const view=root.ownerDocument.defaultView&&Reflect.get(root.ownerDocument.defaultView,'JSGTripCalculatorView') as {prepareCurrency?:PrepareCurrency}|undefined;
  if(!view||!Object.isFrozen(view)||typeof view.prepareCurrency!=='function')return null;
  return bindBudgetCurrency(root,api,language,view.prepareCurrency,runtime);
}
