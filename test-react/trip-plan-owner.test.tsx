import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {act} from 'react';
import {overviewOwnerFixture} from './helpers/overview-owner';
import {tripPlanCopy} from '../frontend/travel/trip-plan-copy';
import {tripPlanTasks} from '../frontend/travel/trip-plan-model';
import type {TripPlanBudget,TripPlanState} from '../frontend/travel/trip-plan-model';
import type {TripPlanConfig,TripPlanModels} from '../frontend/travel/trip-plan-owner';
import {normalizeTripBudget,calculateTripBudget,tripCities,tripDay,tripDateRange,suggestedTripTransport} from '../frontend/route/trip-budget-model';
import type {TripBudgetModels,TripRates} from '../frontend/route/trip-budget-model';
import {createSaveFeedback} from '../frontend/route/save-feedback';
import {saveControlsSchema} from '../frontend/route/SaveControls';
import {parseVisitorYen} from '../frontend/visitor/model';
import {enhanceVisitorContent} from '../frontend/visitor/enhancements';
import {bindLegacyPreferences} from '../frontend/preferences/legacy';
import type {LegacyPreferenceWindow} from '../frontend/preferences/legacy';
import type {Language} from '../frontend/route/languages';
const source:Record<string,unknown>={};source.window=source;
for(const file of ['trip-rates','guide-catalog','route-matcher'])runInNewContext(readFileSync(new URL('../assets/js/'+file+'.js',import.meta.url),'utf8'),source);
const math=source as unknown as TripBudgetModels,rates=source.JSGTripRates as TripRates&TripPlanModels['JSGTripRates'],catalogue=source.JSGGuideCatalog as TripPlanModels['JSGGuideCatalog'];
const saveData=(language:Language)=>saveControlsSchema.parse({language,copy:{saveAccount:'Save',restart:'Reset',login:'Login',localSaved:'Local',saving:'Saving',saveFailed:'Failed',accountSaved:'Saved'},success:{career:'Career',work:'Work',travel:'Trip'}});
async function fixture(t:TestContext,language:Language='en'){
 const f=await overviewOwnerFixture(t,language,false),changes:TripPlanState[]=[];let busy=false,prints=0;
 const feedback=createSaveFeedback();feedback.reset('travel');Object.defineProperty(f.w,'print',{configurable:true,value:()=>{prints++;}});
 const config:TripPlanConfig={language,copy:tripPlanCopy[language],answers:{goal:'travel',city:'kyoto',targetDate:'2027-04',tripDays:7,companions:'partner',budget:500000,travelStyle:'culture'},priorStep:0,busy:()=>busy,onChange:state=>changes.push(state),tasks:()=>tripPlanTasks(language),models:{JSGGuideCatalog:catalogue,JSGTripRates:rates,JSGTripBudget:{normalize:(value,answers)=>normalizeTripBudget(value,answers,rates,math),calculate:state=>calculateTripBudget(state,{},rates,math) as TripPlanBudget,cities:tripCities,day:tripDay,dateRange:tripDateRange,suggestedTransport:id=>suggestedTripTransport(id,math)}}};
 let controller!:ReturnType<typeof f.shell.attachTripPlan>;act(()=>{f.shell.attachSave(feedback,saveData(language),{onSave:()=>{},onRestart:()=>{}});controller=f.shell.attachTripPlan(config);});
 const section=f.scope.querySelector<HTMLElement>('#trip-plan')!,actions=section.querySelector<HTMLElement>('.route-result-actions')!;
 const change=(key:string,value:string)=>act(()=>{const field=section.querySelector<HTMLInputElement|HTMLSelectElement>('#journey-'+key)!;assert.ok(field,key);field.value=value;field.dispatchEvent(new f.w.Event('change',{bubbles:true}));});
 return{...f,section,actions,controller,config,feedback,changes,change,owner:()=>f.shell.tripPlan()!,setPlanBusy:(value:boolean)=>{busy=value;},tripPrints:()=>prints};
}
for(const language of ['ru','en','jp'] as const)test('whole trip form, itinerary, estimate and save share one result owner '+language,async t=>{
 const f=await fixture(t,language);assert.equal(f.roots.size,1);assert.equal(f.scope.firstElementChild,f.section);assert.equal(f.section.querySelectorAll('form').length,1);assert.equal(f.actions.parentElement,f.section);assert.equal(f.scope.querySelector('[data-summary-root]')?.nextElementSibling,f.actions);assert.equal(f.section.hasAttribute('data-summary-root'),false);
 f.change('start','2027-04-05');assert.equal(f.controller.state().end,'2027-04-11');assert.equal(f.section.querySelector<HTMLInputElement>('#journey-days')!.disabled,true);
 f.change('flightMode','manual');f.change('flight','123456');const before=JSON.stringify(f.controller.state()),count=f.changes.length,input=f.section.querySelector<HTMLInputElement>('#journey-flight')!;
 input.focus();act(()=>f.controller.update());assert.equal(f.d.activeElement,input);assert.equal(f.section.querySelector('#journey-flight'),input);
 f.change('flight','-1');assert.equal(JSON.stringify(f.controller.state()),before);assert.equal(f.changes.length,count);assert.equal(input.getAttribute('aria-invalid'),'true');act(()=>f.controller.go(1));assert.equal(f.section.dataset.tripStep,'0');assert.equal(f.d.activeElement,input);
 f.change('flight','123456');act(()=>f.controller.go(1));assert.equal(f.section.dataset.tripStep,'1');assert.equal(f.actions.hidden,false);assert.equal(f.section.querySelector<HTMLFormElement>('form')!.hidden,true);assert.equal(f.roots.size,1);assert.equal(f.controller.tasks().length,5);
});
test('native country/day proxies and city/route resets preserve canonical dates and one commit',async t=>{
 const f=await fixture(t);f.change('country','russia');f.change('origin','moscow');f.change('start','2027-04-05');f.change('start','2027-04-06');assert.equal(f.controller.state().end,'2027-04-12');
 f.change('flightMode','manual');const count=f.changes.length;assert.equal(f.section.querySelector<HTMLSelectElement>('#journey-country')!.disabled,true);f.change('country','china');assert.equal(f.changes.length,count+1);assert.equal(f.controller.state().origin,'');
 f.change('city','osaka');assert.equal(f.controller.state().routeId,'custom');assert.equal(f.controller.state().arrival,'osaka');f.change('end','2027-04-01');act(()=>f.controller.go(1));assert.equal(f.section.dataset.tripStep,'0');assert.equal(f.d.activeElement?.id,'journey-start');assert.equal(f.controller.valid(),false);
 f.change('end','2027-04-12');assert.equal(f.controller.valid(),true);act(()=>f.controller.go(1));assert.equal(f.section.dataset.tripStep,'1');
});
test('fresh busy/hidden/inert/fieldset and foreign disabled locks refuse trip edits and printing',async t=>{
 const f=await fixture(t);f.change('flightMode','manual');const frame=f.owner().snapshot(),before=JSON.stringify(f.controller.state()),count=f.changes.length;
 f.setPlanBusy(true);f.change('flight','99999');act(()=>{frame.go(1);frame.print();frame.summary.next.run();});assert.equal(f.changes.length,count);assert.equal(JSON.stringify(f.controller.state()),before);assert.equal(f.tripPrints(),0);f.setPlanBusy(false);
 for(const attribute of ['hidden','inert']){f.section.setAttribute(attribute,'');f.change('flight','88888');act(()=>frame.go(1));assert.equal(f.controller.valid(),false);assert.equal(f.changes.length,count);f.section.removeAttribute(attribute);}
 const input=f.section.querySelector<HTMLInputElement>('#journey-flight')!;input.disabled=true;f.change('flight','77777');assert.equal(f.changes.length,count);input.disabled=false;
 const fieldset=f.section.querySelector<HTMLFieldSetElement>('fieldset')!;fieldset.disabled=true;f.change('flight','66666');assert.equal(f.changes.length,count);fieldset.disabled=false;
 act(()=>f.feedback.begin());f.change('flight','55555');act(()=>frame.print());assert.equal(f.changes.length,count);assert.equal(fieldset.disabled,true);assert.ok([...f.section.querySelectorAll('.trip-tabs button')].every(button=>(button as HTMLButtonElement).disabled));
 act(()=>f.feedback.finish('failed'));f.change('flight','123456');assert.equal(f.changes.length,count+1);assert.equal(fieldset.disabled,false);
});
test('trip printing clears only its own print class after print and on retirement',async t=>{
 const f=await fixture(t);f.d.body.classList.add('unrelated');const frame=f.owner().snapshot();act(()=>frame.print());assert.equal(f.tripPrints(),1);assert.equal(f.d.body.classList.contains('trip-summary-print'),true);
 f.w.dispatchEvent(new f.w.Event('afterprint'));assert.equal(f.d.body.classList.contains('trip-summary-print'),false);assert.equal(f.d.body.classList.contains('unrelated'),true);
 act(()=>frame.print());f.retire();assert.equal(f.d.body.classList.contains('trip-summary-print'),false);act(()=>frame.print());assert.equal(f.tripPrints(),2);
});
test('duplicate, wrong-goal and mixed-language trip owners are refused atomically',async t=>{
 const f=await fixture(t),html=f.scope.innerHTML;assert.throws(()=>act(()=>f.shell.attachTripPlan(f.config)));assert.equal(f.scope.innerHTML,html);f.retire();
 const other=await overviewOwnerFixture(t,'en',false);act(()=>other.shell.attachSave(createSaveFeedback(),saveData('en'),{onSave:()=>{},onRestart:()=>{}}));const previous=other.scope.innerHTML;
 assert.throws(()=>act(()=>other.shell.attachTripPlan({...f.config,language:'jp'})));assert.equal(other.scope.innerHTML,previous);assert.throws(()=>act(()=>other.shell.attachTripPlan({...f.config,answers:{goal:'work'}})));assert.equal(other.scope.innerHTML,previous);
});
test('detached and retired trip controls cannot save, focus, print or revive a result',async t=>{
 const f=await fixture(t),frame=f.owner().snapshot(),input=f.section.querySelector<HTMLInputElement>('#journey-reserve')!;f.section.remove();input.value='99999';input.dispatchEvent(new f.w.Event('change',{bubbles:true}));act(()=>{frame.go(1);frame.print();frame.summary.next.run();});assert.equal(f.changes.length,0);assert.equal(f.tripPrints(),0);assert.equal(f.controller.valid(),false);
 f.retire();input.dispatchEvent(new f.w.Event('change',{bubbles:true}));act(()=>{frame.go(1);frame.print();frame.summary.next.run();f.controller.update();});assert.equal(f.changes.length,0);assert.equal(f.roots.size,0);assert.equal(f.scope.querySelector('#trip-plan'),null);assert.equal(f.actions.parentElement,f.scope);
});
test('late visitor currency tools remain declarative and do not create another trip root',async t=>{
 const f=await fixture(t),events:unknown[]=[];f.w.addEventListener('jsg:convert-yen',event=>events.push((event as CustomEvent).detail));
 await act(async()=>{f.config.models.JSGVisitorTools={parseYen:parseVisitorYen,priceLabel:()=> 'Convert'};f.d.body.append(f.d.createElement('span'));await new Promise(setImmediate);});
 const price=f.section.querySelector<HTMLButtonElement>('.visitor-price')!;assert.ok(price);act(()=>price.click());assert.equal(events.length,1);assert.equal(f.roots.size,1);assert.equal(f.section.querySelectorAll('form').length,1);
 const html=f.section.innerHTML,enhancer=enhanceVisitorContent(f.scope,{language:()=> 'en',price:()=> 'Duplicate',open:()=>{throw Error('Native enhancer must not own trip prices');},active:()=>true});enhancer.refresh();assert.equal(f.section.innerHTML,html);enhancer.dispose();
 const owned=f.d.createElement('aside'),label=f.d.createElement('span');owned.dataset.tripPlanOwned='';label.dataset.i18n='navHome';label.textContent='React-owned label';owned.append(label);f.d.body.append(owned);
 const legacy=bindLegacyPreferences(f.d,f.w as unknown as LegacyPreferenceWindow)!;act(()=>legacy.api.changeLanguage('jp'));assert.equal(label.textContent,'React-owned label');assert.equal(f.section.innerHTML,html);legacy.retire();owned.remove();
});
