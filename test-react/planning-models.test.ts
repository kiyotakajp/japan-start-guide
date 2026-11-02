import test from 'node:test';
import assert from 'node:assert/strict';
import { createContext, runInContext, runInNewContext } from 'node:vm';
import { readStudyFixtureFile as readFile } from '../test/helpers/study-budget-source.js';
import { eligibleStudyContinuation, suggestedContinuationStart, normalizeStudyContinuation, calculateStudyContinuation } from '../frontend/route/continuation-model';
import type { ContinuationFirst, ContinuationInput, ContinuationModels, ContinuationRules } from '../frontend/route/continuation-model';
import { normalizeWorkBudget, calculateWorkBudget } from '../frontend/route/work-budget-model';
import type { WorkBudgetModels } from '../frontend/route/work-budget-model';
import { normalizeTripBudget, calculateTripBudget, tripDay, tripDateRange, tripSeason, suggestedTripTransport } from '../frontend/route/trip-budget-model';
import type { TripBudgetModels, TripRates } from '../frontend/route/trip-budget-model';
const read=(file:string)=>readFile(new URL('../'+file,import.meta.url),'utf8');
const context=createContext({});runInContext('globalThis.window=globalThis',context);
for(const name of ['guide-catalog','institution-data','college-data','school-fees','school-profiles','tuition-estimate','study-plan','route-budget','study-continuation','housing-data','route-matcher','trip-rates','trip-budget','work-budget'])runInContext(await read(`assets/js/${name}.js`),context);
const models=context as unknown as ContinuationModels & WorkBudgetModels & TripBudgetModels & {JSGTripRates:TripRates};
type FrozenContinuation=Omit<ContinuationRules,'selectCity'>&{eligible:(first:ContinuationFirst|null|undefined)=>boolean;normalize:(value:ContinuationInput|null|undefined,first?:ContinuationFirst,defaultType?:string)=>ReturnType<typeof normalizeStudyContinuation>;suggestedStart:(first:ContinuationFirst)=>string;calculate:(first:ContinuationFirst,now?:Date)=>ReturnType<typeof calculateStudyContinuation>};
const oldContinuation=(runInNewContext(await read('test-react/fixtures/continuation-reference.js')) as (root:ContinuationModels)=>FrozenContinuation)(models);
const rules:ContinuationRules={...oldContinuation,selectCity:(value,locations,first)=>locations.includes(value?.city as string)?value!.city as string:locations.includes(first.city!)?first.city!:''};
const oldWork=(runInNewContext(await read('test-react/fixtures/work-budget-reference.js')) as (root:WorkBudgetModels)=>{normalize:(input:unknown,answers?:Record<string,unknown>)=>ReturnType<typeof normalizeWorkBudget>;calculate:(input:unknown,answers?:Record<string,unknown>)=>ReturnType<typeof calculateWorkBudget>})(models);
const oldTrip=(runInNewContext(await read('test-react/fixtures/trip-budget-reference.js')) as (root:TripBudgetModels)=>{normalize:(input:unknown,answers?:Record<string,unknown>)=>ReturnType<typeof normalizeTripBudget>;calculate:(input:unknown,answers?:Record<string,unknown>)=>ReturnType<typeof calculateTripBudget>;day:typeof tripDay;dateRange:typeof tripDateRange;season:typeof tripSeason;suggestedTransport:(route:unknown)=>string})(models);
const plain=(value:unknown)=>JSON.parse(JSON.stringify(value)) as unknown;
const freeze=<T,>(value:T):T=>{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
const first=():ContinuationFirst=>({confirmed:true,school:'language-5',city:'Kyoto',months:12,start:'2028-04',feeMode:'manual',tuition:800000,rent:41000,living:64000,flight:80000,setup:100000,reserve:15,funds:500000});
test('continuation normalization and eligibility preserve catalogue identity, duration, dates, tariff resets and disabled selections',t=>{
 let checked=0;
 for(const housing of [false,true]){models.JSGJourneyHousing=housing?{duration:()=>null}:undefined;
 for(const type of ['college','university'])for(const city of ['','Kyoto','Tokyo','Osaka','Retired City'])for(const school of ['college-0','university-12','retired'])for(const months of [12,24,48,72])for(const start of ['','2029-04','invalid'])for(const money of [null,0,2600000,'invalid']){
 const input=freeze({enabled:true,type,city,school,months,start,startMode:checked%2?'manual':'auto',fullTuition:money,laterAnnual:money,rent:money,living:money,transition:money,admissionBasis:`admission:school9:${type}`,transitionScope:'exams'}),before=JSON.stringify(input),base=freeze(first());
 const next=normalizeStudyContinuation(input,base,'college',models,rules),old=oldContinuation.normalize(input,base);assert.deepEqual(plain(next),plain(old));assert.deepEqual(Object.keys(next),Object.keys(old));assert.equal(JSON.stringify(input),before);checked++;
 }}
 models.JSGJourneyHousing=undefined;
 for(const base of [undefined,null,{},first(),{...first(),confirmed:false},{...first(),school:'retired'}])assert.equal(eligibleStudyContinuation(base,models,rules),oldContinuation.eligible(base));
 for(const start of ['','2028-01','2028-04','2028-10','2099-12']){const base={...first(),start};assert.equal(suggestedContinuationStart(base,models,rules),oldContinuation.suggestedStart(base));}
 t.diagnostic('Continuation normalizations: '+checked);
});
test('continuation totals match full/annual/unknown tuition, first-stage validity, gaps, overlaps and explicit zero without mutating either stage',t=>{
 let checked=0;models.JSGJourneyHousing=undefined;
 for(const start of ['','2028-04','2028-10'])for(const nextStart of ['','2028-10','2029-04','2030-04'])for(const fullTuition of [null,0,2600000])for(const laterAnnual of [null,0,1000000])for(const living of [null,0,64000])for(const months of [12,24,48]){
 const base=freeze({...first(),start,continuation:{enabled:true,type:'college',city:'Kyoto',school:'college-0',start:nextStart,months,fullTuition,laterAnnual,rent:41000,living,transition:0}}),before=JSON.stringify(base);
 const next=calculateStudyContinuation(base,undefined,models,rules),old=oldContinuation.calculate(base);assert.deepEqual(plain(next),plain(old));assert.equal(JSON.stringify(base),before);checked++;
 }t.diagnostic('Continuation budgets: '+checked);
});
test('continuation normalization borrows the saved-city recovery policy and does not reuse a stale quote',()=>{
 const recovery:ContinuationRules={...rules,selectCity:(value,locations,base)=>value&&Object.hasOwn(value,'city')?String(value.city||''):locations.includes(base.city!)?base.city!:''};
 const input=freeze({enabled:true,type:'college',school:'retired',city:'Retired City',fullTuition:12345,laterAnnual:5000});
 const state=normalizeStudyContinuation(input,first(),'college',models,recovery);assert.equal(state.city,'Retired City');assert.equal(state.school,'');assert.equal(state.fullTuition,null);assert.equal(state.laterAnnual,null);assert.equal(input.fullTuition,12345);
});
test('work budgets match reference/manual/employer housing, source ranges, initial defaults, unknown values and zero',t=>{
 let checked=0;
 for(const city of ['Tokyo','Kyoto','Osaka','Nagoya','invalid'])for(const housing of ['apartment','share','employer'])for(const housingMode of ['reference','manual'])for(const months of [1,3,12,0])for(const money of [null,0,10000,'45000','invalid',-1])for(const initial of [true,false]){
 const input=freeze({...(initial?{}:{version:1}),city,housing,housingMode,months,living:money,transport:money,reserve:money,insurance:money,flight:money,documents:money,rent:money,utilities:money,management:money,fees:money,deposit:money,funds:1000000}),before=JSON.stringify(input);
 const next=calculateWorkBudget(input,{},models),old=oldWork.calculate(input);assert.deepEqual(plain(next),plain(old));assert.deepEqual(Object.keys(next.state),Object.keys(old.state));assert.equal(JSON.stringify(input),before);checked++;
 }for(const input of [undefined,null,{},'bad'])assert.deepEqual(plain(normalizeWorkBudget(input,{city:'kyoto',targetDate:'2028-04',budget:12345},models)),plain(oldWork.normalize(input,{city:'kyoto',targetDate:'2028-04',budget:12345})));
 t.diagnostic('Work budgets: '+checked);
});
test('trip budgets preserve dates, party size, inclusive days, seasonal prices, route mismatch warnings and unknown origin',t=>{
 let checked=0;
 for(const city of ['tokyo','kyoto','osaka','kanazawa','hakone','ishigaki','invalid'])for(const days of [null,1,7,61])for(const travelers of [null,1,3])for(const flightMode of ['none','manual','estimate','invalid'])for(const start of ['','2028-04-01','2028-12-28'])for(const country of ['','russia','invalid']){
 const input=freeze({city,days,travelers,flightMode,start,end:start?'2028-04-07':'',country,origin:'moscow',arrival:'osaka',flight:100000,housing:'business',style:'standard',transport:'regional',reserve:30000,extra:0,funds:300000}),before=JSON.stringify(input);
 const next=calculateTripBudget(input,{},models.JSGTripRates,models),old=oldTrip.calculate(input);assert.deepEqual(plain(next),plain(old));assert.deepEqual(Object.keys(next.state),Object.keys(old.state));assert.equal(JSON.stringify(input),before);checked++;
 }t.diagnostic('Trip budgets: '+checked);
});
test('trip calendar and seasonal helpers preserve UTC, leap days, inclusive endpoints and uncached catalogue transport hints',()=>{
 for(const day of [undefined,null,'','2028-02-29','2027-02-29','2028-04-31','2099-12-31','2100-01-01'])assert.equal(tripDay(day),oldTrip.day(day));
 for(const from of ['','2028-02-28','2028-04-01'])for(const to of ['','2028-02-29','2028-04-01','2028-04-07'])assert.equal(tripDateRange(from,to),oldTrip.dateRange(from,to));
 for(const date of ['','2028-01-02','2028-02-12','2028-03-25','2028-04-29','2028-06-12','2028-08-12','2028-11-22','2028-12-28'])for(const kind of ['flight','stay','other'])assert.equal(tripSeason(date,kind),oldTrip.season(date,kind));
 for(const route of ['custom','culture-kyoto-nara','invalid'])assert.equal(suggestedTripTransport(route,models),oldTrip.suggestedTransport(route));
});
