import {checked,statisticsUrl,regions,cityRegions,cities,examples,platforms,planningSources} from './catalogue';
import type {HousingBasis,HousingCalculation,HousingCollection,HousingCost,HousingPlan,HousingPlanningInput,HousingPlanningTotal,HousingReference,HousingType,HousingValues} from './data-contract';
export type * from './data-contract';
export const cityKey=(value:unknown)=>cities.find(city=>city.toLowerCase()===String(value||'').trim().toLowerCase())||'';
export function get(city:unknown,school:unknown=''):HousingCollection{
 const key=cityKey(city),region=regions[cityRegions[key]??''];
 return {city:key,statistic:region?{amount:region[0],area:region[1],ja:region[2],year:2023,checked,url:statisticsUrl}:null,
  examples:examples.filter(item=>item.city===key).map(item=>({...item,applicable:!item.school||item.school===school})),platforms:platforms.filter(item=>item.cities.includes(key))};
}
/** Retain the existing coercion/whole-yen limits for every classic consumer. */
export const money=(value:unknown):number|null=>['number','string'].includes(typeof value)&&String(value).trim()!==''&&Number.isSafeInteger(Number(value))&&Number(value)>=0&&Number(value)<=100000000?Number(value):null;
export function planning(input:HousingPlanningInput & {type:HousingType}):HousingPlan;
export function planning(input?:HousingPlanningInput):HousingPlan|null;
export function planning({type,rent,city,school}:HousingPlanningInput={}):HousingPlan|null{
 if(type!=='apartment'&&type!=='share'&&type!=='dorm')return null;
 const r=money(rent),band=(low:number,high:number,basis:HousingBasis):HousingCost=>({low,high,value:Math.ceil((low+high)/2),basis});
 const item=get(city,school).examples.find(value=>value.type===type&&value.applicable);
 let costs:HousingPlan['costs'],sources:(keyof typeof planningSources)[];
 if(type==='apartment'){
  costs={utilities:band(12000,18000,'utilitiesPlan'),management:r===null?null:band(Math.ceil(r*.05),Math.ceil(r*.10),'managementPlan'),fees:r===null?null:band(Math.ceil(r*2.6)+75000,Math.ceil(r*3.1)+140000,'feesPlan'),deposit:r===null?null:band(r,r*2,'depositPlan')};
  sources=['utilities','internet','management','fees'];
 }else if(type==='share'){
  costs={utilities:band(item?.utilities??13000,item?.utilities??13000,item?'roomUtilities':'shareUtilities'),management:band(0,0,'shareIncluded'),fees:band(45000,57000,'shareFees'),deposit:band(0,0,'shareDeposit')};sources=['share'];
 }else{
  costs={utilities:band(0,18000,'dormUtilities'),management:band(0,0,'dormManagement'),fees:band(80000,90000,'dormFees'),deposit:r===null?null:band(0,r,'dormDeposit')};sources=['utilities','internet','dorm'];
 }
 return {type,rent:r,costs,sources:sources.map(key=>planningSources[key]),checked};
}
export function planningTotal(plan:HousingPlan|null|undefined,months:unknown):HousingPlanningTotal|null{
 if(!plan||plan.rent===null||Object.values(plan.costs).some(cost=>!cost))return null;
 const results=(['low','high'] as const).map(edge=>calculate({months,rent:plan.rent,...Object.fromEntries(Object.entries(plan.costs).map(([key,value])=>[key,value![edge]]))}));
 if(results.some(result=>!result?.complete))return null;
 return Object.fromEntries((['monthly','upfront','total'] as const).map(key=>[key,{low:results[0]![key]!,high:results[1]![key]!}])) as HousingPlanningTotal;
}
export function calculate(values:HousingValues):HousingCalculation|null{
 const months=Number(values.months);if(!Number.isInteger(months)||months<1||months>72)return null;
 const rent=money(values.rent),utilities=money(values.utilities),management=money(values.management),fees=money(values.fees),deposit=money(values.deposit);
 const missing=Object.entries({rent,utilities,management,fees,deposit}).filter(([,value])=>value===null).map(([key])=>key) as HousingCalculation['missing'];
 const monthly=rent===null||utilities===null||management===null?null:rent+utilities+management;
 const subtotal=((rent??0)+(utilities??0)+(management??0))*months+(fees??0)+(deposit??0);
 return {months,missing,monthly,subtotal,complete:!missing.length,total:missing.length?null:subtotal,upfront:missing.length?null:monthly!+fees!+deposit!};
}
export function reference(value:unknown,state:{city?:unknown;housing?:unknown;rent?:unknown}):HousingReference|null{
 const raw=value as {id?:unknown;rent?:unknown}|null|undefined;
 const item=examples.find(item=>item.id===raw?.id&&item.city===cityKey(state.city)&&item.type===state.housing);
 if(!item||money(state.rent)===null||money(raw?.rent)!==money(state.rent))return null;
 return {id:item.id,rent:money(state.rent),checked:item.checked};
}
export const housingData=Object.freeze({get,cities,cityKey,calculate,reference,money,planning,planningTotal,checked,statisticsUrl});
export type HousingDataApi=typeof housingData;
