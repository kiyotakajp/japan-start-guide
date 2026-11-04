import {createNeighborhoodModel} from './neighborhood-model';
import type {CampusDirectoryEntry,NeighborhoodModel} from './neighborhood-model';
type ModelWindow=Window & {JSGCampusAccess?:readonly CampusDirectoryEntry[];JSGSchoolNeighborhood?:NeighborhoodModel};
const host=window as ModelWindow;
if(host.JSGSchoolNeighborhood)throw Error('A school neighbourhood model is already installed');
host.JSGSchoolNeighborhood=createNeighborhoodModel(()=>host.JSGCampusAccess??[]);
