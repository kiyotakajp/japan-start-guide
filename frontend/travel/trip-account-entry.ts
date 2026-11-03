import { bindTripAccount, unmountTripAccount } from './trip-account-binding';
import type { TripAccountPorts } from './trip-account-binding';
import type { TripCalculatorRuntime } from './calculator';
interface TripAccountHost { JSGTravelView:TripCalculatorRuntime; JSGTravelAccountView?:{mount:typeof mountTripAccount;unmount:typeof unmountTripAccount} }
export function mountTripAccount(root:HTMLElement,ports:TripAccountPorts){return bindTripAccount(root,ports,(window as unknown as TripAccountHost).JSGTravelView);}
const host=window as unknown as TripAccountHost;
if(host.JSGTravelAccountView && host.JSGTravelAccountView.mount!==mountTripAccount)throw Error('A different trip account view is already installed');
host.JSGTravelAccountView??=Object.freeze({mount:mountTripAccount,unmount:unmountTripAccount});
