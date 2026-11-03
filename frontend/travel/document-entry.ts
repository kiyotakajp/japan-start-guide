import { bindTravelChrome } from './chrome';
import type { TravelChromePorts } from './chrome';
import type { TripCalculatorRuntime } from './calculator';
interface DocumentHost {JSGTravelView:TripCalculatorRuntime;JSGTravelDocument?:{mountChrome:typeof mountTravelChrome}}
export function mountTravelChrome(doc:Document,ports:TravelChromePorts){return bindTravelChrome(doc,ports,(window as unknown as DocumentHost).JSGTravelView);}
const host=window as unknown as DocumentHost;
if(host.JSGTravelDocument && host.JSGTravelDocument.mountChrome!==mountTravelChrome)throw Error('A different travel document is already installed');
host.JSGTravelDocument??=Object.freeze({mountChrome:mountTravelChrome});
