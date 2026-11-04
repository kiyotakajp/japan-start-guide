import {bindTravelShell,shellCopyKeys} from './shell';
import type {TravelShellPorts} from './shell';
import type {TripCalculatorRuntime} from './calculator';
interface ShellHost {JSGTravelView:TripCalculatorRuntime;JSGTravelShell?:{mount:typeof mountTravelShell;copyKeys:typeof shellCopyKeys}}
export function mountTravelShell(doc:Document,ports:TravelShellPorts){return bindTravelShell(doc,ports,(window as unknown as ShellHost).JSGTravelView);}
const host=window as unknown as ShellHost;
if(host.JSGTravelShell&&host.JSGTravelShell.mount!==mountTravelShell)throw Error('A different travel page is already installed');
host.JSGTravelShell??=Object.freeze({mount:mountTravelShell,copyKeys:shellCopyKeys});
