import {createAdmissionsModel} from './admissions-model';
import type {AdmissionsModel,SuggestedStages} from './admissions-model';
type ModelWindow=Window & {JSGAdmissions?:AdmissionsModel;JSGSchoolNeighborhood?:{stages:SuggestedStages}};
const host=window as ModelWindow;
if(host.JSGAdmissions)throw Error('An admissions model is already installed');
host.JSGAdmissions=createAdmissionsModel((item,catalogue,schools)=>host.JSGSchoolNeighborhood?.stages(item,catalogue,schools)??[]);
