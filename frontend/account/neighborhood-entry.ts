import type {AccountReactRuntime} from './runtime';
import type {NeighborhoodState,AccountNeighborhood} from './neighborhood-contract';
import type {NeighborhoodCatalogue,NeighborhoodSchool,NeighborhoodModel} from './neighborhood-model';
import type {ArrivalRoute} from './arrival-model';
import type {Language} from '../lib/preferences';

declare const accountState:NeighborhoodState;
declare const currentLanguage:unknown;
declare const translations:Record<Language,Record<string,string>>;
declare const JSGGuideCatalog:NeighborhoodCatalogue;
declare const JSGStudyPlan:{schools:(catalogue:NeighborhoodCatalogue)=>readonly NeighborhoodSchool[]};
declare const setPlannerView:(view:string,persist:boolean)=>void;
type NeighborhoodWindow=Window & typeof globalThis & {JSGAccountReact?:AccountReactRuntime;JSGSchoolNeighborhood:NeighborhoodModel;JSGAccountNeighborhood?:AccountNeighborhood;JSGAccountRoute?:{currentBudget:()=>{route?:ArrivalRoute}|null;displayTitle:(route:ArrivalRoute,language:Language)=>string;selectRoute:(key:string)=>void}};
const host=window as NeighborhoodWindow;
if(host.JSGAccountNeighborhood)throw Error('A school neighbourhood controller is already installed');
if(typeof host.JSGAccountReact?.createNeighborhood!=='function')throw Error('Load the shared account React runtime before the school neighbourhood entry');
const model=host.JSGSchoolNeighborhood;
host.JSGAccountNeighborhood=host.JSGAccountReact.createNeighborhood(document,host,{
  state:()=>accountState,language:()=>currentLanguage,model,catalogue:()=>JSGGuideCatalog,schools:()=>JSGStudyPlan.schools(JSGGuideCatalog),
  currentRoute:()=>host.JSGAccountRoute?.currentBudget()?.route,routeTitle:(route,language)=>host.JSGAccountRoute?.displayTitle(route,language)??route.title,
  selectRoute:key=>host.JSGAccountRoute?.selectRoute(key),setView:()=>setPlannerView('neighborhood',true)
});
for(const lang of ['ru','en','jp'] as const){const c=model.copy(lang);Object.assign(translations[lang],{viewNeighborhood:c.title,neighborhoodDescription:c.description});}
