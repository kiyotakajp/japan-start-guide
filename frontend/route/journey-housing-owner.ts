import {journeyHousingSchema,housingStages,housingTypes,housingBuffers} from './journey-housing';
import type {JourneyHousingActions,JourneyHousingData,HousingStage} from './journey-housing';
import type {HousingViewActions} from './JourneyHousing';
import type {Language} from './languages';

export interface HousingLayoutConfig {language:Language;stage:number;title:string;future:HTMLElement;overview:HTMLElement}
export interface HousingOwnerFrame {
 parent:HTMLElement;layout:HousingLayoutConfig|null;data:JourneyHousingData|null;classes:string[];
 targets:{host:HTMLElement|null;report:HTMLElement|null};attach:{host:(node:HTMLElement|null)=>void;report:(node:HTMLElement|null)=>void};actions:HousingViewActions;
}
interface Ports {active:()=>boolean;paint:()=>void}
/** Presentation lifetime only. Route/session callbacks remain the sole writers
 * of housing settings; the report and editor consume the same validated data. */
export function createHousingOwner(parent:HTMLElement,layout:HousingLayoutConfig|null,actions:JourneyHousingActions,ports:Ports,existing?:{host:HTMLElement;report:HTMLElement}) {
 let retired=false;const targets={host:existing?.host??null,report:existing?.report??null};
 const attached=()=>!retired&&ports.active();
 const active=()=>attached()&&!!targets.host&&!!targets.report&&parent.contains(targets.host)&&parent.contains(targets.report)&&targets.host.isConnected&&targets.report.isConnected;
 const live=(target:HTMLElement|null)=>active()&&frame.data!==null&&!frame.data.busy&&!actions.busy()&&!!target&&targets.host!.contains(target)&&!target.closest('[hidden],[inert],fieldset[disabled]')&&!target.hasAttribute('disabled');
 const field=(stage:HousingStage)=>targets.host?.querySelector<HTMLSelectElement>(`[data-housing-type="${stage}"]`)??null;
 const callbacks:HousingViewActions={
  type(stage,type){if(housingStages.includes(stage)&&housingTypes.includes(type)&&live(field(stage))&&frame.data!.stages.some(item=>item.key===stage))actions.type(stage,type);},
  buffer(months){if(housingBuffers.includes(months)&&live(targets.host?.querySelector('[data-housing-buffer]')??null)&&frame.data!.stages.some(item=>item.key==='work'))actions.buffer(months);},
  convert(amount,trigger){if(live(trigger)&&trigger.matches('.housing-convert')&&Number.isFinite(amount)&&Number(trigger.dataset.yen)===amount)parent.ownerDocument.defaultView?.dispatchEvent(new CustomEvent('jsg:convert-yen',{detail:{text:`${amount} JPY`,trigger}}));},
 };
 const frame:HousingOwnerFrame={parent,layout,data:null,classes:['journey-auto-housing'],targets,attach:{host:node=>{targets.host=node;},report:node=>{targets.report=node;}},actions:callbacks};
 return {
  active,snapshot:()=>frame,
  update(value:unknown){if(!active())return false;const next=journeyHousingSchema.parse(value);if(layout&&next.language!==layout.language)throw Error('Housing needs the current result language');frame.data=next;ports.paint();return true;},
  stage(stage:number){if(!attached()||!layout)return false;const index=frame.classes.indexOf('flow-off');if(stage!==layout.stage&&index<0)frame.classes.push('flow-off');else if(stage===layout.stage&&index>=0)frame.classes.splice(index,1);ports.paint();return true;},
  retire(){if(retired)return;retired=true;frame.data=null;if(ports.active())ports.paint();},
 };
}
export type HousingOwner=ReturnType<typeof createHousingOwner>;
