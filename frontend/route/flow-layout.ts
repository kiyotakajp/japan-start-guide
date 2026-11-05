import {z} from 'zod';
import {flowNavigationSchema,flowViewSchema} from './FlowNavigation';
import type {FlowNavigationData,FlowView} from './FlowNavigation';
import {createJourneyLayouts} from './journey-layouts';
import type {SchoolLayoutFrame,NextLayoutFrame} from './journey-layouts';

const patchSchema=z.object({label:z.string().optional(),kind:z.enum(['details','section']).optional(),level:z.enum(['h3','h4']).optional(),flowAt:z.string().optional(),planDetail:z.string().optional(),expenses:z.boolean().optional(),housing:z.boolean().optional(),hidden:z.boolean().optional(),note:z.string().nullable().optional(),answers:z.string().nullable().optional(),icon:z.enum(['study','work','route']).nullable().optional()}).strict();
export type FlowFoldPatch=z.infer<typeof patchSchema>;
type CleanPatch = {[K in keyof Omit<FlowFoldView,'classes'>]?:Exclude<FlowFoldView[K],undefined>};
export interface FlowFoldView {label:string;kind:'details'|'section';level:'h3'|'h4';classes:string[];flowAt:string|undefined;planDetail:string|undefined;expenses:boolean;housing:boolean;hidden:boolean|undefined;note:string|null;answers:string|null;icon:'study'|'work'|'route'|null}
export interface FlowFoldFrame {key:number;target:HTMLElement;parent:HTMLElement;position:Comment|null;node:HTMLElement|null;view:FlowFoldView;attach:(node:HTMLElement|null)=>void}
export interface FlowNavigationActions {onNavigate:(index:number)=>void;onRestart:()=>void}
export interface FlowNavigationBinding {update:(value:unknown)=>boolean;status:(text:string)=>boolean;hint:(text:string)=>boolean;level:(value?:1)=>void;focus:()=>void;center:()=>void;subtitle:(value:{text:string;hidden:boolean})=>boolean}
export interface FlowNavigationFrame {
 parent:HTMLElement;data:FlowNavigationData;view:FlowView;message:string;headingLevel:1|undefined;subtitle:{text:string;hidden:boolean}|null;
 elements:Record<'navigation'|'heading'|'hint'|'status'|'controls'|'subtitle',HTMLElement|null>;
 attach:Record<'navigation'|'heading'|'hint'|'status'|'controls'|'subtitle',(node:HTMLElement|null)=>void>;actions:FlowNavigationActions;
}
export interface FlowLayoutSnapshot {folds:readonly FlowFoldFrame[];navigation:FlowNavigationFrame|null;icons:readonly {target:HTMLElement;kind:'study'|'work'|'route'}[];school:SchoolLayoutFrame|null;next:NextLayoutFrame|null}
interface Ports {active:()=>boolean;paint:()=>void}

/** One result cohort's transient layout only. Retained fields/outputs are moved
 * as whole targets; there is no answer, budget, request or persistence owner. */
export function createFlowLayout(scope:HTMLElement,ports:Ports) {
 const frames=new Map<number,FlowFoldFrame>(),nodes=new WeakMap<HTMLElement,FlowFoldFrame>(),icons=new Map<HTMLElement,{target:HTMLElement;kind:'study'|'work'|'route'}>();
 let sequence=0,retired=false,navigation:FlowNavigationFrame|null=null,binding:FlowNavigationBinding|null=null;
 const active=()=>!retired&&ports.active();
 const frameFor=(node:HTMLElement|null)=>{const frame=node&&nodes.get(node);return frame&&frames.get(frame.key)===frame?frame:null;};
 const paint=()=>{if(active())ports.paint();};
 const journeys=createJourneyLayouts(scope,{active,paint});
 const toggle=(frame:FlowFoldFrame,name:string,on:boolean)=>{const present=frame.view.classes.includes(name);if(present===on)return;if(on)frame.view.classes.push(name);else frame.view.classes=frame.view.classes.filter(value=>value!==name);};
 function patch(node:HTMLElement|null,value:unknown) {
  if(!active())return false;const frame=frameFor(node);if(!frame)return false;
  const parsed=patchSchema.parse(value),next=Object.fromEntries(Object.entries(parsed).filter(([,value])=>value!==undefined)) as CleanPatch;
  if(next.kind&&next.kind!==frame.view.kind&&frame.node){frame.position=scope.ownerDocument.createComment('Flow wrapper position');frame.node.before(frame.position);}
  frame.view={...frame.view,...next};paint();return true;
 }
 return {
  snapshot:():FlowLayoutSnapshot=>({folds:[...frames.values()],navigation,icons:[...icons.values()],...journeys.snapshot()}),
  schoolLayout:journeys.school,
  nextLayout:journeys.next,
  has:(node:HTMLElement|null)=>active()&&Boolean(frameFor(node)),
  icon(target:HTMLElement|null,kind:'study'|'work'|'route'){if(!active()||!target||!scope.contains(target))return false;z.enum(['study','work','route']).parse(kind);icons.set(target,{target,kind});paint();return true;},
  fold(target:HTMLElement|null,label:string,className:'flow-details'|'journey-housing-report'='flow-details'):HTMLElement|null {
   if(!active()||!target||target.ownerDocument!==scope.ownerDocument||!scope.contains(target)||!target.parentElement)return null;
   const existing=[...frames.values()].find(frame=>frame.target===target);if(existing)return existing.node;
   z.string().parse(label);z.enum(['flow-details','journey-housing-report']).parse(className);const position=scope.ownerDocument.createComment('Flow wrapper position');target.before(position);
   const frame:FlowFoldFrame={key:++sequence,target,parent:target.parentElement,position,node:null,view:{label,kind:'details',level:'h3',classes:[className],flowAt:undefined,planDetail:undefined,expenses:false,housing:false,hidden:undefined,note:null,answers:null,icon:null},attach(node){if(frame.node)nodes.delete(frame.node);frame.node=node;if(node&&frames.get(frame.key)===frame)nodes.set(node,frame);}};
   frames.set(frame.key,frame);paint();return frame.node;
  },
  patch,
  class(node:HTMLElement|null,name:string,on=true){if(!active())return false;const frame=frameFor(node);if(!frame)return false;z.string().regex(/^[a-z][a-z0-9-]*$/).parse(name);toggle(frame,name,on);paint();return true;},
  staticPanel(node:HTMLElement|null,level:'h3'|'h4'='h3'){
   if(!node||node.tagName!=='DETAILS')return node;
   const frame=frameFor(node);if(!active()||!frame)return node;
   toggle(frame,'next-static-panel',true);patch(node,{kind:'section',level});return frame.node;
  },
  remove(node:HTMLElement|null){if(!active())return false;const frame=frameFor(node);if(!frame)return false;frames.delete(frame.key);if(frame.node)nodes.delete(frame.node);frame.position?.remove();frame.position=null;paint();return true;},
  visibility(stage:number){if(!active())return false;for(const frame of frames.values())if(frame.view.flowAt!==undefined)toggle(frame,'flow-off',!frame.view.flowAt.split(' ').includes(String(stage)));journeys.visibility(stage);paint();return true;},
  navigation:()=>active()?binding:null,
  mountNavigation(value:unknown,initial:unknown,callbacks:FlowNavigationActions):FlowNavigationBinding {
   if(!active()||navigation)throw Error('Flow navigation is unavailable or already mounted');
   const data=flowNavigationSchema.parse(value),view=flowViewSchema.parse(initial);if(view.current>=data.steps.length)throw Error('Invalid planner step');
   const elements:FlowNavigationFrame['elements']={navigation:null,heading:null,hint:null,status:null,controls:null,subtitle:null};
   const attach=Object.fromEntries(Object.keys(elements).map(name=>[name,(node:HTMLElement|null)=>{elements[name as keyof typeof elements]=node;}])) as FlowNavigationFrame['attach'];
   const unlocked=()=>active()&&!scope.closest('[inert],fieldset[disabled]');
   const frame:FlowNavigationFrame={parent:scope,data,view,message:'',headingLevel:undefined,subtitle:null,elements,attach,actions:{onNavigate(index){if(unlocked()&&!frame.view.busy)callbacks.onNavigate(index);},onRestart(){if(unlocked()&&!frame.view.busy)callbacks.onRestart();}}};
   navigation=frame;
   binding={
    update(value){if(!active()||navigation!==frame)return false;const next=flowViewSchema.parse(value);if(next.current>=data.steps.length)throw Error('Invalid planner step');frame.view=next;frame.headingLevel=undefined;paint();return true;},
    status(text){if(!active()||navigation!==frame)return false;frame.message=z.string().parse(text);paint();return true;},
    hint(text){if(!active()||navigation!==frame)return false;frame.view={...frame.view,hint:z.string().parse(text)};paint();return true;},
    level(value){if(active()&&navigation===frame){if(value!==undefined&&value!==1)throw Error('Invalid heading level');frame.headingLevel=value;paint();}},
    focus(){const heading=elements.heading;if(active()&&heading?.isConnected&&scope.contains(heading)){heading.focus({preventScroll:true});heading.scrollIntoView({block:'start',behavior:'auto'});}},
    center(){const nav=elements.navigation;if(!active()||!data.journey||!nav?.isConnected||nav.scrollWidth<=nav.clientWidth)return;const current=nav.querySelector<HTMLElement>(`[data-flow-step="${frame.view.current}"]`);if(current)nav.scrollLeft=current.offsetLeft-(nav.clientWidth-current.offsetWidth)/2;},
    subtitle(value){if(!active()||navigation!==frame)return false;frame.subtitle=z.object({text:z.string(),hidden:z.boolean()}).strict().parse(value);paint();return true;},
   };
   paint();return binding;
  },
  retire(){if(retired)return;journeys.retire();retired=true;for(const frame of frames.values()){if(frame.node)nodes.delete(frame.node);frame.position?.remove();}frames.clear();icons.clear();navigation=null;binding=null;},
 };
}
export type FlowLayoutController=ReturnType<typeof createFlowLayout>;
