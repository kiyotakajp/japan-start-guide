import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {createTravelFrameData,prerenderTravelFrame,serializeTravelFrame} from '../scripts/travel-initial';
import {decodeTravelFrame} from '../frontend/travel/frame-data';
import {readTripCalculator} from '../frontend/travel/calculator';
import {shellCopyKeys} from '../frontend/travel/shell';
import {landingDictionaryKeys} from '../frontend/travel/landing-copy';
import {amountIds,calculatorState} from '../frontend/travel/calculator-state';
import {calculatorDefaults,calculatorFields,calculatorDraftKey} from '../frontend/travel/calculator-copy';
import {budgetText} from '../frontend/travel/budget-currency';
import {parseVisitorYen} from '../frontend/visitor/model';
import type {TravelPageWindow,TravelPageController} from '../frontend/travel/page-contract';
import type {TravelCurrencyApi} from '../frontend/travel/currency-controller';
import {semantic} from './helpers/travel-content';

const html=await readFile('dist/pages/travel.html','utf8');
const files=['assets/js/script.js','assets/js/guide-catalog.js','assets/js/trip-rates.js','dist/client/assets/planning-models.js','assets/js/trip-budget.js','assets/js/trip-plan.js',
  'dist/client/assets/travel-view.js','dist/client/assets/travel-panels.js','dist/client/assets/travel-map-engine.js','dist/client/assets/trip-calculator-view.js','dist/client/assets/travel-account-view.js',
  'dist/client/assets/travel-landing-view.js','dist/client/assets/travel-document-view.js','dist/client/assets/travel-catalogue.js','dist/client/assets/travel-shell.js','dist/client/assets/travel-page-controller.js'];
const scripts=await Promise.all(files.map(file=>readFile(file,'utf8'))),validators={calculator:readTripCalculator,shellKeys:shellCopyKeys,landingKeys:landingDictionaryKeys,amountIds,text:budgetText};
const tick=()=>new Promise<void>(resolve=>setTimeout(resolve,10));
function fixture(t:TestContext,setup?:(w:TravelPageWindow)=>void){
  const dom=new JSDOM(html,{url:'https://example.test/travel.html',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window as unknown as TravelPageWindow,d=w.document,errors:unknown[]=[],writes:string[]=[],requests:string[]=[];
  let page:TravelPageController|null=null;
  w.addEventListener('error',event=>errors.push(event.error));w.HTMLElement.prototype.scrollIntoView=function(){};
  w.matchMedia=()=>({matches:true,media:'',onchange:null,addEventListener(){},removeEventListener(){},dispatchEvent(){return true;},addListener(){},removeListener(){}});w.fetch=async input=>{requests.push(String(input));throw Error('No Leaflet, no geography request');};
  setup?.(w);
  for(const source of scripts)w.eval(source);
  const set=w.Storage.prototype.setItem;w.Storage.prototype.setItem=function(key,value){writes.push(key);set.call(this,key,value);};
  const api=Reflect.get(w,'JSGTravelPage') as {mount:(doc:Document)=>TravelPageController|null};
  t.after(()=>{page?.destroy();dom.window.close();assert.deepEqual(errors,[]);});
  const field=(id:string)=>d.getElementById(id) as HTMLInputElement|HTMLSelectElement;
  return{w,d,api,field,writes,requests,errors,mount(){page=api.mount(d);return page;},
    currency(){const api:TravelCurrencyApi={parseYen:parseVisitorYen,requestRates(){},getRateState:()=>({rates:{USD:{rate:.006,date:'2026-11-04'}}})};const binding=w.JSGTravelView.mountBudgetCurrency(d.getElementById('tripBudgetCalculator')!,api,()=>w.appI18n.getLanguage());assert.ok(binding);return binding;}};
}

test('production HTML contains the actual canonical frame and bounded inert data before any browser runs',async()=>{
  assert.equal(typeof window,'undefined');assert.equal(typeof document,'undefined');
  const data=await createTravelFrameData(),frame=prerenderTravelFrame(data),dom=new JSDOM(html),d=dom.window.document;
  try{
    assert.equal(d.querySelectorAll('[data-travel-ssr="1"]').length,1);assert.equal(d.querySelectorAll('#tripBudgetForm input,#tripBudgetForm select').length,11);
    assert.equal(d.querySelectorAll('.travel-mode-grid button').length,2);assert.equal(d.querySelectorAll('#tripCurrencySelect').length,1);assert.equal(d.querySelectorAll('#tripManualRateInput').length,1);
    assert.equal(d.getElementById('tripTotalRange')!.textContent,'¥248,482–¥431,670');assert.equal(d.querySelectorAll('[data-trip-converted]').length,10);
    assert.deepEqual(JSON.parse(d.getElementById('travelInitialData')!.textContent!),data);assert.deepEqual(Array.from(d.querySelector('[data-travel-ssr]')!.childNodes,semantic),Array.from(JSDOM.fragment(frame.markup).childNodes,semantic));
    assert.ok(frame.json.length<65536);assert.doesNotMatch(frame.json,/[<>&\u2028\u2029]/);assert.equal(decodeTravelFrame(frame.json,validators).version,1);
  }finally{dom.window.close();}
});

test('the actual compiled controller adopts every early native edit and beats an older v1 draft without a mount write',async t=>{
  const saved=JSON.stringify({version:1,fields:{...calculatorDefaults,tripTravelers:'2',tripOriginCountry:'russia',tripTravelStyle:'comfort'}});
  const f=fixture(t,w=>{w.localStorage.setItem('siteLanguage','jp');w.localStorage.setItem(calculatorDraftKey,saved);});
  const nodes=Object.fromEntries([...calculatorFields,'tripManualRateInput'].map(id=>[id,f.field(id)]));
  f.field('tripTravelers').value='4';f.field('tripStartDate').value='2028-04-01';f.field('tripEndDate').value='2028-04-10';f.field('tripOriginCountry').value='korea';f.field('tripArrivalCity').value='osaka';f.field('tripRouteSelect').value='golden-10';f.field('tripTravelStyle').value='economy';f.field('tripManualRateInput').value='.015';
  const details=f.d.getElementById('tripBudgetDetails') as HTMLDetailsElement,manual=f.d.getElementById('tripManualRate') as HTMLDetailsElement;details.open=true;manual.open=true;nodes.tripManualRateInput!.focus();
  const page=f.mount();assert.ok(page);f.currency();await tick();
  for(const[id,node]of Object.entries(nodes))assert.equal(f.field(id),node,id);
  assert.equal(f.field('tripTravelers').value,'4');assert.equal(f.field('tripOriginCountry').value,'korea');assert.equal(f.field('tripArrivalCity').value,'osaka');assert.equal(f.field('tripRouteSelect').value,'golden-10');assert.equal(f.field('tripTravelStyle').value,'economy');
  assert.equal(f.field('tripStartDate').value,'2028-04-01');assert.equal(f.field('tripEndDate').value,'2028-04-10');assert.equal(f.field('tripManualRateInput').value,'.015');
  assert.equal(f.d.activeElement,nodes.tripManualRateInput);assert.equal(details.open,true);assert.equal(manual.open,true);assert.equal(page.calculator.snapshot()!.travelers,4);
  assert.equal(f.w.localStorage.getItem(calculatorDraftKey),saved);assert.deepEqual(f.writes,[]);assert.deepEqual(f.requests,[]);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
  for(const language of ['en','ru','jp'] as const){f.w.appI18n.changeLanguage(language);assert.equal(f.api.mount(f.d),page);for(const[id,node]of Object.entries(nodes))assert.equal(f.field(id),node);assert.equal(f.field('tripManualRateInput').value,'.015');}
});

test('native badInput, readonly/disabled flags and focus survive adoption; no SSR-owned subtree is cleared',async t=>{
  const f=fixture(t),people=f.field('tripTravelers') as HTMLInputElement,manual=f.field('tripManualRateInput') as HTMLInputElement,select=f.field('tripCurrencySelect');
  people.value='';people.readOnly=true;manual.value='';select.disabled=true;
  // A browser test separately verifies its real 1e- buffer; jsdom only exposes
  // the corresponding native validity contract, never a fabricated string value.
  for(const input of [people,manual])Object.defineProperty(input,'validity',{get:()=>({badInput:true}),configurable:true});manual.focus();
  for(const node of f.d.querySelectorAll<HTMLElement>('[data-travel-ssr] form,[data-travel-ssr] [data-trip-converted],.tl-hero,.travel-mode-head,.travel-mode-grid,.tl-video,.tl-shortcuts,#tripBudgetTips,#tripSummaryRoute'))node.replaceChildren=()=>assert.fail('Cannot clear an SSR-owned subtree');
  const page=f.mount();assert.ok(page);f.currency();await tick();
  assert.equal(f.field(people.id),people);assert.equal(f.field(manual.id),manual);assert.equal(f.field(select.id),select);assert.equal(f.d.activeElement,manual);
  assert.equal(people.readOnly,true);assert.equal(select.disabled,true);assert.equal(manual.getAttribute('aria-invalid'),'true');assert.equal(page.calculator.snapshot(),null);
  assert.deepEqual(f.writes,[]);f.w.appI18n.changeLanguage('jp');assert.equal(f.field(manual.id),manual);assert.equal(manual.validity.badInput,true);assert.deepEqual(f.writes,['siteLanguage']);assert.deepEqual(f.requests,[]);
});

test('a pending shared SSR owner can retire before its first paint without deleting untouched server fields',t=>{
  const f=fixture(t),host=f.d.querySelector<HTMLElement>('[data-travel-ssr]')!,before=host.innerHTML,people=f.field('tripTravelers');
  const owner=f.w.JSGTravelView.joinTravelTree(host,()=>{});assert.ok(owner);owner.retire();assert.equal(host.isConnected,true);assert.equal(host.innerHTML,before);assert.equal(f.field(people.id),people);assert.equal(owner.render(null),false);
});

for(const variant of ['version','oversized','missing-control','duplicate-data'] as const)test(`malformed SSR input is refused before another root, mutation, persistence or request (${variant})`,t=>{
  const damaged='{broken draft',f=fixture(t,w=>w.localStorage.setItem(calculatorDraftKey,damaged)),data=f.d.getElementById('travelInitialData')!;
  if(variant==='version')data.textContent='{"version":2}';if(variant==='oversized')data.textContent=' '.repeat(65537);if(variant==='missing-control')f.field('tripTravelers').remove();if(variant==='duplicate-data')data.after(data.cloneNode(true));
  const root=f.d.querySelector('[data-travel-ssr]')!,before=root.outerHTML;
  assert.equal(f.mount(),null);assert.equal(root.outerHTML,before);assert.equal(Reflect.has(f.w,'JSGTravelComposition'),false);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
  assert.equal(f.w.localStorage.getItem(calculatorDraftKey),damaged);assert.deepEqual(f.writes,[]);assert.deepEqual(f.requests,[]);
});

test('the initial snapshot uses the live validation/calculation projection, not an independently maintained SSR formula',async()=>{
  const data=await createTravelFrameData();let calculations=0;
  const projection=calculatorState(data.calculator.view,{...calculatorDefaults,tripTravelers:''},{calculate(){calculations++;throw Error('Invalid input must not calculate');},day(){return null;},dateRange(){return null;}});
  assert.equal(calculations,0);assert.equal(projection.calculation,null);assert.equal(projection.summary.error,true);assert.equal(projection.summary.tips,false);
  const hostile=structuredClone(data);hostile.calculator.view.copy.tripStartDateLabel='</script><img src=x onerror=alert(1)>';
  const frame=prerenderTravelFrame(hostile),dom=new JSDOM(frame.markup);
  try{assert.doesNotMatch(serializeTravelFrame(hostile),/[<>&\u2028\u2029]/);assert.equal(dom.window.document.querySelector('[src="x"],[onerror],script'),null);assert.equal(dom.window.document.querySelector('label[for="tripStartDate"]')!.textContent,hostile.calculator.view.copy.tripStartDateLabel);}finally{dom.window.close();}
});
