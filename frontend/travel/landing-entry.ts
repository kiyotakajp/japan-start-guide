import { bindTravelLanding,unmountTravelLanding } from './landing-binding';
import type { LandingPorts } from './landing-binding';
import type { TripCalculatorRuntime } from './calculator';
interface LandingHost { JSGTravelView:TripCalculatorRuntime; JSGTravelLandingView?:{mount:typeof mountTravelLanding;unmount:typeof unmountTravelLanding} }
export function mountTravelLanding(root:HTMLElement,ports?:LandingPorts){return bindTravelLanding(root,ports,(window as unknown as LandingHost).JSGTravelView);}
const host=window as unknown as LandingHost;
if(host.JSGTravelLandingView && host.JSGTravelLandingView.mount!==mountTravelLanding)throw Error('A different travel landing view is already installed');
host.JSGTravelLandingView??=Object.freeze({mount:mountTravelLanding,unmount:unmountTravelLanding});
