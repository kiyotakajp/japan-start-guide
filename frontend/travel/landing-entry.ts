import { bindTravelLanding,unmountTravelLanding } from './landing-binding';
import type { LandingPorts } from './landing-binding';
import type { TripCalculatorRuntime } from './calculator';
import {renderInitialLanding} from './TravelLanding';
import {landingDictionaryKeys} from './landing-copy';
import {decodeTravelFrame} from './frame-data';
interface LandingHost { JSGTravelView:TripCalculatorRuntime; JSGTravelLandingView?:{mount:typeof mountTravelLanding;unmount:typeof unmountTravelLanding;initial:typeof initialLanding;copyKeys:typeof landingDictionaryKeys;frame:typeof decodeTravelFrame} }
export function mountTravelLanding(root:HTMLElement,ports?:LandingPorts){return bindTravelLanding(root,ports,(window as unknown as LandingHost).JSGTravelView);}
export function initialLanding(data:Parameters<typeof renderInitialLanding>[1],flags?:Parameters<typeof renderInitialLanding>[2]){return renderInitialLanding(host.JSGTravelView,data,flags);}
const host=window as unknown as LandingHost;
if(host.JSGTravelLandingView && host.JSGTravelLandingView.mount!==mountTravelLanding)throw Error('A different travel landing view is already installed');
host.JSGTravelLandingView??=Object.freeze({mount:mountTravelLanding,unmount:unmountTravelLanding,initial:initialLanding,copyKeys:landingDictionaryKeys,frame:decodeTravelFrame});
