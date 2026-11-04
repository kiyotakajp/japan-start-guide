import { bindTripCalculator, unmountTripCalculator } from './calculator';
import type { TripCalculatorPorts, TripCalculatorRuntime } from './calculator';
import { calculatorCopyKeys } from './calculator-copy';
import {prepareCurrency} from './currency-presentation';
interface CalculatorHost { JSGTravelView: TripCalculatorRuntime; JSGTripCalculatorView?: { mount: typeof mountTripCalculator; unmount: typeof unmountTripCalculator; copyKeys: typeof calculatorCopyKeys; prepareCurrency:typeof prepareCurrency } }
export function mountTripCalculator(root: HTMLElement, packet: unknown, ports: TripCalculatorPorts) {
  return bindTripCalculator(root,packet,ports,(window as unknown as CalculatorHost).JSGTravelView);
}
const host = window as unknown as CalculatorHost;
if (host.JSGTripCalculatorView && host.JSGTripCalculatorView.mount !== mountTripCalculator) throw Error('A different trip calculator view is already installed');
host.JSGTripCalculatorView ??= Object.freeze({mount:mountTripCalculator,unmount:unmountTripCalculator,copyKeys:Object.freeze(calculatorCopyKeys),prepareCurrency});
