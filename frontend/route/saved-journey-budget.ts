import {calculateJourneyPlan,normalizeJourneyPlan} from './journey-plan-model';
import type {JourneyAnswers,JourneyResult} from './journey-plan-model';
import {createJourneyIntegrationModel} from './journey-integration-model';
import type {JourneyIntegrationModels} from './journey-integration-model';
import {projectJourneyHousing} from './housing-projection-model';
import type {HousingProjectionAnswers,HousingProjectionModels,HousingProjectionStudy} from './housing-projection-model';
import {calculateJourneyHousingStage,calculateJourneyMoving,journeyHousingDuration} from './housing-stage-model';
import type {HousingStageModels} from './housing-stage-model';
import {housingMovingGroups,housingMovingSource,osakaDorm} from './journey-housing-copy';
import {eligibleStudyContinuation,normalizeStudyContinuation,calculateStudyContinuation} from './continuation-model';
import type {ContinuationFirst,ContinuationInput,ContinuationModels,ContinuationRules,ContinuationState} from './continuation-model';
import {isStudyStartMonth,studyNumeric} from './study-rules';
import {normalizePreferences} from '../work/regions';
import type {HousingDataApi} from '../housing/model';
import type {StudyFieldSchool} from './study-fields-data';

interface SavedJourneyRuntime extends Omit<JourneyIntegrationModels,'JSGJourneyPlanModel'|'JSGJourneyHousing'|'JSGStudyContinuation'|'JSGStudyPlan'|'JSGHousingData'|'JSGRouteBudget'> {
  JSGHousingData:HousingDataApi;
  JSGStudyPlan:ContinuationModels['JSGStudyPlan'] & {schools:(catalogue:unknown)=>StudyFieldSchool[]};
  JSGRouteBudget:ContinuationModels['JSGRouteBudget'];
  JSGInstitutionData:ContinuationModels['JSGInstitutionData'];
  JSGStudyContinuation:{normalize:(value:ContinuationInput|null|undefined,first:ContinuationFirst)=>ContinuationState};
}
export type SavedJourneyBudget=JourneyResult & {first:HousingProjectionStudy};
const record=(value:unknown):Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const functions=(value:unknown,names:readonly string[])=>names.every(name=>typeof record(value)[name]==='function');

/** Recalculate saved v2 study settings with the planner's canonical models.
 * Early v2 records predate the journey envelope; project its defaults on copies
 * exactly as the editor does. Never rewrite saved answers or trust old totals.
 * Unversioned legacy study inputs and unknown journey versions remain intact. */
export function calculateSavedJourneyBudget(input:unknown,runtime:unknown):SavedJourneyBudget|null {
  const answers=record(input),first=record(answers.studyPlan),host=record(runtime);
  const modern=record(answers.journeyPlan).version===2;
  const beforeJourneyEnvelope=answers.journeyPlan==null&&first.version===2;
  if(answers.goal!=='study'||(!modern&&!beforeJourneyEnvelope)||first.confirmed!==true)return null;
  if(typeof first.school!=='string'||typeof first.city!=='string'||typeof first.start!=='string'||!Number.isInteger(first.months)||Number(first.months)<1||Number(first.months)>72)return null;
  if(!functions(host.JSGHousingData,['get','planning','money','cityKey'])||!Array.isArray(record(host.JSGHousingData).cities)
    ||!functions(host.JSGStudyPlan,['schools','cities','calculate'])||!functions(host.JSGRouteBudget,['calculate'])
    ||!functions(host.JSGStudyContinuation,['normalize'])||!functions(host.JSGStudyCareer,['normalize'])
    ||!functions(host.JSGInstitutionData,['estimate'])||!functions(host.JSGGuideCatalog,['campusName','cityLabel']))return null;
  const ports=runtime as SavedJourneyRuntime;
  const month=(value:unknown):value is string=>typeof value==='string'&&isStudyStartMonth(value);
  const rules:ContinuationRules={
    number:studyNumeric,month,index:value=>Number(value.slice(0,4))*12+Number(value.slice(5))-1,
    format:value=>`${Math.floor(value/12)}-${String(value%12+1).padStart(2,'0')}`,
    schools:type=>ports.JSGStudyPlan.schools(ports.JSGGuideCatalog).filter(school=>school.type===type),
    // Keep the host's established city recovery policy, including retained edits.
    selectCity:(value,_locations,study)=>ports.JSGStudyContinuation.normalize(value,study).city,
  };
  const continuationPorts:ContinuationModels={
    JSGJourneyHousing:true,JSGStudyPlan:ports.JSGStudyPlan,JSGRouteBudget:ports.JSGRouteBudget,
    JSGGuideCatalog:ports.JSGGuideCatalog,JSGInstitutionData:ports.JSGInstitutionData,
  };
  const continuation={
    eligible:(study:ContinuationFirst)=>eligibleStudyContinuation(study,continuationPorts,rules),
    normalize:(value:ContinuationInput|null|undefined,study:ContinuationFirst)=>normalizeStudyContinuation(value,study,'college',continuationPorts,rules),
    calculate:(study:ContinuationFirst)=>calculateStudyContinuation(study,undefined,continuationPorts,rules),
  };
  const models:JourneyIntegrationModels & HousingProjectionModels={
    JSGGuideCatalog:ports.JSGGuideCatalog,JSGHousingData:ports.JSGHousingData,JSGStudyPlan:ports.JSGStudyPlan,
    JSGRouteBudget:{calculate:(study,school)=>ports.JSGRouteBudget.calculate(study,ports.JSGStudyPlan.schools(ports.JSGGuideCatalog).find(item=>item.id===school.id),undefined)},
    JSGStudyContinuation:continuation as unknown as JourneyIntegrationModels['JSGStudyContinuation'] & HousingProjectionModels['JSGStudyContinuation'],
    JSGStudyCareer:{normalize:value=>({...ports.JSGStudyCareer.normalize(value),regions:normalizePreferences(record(value).regions)})},
    JSGJourneyPlanModel:{normalizeJourneyPlan,calculateJourneyPlan},
  };
  const journey=createJourneyIntegrationModel(models);
  const projection:{value:ReturnType<typeof projectJourneyHousing>|null}={value:null};
  const stage=(value:Parameters<typeof calculateJourneyHousingStage>[0])=>calculateJourneyHousingStage(value,{
    // Canonical stage inputs always specify a valid housing type and rent;
    // the legacy data API's generic contract also permits incomplete inputs.
    JSGHousingData:ports.JSGHousingData as unknown as HousingStageModels['JSGHousingData'],JSGJourneyPlan:{addMonths:journey.addMonths},
  },{osakaDorm,moving:(from,to,start)=>calculateJourneyMoving(from,to,start,{groups:housingMovingGroups,source:housingMovingSource})});
  models.JSGJourneyHousing={project:value=>{
    projection.value=projectJourneyHousing(value as unknown as HousingProjectionAnswers,models,{duration:journeyHousingDuration,stage});
    return {first:{...projection.value.first,continuation:projection.value.first.continuation??null},stages:projection.value.stages};
  }};
  const value=journey.calculate(answers as JourneyAnswers);
  return value&&projection.value?{...value,first:projection.value.first}:null;
}
