import {workPlanRange} from './plan-model';
import type {WorkPlanAnswers,WorkPlanTask} from './plan-model';
import type {workPlanCopy} from './plan-copy';
import type {readinessCopy} from './readiness-copy';
import type {ReadinessAssessment,ReadinessTarget} from './readiness-model';
import {createReadinessOwner,readinessViewSchema} from './readiness-owner';
import type {ReadinessOwner} from './readiness-owner';
import type {WorkBudgetState,calculateWorkBudget} from '../route/work-budget-model';
import type {HousingDataApi} from '../housing/model';
import type {WorkPreferences,WorkRegion} from './regions';
import type {Language} from '../route/languages';
import type {WorkGuideBinding} from '../route/work-guide-binding';
import {workGuideCautions} from '../route/work-guide';
import type {RouteVisitorApi} from '../route/RouteVisitorText';
import {workLabel} from '../route/work-label';
import {resultCopy} from '../route/result-summary';
import type {ResultSummaryProps} from '../route/result-summary';

type PlanCopy=typeof workPlanCopy[Language];
type HelpCopy=typeof readinessCopy[Language];
type PlanState=WorkBudgetState&{regions:WorkPreferences};
export type PlanBudget=ReturnType<typeof calculateWorkBudget>;
export const planFieldKeys=['city','start','months','housing','housingMode','rent','utilities','management','fees','deposit','flight','documents','insurance','living','transport','reserve','funds'] as const;
export type PlanFieldKey=typeof planFieldKeys[number];
type Control=HTMLInputElement|HTMLSelectElement;
export interface PlanField {key:PlanFieldKey;label:string;baseLabel:string;type:'select'|'month'|'number';group:'main'|'housing'|'extra'|'advanced';options?:readonly (readonly [string|number,string])[];attach:(node:Control|null)=>void}
export interface WorkPlanRuntimeModels {
  JSGWorkBudget:{normalize:(value:unknown,answers?:WorkPlanAnswers)=>PlanState;calculate:(state:WorkBudgetState)=>PlanBudget;housingKeys:readonly ('rent'|'utilities'|'management'|'fees'|'deposit')[]};
  JSGHousingData:Pick<HousingDataApi,'cities'|'get'>;
  JSGGuideCatalog:{cityLabel:(value:unknown,language:Language)=>string};
  JSGWorkExplorer:{pathLabel:(value:unknown,language:Language)=>string};
  JSGWorkReadiness:{assess:(answers:WorkPlanAnswers,language:Language)=>ReadinessAssessment};
  JSGWorkGuide:{copy:Record<Language,{city:string;anyCity:string}>};
  JSGRouteOverview?:{cityImage:(city:string)=>string};
  JSGVisitorTools?:RouteVisitorApi;
}
export interface WorkPlanConfig {
  answers:WorkPlanAnswers;language:Language;copy:PlanCopy;help:HelpCopy;priorStep:number;
  onChange:(state:WorkBudgetState,saved:string,storage:string)=>void;busy:()=>boolean;tasks:()=>WorkPlanTask[];models:WorkPlanRuntimeModels;
}
export interface PlanElements {
  section:HTMLElement|null;title:HTMLHeadingElement|null;form:HTMLFormElement|null;advanced:HTMLDetailsElement|null;
  language:HTMLDetailsElement|null;guide:HTMLDetailsElement|null;resources:HTMLDivElement|null;readiness:HTMLElement|null;save:HTMLDivElement|null;
}
export interface PlanFieldView extends PlanField {value:string;disabled:boolean;invalid:boolean}
export interface WorkPlanFrame {
  parent:HTMLElement;config:WorkPlanConfig;elements:PlanElements;attach:{[K in keyof PlanElements]:(node:PlanElements[K])=>void};
  fields:PlanFieldView[];epoch:number;step:number;busy:boolean;alert:boolean;alertText:string;languageHidden:boolean;estimateInvalid:boolean;budget:PlanBudget;
  destination:string;image:{src:string|undefined;hidden:boolean};profile:{label:string;value:string}[];cautions:string[];readiness:ReadinessAssessment;
  readinessOpen:(target:ReadinessTarget)=>void;summary:ResultSummaryProps;refinements:PlanField[];tasks:WorkPlanTask[];
  picker:{value:WorkPreferences;city:string;onChange:(value:WorkPreferences)=>void;onPick:(region:WorkRegion,value:WorkPreferences)=>void};
  go:(step:number,validate?:boolean)=>void;refine:(key:PlanFieldKey)=>void;place:()=>void;restore:()=>void;visitor:()=>RouteVisitorApi|undefined;
}

/** Owns only the work-plan view/session draft. Canonical normalization and
 * calculation are borrowed; the route session remains the sole persistence owner. */
export function createWorkPlanOwner(parent:HTMLElement,config:WorkPlanConfig,guide:WorkGuideBinding|null,ports:{active:()=>boolean;busy:()=>boolean;paint:()=>void;notice:(message:string)=>void}){
  const {models,copy:c,help,language,answers}=config,doc=parent.ownerDocument;
  let state=models.JSGWorkBudget.normalize(answers.workPlan,answers),step=[0,1,2].includes(config.priorStep)?config.priorStep:0;
  let retired=false,prepared=false,placed=false,epoch=0,alert=false,alertText='',estimateInvalid=false,lastCity:string|undefined,lastImage:string|undefined;
  const invalid=new Set<PlanFieldKey>(),controls=new Map<PlanFieldKey,Control>();
  const elements:PlanElements={section:null,title:null,form:null,advanced:null,language:null,guide:null,resources:null,readiness:null,save:null};
  const attach={section:(n:HTMLElement|null)=>{elements.section=n;},title:(n:HTMLHeadingElement|null)=>{elements.title=n;},form:(n:HTMLFormElement|null)=>{elements.form=n;},advanced:(n:HTMLDetailsElement|null)=>{elements.advanced=n;},language:(n:HTMLDetailsElement|null)=>{elements.language=n;},guide:(n:HTMLDetailsElement|null)=>{elements.guide=n;},resources:(n:HTMLDivElement|null)=>{elements.resources=n;},readiness:(n:HTMLElement|null)=>{elements.readiness=n;},save:(n:HTMLDivElement|null)=>{elements.save=n;}};
  const active=()=>!retired&&ports.active()&&!!elements.section?.isConnected&&parent.contains(elements.section);
  const busy=()=>config.busy()||ports.busy();
  const live=()=>active()&&!busy()&&!elements.section!.closest('[hidden],[inert],fieldset[disabled]');
  const readiness=models.JSGWorkReadiness.assess(answers,language);
  const guideView=guide?.snapshot(),advice=parent.querySelector<HTMLElement>('.route-path-advice'),actions=parent.querySelector<HTMLElement>('.route-result-actions');
  const languageHidden=!advice||Boolean(advice.hidden);
  const placements=new Map<HTMLElement,{parent:Node;next:ChildNode|null}>();
  const move=(node:HTMLElement|null|undefined,target:HTMLElement|null)=>{if(!node||!target)return;if(!placements.has(node)&&node.parentNode)placements.set(node,{parent:node.parentNode,next:node.nextSibling});target.append(node);};
  const restore=()=>{if(!placed)return;placed=false;for(const[node,place]of [...placements].reverse())place.parent.insertBefore(node,place.next?.parentNode===place.parent?place.next:null);placements.clear();if(elements.section&&elements.section.parentElement!==parent)parent.append(elements.section);};
  const place=()=>{
    if(placed||!elements.section)return;placed=true;parent.prepend(elements.section);
    move(advice,elements.language);move(guideView?.host,elements.guide);
    for(const key of ['search','documents','offer','more'] as const)move(guideView?.slots[key],elements.resources);
    const unused=guideView?.slots.steps;if(unused?.parentNode){placements.set(unused,{parent:unused.parentNode,next:unused.nextSibling});unused.remove();}
    if(actions&&elements.save){if(actions.parentNode)placements.set(actions,{parent:actions.parentNode,next:actions.nextSibling});elements.save.after(actions);}
  };
  const fields:PlanField[]=[];
  const field=(key:PlanFieldKey,label:string,type:PlanField['type'],group:PlanField['group'],options?:PlanField['options'])=>{
    const spec:PlanField={key,label,baseLabel:label,type,group,...options?{options}:{},attach:node=>{if(node)controls.set(key,node);else controls.delete(key);}};fields.push(spec);return spec;
  };
  field('city',c.city,'select','main',[['',c.choose],...models.JSGHousingData.cities.map(city=>[city,models.JSGGuideCatalog.cityLabel(city,language)||city] as const)]);
  field('start',c.start,'month','main');field('months',c.months,'select','main',Array.from({length:12},(_,i)=>[i+1,`${i+1} ${c.monthUnit}`] as const));
  field('housing',c.housing,'select','main',Object.entries(c.housingOptions));field('housingMode',c.mode,'select','main',Object.entries(c.modes));
  const labels:Readonly<Record<string,string>>=c.labels;
  for(const key of models.JSGWorkBudget.housingKeys){const spec=field(key,`${labels[key]} · ${['fees','deposit'].includes(key)?c.once:c.perMonth}, ¥`,'number','housing');spec.baseLabel=labels[key]??c.mode;}
  for(const key of ['flight','documents','insurance'] as const){const spec=field(key,`${labels[key]} · ${key==='insurance'?c.perMonth:c.once}, ¥`,'number','extra');spec.baseLabel=labels[key]??c.mode;}
  for(const key of ['living','transport','reserve'] as const){const spec=field(key,`${labels[key]} · ${key==='reserve'?c.once:c.perMonth}, ¥`,'number','advanced');spec.baseLabel=labels[key]??c.mode;}
  field('funds',c.funds,'number','advanced');
  let data=models.JSGWorkBudget.calculate(state),child:ReadinessOwner|null=null;
  const title=()=>[models.JSGWorkExplorer.pathLabel(answers.workTarget,language),workLabel(state.regions,language),models.JSGGuideCatalog.cityLabel(state.city,language)||c.choose].filter(Boolean).join(' · ');
  function refresh(){
    if(retired)return;estimateInvalid=false;data=models.JSGWorkBudget.calculate(state);
    const city=models.JSGGuideCatalog.cityLabel(state.city,language)||c.unknown,search=state.city?models.JSGWorkGuide.copy[language].city.replace('{city}',city):models.JSGWorkGuide.copy[language].anyCity;
    if(search!==lastCity){lastCity=search;guide?.searchCity(search);}
    ports.paint();
  }
  function go(value:number,validate=true){if(!live()||value===2&&validate&&!valid())return;step=[0,1,2].includes(value)?value:0;refresh();if(validate){elements.title?.focus({preventScroll:true});elements.section?.scrollIntoView({block:'start',behavior:'auto'});}}
  function valid(){
    if(!live()||!elements.form)return false;
    const bad=[...elements.form.elements].find((el):el is HTMLInputElement=>el instanceof doc.defaultView!.HTMLInputElement&&!el.disabled&&!el.validity.valid);
    if(bad){go(1,false);if(elements.advanced?.contains(bad))elements.advanced.open=true;bad.focus();bad.reportValidity();ports.notice(c.invalid);alert=true;alertText=c.invalid;ports.paint();return false;}
    if(alert){alert=false;ports.paint();}return true;
  }
  function openHelp(target:ReadinessTarget){
    if(!live())return;let element:HTMLElement|null|undefined;
    if(target==='search'||target==='documents'){go(2);if(step!==2)return;element=guideView?.slots[target];}
    else{go(0);if(target==='language'&&elements.language&&!elements.language.hidden){elements.language.open=true;element=elements.language;}else{if(elements.guide)elements.guide.open=true;element=target==='field'?guideView?.host.querySelector<HTMLElement>('[data-work-sector]'):guideView?.slots.requirements;}}
    if(!element)return;if(element instanceof doc.defaultView!.HTMLDetailsElement)element.open=true;
    const focus=(element.localName==='details'?element.querySelector<HTMLElement>('summary'):element);if(!focus)return;focus.tabIndex=focus.tabIndex<0?-1:focus.tabIndex;focus.focus({preventScroll:true});element.scrollIntoView({block:'center',behavior:'auto'});
  }
  const refine=(key:PlanFieldKey)=>{if(!live())return;const control=controls.get(key);if(!control||control.disabled)return;go(1,false);if(elements.advanced?.contains(control))elements.advanced.open=true;control.focus();control.scrollIntoView({block:'center',behavior:'auto'});};
  const changed=(event:Event)=>{
    if(!live()||!elements.form)return;const target=event.target,spec=fields.find(f=>controls.get(f.key)===target);if(!spec)return;const control=controls.get(spec.key)!;
    if(control.disabled||control.closest('[inert],fieldset[disabled]'))return;
    for(let node:HTMLElement|null=control;node&&node!==elements.section;node=node.parentElement)if(node.hidden&&!node.classList.contains('work-plan-screen'))return;
    if(!control.validity.valid){invalid.add(spec.key);estimateInvalid=true;alert=true;alertText=c.invalid;ports.paint();return;}
    invalid.delete(spec.key);alert=false;
    const next:Record<string,unknown>={...state,[spec.key]:control.value};
    if(spec.key==='city'||spec.key==='housing'){for(const key of models.JSGWorkBudget.housingKeys)next[key]=null;if(spec.key==='housing')next.housingMode=next.housing==='employer'?'manual':'reference';}
    state=models.JSGWorkBudget.normalize(next,answers);epoch++;refresh();config.onChange(state,c.saved,c.storage);
  };
  const pick=(region:WorkRegion,value:WorkPreferences)=>{if(!live())return;const next={...state,city:region.city,regions:value};if(next.city!==state.city)for(const key of models.JSGWorkBudget.housingKeys)next[key]=null;state=models.JSGWorkBudget.normalize(next,answers);epoch++;refresh();config.onChange(state,c.saved,c.storage);};
  const regions=(value:WorkPreferences)=>{if(!live())return;state=models.JSGWorkBudget.normalize({...state,regions:value},answers);refresh();config.onChange(state,c.saved,c.storage);};
  const visitor=()=>models.JSGVisitorTools;
  const binding={state:()=>({...state}),update:refresh,go,valid,title,tasks:config.tasks};
  return{
    binding,active,
    prepare(){
      if(prepared||!active()||!elements.form||!elements.readiness)return;prepared=true;place();
      for(const node of [...parent.children])if(node!==elements.section)(node as HTMLElement).hidden=true;
      elements.form.addEventListener('change',changed);
      const packet=readinessViewSchema.parse({language,copy:help,items:readiness.items});
      child=createReadinessOwner('work-plan-readiness',elements.readiness,packet,{onOpen:openHelp,busy},{active,contains:()=>!!elements.section?.contains(elements.readiness),busy:ports.busy,paint:ports.paint});
      guide?.inWorkPlan(true);refresh();
    },
    snapshot():WorkPlanFrame{
      const city=models.JSGGuideCatalog.cityLabel(state.city,language)||c.unknown;
      const destination=`${city} · ${state.start?new Intl.DateTimeFormat({ru:'ru-RU',en:'en-US',jp:'ja-JP'}[language],{year:'numeric',month:'long'}).format(new Date(`${state.start}-01T12:00:00`)):c.choose}`;
      const image=models.JSGRouteOverview?.cityImage(state.city);if(image)lastImage=image;
      const missing=[...(!state.city?['city']:[]),...data.missing.map(key=>models.JSGWorkBudget.housingKeys.some(k=>k===key)&&state.housingMode==='reference'?'housingMode':key)];
      return{parent,config,elements,attach,epoch,step,busy:busy(),alert,alertText,languageHidden,estimateInvalid,budget:data,destination,image:{src:lastImage,hidden:!image},
        fields:fields.map(field=>({...field,value:String(state[field.key]??''),disabled:field.group==='housing'&&state.housingMode!=='manual'||field.key==='housingMode'&&state.housing==='employer',invalid:invalid.has(field.key)})),
        profile:(['japanese','education','experience'] as const).map((key,index)=>({label:c.profile[index]!,value:[...(doc.querySelector<HTMLSelectElement>(`#routeForm [name="${key}"]`)?.options??[])].find(option=>option.value===answers[key])?.textContent||c.unknown})),
        cautions:guideView?workGuideCautions(guideView.data):[],readiness,readinessOpen:target=>child?.snapshot().onOpen(target),
        summary:{language,paths:[{title:[models.JSGWorkExplorer.pathLabel(answers.workTarget,language),workLabel(state.regions,language)].filter(Boolean).join(' · '),context:destination}],costs:[{label:`${data.complete?c.total:c.partial} · ${state.months??'—'} ${c.monthUnit}`,value:workPlanRange(data.totalLow,data.total,language,c.unknown)}],note:c.note,pending:[...(!state.city?[resultCopy[language].city]:[]),...(!state.start?[resultCopy[language].date]:[]),...data.missing.map(key=>labels[key]??''),...readiness.items.map(item=>item.title)],next:{label:readiness.first.title,description:readiness.first.body,run:()=>openHelp(readiness.first.target)},busy:busy()},
        refinements:[...new Set(missing)].flatMap(key=>fields.filter(field=>field.key===key)),tasks:config.tasks(),picker:{value:state.regions,city:state.city,onChange:regions,onPick:pick},go,refine,place,restore,visitor,
      };
    },
    retire(){if(retired)return;retired=true;elements.form?.removeEventListener('change',changed);child?.retire();child=null;restore();guide?.inWorkPlan(false);},
  };
}
export type WorkPlanOwner=ReturnType<typeof createWorkPlanOwner>;
export type WorkPlanBinding=WorkPlanOwner['binding'];
