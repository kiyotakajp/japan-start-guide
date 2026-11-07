import type {Language} from '../lib/i18n';
import type {TripCalculatorRuntime} from '../travel/calculator';
import type {VisitorModel,visitorPresentation} from './model';

export interface VisitorControls {
  dialog:HTMLDialogElement|null;yen:HTMLInputElement|null;currency:HTMLSelectElement|null;
  manual:HTMLInputElement|null;rate:HTMLInputElement|null;close:HTMLButtonElement|null;retry:HTMLButtonElement|null;
}
export type VisitorRefs={[K in keyof VisitorControls]:(node:VisitorControls[K])=>void};
export interface VisitorActions {
  input:(kind:'yen'|'rate',node:HTMLInputElement)=>void;currency:(node:HTMLSelectElement)=>void;manual:(node:HTMLInputElement)=>void;
  close:(node:HTMLButtonElement)=>void;retry:(node:HTMLButtonElement)=>void;cancel:()=>void;closed:()=>void;
}
export interface VisitorPresentation extends ReturnType<typeof visitorPresentation> {
  language:Language;currency:VisitorModel['currency'];manual:boolean;refs:VisitorRefs;actions:VisitorActions;
}
export interface VisitorView {active:()=>boolean;draw:(state:VisitorPresentation)=>boolean;retire:()=>void}
export type VisitorViewFactory=(main:HTMLElement,refs:VisitorRefs,actions:VisitorActions,dispose:()=>void)=>VisitorView|null;
export type VisitorRuntime=Pick<TripCalculatorRuntime,'createElement'|'createPortal'|'joinTravelTree'>;
