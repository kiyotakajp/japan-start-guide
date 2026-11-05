import {tripPlanRange} from './trip-plan-model';
import type {TripPlanAnswers,TripPlanTask,TripPlanState,TripPlanRoute,TripPlanBudget} from './trip-plan-model';
import type {tripPlanCopy} from './trip-plan-copy';
import type {Language} from '../route/languages';
import type {RouteVisitorApi} from '../route/RouteVisitorText';
import {resultCopy} from '../route/result-summary';
import type {ResultSummaryProps} from '../route/result-summary';
type PlanCopy=typeof tripPlanCopy[Language];
export const tripPlanFieldKeys=['city','routeId','start','end','days','travelers','country','origin','arrival','housing','style','transport','flightMode','flight','reserve','funds','extra'] as const;
export type TripPlanFieldKey=typeof tripPlanFieldKeys[number];
type Control=HTMLInputElement|HTMLSelectElement;
export interface TripPlanModels{
 JSGTripBudget:{normalize:(value:unknown,answers?:TripPlanAnswers)=>TripPlanState;calculate:(value:TripPlanState)=>TripPlanBudget;cities:readonly string[];day:(value:unknown)=>number|null;dateRange:(start:unknown,end:unknown)=>number|null;suggestedTransport:(id:unknown)=>string};
 JSGTripRates:{origins:Record<string,{label:Record<Language,string>;cities:Record<string,{label:Record<Language,string>}>}>;arrivals:Record<string,{label:Record<Language,string>}>};
 JSGGuideCatalog:{cityLabel:(value:unknown,language:Language)=>string;routes:readonly TripPlanRoute[]};
 JSGRouteOverview?:{cityImage:(city:string)=>string};JSGVisitorTools?:RouteVisitorApi;
}
export interface TripPlanConfig{language:Language;copy:PlanCopy;answers:TripPlanAnswers;priorStep:number|undefined;models:TripPlanModels;busy:()=>boolean;onChange:(state:TripPlanState,saved:string,storage:string)=>void;tasks:()=>TripPlanTask[]}
export interface TripFieldView{key:TripPlanFieldKey;label:string;type:'select'|'date'|'number';group:'main'|'advanced';options:readonly(readonly[string,string])[];value:string;disabled:boolean;invalid:boolean;hidden:boolean;min:string|undefined;max:string|undefined;attach:(node:Control|null)=>void}
interface Elements{section:HTMLElement|null;title:HTMLHeadingElement|null;form:HTMLFormElement|null;advanced:HTMLDetailsElement|null;brief:HTMLDivElement|null}
export interface TripPlanFrame{parent:HTMLElement;config:TripPlanConfig;elements:Elements;attach:{section:(node:HTMLElement|null)=>void;title:(node:HTMLHeadingElement|null)=>void;form:(node:HTMLFormElement|null)=>void;advanced:(node:HTMLDetailsElement|null)=>void;brief:(node:HTMLDivElement|null)=>void};step:number;epoch:number;revision:number;busy:boolean;titleFocusable:boolean;title:string;timing:string;image:{src:string|undefined;hidden:boolean};routeNote:string;arrivalNoteHidden:boolean;fields:TripFieldView[];budget:TripPlanBudget;estimateInvalid:boolean;refinements:{key:TripPlanFieldKey;label:string}[];summary:ResultSummaryProps;go:(step:number,validate?:boolean)=>void;refine:(key:TripPlanFieldKey)=>void;print:()=>void;place:()=>void;layout:()=>void;restore:()=>void;visitor:()=>RouteVisitorApi|undefined}

/** Only transient presentation/drafts. Date, route, flight and money policy remain
 * in the canonical live services; the route session remains the only writer. */
export function createTripPlanOwner(parent:HTMLElement,config:TripPlanConfig,ports:{active:()=>boolean;busy:()=>boolean;paint:()=>void;notice:(value:string)=>void;saved:()=>boolean}){
 const {copy:c,language,models,answers}=config,doc=parent.ownerDocument,model=models.JSGTripBudget;
 let state=model.normalize(answers.tripPlan,answers),step=config.priorStep!==undefined&&[0,1].includes(config.priorStep)?config.priorStep:answers.tripPlan?1:0;
 let retired=false,prepared=false,placed=false,epoch=0,revision=0,estimateInvalid=false,titleFocusable=false,lastImage:string|undefined,printed=false;
 const controls=new Map<TripPlanFieldKey,Control>(),invalid=new Set<TripPlanFieldKey>();
 const elements:Elements={section:null,title:null,form:null,advanced:null,brief:null};
 const attach={section:(n:HTMLElement|null)=>{elements.section=n;},title:(n:HTMLHeadingElement|null)=>{elements.title=n;},form:(n:HTMLFormElement|null)=>{elements.form=n;},advanced:(n:HTMLDetailsElement|null)=>{elements.advanced=n;},brief:(n:HTMLDivElement|null)=>{elements.brief=n;}};
 const active=()=>!retired&&ports.active()&&!!elements.section?.isConnected&&parent.contains(elements.section);
 const busy=()=>config.busy()||ports.busy(),live=()=>active()&&!busy()&&!elements.section!.closest('[hidden],[inert],fieldset[disabled]');
 const policyDisabled=(key:TripPlanFieldKey)=>key==='days'?Boolean(model.dateRange(state.start,state.end)):key==='flight'?state.flightMode!=='manual':key==='country'?state.flightMode!=='estimate':key==='origin'?state.flightMode!=='estimate'||!state.country:false;
 const actions=parent.querySelector<HTMLElement>('.route-result-actions');
 const placement=actions?.parentNode?{parent:actions.parentNode,next:actions.nextSibling,hidden:actions.hidden}:null;
 const place=()=>{if(placed||!elements.section||!elements.brief)return;placed=true;parent.prepend(elements.section);if(actions)elements.brief.after(actions);};
 const layout=()=>{if(actions)actions.hidden=step===0;};
 const restore=()=>{if(!placed)return;placed=false;if(actions&&placement){placement.parent.insertBefore(actions,placement.next?.parentNode===placement.parent?placement.next:null);actions.hidden=placement.hidden;}if(elements.section&&elements.section.parentElement!==parent)parent.append(elements.section);};
 const afterPrint=()=>{if(printed){doc.body.classList.remove('trip-summary-print');printed=false;}};
 const print=()=>{if(!live())return;printed=true;doc.body.classList.add('trip-summary-print');doc.defaultView?.print();};
 const fields:{key:TripPlanFieldKey;label:string;type:TripFieldView['type'];group:TripFieldView['group'];options?:readonly(readonly[string,string])[]}[]=[];
 const field=(key:TripPlanFieldKey,label:string,type:TripFieldView['type'],group:TripFieldView['group']='main',options?:readonly(readonly[string,string])[])=>fields.push({key,label,type,group,...options?{options}:{}});
 const options=(value:Readonly<Record<string,string>>)=>Object.entries(value);
 field('city',c.city,'select','main',[['',c.select],...model.cities.map(value=>[value,models.JSGGuideCatalog.cityLabel(value,language)||value] as const)]);
 field('routeId',c.route,'select');field('start',c.start,'date');field('end',c.end,'date');field('days',c.days,'number');field('travelers',c.people,'number');
 field('country',c.country,'select','main',[['',c.select],...Object.entries(models.JSGTripRates.origins).map(([value,v])=>[value,v.label[language]] as const)]);
 field('origin',c.origin,'select');field('arrival',c.arrival,'select','main',[['',c.select],...Object.entries(models.JSGTripRates.arrivals).map(([value,v])=>[value,v.label[language]] as const)]);
 field('housing',c.housing,'select','main',options(c.housingOptions));field('style',c.style,'select','advanced',options(c.styleOptions));field('transport',c.transport,'select','advanced',options(c.transportOptions));
 field('flightMode',c.flightMode,'select','advanced',options(c.flightOptions));field('flight',c.flight,'number','advanced');field('reserve',c.reserve,'number','advanced');field('funds',c.funds,'number','advanced');field('extra',c.other,'number','advanced');
 const refresh=()=>{if(retired)return;estimateInvalid=false;revision++;ports.paint();};
 function go(value:number,validate=true){if(!live()||value===1&&validate&&!valid())return;step=value;titleFocusable||=validate;refresh();if(validate){elements.title?.focus({preventScroll:true});elements.section?.scrollIntoView({block:'start',behavior:'auto'});}}
 function valid(){
  if(!live()||!elements.form)return false;
  const bad=[...elements.form.elements].find((input):input is HTMLInputElement=>input instanceof doc.defaultView!.HTMLInputElement&&!input.disabled&&input.value!==''&&!input.validity.valid);
  if(bad){go(0,false);if(elements.advanced?.contains(bad))elements.advanced.open=true;bad.focus();bad.reportValidity();ports.notice(c.invalidField);return false;}
  if(model.calculate(state).invalid.length){go(0,false);controls.get('start')?.focus();ports.notice(c.invalid);return false;}return true;
 }
 const refine=(key:TripPlanFieldKey)=>{if(!live())return;const control=controls.get(key);if(!control||control.disabled)return;go(0,false);if(elements.advanced?.contains(control))elements.advanced.open=true;control.focus();control.scrollIntoView({block:'center',behavior:'auto'});};
 const changed=(event:Event)=>{
  if(!live()||!elements.form)return;const spec=fields.find(f=>controls.get(f.key)===event.target);if(!spec)return;const control=controls.get(spec.key)!;
  // The original route integration can commit conditional country/day fields
  // programmatically even when their manual editor is disabled. Preserve that
  // narrow policy proxy, not a manually disabled control or a real fieldset lock.
  if(control.disabled&&!policyDisabled(spec.key)||control.closest('[inert],fieldset[disabled]'))return;
  // Retained route proxies may commit a folded settings form. A separately
  // hidden field remains inactive; the two-screen form itself is the exception.
  for(let node:HTMLElement|null=control;node&&node!==elements.section;node=node.parentElement)if(node.hidden&&node!==elements.form&&!(spec.key==='flight'&&state.flightMode!=='manual'&&node===control.parentElement))return;
  if(control.value!==''&&!control.validity.valid){invalid.add(spec.key);estimateInvalid=true;ports.notice(c.invalidField);ports.paint();return;}
  invalid.delete(spec.key);let next:Record<string,unknown>={...state,[spec.key]:control.value};
  if(spec.key==='country')next.origin='';if(spec.key==='routeId')next.transport=model.suggestedTransport(next.routeId);
  if(spec.key==='city'){next.routeId='custom';delete next.arrival;}
  const start=model.day(next.start);
  if(spec.key==='start'&&state.days&&start!==null&&(!state.end||model.dateRange(state.start,state.end)===state.days))next.end=new Date(start+(state.days-1)*86400000).toISOString().slice(0,10);
  const days=model.dateRange(next.start,next.end);if(days&&days<=60)next.days=days;
  state=model.normalize(next,answers);epoch++;estimateInvalid=false;config.onChange(state,c.saved,c.storage);refresh();
 };
 const title=()=>`${models.JSGGuideCatalog.cityLabel(state.city,language)||c.title} · ${model.calculate(state).days??'—'} ${c.duration}`;
 return{
  active,binding:{state:()=>({...state}),update:refresh,go,valid,title,tasks:config.tasks},
  prepare(){if(prepared||!active()||!elements.form)return;prepared=true;place();layout();for(const node of [...parent.children])if(node!==elements.section)(node as HTMLElement).hidden=true;elements.form.addEventListener('change',changed);doc.defaultView?.addEventListener('afterprint',afterPrint);},
  snapshot():TripPlanFrame{
   const data=model.calculate(state),compact=resultCopy[language],city=models.JSGGuideCatalog.cityLabel(state.city,language)||c.select;
   const locale={ru:'ru-RU',en:'en-US',jp:'ja-JP'}[language],dateText=(value:string)=>model.day(value)!==null?new Intl.DateTimeFormat(locale).format(new Date(`${value}T12:00:00`)):state.month?new Intl.DateTimeFormat(locale,{year:'numeric',month:'long'}).format(new Date(`${state.month}-01T12:00:00`)):c.select;
   const timing=`${dateText(state.start)}${state.end?` → ${dateText(state.end)}`:''} · ${data.days??'—'} ${c.duration}`,image=models.JSGRouteOverview?.cityImage(state.city);if(image)lastImage=image;
   const unchosen={ru:'Идея маршрута пока не выбрана. Можно посмотреть варианты и уточнить длительность позже; выбор идеи сам по себе не задаёт твои даты и расходы.',en:'No route idea is selected. Explore options and decide on the duration later; choosing an idea does not set your dates or costs.',jp:'ルート案は未選択です。案を見て日数は後で決められます。案を選んでも日付や費用は自動確定しません。'};
   const targets=!data.days?['days']:!state.travelers?['travelers']:[...(!state.city?['city']:[]),...(!state.start||!state.end||data.invalid.length?['start']:[]),...data.missing.map(key=>key==='flight'?state.flightMode==='manual'?'flight':!state.country?'country':!state.origin?'origin':'arrival':key==='other'?'extra':key==='stay'||key==='food'?'city':key)];
   const refinements=!estimateInvalid&&(data.missing.length||data.warnings.includes('datesPending')||data.invalid.length)?[...new Set(targets)].flatMap(key=>fields.filter(f=>f.key===key).map(f=>({key:f.key,label:f.key==='extra'?c.other:c[f.key as keyof PlanCopy] as string||c.select}))):[];
   const savedLink=ports.saved()?actions?.querySelector<HTMLAnchorElement>('.route-login-link'):null;
   const next=refinements[0],run=()=>{if(!live())return;if(next){refine(next.key);return;}(savedLink||actions?.querySelector<HTMLButtonElement>('[data-save-route]'))?.click();};
   return{parent,config,elements,attach,step,epoch,revision,busy:busy(),titleFocusable,title:city,timing,image:{src:lastImage,hidden:!image},routeNote:`${state.routeId==='custom'?unchosen[language]:c.recommended} ${c.transport}: ${c.transportOptions[state.transport as keyof typeof c.transportOptions]}.`,arrivalNoteHidden:!['kyoto','nara'].includes(state.city),budget:data,estimateInvalid,refinements,
    fields:fields.map(f=>{const opts=f.key==='origin'?[['',c.select],...Object.entries(models.JSGTripRates.origins[state.country]?.cities??{}).map(([key,value])=>[key,value.label[language]])]:f.key==='routeId'?[['custom',c.custom],...models.JSGGuideCatalog.routes.filter(route=>!state.city||route.cityIds.includes(state.city)||route.id===state.routeId).map(route=>[route.id,route.title[language]])]:f.options??[];
     return{...f,options:opts as readonly(readonly[string,string])[],value:String(state[f.key]??''),disabled:policyDisabled(f.key),invalid:invalid.has(f.key),hidden:f.key==='flight'&&state.flightMode!=='manual',min:f.type==='number'?f.key==='days'||f.key==='travelers'?'1':'0':undefined,max:f.type==='number'?f.key==='days'?'60':f.key==='travelers'?'8':'50000000':undefined,attach:(node:Control|null)=>{if(node)controls.set(f.key,node);else controls.delete(f.key);}};}),
    summary:{language,paths:[{title:data.route?.title[language]||c.custom,context:`${city} · ${timing}`}],costs:[{label:`${data.complete?c.total:c.partial} · ${data.travelers??'—'} ${c.group}`,value:tripPlanRange(data.totalLow,data.total,language,c.unknown)}],note:c.estimate,pending:[data.invalid.length?c.invalid:'',...data.warnings.map(key=>key==='daysPending'?compact.duration:c.warnings[key as keyof typeof c.warnings]),...data.missing.map(key=>c.missing[key as keyof typeof c.missing])].filter((value):value is string=>Boolean(value)),next:{label:next?.label||(savedLink?compact.openAccount:compact.save),description:data.complete?c.taskList[0]:compact.incomplete,run},busy:busy()},go,refine,print,place,layout,restore,visitor:()=>models.JSGVisitorTools};
  },
  retire(){if(retired)return;retired=true;elements.form?.removeEventListener('change',changed);doc.defaultView?.removeEventListener('afterprint',afterPrint);afterPrint();restore();},
 };
}
export type TripPlanOwner=ReturnType<typeof createTripPlanOwner>;
export type TripPlanBinding=TripPlanOwner['binding'];
