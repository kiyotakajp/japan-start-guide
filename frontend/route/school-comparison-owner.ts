import type {SchoolComparisonView} from './school-comparison-panel';
import type {Language} from './languages';
export interface ComparisonOwnerFrame {parent:HTMLElement;before:HTMLElement;section:HTMLElement|null;attach:(node:HTMLElement|null)=>void;view:SchoolComparisonView|null}
/** Section/presenter lifetime only, with no second calculator or selection store. */
export function createComparisonOwner(parent:HTMLElement,before:HTMLElement,ports:{active:()=>boolean;paint:()=>void;language:()=>Language|undefined}){
 let retired=false,dispose:()=>void=()=>{};
 const frame:ComparisonOwnerFrame={parent,before,section:null,view:null,attach:node=>{frame.section=node;}};
 const active=()=>!retired&&ports.active()&&!!frame.section?.isConnected&&parent.contains(frame.section);
 return{snapshot:()=>frame,active,register(retire:()=>void){if(!active())throw Error('Comparison host is retired');dispose=retire;},update(view:SchoolComparisonView){if(!active())return false;const language=ports.language();if(language&&view.data.language!==language)throw Error('Comparison needs this result language');frame.view=view;ports.paint();return true;},retire(){if(retired)return;retired=true;dispose();dispose=()=>{};frame.view=null;if(ports.active())ports.paint();}};
}
export type ComparisonOwner=ReturnType<typeof createComparisonOwner>;
