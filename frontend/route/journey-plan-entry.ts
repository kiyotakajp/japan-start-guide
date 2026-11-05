import type {Language} from './languages';
import type {JourneyAnswers,JourneySettings} from './journey-plan-model';
import type {RouteFlowController} from './route-flow-entry';
import type {JourneyIntegrationConfig} from './journey-integration-controller';
import {createJourneyIntegrationModel} from './journey-integration-model';
import type {JourneyIntegrationModels} from './journey-integration-model';
import {journeyCopy,journeyAnswerCopy} from './journey-integration-copy';

type Runtime=Omit<JourneyIntegrationModels,'JSGJourneyHousing'>&{
 JSGRouteLanguages:Pick<typeof import('./language-entry'),'mountJourneyIntegration'|'workLabel'>;
 JSGJourneyHousing?:NonNullable<JourneyIntegrationModels['JSGJourneyHousing']>&{mount:(result:HTMLElement,controller:RouteFlowController,getAnswers:()=>JourneyAnswers,language:Language,notify:JourneyIntegrationConfig['notify'],busy:()=>boolean)=>ReturnType<JourneyIntegrationConfig['automatic']>};
 JSGJourneyNext?:{update:(result:HTMLElement)=>void};JSGJourneyPlan?:unknown;
};
const root=globalThis as unknown as Runtime,model=createJourneyIntegrationModel(root);
function mount(result:HTMLElement,controller:RouteFlowController|null,getAnswers:()=>JourneyAnswers,language:Language,notify:(value:JourneySettings,message:string)=>void,busy:()=>boolean=()=>false){
 if(getAnswers().goal!=='study'||!controller)return null;
 const future=result.querySelector<HTMLElement>('.flow-future'),legalParent=result.querySelector<HTMLElement>('#study-career .career-content');
 if(!future||!legalParent)return null;
 const modern=Boolean(root.JSGJourneyHousing),pathParent=modern?result.querySelector('.route-facts')?.closest('details'):future.parentElement;
 if(!pathParent)throw Error('Journey answers outlet is missing');
 const binding=root.JSGRouteLanguages.mountJourneyIntegration(result,{language,copy:journeyCopy[language],answersCopy:journeyAnswerCopy[language],modern,model,catalogue:root.JSGGuideCatalog,study:root.JSGStudyPlan,controller,getAnswers,notify,busy,future,legalParent,pathParent,secondParent:result.querySelector<HTMLElement>('.study-continuation .continuation-costs'),workLabel:(...args)=>root.JSGRouteLanguages.workLabel(...args),automatic:()=>root.JSGJourneyHousing?.mount(result,controller,getAnswers,language,notify,busy)??null,next:()=>root.JSGJourneyNext?.update(result)});
 return binding?{update:binding.update,element:binding.element()}:null;
}
root.JSGJourneyPlan=Object.freeze({normalize:model.normalize,calculate:model.calculate,mount,copy:journeyCopy,addMonths:model.addMonths,itinerary:model.itinerary});
