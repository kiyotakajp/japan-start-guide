import type {Language} from './languages';
import {createAffordabilityModel,cloneAffordabilityState,affordabilityMoney} from './affordability-model';
import type {AffordabilityModels,AffordabilityState} from './affordability-model';
import type {AffordabilityConfig} from './affordability-controller';
import type {RouteVisitorApi} from './RouteVisitorText';
import {copy} from './affordability-copy';
interface Runtime extends Omit<AffordabilityModels,'JSGGuideCatalog'>{
 JSGRouteLanguages:Pick<typeof import('./language-entry'),'mountAffordability'>;
 JSGGuideCatalog:{cityLabel:(city:string,language:Language)=>string;campusName:(school:ReturnType<AffordabilityModels['JSGStudyPlan']['schools']>[number],city:string)=>string};
 JSGTuitionEstimate:{get:(name:string,city:string,months:number)=>{firstYear?:boolean}};
 JSGVisitorTools?:RouteVisitorApi;JSGRouteAffordability?:unknown;
}
const root=globalThis as unknown as Runtime,model=createAffordabilityModel(root);
function mount(getState:AffordabilityConfig['getState'],language:Language,apply:AffordabilityConfig['apply'],busy:()=>boolean=()=>false,owner?:HTMLElement){
 const c=copy[language]||copy.ru;
 const binding=root.JSGRouteLanguages.mountAffordability({language,copy:c,model,getState,clone:cloneAffordabilityState,moneyValue:affordabilityMoney,apply,busy,city:value=>root.JSGGuideCatalog.cityLabel(value,language)||value,schoolName:(state:AffordabilityState)=>{const school=root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(item=>item.id===state.school);return school?root.JSGGuideCatalog.campusName(school,state.city):c.unknown;},firstYear:item=>{const school=root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s=>s.id===item.next.school)!;return Boolean(root.JSGTuitionEstimate.get(school.name,item.next.city,item.next.months).firstYear);},visitor:()=>root.JSGVisitorTools},owner);
 if(!binding)throw Error('Affordability owner is retired');const section=binding.snapshot().elements.section;if(!section)throw Error('Affordability section is not mounted');
 return{section,update(){binding.update();}};
}
root.JSGRouteAffordability=Object.freeze({model:model.model,mount});
