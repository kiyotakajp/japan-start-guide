import type {StudyFieldSchool} from './study-fields-data';
import type {RouteBudgetResult} from './route-budget-model';
import type {HousingDataApi,HousingReference,HousingCollection} from '../housing/model';

export interface AffordabilityState extends Record<string,unknown>{
 school:string;confirmed:boolean;city:string;months:number;start:string;housing:string;
 tuition:number|null;feeMode:string;feeVersion?:string;feeOption?:string;rent:number|null;
 living:number|null;flight:number|null;setup:number|null;funds:number|null;reserve:number;
 housingReference?:HousingReference|null;
 continuation?:{enabled?:boolean;transition?:number|null;[key:string]:unknown}|null;
 budgetOptions?:{extras?:number|null;[key:string]:unknown}|null;
}
export interface AffordabilityModels {
 JSGStudyPlan:{schools:(catalogue:unknown)=>StudyFieldSchool[];cities:(school:StudyFieldSchool)=>string[]};
 JSGGuideCatalog:unknown;
 JSGSchoolFees:{list:(name:string,city:string)=>{id:string}[];quote:(name:string,state:AffordabilityState)=>{status:string;total:number;version:string}};
 JSGRouteBudget:{calculate:(state:AffordabilityState,school:StudyFieldSchool,now:Date)=>RouteBudgetResult|null};
 JSGHousingData?:Pick<HousingDataApi,'get'|'reference'>;
}
export interface AffordabilityPair {low:number|null;high:number|null}
export type AffordabilityKind='same'|'city'|'later';
type HousingExample=HousingCollection['examples'][number];
type Statistic=NonNullable<HousingCollection['statistic']>;
export interface AffordabilitySource {url:string;checked?:unknown}
export interface AffordabilityCandidate {
 kind:AffordabilityKind;next:AffordabilityState;metric:'tuition'|'combined'|'rent'|'monthly';
 before:AffordabilityPair;after:AffordabilityPair;low:number;high:number;
 change:'school'|'city'|'housing'|'start';sources:AffordabilitySource[];
 reference?:boolean;statistic?:Statistic;housingExample?:HousingExample;
}
export interface AffordabilityResult {candidates:AffordabilityCandidate[];reasons:('empty'|'emptySame'|'emptyCity'|'emptyLater')[];ready:boolean}
export const cloneAffordabilityState=<T>(value:T):T=>JSON.parse(JSON.stringify(value)) as T;
export const affordabilityMoney=(value:unknown):value is number=>typeof value==='number'&&Number.isFinite(value)&&value>=0;

/** Exact counterfactual projection. It borrows fees, school IDs and housing
 * references; only the caller's explicit Apply may change the canonical plan. */
export function createAffordabilityModel(root:AffordabilityModels){
 const clone=cloneAffordabilityState,moneyValue=affordabilityMoney;
 function feeState(state:AffordabilityState,school:StudyFieldSchool,city:string){
  const options=root.JSGSchoolFees.list(school.name,city);
  const next:AffordabilityState={...clone(state),school:school.id,city,confirmed:true,tuition:null,feeMode:'official',feeVersion:''};
  next.feeOption=options.find(option=>root.JSGSchoolFees.quote(school.name,{...next,feeOption:option.id}).status==='available')?.id||options[0]?.id||'';
  const quote=root.JSGSchoolFees.quote(school.name,next);
  if(quote.status==='available'){next.tuition=quote.total;next.feeVersion=quote.version;}
  next.budgetOptions={...next.budgetOptions,extras:null};return next;
 }
 function model(state:AffordabilityState|null|undefined,now=new Date()):AffordabilityResult{
  const list=root.JSGStudyPlan.schools(root.JSGGuideCatalog),school=list.find(item=>item.id===state?.school&&root.JSGStudyPlan.cities(item).includes(state.city));
  const baseline=school&&state!.confirmed?root.JSGRouteBudget.calculate(state!,school,now):null;
  if(!baseline)return{candidates:[],reasons:['empty'],ready:false};
  const current=state!,candidates:AffordabilityCandidate[]=[],same:AffordabilityCandidate[]=[],elsewhere:AffordabilityCandidate[]=[];
  const fee=baseline.tuition,validFee=moneyValue(fee.low)&&moneyValue(fee.high);
  const candidate=(kind:AffordabilityKind,next:AffordabilityState,metric:AffordabilityCandidate['metric'],before:AffordabilityPair,after:AffordabilityPair,extra:Pick<AffordabilityCandidate,'change'|'sources'|'reference'|'statistic'|'housingExample'>):AffordabilityCandidate|null=>{
   const low=before.low!-after.high!,high=before.high!-after.low!;
   if(!moneyValue(low)||low<=0||!moneyValue(high))return null;
   return{kind,next,metric,before,after,low,high,...extra};
  };
  for(const item of list.filter(item=>item.type===school!.type))for(const city of root.JSGStudyPlan.cities(item)){
   if(item.id===school!.id&&city===current.city)continue;
   const next=feeState(current,item,city),quote=root.JSGRouteBudget.calculate(next,item,now)?.tuition;
   if(!validFee||!quote||!moneyValue(quote.low)||!moneyValue(quote.high))continue;
   const sources=quote.sources;
   if(city===current.city){
    next.housingReference=null;if(current.housing==='dorm')next.rent=null;
    const value=candidate('same',next,'tuition',fee,quote,{change:'school',sources,reference:quote.status!=='official'});if(value)same.push(value);
   }else{
    const statistic=root.JSGHousingData?.get(city).statistic;if(!statistic||!moneyValue(current.rent))continue;
    next.rent=statistic.amount;next.housing='other';next.housingReference=null;next.flight=null;next.setup=null;
    if(next.continuation?.enabled)next.continuation.transition=null;
    const before={low:fee.low!+current.rent*current.months,high:fee.high!+current.rent*current.months},after={low:quote.low+next.rent*current.months,high:quote.high+next.rent*current.months};
    const value=candidate('city',next,'combined',before,after,{change:'city',sources:[...sources,statistic],statistic,reference:quote.status!=='official'});if(value)elsewhere.push(value);
   }
  }
  if(moneyValue(current.rent))for(const item of root.JSGHousingData?.get(current.city,school!.name).examples||[]){
   if(!item.applicable||!moneyValue(item.high)||item.high>=current.rent)continue;
   const next=clone(current);next.rent=item.high;next.housing=item.type;next.setup=null;
   next.housingReference=root.JSGHousingData!.reference({id:item.id,rent:next.rent},next);
   const value=candidate('same',next,'rent',{low:current.rent*current.months,high:current.rent*current.months},{low:item.high*current.months,high:item.high*current.months},{change:'housing',sources:[item],housingExample:item});if(value)same.push(value);
  }
  const best=(values:AffordabilityCandidate[])=>values.sort((a,b)=>b.low-a.low||a.next.school.localeCompare(b.next.school))[0]!;
  if(same.length)candidates.push(best(same));if(elsewhere.length)candidates.push(best(elsewhere));
  const later=clone(current),year=Number(current.start.slice(0,4))+1;
  if(baseline.complete&&baseline.monthsLeft!>0&&baseline.gap!>0&&!current.continuation?.enabled&&year<=2099){
   later.start=`${year}${current.start.slice(4)}`;const next=feeState(later,school!,current.city),after=Math.ceil(baseline.gap!/(baseline.monthsLeft!+12));
   const value=candidate('later',next,'monthly',{low:baseline.monthlySavings,high:baseline.monthlySavings},{low:after,high:after},{change:'start',sources:[]});if(value)candidates.push(value);
  }
  return{candidates,ready:true,reasons:[...!same.length?['emptySame' as const]:[],...!elsewhere.length?['emptyCity' as const]:[],...!candidates.some(item=>item.kind==='later')?['emptyLater' as const]:[]]};
 }
 return{model};
}
export type AffordabilityModel=ReturnType<typeof createAffordabilityModel>;
