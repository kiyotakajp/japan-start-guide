import { attachTravelMap } from './map-engine';
import { createTravelMapController } from './map-controller';
import { createTravelPlaceRecords } from './place-records';
interface EngineHost {JSGTravelMap?:{attach:typeof attachTravelMap;createController:typeof createTravelMapController;createRecords:typeof createTravelPlaceRecords}}
const host=window as unknown as EngineHost;
if(host.JSGTravelMap && (host.JSGTravelMap.attach!==attachTravelMap||host.JSGTravelMap.createController!==createTravelMapController||host.JSGTravelMap.createRecords!==createTravelPlaceRecords))throw Error('A different travel map engine is already installed');
host.JSGTravelMap??=Object.freeze({attach:attachTravelMap,createController:createTravelMapController,createRecords:createTravelPlaceRecords});
