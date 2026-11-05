import type {Language} from './languages';
import type {RouteFlowController} from './route-flow-entry';
import type {StudyCareerConfig} from './study-career-controller';
import {createStudyCareerModel} from './study-career-model';
import type {StudyCareerModels,CareerAnswers,CareerState} from './study-career-model';
import {careerCopy,careerNextCopy,careerContextTitles,careerSources} from './study-career-copy';
type Views=Pick<typeof import('./language-entry'),'normalizeWorkRegions'|'workLabel'|'mountStudyCareer'|'resultFlowLayoutFor'>;
interface Runtime extends Omit<StudyCareerModels,'JSGRouteLanguages'|'JSGWorkExplorer'|'JSGWorkGuide'> {
 JSGRouteLanguages?:Views;
 JSGWorkExplorer:StudyCareerModels['JSGWorkExplorer']&{workChoiceData:(language:Language,settings:{excludeTargets:string[]})=>unknown};
 JSGWorkGuide:StudyCareerModels['JSGWorkGuide']&{sources:{baito:readonly [string,string]};viewData:(answers:CareerAnswers,language:Language,settings:{excludeTargets:string[];externalSectorPicker:boolean})=>unknown};
 JSGJourneyNext?:{staticPanel:(target:HTMLElement|null)=>HTMLElement|null;prepare:(result:HTMLElement,future:HTMLElement,controller:RouteFlowController,getAnswers:()=>CareerAnswers,language:Language,busy:()=>boolean)=>ReturnType<StudyCareerConfig['prepareNext']>};
 JSGJourneyHousing?:unknown;JSGStudyCareer?:unknown;
}
const root=globalThis as unknown as Runtime,model=createStudyCareerModel(root);
function mount(result:HTMLElement,controller:RouteFlowController|null,getAnswers:()=>CareerAnswers,language:Language,notify:(value:CareerState)=>void,busy:()=>boolean=()=>false) {
 if(getAnswers().goal!=='study'||!controller)return null;
 const ui=root.JSGRouteLanguages,layout=ui?.resultFlowLayoutFor(result);if(!ui||!layout)throw Error('Career needs the existing result layout');
 const c=careerCopy[language],next=careerNextCopy[language],modern=Boolean(root.JSGJourneyNext&&root.JSGJourneyHousing);
 let continuation=result.querySelector('.study-continuation')?.closest<HTMLElement>('details')??result.querySelector<HTMLElement>('.study-continuation');
 if(modern)continuation=root.JSGJourneyNext!.staticPanel(continuation);
 if(continuation){
  if(!layout.patch(continuation,{label:next.study}))throw Error('Continuation wrapper is not owned by the flow');
  if(root.JSGJourneyPlan){
   layout.patch(continuation,{flowAt:'2 3'});if(!modern)(continuation as HTMLDetailsElement).open=true;
   const inner=continuation.querySelector<HTMLElement>('.study-continuation'),content=inner?.querySelector<HTMLElement>('[data-continuation-content]'),fields=content?.querySelector<HTMLFieldSetElement>('fieldset');
   if(!inner||!content||!fields)throw Error('Missing continuation outlets');
   inner.dataset.flowAt='2 3';
   for(const element of [...inner.children,...content.children])(element as HTMLElement).dataset.flowAt='2';
   content.dataset.flowAt=fields.dataset.flowAt='2 3';
   for(const element of fields.children)(element as HTMLElement).dataset.flowAt=element.classList.contains('continuation-costs')?'3':'2';
   const costs=fields.querySelector<HTMLDetailsElement>('.continuation-costs');if(costs)costs.open=true;
  }
 }
 const choices=root.JSGWorkExplorer.workChoiceData(language,{excludeTargets:['baito']});
 const rents=root.JSGHousingData.cities.flatMap(city=>root.JSGHousingData.get(city).examples).filter(item=>item.type==='apartment'&&item.high!==null).map(item=>({...item,high:item.high!,area:item.area[{ru:0,en:1,jp:2}[language]]!}));
 const binding=ui.mountStudyCareer(result,{language,copy:c,next,contextTitle:careerContextTitles[language],budgetNote:root.JSGJourneyPlan?.copy[language].budgetNote||c.budget,modern,journey:Boolean(root.JSGJourneyPlan),choices,sectorOptions:root.JSGWorkGuide.options(language).workSector,
  sources:{...careerSources,baito:root.JSGWorkGuide.sources.baito[1]},rents,controller,getAnswers,notify,busy,model,eligible:root.JSGStudyContinuation.eligible,
  guide:answers=>root.JSGWorkGuide.viewData(answers,language,{excludeTargets:['baito'],externalSectorPicker:true}),layout,
  prepareNext:future=>root.JSGJourneyNext?.prepare(result,future,controller,getAnswers,language,busy)??null,
 });
 return binding?{update:binding.update,element:binding.snapshot().elements.host,copy:c}:null;
}
root.JSGStudyCareer=Object.freeze({copy:careerCopy,normalize:model.normalize,summary:model.summary,accountNote:model.accountNote,tasks:model.tasks,mount});
