import { attachTravelMap } from './map-engine';
import { createTravelMapController } from './map-controller';
interface EngineHost {JSGTravelMap?:{attach:typeof attachTravelMap;createController:typeof createTravelMapController}}
const host=window as unknown as EngineHost;
if(host.JSGTravelMap && (host.JSGTravelMap.attach!==attachTravelMap||host.JSGTravelMap.createController!==createTravelMapController))throw Error('A different travel map engine is already installed');
host.JSGTravelMap??=Object.freeze({attach:attachTravelMap,createController:createTravelMapController});
