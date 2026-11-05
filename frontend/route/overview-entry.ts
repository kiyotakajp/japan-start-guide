import type {Language} from './languages';
import type {RouteFlowController} from './route-flow-entry';
import type {OverviewAnswers} from './overview-model';
import {createOverviewModel} from './overview-model';
import type {OverviewServices} from './overview-presentation';
import type {AffordabilityConfig} from './affordability-controller';
import type {AffordabilityState} from './affordability-model';
import type {RouteVisitorApi} from './RouteVisitorText';
import {copy,dateCopy,clarity,insuranceNote,visual} from './overview-copy';
interface Runtime extends Omit<OverviewServices,'JSGJourneyPlan'>{
 document:Document;addEventListener?:Window['addEventListener'];print:()=>void;
 JSGRouteLanguages:Pick<typeof import('./language-entry'),'mountOverview'|'summary'|'resultCopy'|'workLabel'|'profileNotes'>;
 JSGRouteFlow:{go:(index:number)=>void;goPage:(page:string)=>void};
 JSGJourneyPlan?:NonNullable<OverviewServices['JSGJourneyPlan']>&{copy:Record<Language,Readonly<Record<string,unknown>>>};JSGJourneyNext?:unknown;
 JSGRouteAffordability?:{mount:(getState:AffordabilityConfig['getState'],language:Language,apply:AffordabilityConfig['apply'],busy:()=>boolean,owner:HTMLElement)=>{section:HTMLElement;update:()=>void}};
 JSGVisitorTools?:RouteVisitorApi;JSGRouteOverview?:unknown;
}
const root=globalThis as unknown as Runtime,model=createOverviewModel(root);
function mount(result:HTMLElement,controller:RouteFlowController|null,language:Language,answers:OverviewAnswers={},busy:()=>boolean=()=>false,applyAlternative?:AffordabilityConfig['apply']){
 const ui=root.JSGRouteLanguages,c=copy[language]||copy.ru;
 const binding=ui.mountOverview(result,{parent:result.querySelector<HTMLElement>('.study-plan')||result,controller,answers,busy,summary:Boolean(ui.summary),language,copy:c,dateCopy:dateCopy[language],clarity:clarity[language],insuranceNote:insuranceNote[language],visual:visual[language],journeyCopy:root.JSGJourneyPlan?.copy[language],compact:ui.resultCopy[language],journeyNext:Boolean(root.JSGJourneyNext),model,services:root,workLabel:(...args)=>ui.workLabel(...args),profileNotes:(value,lang)=>ui.profileNotes(value as Parameters<typeof ui.profileNotes>[0],lang),prepareAffordability:()=>controller&&applyAlternative?root.JSGRouteAffordability?.mount(()=>controller.state() as unknown as AffordabilityState,language,applyAlternative,busy,result)??null:null,navigation:{go:index=>root.JSGRouteFlow.go(index),goPage:page=>root.JSGRouteFlow.goPage(page)},print:()=>root.print(),visitor:()=>root.JSGVisitorTools});
 if(!binding)return null;const section=binding.snapshot().elements.section;if(!section)throw Error('Overview section is not mounted');return{section,update(latest?:OverviewAnswers){binding.update(latest);},copy:c};
}
root.addEventListener?.('afterprint',()=>root.document.body.classList.remove('route-summary-print'));
root.JSGRouteOverview=Object.freeze({model:model.model,breakdown:model.breakdown,mount,cityImage:model.cityImage});
