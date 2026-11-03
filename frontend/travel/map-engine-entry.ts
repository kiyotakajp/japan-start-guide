import { attachTravelMap } from './map-engine';
interface EngineHost {JSGTravelMap?:{attach:typeof attachTravelMap}}
const host=window as unknown as EngineHost;
if(host.JSGTravelMap && host.JSGTravelMap.attach!==attachTravelMap)throw Error('A different travel map engine is already installed');
host.JSGTravelMap??=Object.freeze({attach:attachTravelMap});
