import{readFileSync}from'node:fs';
import{runInNewContext}from'node:vm';
import type{ReactNode}from'react';
import{calculateTripBudget,normalizeTripBudget}from'../../frontend/route/trip-budget-model';
import type{TripRates,TripRoute}from'../../frontend/route/trip-budget-model';
import{budgetText,currencyPresentation}from'../../frontend/travel/budget-currency';
import type{BudgetCurrencyState}from'../../frontend/travel/BudgetCurrency';
import type{CalculatorSummaryState,YenRange}from'../../frontend/travel/calculator';
import{calculatorCopyKeys}from'../../frontend/travel/calculator-copy';
import type{LandingState}from'../../frontend/travel/landing-binding';
import{landingDictionaryKeys}from'../../frontend/travel/landing-copy';
import type{TripAccountState}from'../../frontend/travel/trip-account-binding';
import{legacyMessages}from'../../frontend/preferences/legacy-copy';
import type{Language}from'../../frontend/lib/i18n';
const scope:Record<string,unknown>={};scope.window=scope;
for(const file of ['assets/js/trip-rates.js','assets/js/guide-catalog.js'])runInNewContext(readFileSync(file,'utf8'),scope,{timeout:1000});
const rates=scope.JSGTripRates as TripRates,catalog=scope.JSGGuideCatalog as{routes:TripRoute[]};
export const models={calculate:(input:unknown)=>calculateTripBudget(input,{},rates,{JSGGuideCatalog:catalog}),normalize:(input:unknown)=>normalizeTripBudget(input,{},rates,{JSGGuideCatalog:catalog})};
const trip=()=>models.calculate({days:10,travelers:3,routeId:'golden-10',country:'korea',origin:'busan',arrival:'tokyo',city:'tokyo',housing:'business',style:'standard',transport:'regional',reserve:30000,extra:0});
export const languages=['ru','en','jp']as const;
export const currencyVariants=['rate','stale','loading','offline','manual','invalid','yen','disabled']as const;
export function currencyState(language:Language,variant:typeof currencyVariants[number]='rate'):BudgetCurrencyState{
  const calculation=trip(),currency=variant==='yen'?'JPY':'USD',manual=variant==='manual'?'0.015':variant==='invalid'?'-1':'';
  const view=currencyPresentation({language,currency,manual,badInput:false,state:{loading:variant==='loading',failed:variant==='offline',stale:variant==='stale',rates:['offline','loading'].includes(variant)?{}:{USD:{rate:.006,date:'2026-11-04'}}},
    amounts:{tripTotalRange:[calculation.totalLow,calculation.total]},start:'2028-04-01',end:'2028-04-10',draftStatus:'restored'});
  return{language,view,defaults:{currency,disabled:variant==='disabled'}};
}
export const summaryVariants=['range','single','invalid','partial']as const;
export function summaryState(language:Language,variant:typeof summaryVariants[number]='range'):CalculatorSummaryState{
  const calculation=trip(),range=(key:string):YenRange=>{const line=calculation.lines.find(line=>line.key===key)!;return[line.low!,variant==='single'?line.low!:line.high!];};
  const ranges={tripTotalRange:[calculation.totalLow!,calculation.total!]as YenRange,tripFlightRange:range('flight'),tripStayRange:range('stay'),tripFoodRange:range('food'),tripTransportRange:range('transport'),tripActivitiesRange:range('activities'),tripExtrasRange:range('extras'),tripReserveRange:range('reserve')};
  if(variant==='single')ranges.tripTotalRange=[calculation.total!,calculation.total!];
  if(variant==='invalid')for(const key of Object.keys(ranges)as(keyof typeof ranges)[])ranges[key]=null;
  if(variant==='partial')ranges.tripStayRange=null;
  return{view:{language,copy:Object.fromEntries(calculatorCopyKeys.map(key=>[key,legacyMessages[language][key]]))as CalculatorSummaryState['view']['copy'],countries:[],arrivals:[],routes:[]},
    status:variant==='invalid'?budgetText('invalidRate',language):'',error:variant==='invalid',ranges,
    perPerson:variant==='invalid'?null:[Math.round(calculation.totalLow!/3),Math.round(calculation.total!/3)],perDay:variant==='invalid'?null:[Math.round(calculation.totalLow!/30),Math.round(calculation.total!/30)],
    routeText:legacyMessages[language].tripRouteCustom,tips:variant!=='invalid'};
}
export const landingVariants=['initial','build','routes','flags']as const;
export function landingState(language:Language,variant:typeof landingVariants[number]='initial'):LandingState{
  return{language,dictionary:Object.fromEntries(landingDictionaryKeys.map(key=>[key,legacyMessages[language][key]]))as LandingState['dictionary'],
    mode:variant==='build'||variant==='routes'?variant:'',posterFallback:variant==='flags',modeFlags:{build:{disabled:variant==='flags',hidden:false,inert:variant==='flags'},routes:{disabled:false,hidden:variant==='flags',inert:false}},
    posterRef(){},posterCheck(){},modeRef(){},chooseMode(){},activate(){}};
}
export const accountVariants=['initial','busy','retry','login','saved','review','replace']as const;
export function accountState(language:Language,variant:typeof accountVariants[number]='initial'):TripAccountState{
  const review=['review','replace'].includes(variant)?{trip:trip(),previous:variant==='replace'?{id:'old-trip',title:'Old <img src=x onerror=alert(1)>',metadata:{answers:{tripPlan:{days:7,travelers:1,funds:123000}}}}:null,resolve(){}}:null;
  return{language,busy:variant==='busy',retry:variant==='retry',message:variant==='saved'?'done':'',disabled:variant==='busy'||variant==='saved',link:variant==='login'?'login':variant==='saved'?'account':'',models,review,
    save(){},confirm(){},cancel(){},dialogRef(){},cancelRef(){},saveRef(){}};
}
/** Normalize only serialization artifacts: attribute order, selected attributes,
 * comments and adjacent text boundaries. Native values/selection, all markup,
 * labels/flags/URLs/namespaces and the complete visible text are retained. */
export function semantic(node:Node):unknown{
  if(node.nodeType===3)return node.textContent;
  const element=node as Element,control=element as HTMLInputElement|HTMLOptionElement,children:unknown[]=[];
  for(const child of node.childNodes){if(child.nodeType===8)continue;const value=semantic(child);if(typeof value==='string'&&typeof children.at(-1)==='string')children[children.length-1]=String(children.at(-1))+value;else children.push(value);}
  return{tag:element.localName,namespace:element.namespaceURI,attributes:Array.from(element.attributes).filter(item=>item.name!=='selected').map(item=>[item.name,item.value]).sort((a,b)=>a[0]!.localeCompare(b[0]!)),
    value:'value'in element?control.value:null,selected:element.localName==='option'?(control as HTMLOptionElement).selected:null,children};
}
export type Content=Record<string,ReactNode>;
