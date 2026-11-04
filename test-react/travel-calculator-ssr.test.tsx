import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {act,createElement} from 'react';
import {renderToString} from 'react-dom/server';
import {createPortal} from 'react-dom';
import {renderTripCalculatorForm,renderTripCalculator} from '../frontend/travel/TripCalculator';
import {renderTravelShell} from '../frontend/travel/TravelShell';
import {shellCopyKeys} from '../frontend/travel/shell';
import type {TravelShellView,TravelShellInitial} from '../frontend/travel/shell';
import {budgetText,currencyPresentation} from '../frontend/travel/budget-currency';
import {calculatorCopyKeys,calculatorDefaults,calculatorFields} from '../frontend/travel/calculator-copy';
import {readTripCalculator} from '../frontend/travel/calculator';
import type {CalculatorFormState,CalculatorPresentation,TripCalculatorRuntime} from '../frontend/travel/calculator';
import type {TripRates,TripRoute} from '../frontend/route/trip-budget-model';
import type {Language} from '../frontend/lib/i18n';
import {legacyMessages} from '../frontend/preferences/legacy-copy';

const bootstrap=new JSDOM('<!doctype html><body></body>');
Object.defineProperty(globalThis,'window',{configurable:true,value:bootstrap.window});Object.defineProperty(globalThis,'document',{configurable:true,value:bootstrap.window.document});
const {hydrateRoot,createRoot}=await import('react-dom/client');bootstrap.window.close();
Reflect.deleteProperty(globalThis,'window');Reflect.deleteProperty(globalThis,'document');

type Localized=Record<Language,string>;
type Rates=TripRates&{origins:Record<string,{label:Localized;cities:Record<string,{label:Localized}>}>;arrivals:Record<string,{label:Localized}>};
const scope:Record<string,unknown>={};scope.window=scope;
for(const file of ['assets/js/trip-rates.js','assets/js/guide-catalog.js'])runInNewContext(readFileSync(file,'utf8'),scope,{timeout:1000});
const rates=scope.JSGTripRates as Rates,catalog=scope.JSGGuideCatalog as {routes:(TripRoute&{title:Localized})[]};
const factories={createElement,budgetText},variants=['base','flags','invalid'] as const;
type Variant=typeof variants[number];
function state(language:Language='en',variant:Variant='base'):CalculatorFormState{
  const copy=legacyMessages[language],view=readTripCalculator({language,copy:Object.fromEntries(calculatorCopyKeys.map(key=>[key,copy[key]])),
    countries:Object.entries(rates.origins).map(([id,item])=>({id,label:item.label[language],cities:Object.entries(item.cities).map(([id,city])=>({id,label:city.label[language]}))})),
    arrivals:Object.entries(rates.arrivals).map(([id,item])=>({id,label:item.label[language]})),routes:Array.from(catalog.routes,item=>({id:item.id,label:item.title[language],days:item.days}))});
  assert.ok(view);
  const values={...calculatorDefaults,...(variant==='flags'?{tripOriginCountry:'korea',tripOriginCity:'busan',tripStartDate:'2028-03-01',tripEndDate:'2028-03-08',tripTravelers:'3'}:variant==='invalid'?{tripTravelers:'',tripStartDate:'2028-03-08',tripEndDate:'2028-03-01'}:{})};
  // SSR may read data but must never execute browser commands or refs.
  const forbidden=()=>{assert.fail('Server rendering executed a browser command/ref');};
  return{view,values,initial:{...values},disabled:new Set(variant==='flags'?['tripOriginCountry']:[]),readOnly:new Set(variant==='flags'?['tripTravelers']:[]),
    invalidDates:variant==='invalid',invalidPeople:variant==='invalid',edit:forbidden,action:forbidden,register:forbidden};
}
function shellView(language:Language):TravelShellView{
  return{language,mode:'',activeRoute:false,copy:Object.fromEntries(shellCopyKeys.map(key=>[key,legacyMessages[language][key]])) as TravelShellView['copy']};
}
const initial:TravelShellInitial={manual:{value:'',disabled:false,readOnly:false},budgetDetails(node){if(node)node.open=true;},manualDetails(node){if(node)node.open=true;}};
const manualView=(language:Language)=>currencyPresentation({language,currency:'USD',manual:'',badInput:false,state:{loading:false,failed:false,stale:false,rates:{}},amounts:{},start:'',end:'',draftStatus:undefined});
function frame(form:CalculatorFormState){
  const language=form.view.language;
  return renderTravelShell({createElement},shellView(language),initial,{form:renderTripCalculatorForm(factories,form),
    manual:{summary:budgetText('ownRate',language),label:manualView(language).manualLabel,hint:budgetText('rateHint',language),invalid:false,onInput:()=>{}}});
}
function fixture(t:TestContext,html:string){
  const dom=new JSDOM('<!doctype html><body><div id="root">'+html+'</div></body>',{url:'https://example.test/travel.html',pretendToBeVisual:true}),w=dom.window,d=w.document;
  const globals:{key:string;descriptor:PropertyDescriptor|undefined}[]=[],errors:unknown[]=[];
  for(const[key,value]of Object.entries({window:w,document:d,HTMLElement:w.HTMLElement,Node:w.Node,navigator:w.navigator,IS_REACT_ACT_ENVIRONMENT:true})){
    globals.push({key,descriptor:Object.getOwnPropertyDescriptor(globalThis,key)});Object.defineProperty(globalThis,key,{configurable:true,value});
  }
  w.addEventListener('error',event=>errors.push(event.error));
  let root:ReturnType<typeof hydrateRoot>|undefined;
  t.after(()=>{act(()=>root?.unmount());assert.deepEqual(errors,[]);w.close();for(const{key,descriptor}of globals.reverse()){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}});
  return{w,d,host:d.getElementById('root')!,setRoot(value:ReturnType<typeof hydrateRoot>){root=value;}};
}
// A semantic DOM fingerprint from the actual pre-extraction React portal UI at
// 611797f. Attribute order and SSR's selected attribute are normalized; selected
// properties, input values, every label/option/bound/flag, SVG and classes remain.
function serialize(node:Node):unknown{
  if(node.nodeType===3)return node.textContent;
  assert.ok(node instanceof node.ownerDocument!.defaultView!.Element);
  const element=node as Element,control=element as HTMLInputElement|HTMLOptionElement;
  return{tag:element.localName,namespace:element.namespaceURI,attributes:Array.from(element.attributes).filter(item=>item.name!=='selected').map(item=>[item.name,item.value]).sort((a,b)=>a[0]!.localeCompare(b[0]!)),
    control:'value'in element?control.value:null,selected:element.localName==='option'?(control as HTMLOptionElement).selected:null,children:Array.from(node.childNodes,serialize)};
}
const golden={
  'ru:base':'0bd72f1dda3993217cb18ecd1583fc764e01ca54b59cac1c7c2230b3eafb2f99',
  'ru:flags':'adbebf6e77c7053b304491f4cc83f6007de77bb46fdf39822f6b6b3251418d39',
  'ru:invalid':'db9cd5aa46260c0ca7473c44492307e7c2e0d7c57db61e03b51550c0ae387bba',
  'en:base':'41bb45e46f70c6862bd2f365863019d6b4d9edd560fda74953149b0122199820',
  'en:flags':'cf7d1747231c9f34dafee82296528def084ea2fdc3946a4e1723e777abae73e2',
  'en:invalid':'cc92029f295db84a884da6319b2de24296a51d2566e265cb723132aa8357afc0',
  'jp:base':'5104daf522049b110d02dbdb38a87c707ad50e021deb323b81fd236445571cdf',
  'jp:flags':'a2d510cb259c3d76fb9ca553995f1e2a4fdd94183b8d7a0a66066814b42de8e6',
  'jp:invalid':'168784e2313e0dbfd50a66ce7fec478a050b0e3e5d6f266dfcefa1535ddebba4',
};
for(const language of ['ru','en','jp'] as const)for(const variant of variants)test(`direct SSR form preserves the original live portal DOM (${language}/${variant})`,()=>{
  assert.equal(typeof window,'undefined');assert.equal(typeof document,'undefined');
  const html=renderToString(createElement('form',{id:'tripBudgetForm'},renderTripCalculatorForm(factories,state(language,variant))));
  const dom=new JSDOM(html),form=dom.window.document.querySelector('form')!;
  try{assert.equal(createHash('sha256').update(JSON.stringify(serialize(form))).digest('hex'),golden[`${language}:${variant}`]);
    assert.equal(form.querySelectorAll('input,select').length,11);assert.equal(form.querySelectorAll('fieldset').length,4);
  }finally{dom.window.close();}
});

test('actual main and calculator form compose on the server without a document, portal, runtime stub or executing browser refs',()=>{
  assert.equal(typeof document,'undefined');assert.equal(typeof window,'undefined');
  const html=renderToString(frame(state('jp'))),dom=new JSDOM(html),d=dom.window.document;
  try{assert.equal(d.querySelectorAll('main#siteMain[data-travel-shell]').length,1);assert.equal(d.querySelectorAll('form#tripBudgetForm').length,1);
    for(const id of calculatorFields)assert.equal(d.querySelectorAll(`#tripBudgetForm #${id}`).length,1);
    assert.equal(d.getElementById('tripManualRateInput')!.getAttribute('type'),'number');
    assert.equal(d.getElementById('tripManualLabel')!.textContent,manualView('jp').manualLabel);
  }finally{dom.window.close();}
});

for(const language of ['ru','en','jp'] as const)test(`portal compatibility delegates to the identical authored direct form (${language})`,t=>{
  const f=fixture(t,'<form id="tripBudgetForm"></form><div id="status"></div><div id="route"></div><div id="tips"></div><div id="view"></div>'),form=f.d.querySelector('form')!;
  const data=state(language);data.register=()=>{};
  const presentation:CalculatorPresentation={...data,form,amounts:new Map(),statusHost:f.d.getElementById('status')!,routeHost:f.d.getElementById('route')!,tipsHost:f.d.getElementById('tips')!,
    status:'',error:false,ranges:{tripTotalRange:null,tripFlightRange:null,tripStayRange:null,tripFoodRange:null,tripTransportRange:null,tripActivitiesRange:null,tripExtrasRange:null,tripReserveRange:null},perPerson:null,perDay:null,routeText:'',tips:false};
  const runtime:TripCalculatorRuntime={...factories,createPortal,joinTravelTree(){assert.fail('Presentation must not create a root');}};
  const root=createRoot(f.d.getElementById('view')!);f.setRoot(root);act(()=>root.render(renderTripCalculator(runtime,presentation)));
  assert.equal(createHash('sha256').update(JSON.stringify(serialize(form))).digest('hex'),golden[`${language}:base`]);
});

for(const language of ['ru','en','jp'] as const)for(const focused of ['tripTravelers','tripManualRateInput'] as const)test(`actual main/form hydrate in one root, keep early input identity/values/focus and translate (${language}/${focused})`,t=>{
  const data=state(language),f=fixture(t,renderToString(frame(data))),recoverable:unknown[]=[],registered=new Map<string,HTMLElement>();
  data.register=(id,node)=>{if(node)registered.set(id,node);else registered.delete(id);};
  const people=f.d.getElementById('tripTravelers') as HTMLInputElement,manual=f.d.getElementById('tripManualRateInput') as HTMLInputElement,date=f.d.getElementById('tripStartDate') as HTMLInputElement;
  people.value='3';manual.value='0.015';date.value='2028-04-01';f.d.getElementById(focused)!.focus();
  let root!:ReturnType<typeof hydrateRoot>;
  act(()=>{root=hydrateRoot(f.host,frame(data),{onRecoverableError:error=>recoverable.push(error)});});f.setRoot(root);
  const assertKept=()=>{assert.equal(f.d.getElementById('tripTravelers'),people);assert.equal(f.d.getElementById('tripManualRateInput'),manual);assert.equal(f.d.getElementById('tripStartDate'),date);
    assert.equal(people.value,'3');assert.equal(manual.value,'0.015');assert.equal(date.value,'2028-04-01');assert.equal(f.d.activeElement,f.d.getElementById(focused));assert.equal(registered.size,11);assert.equal(f.d.querySelectorAll('main').length,1);};
  assertKept();
  for(const nextLanguage of ['jp','en','ru'] as const){const next=state(nextLanguage);data.view=next.view;
    act(()=>root.render(frame(data)));assertKept();assert.equal(f.d.querySelector('label[for="tripTravelers"]')!.textContent,next.view.copy.tripTravelersLabel);
    assert.equal(f.d.getElementById('tripManualLabel')!.textContent,manualView(nextLanguage).manualLabel);
    assert.equal(f.d.querySelector('#tripManualRate > summary')!.textContent,budgetText('ownRate',nextLanguage));
  }
  assert.deepEqual(recoverable,[]);
});

test('direct form React events and refs use the provided commands without a portal adapter',t=>{
  const data=state(),edits:Event[]=[],actions:string[]=[],controls=new Map<string,HTMLElement>(),f=fixture(t,'');
  data.register=(id,node)=>{if(node)controls.set(id,node);else controls.delete(id);};data.edit=event=>edits.push(event);data.action=(kind,source)=>actions.push(kind+':'+source.id);
  const root=createRoot(f.host);f.setRoot(root);act(()=>root.render(frame(data)));
  const people=f.d.getElementById('tripTravelers') as HTMLInputElement;act(()=>{people.value='4';people.dispatchEvent(new f.w.Event('input',{bubbles:true}));});
  assert.equal(edits.length,1);assert.equal(edits[0]!.target,people);assert.equal(controls.get('tripTravelers'),people);
  for(const id of ['tripResetBtn','tripBuildOwnBtn','tripOpenSelectedRouteBtn'])act(()=>f.d.getElementById(id)!.click());
  assert.deepEqual(actions,['reset:tripResetBtn','build:tripBuildOwnBtn','route:tripOpenSelectedRouteBtn']);
  act(()=>root.unmount());assert.equal(controls.size,0);
});

test('server form escapes catalogue/copy text rather than accepting markup or an HTML wrapper',()=>{
  const data=state(),text='<img src=x onerror=alert(1)>';
  data.view.copy.tripOriginCountryLabel=text;data.view.countries[0]!.label=text;
  const dom=new JSDOM(renderToString(createElement('form',null,renderTripCalculatorForm(factories,data)))),d=dom.window.document;
  try{assert.equal(d.querySelectorAll('img,script,[onerror]').length,0);assert.equal(d.querySelector('label[for="tripOriginCountry"]')!.textContent,text);assert.equal(d.querySelector('option')!.textContent,text);}finally{dom.window.close();}
});
