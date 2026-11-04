import {arrivalModel} from './arrival-model';
const host=(typeof window!=='undefined'?window:globalThis) as {JSGArrival?:typeof arrivalModel};
if(host.JSGArrival&&host.JSGArrival!==arrivalModel)throw Error('A different arrival model is already installed');
host.JSGArrival??=arrivalModel;
