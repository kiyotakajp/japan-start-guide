import {mountTravelPage} from './page';
import type {TravelPageWindow} from './page-contract';
const host=window as TravelPageWindow & {JSGTravelPage?:{mount:typeof mount}};
export function mount(doc:Document){return mountTravelPage(doc,host);}
if(host.JSGTravelPage&&host.JSGTravelPage.mount!==mount)throw Error('A different travel page is already installed');
host.JSGTravelPage??=Object.freeze({mount});
