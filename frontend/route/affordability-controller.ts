import type {Language} from './languages';
import type {AffordabilityState,AffordabilityCandidate,AffordabilityKind,AffordabilityModel} from './affordability-model';
import type {copy} from './affordability-copy';
import type {RouteVisitorApi} from './RouteVisitorText';

export type AffordabilityCopy={readonly [Key in Exclude<keyof typeof copy.en,'types'>]:string}&{readonly types:Readonly<Record<string,string>>};
export interface AffordabilityConfig {
 language:Language;copy:AffordabilityCopy;model:AffordabilityModel;getState:()=>AffordabilityState|null|undefined;
 clone:(value:AffordabilityState)=>AffordabilityState;moneyValue:(value:unknown)=>value is number;
 apply:(value:AffordabilityState,message:string)=>void;busy:()=>boolean;
 schoolName:(state:AffordabilityState)=>string;city:(city:string)=>string;firstYear:(item:AffordabilityCandidate)=>boolean;
 visitor?:()=>RouteVisitorApi|undefined;
}
export interface AffordabilityCard {item:AffordabilityCandidate;name:string|undefined;place:string;before:string;after:string;saving:string;note:string;firstYear:boolean;statistic:string|null;area:string|undefined}
export interface AffordabilityReview {item:AffordabilityCandidate;changes:{label:string;value:string}[];resets:string[];note:string}
export interface AffordabilityFrame {
 parent:HTMLElement;config:AffordabilityConfig;view:{hidden:boolean;panelHidden:boolean;busy:boolean;revision:number;cards:AffordabilityCard[];reasons:string[];review:AffordabilityReview|null;notice:string|null};
 elements:{section:HTMLElement|null;review:HTMLElement|null;buttons:Map<string,HTMLButtonElement>};
 attach:{section:(node:HTMLElement|null)=>void;review:(node:HTMLElement|null)=>void;button:(key:string,node:HTMLButtonElement|null)=>void};
 actions:{toggle:()=>void;inspect:(kind:AffordabilityKind)=>void;confirm:()=>void;cancel:()=>void};
}
/** Transient inspection state only. Apply rechecks the canonical state and
 * rebuilds the candidate before forwarding one explicit change. */
export function createAffordability(parent:HTMLElement,config:AffordabilityConfig,ports:{active:()=>boolean;paint:()=>void}){
 const c=config.copy;let retired=false,signature='',current:AffordabilityState|null=null;
 const view:AffordabilityFrame['view']={hidden:false,panelHidden:true,busy:false,revision:0,cards:[],reasons:[],review:null,notice:null},elements:AffordabilityFrame['elements']={section:null,review:null,buttons:new Map()};
 const money=(value:unknown)=>config.moneyValue(value)?new Intl.NumberFormat(config.language==='jp'?'ja-JP':config.language==='en'?'en-US':'ru-RU',{style:'currency',currency:'JPY',maximumFractionDigits:0}).format(value):c.unknown;
 const range=(pair:{low:number|null;high:number|null})=>pair.low===pair.high?money(pair.high):`${money(pair.low)} – ${money(pair.high)}`;
 const month=(value:string)=>/^20\d{2}-(0[1-9]|1[0-2])$/.test(value)?new Intl.DateTimeFormat(config.language==='jp'?'ja-JP':config.language==='en'?'en-US':'ru-RU',{year:'numeric',month:'long'}).format(new Date(`${value}-01T12:00:00`)):c.unknown;
 const note=(item:AffordabilityCandidate)=>item.kind==='later'?c.laterNote:item.kind==='city'?c.cityNote:item.change==='housing'?c.housingNote:c.feeNote;
 const active=()=>!retired&&ports.active(),live=(button?:HTMLButtonElement)=>active()&&!!elements.section?.isConnected&&!elements.section.closest('[hidden],[inert],fieldset[disabled]')&&!config.busy()&&(!button||button.isConnected&&elements.section.contains(button)&&!button.disabled&&!button.closest('[hidden],[inert],fieldset[disabled]'));
 function refresh(){
  current=config.getState()??null;const result=config.model.model(current);signature=JSON.stringify(current);view.review=null;view.notice=null;view.revision++;
  view.cards=result.candidates.map(item=>({item,name:item.kind==='later'?month(item.next.start):item.change==='housing'?c.types[item.next.housing]:config.schoolName(item.next),place:`${config.city(item.next.city)} · ${item.next.months} ${c.period}`,before:range(item.before),after:range(item.after),saving:`${item.kind==='later'?c.lower:c.difference}: ${range(item)}`,note:note(item),firstYear:item.metric!=='rent'&&item.kind!=='later'&&config.firstYear(item),statistic:item.statistic?c.statistic.replace('{area}',config.language==='jp'?item.statistic.ja:item.statistic.area).replace('{year}',String(item.statistic.year)):null,area:item.housingExample?.area[config.language==='jp'?2:config.language==='en'?1:0]}));
  view.reasons=result.reasons.filter(key=>key!=='empty').map(key=>c[key]);
 }
 const actions:AffordabilityFrame['actions']={
  toggle(){if(!live(elements.buttons.get('toggle')))return;view.panelHidden=!view.panelHidden;if(!view.panelHidden)refresh();ports.paint();},
  inspect(kind){
   const button=elements.buttons.get(kind);if(view.panelHidden||!button||!live(button))return;
   if(signature!==JSON.stringify(config.getState())){refresh();ports.paint();return;}
   const item=view.cards.find(card=>card.item.kind===kind)?.item;if(!item||!current)return;
   const fields:[string,(state:AffordabilityState)=>string|undefined][]=[['school',config.schoolName],['location',state=>config.city(state.city)],['housing',state=>c.types[state.housing]],['start',state=>month(state.start)],['rentMonth',state=>money(state.rent)]];
   const changes=fields.flatMap(([key,format])=>{const from=format(current!),to=format(item.next);return from===to?[]:[{label:c[key as keyof Omit<AffordabilityCopy,'types'>],value:`${from} → ${to}`}];});
   const resets=(['flight','setup'] as const).filter(key=>item.next[key]===null&&current![key]!==null).map(key=>c[key]);
   if(item.next.rent===null&&current.rent!==null)resets.push(c.rentMonth);
   if(item.next.budgetOptions?.extras===null&&current.budgetOptions?.extras!=null)resets.push(c.extras);
   if(item.next.continuation?.enabled&&item.next.continuation.transition===null&&current.continuation?.transition!=null)resets.push(c.transition);
   view.review={item,changes,resets,note:note(item)};ports.paint();
  },
  confirm(){
   const review=view.review;if(!review||!live(elements.buttons.get('confirm')))return;
   if(signature!==JSON.stringify(config.getState())){refresh();view.notice=c.changed;ports.paint();return;}
   const fresh=config.model.model(config.getState()).candidates.find(value=>value.kind===review.item.kind&&JSON.stringify(value.next)===JSON.stringify(review.item.next));
   if(!fresh){refresh();ports.paint();return;}config.apply(config.clone(fresh.next),c.applied);
  },
  cancel(){if(!view.review||!live(elements.buttons.get('cancel')))return;const button=elements.buttons.get(view.review.item.kind);view.review=null;ports.paint();button?.focus();},
 };
 const frame:AffordabilityFrame={parent,config,view,elements,attach:{section:node=>{elements.section=node;},review:node=>{elements.review=node;},button:(key,node)=>{if(node)elements.buttons.set(key,node);else elements.buttons.delete(key);}},actions};
 return{snapshot:()=>frame,active,update(){if(!active())return false;view.hidden=!config.getState()?.confirmed;if(!view.panelHidden&&signature!==JSON.stringify(config.getState()))refresh();view.busy=config.busy();ports.paint();return true;},retire(){retired=true;current=null;signature='';}};
}
export type AffordabilityController=ReturnType<typeof createAffordability>;
