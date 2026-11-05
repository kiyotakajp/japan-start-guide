import type {Language} from './languages';
import type {JourneyAnswers,JourneySettings,JourneyHome,JourneyWorkHome} from './journey-plan-model';
import type {JourneyIntegrationModel,JourneyIntegrationModels,JourneyIntegrationStudy,JourneyItineraryItem} from './journey-integration-model';
import type {RouteFlowController} from './route-flow-entry';
import type {journeyCopy,journeyAnswerCopy} from './journey-integration-copy';

export type JourneyFieldKey='city'|'housing'|'start'|'months'|'rent'|'living'|'moving'|'setup';
export type JourneyFieldStage='second'|'work';
type HomeDraft=Omit<JourneyHome,'housing'>&{housing:string};
type WorkDraft=Omit<JourneyWorkHome,'housing'|'months'>&{housing:string;months:number|null};
type JourneyFormState=Omit<JourneySettings,'second'|'work'>&{second:HomeDraft;work:WorkDraft};
type Copy={readonly [Key in keyof typeof journeyCopy.en]:typeof journeyCopy.en[Key] extends readonly string[]?readonly string[]:string};
type AnswerCopy=typeof journeyAnswerCopy[Language];
export interface JourneyIntegrationConfig {
 language:Language;copy:Copy;answersCopy:AnswerCopy;modern:boolean;model:JourneyIntegrationModel;
 catalogue:JourneyIntegrationModels['JSGGuideCatalog'];study:JourneyIntegrationModels['JSGStudyPlan'];
 workLabel:(value:unknown,language:Language)=>string;getAnswers:()=>JourneyAnswers;controller:RouteFlowController;
 notify:(value:JourneySettings,message:string)=>void;busy:()=>boolean;
 future:HTMLElement;legalParent:HTMLElement;pathParent:HTMLElement;secondParent:HTMLElement|null;
 automatic:()=>{update:()=>void;element:HTMLElement|null}|null;next:()=>void;
}
export interface JourneyIntegrationField {stage:JourneyFieldStage;key:JourneyFieldKey;label:string;options:readonly (readonly [string,string])[]|null;element:HTMLInputElement|HTMLSelectElement|null;attach:(node:HTMLInputElement|HTMLSelectElement|null)=>void}
export interface JourneyIntegrationView {state:JourneyFormState;busy:boolean;pathClasses:string[];workClasses:string[];workHidden:boolean;secondHidden:boolean;pathHidden:boolean;items:JourneyItineraryItem[];legacyLines:readonly {title:string;context:string}[];moves:{second:string;work:string};summary:string}
export interface JourneyIntegrationFrame {parent:HTMLElement;config:JourneyIntegrationConfig;view:JourneyIntegrationView;fields:JourneyIntegrationField[];elements:Record<'path'|'legal'|'work'|'second',HTMLElement|null>;attach:Record<'path'|'legal'|'work'|'second',(node:HTMLElement|null)=>void>;edit:(field:JourneyIntegrationField)=>void}
interface Ports {active:()=>boolean;paint:()=>void}

/** One transient presentation/field bridge. Calculation, normalization and saved
 * answers continue to belong to their existing canonical models/session. */
export function createJourneyIntegration(parent:HTMLElement,config:JourneyIntegrationConfig,ports:Ports){
 const c=config.copy;let retired=false,prepared=false,signature='',automatic:ReturnType<JourneyIntegrationConfig['automatic']>=null;
 const elements:JourneyIntegrationFrame['elements']={path:null,legal:null,work:null,second:null},attach=Object.fromEntries(Object.keys(elements).map(key=>[key,(node:HTMLElement|null)=>{elements[key as keyof typeof elements]=node;}])) as JourneyIntegrationFrame['attach'];
 const view:JourneyIntegrationView={state:config.model.normalize(config.getAnswers().journeyPlan),busy:config.busy(),pathClasses:['journey-path'],workClasses:['journey-home','journey-work-home'],workHidden:false,secondHidden:false,pathHidden:false,items:[],legacyLines:[],moves:{second:'',work:''},summary:''};
 const fields:JourneyIntegrationField[]=[];
 function field(stage:JourneyFieldStage,key:JourneyFieldKey,options:JourneyIntegrationField['options']=null){const frame:JourneyIntegrationField={stage,key,label:key==='city'?c.home:c[key],options,element:null,attach:node=>{frame.element=node;}};fields.push(frame);}
 if(!config.modern){
  const cities=[['',c.follow],...config.model.cities().map(city=>[city,config.catalogue.cityLabel(city,config.language)] as const)] as const;
  for(const stage of ['second','work'] as const){field(stage,'city',cities);field(stage,'housing',config.model.types.map((type,index)=>[type,c.types[index]!] as const));if(stage==='work'){field(stage,'start');field(stage,'months',[1,3,6,12,24].map(months=>[String(months),`${months} ${c.unit}`] as const));field(stage,'rent');field(stage,'living');}field(stage,'moving');field(stage,'setup');}
 }
 const active=()=>!retired&&ports.active()&&!!elements.path&&!!elements.legal&&parent.contains(elements.path)&&parent.contains(elements.legal)&&elements.path.isConnected&&elements.legal.isConnected;
 const live=(field:JourneyIntegrationField)=>active()&&!config.busy()&&!!field.element&&parent.contains(field.element)&&field.element.isConnected&&!field.element.disabled&&!field.element.closest('[hidden],[inert],fieldset[disabled]');
 function refresh(){
  if(!active())return false;
  const answers=config.getAnswers(),first=config.controller.state() as JourneyIntegrationStudy,value=config.model.calculate({...answers,studyPlan:first}),career=answers.careerPlan as {enabled?:unknown;regions?:unknown;city?:unknown}|null|undefined;
  view.state=config.model.normalize(answers.journeyPlan);view.busy=config.busy();const enabled=Boolean(career?.enabled);view.workHidden=!enabled;view.secondHidden=!value?.path;
  for(const transition of value?.transitions??[])view.moves[transition.stage]=transition.from===transition.to?c.same:`${c.different}${transition.from||'—'} → ${transition.to||'—'}`;
  view.summary=value?.work?`${c.workCity}: ${config.catalogue.cityLabel(value.work.city,config.language)||'—'} · ${c.budgetPeriod}: ${value.work.start||'—'} → ${value.work.end||'—'} · ${value.work.months} ${c.unit}`:'';
  const nextSignature=JSON.stringify([first,answers.careerPlan,view.state]);
  if(signature!==nextSignature){
   signature=nextSignature;
   if(config.modern){view.items=config.model.itinerary({...answers,studyPlan:first});view.pathHidden=!view.items.length;}
   else{
    const lines:{title:string;context:string}[]=[],add=(title:string,context:string)=>lines.push({title,context}),schools=config.study.schools(config.catalogue),school=schools.find(item=>item.id===first.school);
    if(school)add(config.catalogue.campusName(school,first.city),`${first.city} · ${first.start||'—'} → ${value?.budget.end||'—'} · ${first.months} ${c.unit}`);
    if(value?.path){const next=first.continuation!,institution=schools.find(item=>item.id===next.school);add(institution?config.catalogue.campusName(institution,next.city!):c.secondRequired,`${next.city||'—'} · ${next.start||'—'} → ${value.path.end||'—'} · ${next.months} ${c.unit}`);}
    if(enabled)add(config.workLabel(career?.regions,config.language)||c.work,`${config.catalogue.cityLabel(config.model.city(career?.city),config.language)||'—'} · ${c.notJob}`);
    if(!value?.path&&!enabled)add(c.optional,c.later);view.legacyLines=lines;
   }
  }
  ports.paint();return true;
 }
 function edit(field:JourneyIntegrationField){
  if(!fields.includes(field)||!live(field))return;
  const input=field.element!,{stage,key}=field,value=input.value;view.state=config.model.normalize(config.getAnswers().journeyPlan);
  if(key==='city'||key==='housing')view.state[stage][key]=value;
  else if(key==='moving'||key==='setup')view.state[stage][key]=config.model.number(value);
  else if(stage==='work'){if(key==='start')view.state.work.start=value;else if(key==='months')view.state.work.months=config.model.number(value);else view.state.work[key]=config.model.number(value);}
  else return;
  if(key==='city'||key==='housing'){
   view.state[stage].setup=null;view.state[stage].moving=null;
   if(stage==='work')view.state.work.rent=null;
   else{
    view.state.work.moving=null;const rent=config.secondParent?.querySelector<HTMLInputElement>('[name="continuation-rent"]');
    if(rent){rent.value='';rent.dispatchEvent(new Event('change',{bubbles:true}));}
   }
  }
  // The rent reset crosses the original study-change callback. That callback
  // may synchronously refresh this view; preserve the established read order.
  config.notify(config.model.normalize(view.state),c.save);refresh();
 }
 const frame:JourneyIntegrationFrame={parent,config,view,fields,elements,attach,edit};
 return{
  active,snapshot:()=>frame,
  prepare(){if(!active()||prepared)return false;prepared=true;refresh();automatic=config.automatic();return true;},
  update(){if(!refresh())return false;automatic?.update();config.next();return true;},
  element:()=>automatic?.element??elements.work,
  stage(stage:number){if(!active()||config.modern)return false;for(const[names,shown]of [[view.pathClasses,stage===2],[view.workClasses,stage===3]] as const){const index=names.indexOf('flow-off');if(!shown&&index<0)names.push('flow-off');else if(shown&&index>=0)names.splice(index,1);}ports.paint();return true;},
  retire(){retired=true;automatic=null;view.items=[];view.legacyLines=[];view.summary='';},
 };
}
export type JourneyIntegrationController=ReturnType<typeof createJourneyIntegration>;
