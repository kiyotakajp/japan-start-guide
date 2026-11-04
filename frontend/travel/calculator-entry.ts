import { bindTripCalculator, unmountTripCalculator,readTripCalculator } from './calculator';
import type { TripCalculatorPorts, TripCalculatorRuntime } from './calculator';
import { calculatorCopyKeys,calculatorFields } from './calculator-copy';
import {prepareCurrency} from './currency-presentation';
import {renderInitialCalculator} from './TripCalculator';
import {renderCurrencyComposition} from './CurrencyView';
import {lineSymbols} from './budget-currency';
import {amountIds} from './calculator-state';
interface CalculatorHost { JSGTravelView: TripCalculatorRuntime; JSGTripCalculatorView?: { mount: typeof mountTripCalculator; unmount: typeof unmountTripCalculator; copyKeys: typeof calculatorCopyKeys; prepareCurrency:typeof prepareCurrency; initial:typeof initialCalculator; currency:typeof initialCurrency; decode:typeof readTripCalculator; amountIds:typeof amountIds; fields:typeof calculatorFields } }
export function mountTripCalculator(root: HTMLElement, packet: unknown, ports: TripCalculatorPorts) {
  return bindTripCalculator(root,packet,ports,(window as unknown as CalculatorHost).JSGTravelView);
}
export function initialCalculator(data:Parameters<typeof renderInitialCalculator>[1],flags?:Parameters<typeof renderInitialCalculator>[2]){return renderInitialCalculator(host.JSGTravelView,data,flags);}
export function initialCurrency(data:Parameters<typeof renderCurrencyComposition>[1]){return renderCurrencyComposition(host.JSGTravelView,data,lineSymbols);}
const host = window as unknown as CalculatorHost;
if (host.JSGTripCalculatorView && host.JSGTripCalculatorView.mount !== mountTripCalculator) throw Error('A different trip calculator view is already installed');
host.JSGTripCalculatorView ??= Object.freeze({mount:mountTripCalculator,unmount:unmountTripCalculator,copyKeys:Object.freeze(calculatorCopyKeys),prepareCurrency,initial:initialCalculator,currency:initialCurrency,decode:readTripCalculator,amountIds,fields:calculatorFields});
