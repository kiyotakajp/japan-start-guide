import type {ArrivalRoute} from './arrival-model';
import type {NeighborhoodCopy} from './neighborhood-copy';
import type {NeighborhoodCatalogue,NeighborhoodSchool,NeighborhoodStage,NeighborhoodCampus,NeighborhoodStation,NeighborhoodCategory,NeighborhoodModel,CommuteMode} from './neighborhood-model';
import type {Language} from '../lib/preferences';

export interface NeighborhoodState {user:{id:string}|null;savedItems:ArrivalRoute[]}
export interface NeighborhoodDraft {campus:string;address:string;origin:string;mode:CommuteMode}
export type NeighborhoodMapAction={kind:'campus'}|{kind:'directions'}|{kind:'nearby';category:NeighborhoodCategory}|{kind:'station';station:NeighborhoodStation};
export interface NeighborhoodPorts {
  state:()=>NeighborhoodState;language:()=>unknown;model:NeighborhoodModel;
  catalogue:()=>NeighborhoodCatalogue;schools:()=>readonly NeighborhoodSchool[];
  currentRoute:()=>ArrivalRoute|undefined;routeTitle:(route:ArrivalRoute,language:Language)=>string;
  selectRoute:(key:string)=>void;setView:()=>void;
}
export type NeighborhoodNotice='cancelled'|'opened'|'invalid'|'cleared';
export interface NeighborhoodActions {
  route:(source:HTMLSelectElement)=>void;stage:(source:HTMLSelectElement)=>void;campus:(source:HTMLSelectElement)=>void;
  edit:(field:'address'|'origin',source:HTMLInputElement)=>void;mode:(source:HTMLSelectElement)=>void;
  importSchool:(source:HTMLButtonElement)=>void;importHousing:(source:HTMLButtonElement)=>void;
  map:(source:HTMLButtonElement,action:NeighborhoodMapAction)=>void;clear:(source:HTMLButtonElement)=>void;
}
export interface NeighborhoodPresentation {
  copy:NeighborhoodCopy;language:Language;routes:{id:string;title:string}[];routeId:string;
  stages:readonly NeighborhoodStage[];stage:NeighborhoodStage|null;selected:NeighborhoodCampus|undefined;
  draft:NeighborhoodDraft;draftKey:string;hasSchoolAddress:boolean;hasHousingAddress:boolean;
  destinationValid:boolean;originValid:boolean;notice:NeighborhoodNotice|null;actions:NeighborhoodActions;
}
export interface AccountNeighborhood {render:()=>void;reset:()=>void;open:()=>void;label:()=>string;retire:()=>void;active:()=>boolean}
