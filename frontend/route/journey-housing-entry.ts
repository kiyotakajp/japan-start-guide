import type {HousingStageInput,HousingStageModels} from './housing-stage-model';
import type {HousingProjectionAnswers,HousingProjectionModels} from './housing-projection-model';
import {mountJourneyHousingController} from './journey-housing-controller';
import type {HousingControllerModels} from './journey-housing-controller';
import {housingCopy,housingMovingSource,housingMovingGroups,osakaDorm} from './journey-housing-copy';

type Runtime=HousingStageModels&HousingProjectionModels&HousingControllerModels&{JSGJourneyHousingModel:typeof import('./housing-model-entry');JSGJourneyPlan:HousingControllerModels['JSGJourneyPlan']&{copy:Record<keyof typeof housingCopy,{hints:string[]}>};JSGJourneyHousing?:unknown};
const root=globalThis as unknown as Runtime;
const duration=root.JSGJourneyHousingModel.journeyHousingDuration;
const moving=(from:string|null|undefined,to:string|null|undefined,start:string|null)=>root.JSGJourneyHousingModel.calculateJourneyMoving(from,to,start,{groups:housingMovingGroups,source:housingMovingSource});
const stage=(value:HousingStageInput)=>root.JSGJourneyHousingModel.calculateJourneyHousingStage(value,root,{osakaDorm,moving});
const project=(answers:HousingProjectionAnswers)=>root.JSGJourneyHousingModel.projectJourneyHousing(answers,root,{duration,stage});
for(const language of ['ru','en','jp'] as const)root.JSGJourneyPlan.copy[language].hints[3]=housingCopy[language].intro;
root.JSGJourneyHousing=Object.freeze({duration,moving,stage,project,mount:(...args:Parameters<typeof mountJourneyHousingController> extends [HousingControllerModels,...infer Rest]?Rest:never)=>mountJourneyHousingController(root,...args),copy:housingCopy});
