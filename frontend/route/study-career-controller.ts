import type {Language} from './languages';
import type {CareerCopy,CareerNextCopy} from './study-career-copy';
import type {CareerState,CareerAnswers,StudyCareerModel} from './study-career-model';
import {careerTargets} from './study-career-model';
import type {RouteFlowController} from './route-flow-entry';
import type {FlowLayoutController} from './flow-layout';
import type {WorkChoiceData} from './WorkPathPicker';
import type {WorkGuideData,WorkGuidePatch} from './work-guide';
import type {PickerProps,RentExample} from '../work/WorkRegionPicker';
import {regions,normalizePreferences} from '../work/regions';
import type {WorkPreferences,WorkRegion} from '../work/regions';

export interface StudyCareerConfig {
 language:Language;copy:CareerCopy;next:CareerNextCopy;contextTitle:string;budgetNote:string;
 modern:boolean;journey:boolean;choices:WorkChoiceData;sectorOptions:readonly (readonly [string,string])[];
 sources:{employment:string;status:string;baito:string};rents:RentExample[];
 controller:RouteFlowController;getAnswers:()=>CareerAnswers;notify:(value:CareerState)=>void;busy:()=>boolean;
 model:StudyCareerModel;eligible:(first:ReturnType<RouteFlowController['state']>)=>boolean;
 guide:(answers:CareerAnswers)=>WorkGuideData;layout:FlowLayoutController;
 prepareNext:(future:HTMLElement)=>{targets:{controls:HTMLElement;results:HTMLElement};update:()=>void}|null;
}
export type CareerElement='future'|'host'|'toggle'|'sector'|'choices'|'choiceSummary'|'guideDetails'|'guide'|'regions';
export interface StudyCareerView {
 state:CareerState;busy:boolean;chosen:boolean;stage:number;hostClasses:string[];futureClasses:string[];
 after:string;languageOnly:boolean;choiceTitle:string;choiceOpen:boolean;guideOpen:boolean;futureAt:'2'|'2 3';
 guideData:WorkGuideData|null;guideKey:string;regions:PickerProps|null;
}
export interface StudyCareerFrame {parent:HTMLElement;config:StudyCareerConfig;view:StudyCareerView;elements:Record<CareerElement,HTMLElement|null>;attach:Record<CareerElement,(node:HTMLElement|null)=>void>;actions:{toggle:()=>void;sector:()=>void;choose:(id:string)=>void;guide:(patch:WorkGuidePatch)=>void;inspect:(kind:'choice'|'guide',open:boolean)=>void}}
interface Ports {active:()=>boolean;paint:()=>void}
/** One transient view/controller. The route session remains the only writer of
 * canonical career answers; costs, dates and qualifications stay in its models. */
export function createStudyCareer(scope:HTMLElement,config:StudyCareerConfig,ports:Ports) {
 const c=config.copy;
 let retired=false,prepared=false,nextLayout:ReturnType<StudyCareerConfig['prepareNext']>=null;
 const state=config.model.normalize(config.getAnswers().careerPlan),initialStage=Number(scope.dataset.flowStage??-1);
 const hostClasses=['study-career','flow-details'],futureClasses=['flow-future'];
 if(initialStage!==2){hostClasses.push('flow-off');futureClasses.push('flow-off');}
 if(config.modern)hostClasses.push('next-static-panel');
 const elements:StudyCareerFrame['elements']={future:null,host:null,toggle:null,sector:null,choices:null,choiceSummary:null,guideDetails:null,guide:null,regions:null};
 const attach=Object.fromEntries(Object.keys(elements).map(key=>[key,(node:HTMLElement|null)=>{elements[key as CareerElement]=node;}])) as StudyCareerFrame['attach'];
 const view:StudyCareerView={state,busy:config.busy(),chosen:config.controller.selected(),stage:initialStage,hostClasses,futureClasses,after:'',languageOnly:false,choiceTitle:c.choice,choiceOpen:!config.modern&&state.enabled&&state.workTarget==='undecided',guideOpen:false,futureAt:config.journey?'2 3':'2',guideData:null,guideKey:'',regions:null};
 const active=()=>!retired&&ports.active();
 const live=(target:HTMLElement|null,folded=true)=>active()&&!!target&&scope.contains(target)&&target.isConnected&&!target.closest('[hidden],[inert],fieldset[disabled]')&&(folded||!target.closest('.flow-off'))&&!config.busy();
 const paint=()=>{if(active())ports.paint();};
 const toggleClass=(names:string[],name:string,on:boolean)=>{const index=names.indexOf(name);if(on&&index<0)names.push(name);else if(!on&&index>=0)names.splice(index,1);};
 function update(){
  if(!active())return false;
  view.state=config.model.normalize(config.getAnswers().careerPlan);view.busy=config.busy();view.chosen=config.controller.selected();
  const value=config.model.summary(config.controller.state(),{...config.getAnswers(),careerPlan:view.state},config.language);
  const date=value?.end?new Intl.DateTimeFormat(config.language==='jp'?'ja-JP':config.language==='en'?'en-US':'ru-RU',{year:'numeric',month:'long'}).format(new Date(`${value.end}-01T12:00:00`)):c.unknownDate;
  view.after=`${c.after}: ${date}`;view.languageOnly=Boolean(value?.languageOnly);
  view.choiceTitle=view.state.workTarget==='undecided'?c.choice:`${c.change}: ${config.choices.items.find(item=>item.id===view.state.workTarget)?.title??config.choices.unknown}`;
  const first=config.controller.state(),continuation=scope.querySelector('.study-continuation')?.closest<HTMLElement>('.next-static-panel,details');
  if(continuation)config.layout.patch(continuation,{hidden:!config.eligible(first)});
  if(prepared){
   view.regions={language:config.language,value:view.state.regions,city:config.model.cityMap[view.state.city]||'',profile:config.getAnswers(),study:true,disabled:view.busy,rents:config.rents,...nextLayout?{targets:nextLayout.targets}:{},
    onChange(preferences:WorkPreferences){if(!live(elements.regions))return;changed({...view.state,regions:normalizePreferences(preferences)});},
    onPick(region:WorkRegion,preferences:WorkPreferences){if(!live(elements.regions)||!regions.some(item=>item.id===region.id&&item.cityId===region.cityId))return;changed({...view.state,city:region.cityId,regions:normalizePreferences(preferences)});},
   };
  }
  if(!config.modern){
   const answers=config.getAnswers(),key=JSON.stringify([view.state,answers.education,answers.japanese,answers.companions,view.busy]);
   if(key!==view.guideKey){view.guideKey=key;view.guideData=config.guide({...answers,goal:'work',workTarget:view.state.workTarget,workSector:view.state.workSector,city:view.state.city});}
  }
  paint();nextLayout?.update();return true;
 }
 function changed(value:CareerState){if(!active())return;view.state=config.model.normalize(value);config.notify({...view.state});update();}
 const actions:StudyCareerFrame['actions']={
  toggle(){const input=elements.toggle as HTMLInputElement|null;if(!input||!live(input)||input.disabled)return;changed({...view.state,enabled:input.checked});if(view.state.enabled){view.choiceOpen=!config.modern&&view.state.workTarget==='undecided';view.guideOpen=false;paint();}},
  sector(){const input=elements.sector as HTMLSelectElement|null;if(!input||!live(input)||input.disabled||view.state.workTarget!=='ssw')return;changed({...view.state,workSector:input.value});},
  choose(id){if(!live(elements.choices)||!careerTargets.includes(id as CareerState['workTarget']))return;view.choiceOpen=false;view.guideOpen=false;const target=id as CareerState['workTarget'];changed({...view.state,workTarget:target,workSector:target===view.state.workTarget?view.state.workSector:'undecided'});(view.state.workTarget==='ssw'?elements.sector:elements.choiceSummary)?.focus();},
  guide(patch){if(!live(elements.guide,false)||!('workTarget' in patch)||!careerTargets.includes(patch.workTarget as CareerState['workTarget']))return;const target=patch.workTarget as CareerState['workTarget'];changed({...view.state,workTarget:target,workSector:target===view.state.workTarget?view.state.workSector:'undecided'});elements.guide?.querySelector<HTMLElement>('h3')?.focus();},
  inspect(kind,open){if(!active()||(kind==='choice'?view.choiceOpen:view.guideOpen)===open)return;if(kind==='choice')view.choiceOpen=open;else view.guideOpen=open;paint();},
 };
 const frame:StudyCareerFrame={parent:scope,config,view,elements,attach,actions};
 return {
  snapshot:()=>frame,active,
  prepare(){if(!active()||prepared||!elements.future||!elements.host||!scope.contains(elements.future))return false;nextLayout=config.prepareNext(elements.future);prepared=true;update();return true;},
  update,
  futureStages(value:'2'|'2 3'){if(!active())return false;view.futureAt=value;paint();return true;},
  stage(stage:number){if(!active())return false;view.stage=stage;toggleClass(view.hostClasses,'flow-off',stage!==(config.modern?3:2));toggleClass(view.futureClasses,'flow-off',!view.futureAt.split(' ').includes(String(stage)));paint();return true;},
  retire(){retired=true;nextLayout=null;view.regions=null;},
 };
}
export type StudyCareerController=ReturnType<typeof createStudyCareer>;
