import {finalizeTravelPage} from './finalize';
import type {TravelFinalizeWindow} from './finalize';
import {mount} from './page-entry';
import {mountTravelLanding} from './landing-entry';
import {mountBudgetCurrency} from './budget-currency-binding';
import {mountTripAccount} from './trip-account-entry';

finalizeTravelPage(document,window as TravelFinalizeWindow,mount(document),{
  landing:mountTravelLanding,currency:mountBudgetCurrency,account:mountTripAccount
});
