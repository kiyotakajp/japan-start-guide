import {createAccountArrival} from './arrival-controller';
import {createAccountNeighborhood} from './neighborhood-controller';
import {accountReactApi} from './react-runtime';
import type {AccountReactRuntime} from './runtime';
import type {ArrivalAccountState,ArrivalBudgetContext,ArrivalPorts,ArrivalSchool,AccountArrival} from './arrival-contract';
import type {arrivalModel} from './arrival-model';

// Borrow the retained account/planner owners lazily: account.js is loaded after
// this classic entry, and it remains the only account/request state owner.
declare const accountState:ArrivalAccountState;
declare const currentLanguage:unknown;
declare const plannerUi:{view:string};
declare const accountApi:ArrivalPorts['api'];
declare const updateChecklistItem:ArrivalPorts['updateTask'];
declare const renderChecklist:()=>void;
declare const setPlannerView:(view:string,persist:boolean)=>void;
declare const accountT:(key:string)=>string;
declare const formatDate:(value:string)=>string;
declare const JSGArrival:typeof arrivalModel;
declare const JSGStudyPlan:{schools:(catalogue:unknown)=>readonly ArrivalSchool[]};
declare const JSGGuideCatalog:{cityLabel:ArrivalPorts['cityLabel'];campusName:ArrivalPorts['campusName'];campusUrl:ArrivalPorts['campusUrl']};
type ArrivalWindow=Window & typeof globalThis & {JSGAccountReact?:AccountReactRuntime;JSGAccountArrival?:AccountArrival;JSGAccountRoute?:{currentBudget:()=>ArrivalBudgetContext|null;selectRoute:(key:string)=>void};JSGAccountNeighborhood?:{label:()=>string;open:()=>void}};
const host=window as ArrivalWindow;
if(host.JSGAccountArrival)throw Error('An account arrival controller is already installed');
if(host.JSGAccountReact)throw Error('An account React runtime is already installed');
host.JSGAccountReact=Object.freeze({...accountReactApi,createNeighborhood:createAccountNeighborhood});
host.JSGAccountArrival=createAccountArrival(document,host,{
  state:()=>accountState,language:()=>currentLanguage,view:()=>plannerUi.view,model:JSGArrival,now:()=>new Date(),
  context:()=>host.JSGAccountRoute?.currentBudget(),schools:()=>JSGStudyPlan.schools(JSGGuideCatalog),
  cityLabel:(city,lang)=>JSGGuideCatalog.cityLabel(city,lang),campusName:(school,city)=>JSGGuideCatalog.campusName(school,city),campusUrl:(school,city)=>JSGGuideCatalog.campusUrl(school,city),
  api:(path,options)=>accountApi(path,options),updateTask:(id,changes)=>updateChecklistItem(id,changes),renderChecklist:()=>renderChecklist(),
  selectRoute:key=>host.JSGAccountRoute?.selectRoute(key),setView:view=>setPlannerView(view,true),formatDate:date=>formatDate(date),
  neighborhood:()=>host.JSGAccountNeighborhood?{label:host.JSGAccountNeighborhood.label(),open:()=>host.JSGAccountNeighborhood?.open()}:null,
  arrived:value=>{const view=document.getElementById('view-overview');if(view){if(value===null)view.removeAttribute('data-arrived');else view.dataset.arrived=String(value);}},
  heading:(arrived,c)=>{
    const title=document.getElementById('plannerViewTitle'),description=document.getElementById('plannerViewDescription');if(!title||!description)return;
    if(arrived){delete title.dataset.i18n;title.textContent=c.title;description.textContent=c.overview;}
    else{title.dataset.i18n='viewOverview';title.textContent=accountT('viewOverview');description.textContent=accountT('overviewDescription');}
  }
});
