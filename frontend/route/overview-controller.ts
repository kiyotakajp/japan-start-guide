import type {RouteFlowController} from './route-flow-entry';
import type {OverviewAnswers,OverviewStudy} from './overview-model';
import {presentOverview} from './overview-presentation';
import type {OverviewPresentation,OverviewPresentationConfig} from './overview-presentation';
import {createAffordability} from './affordability-controller';
import type {AffordabilityConfig,AffordabilityController} from './affordability-controller';
import type {RouteVisitorApi} from './RouteVisitorText';
export interface OverviewConfig extends OverviewPresentationConfig {
 parent:HTMLElement;controller:RouteFlowController|null;answers:OverviewAnswers;busy:()=>boolean;summary:boolean;
 prepareAffordability:()=>{section:HTMLElement;update:()=>void}|null;
 navigation:{go:(index:number)=>void;goPage:(page:string)=>void};print:()=>void;visitor:()=>RouteVisitorApi|undefined;
}
export interface OverviewFrame {
 parent:HTMLElement;config:OverviewConfig;view:{hidden:boolean;busy:boolean;classes:string[];flowAt:string|undefined;planDetail:string|undefined;revision:number;presentation:OverviewPresentation|null;showAffordability:boolean};
 affordability:AffordabilityController|null;
 elements:Record<'section'|'next'|'content'|'affordabilityAfter'|'details',HTMLElement|null>;attach:Record<'section'|'next'|'content'|'affordabilityAfter'|'details',(node:HTMLElement|null)=>void>;
 actions:{next:()=>void;print:()=>void;edit:(key:string)=>void};
}
/** Result presentation and navigation only. Answers and calculations are always
 * read from their existing controller, and Apply remains the session callback. */
export function createOverview(result:HTMLElement,config:OverviewConfig,ports:{active:()=>boolean;paint:()=>void}){
 let retired=false,prepared=false,printing=false,answers=config.answers,affordability:ReturnType<OverviewConfig['prepareAffordability']>=null;
 const view:OverviewFrame['view']={hidden:false,busy:config.busy(),classes:['route-overview'],flowAt:undefined,planDetail:undefined,revision:0,presentation:null,showAffordability:false};
 const elements:OverviewFrame['elements']={section:null,next:null,content:null,affordabilityAfter:null,details:null},attach=Object.fromEntries(Object.keys(elements).map(key=>[key,(node:HTMLElement|null)=>{elements[key as keyof typeof elements]=node;}])) as OverviewFrame['attach'];
 const active=()=>!retired&&ports.active()&&!!elements.section?.isConnected&&result.contains(elements.section);
 const live=()=>active()&&!config.busy()&&!view.busy&&!elements.section!.closest('[hidden],[inert],fieldset[disabled]');
 function reveal(target:HTMLElement|null){if(!target)return;for(let parent:HTMLElement|null=target;parent&&parent!==result;parent=parent.parentElement)if(parent.tagName==='DETAILS')(parent as HTMLDetailsElement).open=true;const focus=target.matches('input, select, textarea, button, a, summary')?target:target.querySelector<HTMLElement>('summary, input:not([disabled]), select:not([disabled]), button:not([disabled]), a');(focus||target).focus();target.scrollIntoView({block:'start',behavior:'auto'});}
 const actions:OverviewFrame['actions']={
  next(){
   const data=view.presentation?.data;if(!data||!live())return;const journey=Boolean(config.journeyCopy);
   if(data.action==='school'){config.navigation.go(0);reveal(result.querySelector('#study-school'));}
   else if(data.action==='dates'){config.navigation.go(1);reveal(result.querySelector('#study-start'));}
   else if(data.action==='journey'){config.navigation.goPage('housing');reveal(result.querySelector('.journey-auto-housing, .journey-home:not([hidden])'));}
   else if(data.action==='second'){if(journey)config.navigation.goPage(config.journeyNext?'study':data.path?.status==='ready'?'housing':'study');reveal(result.querySelector(config.journeyNext?'[name="continuation-school"]':data.path?.status==='overlap'||data.path?.status==='invalid'?'[name="continuation-start"]':data.path?.status==='choose'?'[name="continuation-school"]':'.continuation-costs'));}
   else if(data.action==='expenses'){if(journey)config.navigation.goPage(config.journeyNext?'plan':'housing');reveal(result.querySelector(`[name="${data.budget!.missing[0]}"], [name="budget-${data.budget!.missing[0]}"]`)||result.querySelector('[data-flow-expenses]'));}
   else if(data.action==='request')reveal(result.querySelector('.school-inquiry'));
   else if(result.querySelector('[data-study-choice], [data-language-programmes]'))reveal(result.querySelector('[data-study-choice] button, [data-language-programmes] a'));
   else result.querySelector<HTMLElement>('.route-next a')?.click();
  },
  // Printing is the existing read-only global proxy, including a not-yet-chosen
  // institution's hidden overview. It still respects real locks and retirement.
  print(){if(!active()||config.busy()||view.busy||elements.section!.closest('[inert],fieldset[disabled]'))return;printing=true;result.ownerDocument.body.classList.add('route-summary-print');try{config.print();}catch{printing=false;result.ownerDocument.body.classList.remove('route-summary-print');}},
  edit(key){
   if(!live()||!view.presentation?.legs.some(item=>item.edit===key))return;
   if(key==='first'){config.navigation.go(0);reveal(result.querySelector('#study-school'));}
   else if(key==='second'||key==='career'){if(config.journeyCopy)config.navigation.goPage(key==='second'?'study':'work');reveal(result.querySelector(key==='second'?'[name="continuation-school"]':'.study-career'));}
  },
 };
 const frame:OverviewFrame={parent:config.parent,config,view,affordability:null,elements,attach,actions};
 function update(latest?:OverviewAnswers){
  if(!active())return false;if(latest?.goal)answers=latest;
  const state=config.controller?.state() as OverviewStudy|undefined;
  view.presentation=presentOverview(config,state,answers,{heading:result.querySelector('.route-result-head h2')?.textContent||undefined,hasChoices:Boolean(result.querySelector('[data-study-choice], [data-language-programmes]')),nextLabel:result.querySelector('.route-next a span')?.textContent||undefined,busy:config.busy(),next:()=>elements.next?.click()});
  view.hidden=Boolean(config.controller&&!config.controller.selected());view.busy=config.busy();view.revision++;
  view.showAffordability=Boolean(affordability&&!view.presentation.data.journey?.work);if(view.showAffordability)affordability!.update();ports.paint();return true;
 }
 return{snapshot:()=>frame,active,update,
  prepare(){if(!active()||prepared)return false;prepared=true;affordability=config.prepareAffordability();update();return true;},
  attachAffordability(config:AffordabilityConfig){if(!active())return null;if(frame.affordability)throw Error('Affordability already belongs to this overview');const holder=result.ownerDocument.createElement('span');frame.affordability=createAffordability(holder,config,{active,paint:ports.paint});ports.paint();return frame.affordability;},
  mark(target:HTMLElement,stages:string){if(!active()||target!==elements.section)return false;view.flowAt=stages;ports.paint();return true;},
  planDetail(target:HTMLElement,key:string){if(!active()||target!==elements.details)return false;view.planDetail=key;ports.paint();return true;},
  stage(stage:number){if(!active()||view.flowAt===undefined)return false;const show=view.flowAt.split(' ').includes(String(stage)),index=view.classes.indexOf('flow-off');if(!show&&index<0)view.classes.push('flow-off');else if(show&&index>=0)view.classes.splice(index,1);ports.paint();return true;},
  retire(){retired=true;frame.affordability?.retire();if(printing)result.ownerDocument.body.classList.remove('route-summary-print');printing=false;},
 };
}
export type OverviewController=ReturnType<typeof createOverview>;
