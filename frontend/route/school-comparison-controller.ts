import {copy} from './school-comparison-copy';
import type {Language} from './languages';
import type {StudyFieldSchool} from './study-fields-data';
import type {StudyBudgetResult} from './study-budget-model';
import type {ComparisonCard,ComparisonExpense,SchoolComparisonActions} from './school-comparison';
import type {SchoolComparisonBinding} from './school-comparison-panel';

export interface ComparisonState extends Record<string,unknown> {city:string;start:string;months:number|null}
export type ComparisonAmounts=Record<ComparisonExpense,unknown>;
export interface ComparisonModels {
 JSGStudyPlan:{schools:(catalogue:unknown)=>StudyFieldSchool[];calculate:(state:Record<string,unknown>)=>StudyBudgetResult|null};
 JSGGuideCatalog:{schoolCities:(school:StudyFieldSchool)=>string[];campusName:(school:StudyFieldSchool,city:string)=>string;campusUrl:(school:StudyFieldSchool,city:string)=>string};
 JSGSchoolFees:{list:(name:string,city:string)=>ComparisonCard['options'];quote:(name:string,state:ComparisonState)=>ComparisonCard['quote']};
 JSGSchoolProfiles?:{options:(name:string,city:string)=>ComparisonCard['options'];quote:(name:string,state:ComparisonState)=>ComparisonCard['quote'];get:(name:string,city:string)=>Partial<Record<'summary'|'fees'|'requirements'|'deadline'|'housing',{text:Record<Language,string>;source?:string;checked?:string}>>|undefined};
 JSGTuitionEstimate?:{comparisonData:(school:StudyFieldSchool,city:string,months:number|null,language:Language)=>ComparisonCard['receipt']};
 JSGRouteLanguages:{createSchoolComparisonHost:(result:HTMLElement)=>HTMLElement;mountSchoolComparison:(host:HTMLElement,actions:SchoolComparisonActions)=>Pick<SchoolComparisonBinding,'active'|'update'>;resultCatalogueFor:(host:HTMLElement|null)=>{comparison:(data:{selected:string[];available:string[];label:string},toggle:(id:string,checked:boolean)=>void)=>void}|null};
 JSGRouteFlow?:{go:(index:number)=>void};
}
const expenseKeys=['rent','living','flight','setup','reserve'] as const;
export const comparisonNumeric=(value:unknown)=>['number','string'].includes(typeof value)&&String(value).trim()!==''&&Number.isSafeInteger(Number(value))&&Number(value)>=0&&Number(value)<=100000000?Number(value):null;

/** The shared, temporary comparison session. The canonical study state is read
 * afresh, never normalized, cached or saved by this controller. */
export function createSchoolComparisonController(root:ComparisonModels){
 let overrides:Partial<ComparisonAmounts>={},previousExpenses:Partial<ComparisonAmounts>={},city:string|null=null,selected:string[]=[],expanded=false;
 const programmes=new Map<string,string>();
 function expenses(state:ComparisonState):ComparisonAmounts{
  const defaults={rent:state.city==='Tokyo'?57000:41000,living:64000,flight:100000,setup:150000,reserve:15};
  return Object.fromEntries(expenseKeys.map(key=>[key,Object.hasOwn(overrides,key)?overrides[key]:state[key]===null||state[key]===undefined?defaults[key]:state[key]])) as ComparisonAmounts;
 }
 function estimate(state:ComparisonState,amounts:ComparisonAmounts,quote:{status:string;total?:unknown}){
  const missing:(ComparisonExpense|'tuition')[]=expenseKeys.filter(key=>comparisonNumeric(amounts[key])===null||key==='reserve'&&Number(amounts[key])>100);
  if(!['available','reference'].includes(quote.status)||comparisonNumeric(quote.total)===null)missing.unshift('tuition');
  if(missing.length)return{missing,budget:null};
  return{missing,budget:root.JSGStudyPlan.calculate({...state,...amounts,tuition:quote.total,funds:0})};
 }
 function mount(result:HTMLElement,getState:()=>ComparisonState,choose:(id:string,programme:string,amounts:ComparisonAmounts)=>void,language:Language,busy:()=>boolean=()=>false,schoolType:string|null=null){
  const c=copy[language]||copy.ru,catalog=root.JSGGuideCatalog,schools=root.JSGStudyPlan.schools(catalog).filter(school=>!schoolType||school.type===schoolType);
  const host=root.JSGRouteLanguages.createSchoolComparisonHost(result);let status='';
  const available=()=>schools.filter(school=>catalog.schoolCities(school).includes(getState().city));
  function model(school:StudyFieldSchool){
   const state=getState(),amounts=expenses(state),options=[...root.JSGSchoolFees.list(school.name,state.city),...root.JSGSchoolProfiles?.options(school.name,state.city)||[]];
   const optionId=options.some(option=>option.id===programmes.get(school.id))?programmes.get(school.id)!:'',option=options.find(item=>item.id===optionId);
   const quote=option?.reference?root.JSGSchoolProfiles!.quote(school.name,{...state,feeOption:optionId}):root.JSGSchoolFees.quote(school.name,{...state,feeOption:optionId});
   return{state,amounts,options,optionId,option,quote,calculation:estimate(state,amounts,quote)};
  }
  function toggle(id:string,checked:boolean){
   if(!panel.active()||!available().some(school=>school.id===id))return;
   if(checked&&!selected.includes(id)){if(selected.length>=3){status=c.limit;update();return;}selected.push(id);}else if(!checked)selected=selected.filter(key=>key!==id);
   status='';update();
  }
  const panel=root.JSGRouteLanguages.mountSchoolComparison(host,{
   toggle,busy,expand(){expanded=!expanded;update();},expense(key,value){overrides[key]=value;update();},programme(id,value){programmes.set(id,value);update();},
   terms(){root.JSGRouteFlow?.go(1);const field=result.querySelector<HTMLElement>('#study-months');field?.scrollIntoView({block:'center',behavior:'auto'});field?.focus();},
   choose(id){const school=available().find(item=>item.id===id);if(busy()||!school||!selected.includes(id))return;const current=model(school);
    if(current.options.length&&!current.optionId||current.calculation.missing.some(key=>key!=='tuition')){update();return;}
    choose(id,current.option?.reference?'':current.optionId,{...current.amounts});status=current.option?.reference?c.referenceSave:c.saved;update();
   },
  });
  function projectCard(school:StudyFieldSchool){
   const{state,options,optionId,quote,calculation}=model(school),profile=root.JSGSchoolProfiles?.get(school.name,state.city),priced=['available','reference'].includes(quote.status);
   return{id:school.id,name:catalog.campusName(school,state.city),summary:profile?.summary?profile.summary.text[language]||profile.summary.text.ru:null,programme:optionId,options,quote,calculation,website:catalog.campusUrl(school,state.city),receipt:!priced&&root.JSGTuitionEstimate?root.JSGTuitionEstimate.comparisonData(school,state.city,state.months,language):null,
    facts:(['summary','fees','requirements','deadline','housing'] as const).map(key=>{const entry=profile?.[key];return{key,text:entry?entry.text[language]||entry.text.ru:c.unknown,source:entry?.source||null,checked:entry?.checked||null};})};
  }
  function update(){
   if(!panel.active())return;const state=getState();
   if(city!==state.city){if(city!==null&&selected.length)status=c.reset;city=state.city;selected=[];programmes.clear();expanded=false;overrides={};previousExpenses={};}
   for(const key of expenseKeys){if(Object.hasOwn(previousExpenses,key)&&previousExpenses[key]!==state[key])delete overrides[key];previousExpenses[key]=state[key];}
   const local=available(),amounts=expenses(state);selected=selected.filter(id=>local.some(school=>school.id===id)).slice(0,3);
   root.JSGRouteLanguages.resultCatalogueFor(result.querySelector('.route-catalog'))?.comparison({selected:[...selected],available:local.map(school=>school.id),label:c.mark},toggle);
   panel.update({language,copy:c,city:state.city,start:state.start,months:state.months,status,expanded,busy:busy(),available:local.map(school=>({id:school.id,name:catalog.campusName(school,state.city)})),selected:[...selected],expenses:expenseKeys.map(key=>({key,value:amounts[key],origin:Object.hasOwn(overrides,key)?'ownValue':state[key]===null||state[key]===undefined?'sample':'routeValue',invalid:comparisonNumeric(amounts[key])===null||key==='reserve'&&Number(amounts[key])>100})),cards:city&&expanded&&selected.length>=2?selected.map(id=>projectCard(local.find(school=>school.id===id)!)):[]});
  }
  update();return{update};
 }
 return{mount,estimate,reset(){city=null;selected=[];programmes.clear();expanded=false;overrides={};previousExpenses={};}};
}
