import test from'node:test';
import type{TestContext}from'node:test';
import assert from'node:assert/strict';
import{readFileSync}from'node:fs';
import{runInNewContext}from'node:vm';
import{act,createElement}from'react';
import{JSDOM}from'jsdom';
import{createTravelComposition}from'../frontend/travel/composition';
import{readTravelComposition}from'../frontend/travel/composition-contract';
import{bindTravelShell}from'../frontend/travel/shell';
import{bindTravelLanding}from'../frontend/travel/landing-binding';
import{bindTripCalculator}from'../frontend/travel/calculator';
import{bindTripAccount}from'../frontend/travel/trip-account-binding';
import{calculatorCopyKeys,calculatorDraftKey}from'../frontend/travel/calculator-copy';
import{calculateTripBudget,normalizeTripBudget,tripDay,tripDateRange}from'../frontend/route/trip-budget-model';
import{parseVisitorYen}from'../frontend/visitor/model';
import{legacyMessages}from'../frontend/preferences/legacy-copy';
import type{Language}from'../frontend/lib/i18n';
import type{TripRates,TripRoute}from'../frontend/route/trip-budget-model';
import type{TripCalculatorRuntime,TripCalculatorView}from'../frontend/travel/calculator';
import type{TripSaveItem}from'../frontend/travel/trip-account-model';
import{tripAccountCopy}from'../frontend/travel/trip-account-copy';

const bootstrap=new JSDOM('<!doctype html><body>');
Object.defineProperty(globalThis,'window',{configurable:true,value:bootstrap.window});Object.defineProperty(globalThis,'document',{configurable:true,value:bootstrap.window.document});
const runtime=await import('../frontend/travel-view');bootstrap.window.close();Reflect.deleteProperty(globalThis,'window');Reflect.deleteProperty(globalThis,'document');
type Localized=Record<Language,string>;
type Rates=TripRates&{origins:Record<string,{label:Localized;cities:Record<string,{label:Localized}>}>;arrivals:Record<string,{label:Localized}>};
const scope:Record<string,unknown>={addEventListener(){}};scope.window=scope;
for(const file of ['assets/js/trip-rates.js','assets/js/guide-catalog.js','assets/js/trip-plan.js'])runInNewContext(readFileSync(file,'utf8'),scope);
const rates=scope.JSGTripRates as Rates,catalog=scope.JSGGuideCatalog as{routes:(TripRoute&{title:Localized})[]},source=readFileSync('travel.html','utf8');
const tasks=scope.JSGTripPlan as{tasks:(language:Language)=>unknown};
const models={calculate:(input:unknown)=>calculateTripBudget(input,{},rates,{JSGGuideCatalog:catalog}),normalize:(input:unknown)=>normalizeTripBudget(input,{},rates,{JSGGuideCatalog:catalog})};
function packet(language:Language):TripCalculatorView{
  return{language,copy:Object.fromEntries(calculatorCopyKeys.map(key=>[key,legacyMessages[language][key]]))as TripCalculatorView['copy'],
    countries:Object.entries(rates.origins).map(([id,item])=>({id,label:item.label[language],cities:Object.entries(item.cities).map(([id,city])=>({id,label:city.label[language]}))})),
    arrivals:Object.entries(rates.arrivals).map(([id,item])=>({id,label:item.label[language]})),routes:Array.from(catalog.routes,item=>({id:item.id,label:item.title[language],days:item.days}))};
}
interface Options{compose?:boolean;widgets?:boolean;authenticated?:boolean;setup?:(w:JSDOM['window'])=>void}
function fixture(t:TestContext,options:Options={}){
  const dom=new JSDOM(source,{url:'https://example.test/travel.html',pretendToBeVisual:true}),w=dom.window,d=w.document,globals:{key:string;descriptor:PropertyDescriptor|undefined}[]=[],errors:unknown[]=[];
  for(const[key,value]of Object.entries({window:w,document:d,HTMLElement:w.HTMLElement,Node:w.Node,navigator:w.navigator,IS_REACT_ACT_ENVIRONMENT:true})){
    globals.push({key,descriptor:Object.getOwnPropertyDescriptor(globalThis,key)});Object.defineProperty(globalThis,key,{configurable:true,value});
  }
  w.HTMLElement.prototype.scrollIntoView=function(){};w.matchMedia=()=>({matches:true}as MediaQueryList);
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.addEventListener('error',event=>errors.push(event.error));options.setup?.(w);
  const keys:(string|null|undefined)[]=[],viewRuntime:TripCalculatorRuntime={...runtime,createPortal(children,container,key){keys.push(key==null?key:String(key));return runtime.createPortal(children,container,key);}};
  let language:Language='ru',mode:''|'build'|'routes'='',closed=false,paintMode:''|'false'|'throw'='',onPaint:(()=>void)|null=null;
  const translate=(key:string)=>Reflect.get(legacyMessages[language],key)as string;
  const compose=(root:HTMLElement,paint:()=>boolean)=>createTravelComposition(root,()=>{onPaint?.();if(paintMode==='throw')throw Error('Paint rejected');return paintMode==='false'?false:paint();},viewRuntime);
  let shell!:NonNullable<ReturnType<typeof bindTravelShell>>;
  act(()=>{shell=bindTravelShell(d,{language:()=>language,translate,state:()=>({mode,activeRoute:false}),...(options.compose===false?{}:{compose})},viewRuntime)!;});assert.ok(shell);
  const root=d.querySelector<HTMLElement>('main[data-travel-shell]')!,content=readTravelComposition(d);
  const writes:TripSaveItem[]=[],reads:string[]=[],calls:string[]=[];
  let calculator:ReturnType<typeof bindTripCalculator>=null,landing:ReturnType<typeof bindTravelLanding>=null,account:ReturnType<typeof bindTripAccount>=null,currency:ReturnType<typeof runtime.mountBudgetCurrency>=null;
  const mount=()=>act(()=>{
    landing=bindTravelLanding(root,{language:()=>language,translate,deferInitialBuild:true,modes:{getMode:()=>mode,setMode(value){mode=value;shell.refresh();},clearRoute(){},clearCities(){},cancelFocus(){},stopAdding(){},closePopup(){},renderMap(){},hasMap:()=>false,hasExplorer:()=>false,invalidate(){},hasRoute:()=>false,redrawRoute(){}}},viewRuntime);assert.ok(landing);
    calculator=bindTripCalculator(d.getElementById('tripBudgetCalculator')!,packet(language),{model:{calculate:input=>models.calculate(input),day:tripDay,dateRange:tripDateRange},build(){calls.push('build');},route:id=>calls.push(id)},viewRuntime);assert.ok(calculator);
    currency=runtime.mountBudgetCurrency(d.getElementById('tripBudgetCalculator')!,{getRateState:()=>({loading:false,failed:false,stale:false,rates:{USD:{rate:.006,date:'2026-11-04'}}}),requestRates(){},parseYen:parseVisitorYen},()=>language);assert.ok(currency);
    account=bindTripAccount(d.getElementById('tripBudgetCalculator')!,{account:{ready:Promise.resolve(options.authenticated??false),findPersonalRoute:async()=>{reads.push('previous');return null;},saveConfirmedTrip:async item=>{writes.push(item);return{ok:true};},saveChecklistItems:async()=>true},models,snapshot:()=>calculator!.snapshot(),tasks:()=>tasks.tasks(language),language:()=>language},viewRuntime);assert.ok(account);
  });
  const close=()=>{if(closed)return;closed=true;act(()=>{shell.retire();currency?.retire();account?.retire();landing?.retire();calculator?.retire();});assert.deepEqual(errors,[]);w.close();for(const{key,descriptor}of globals.reverse()){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}};
  t.after(close);if(options.widgets!==false)mount();
  const field=(id:string)=>d.getElementById(id)as HTMLInputElement|HTMLSelectElement;
  const edit=(id:string,value:string,type='input')=>act(()=>{const node=field(id);node.value=value;node.dispatchEvent(new w.Event(type,{bubbles:true}));});
  const locale=(next:Language)=>act(()=>{language=next;w.dispatchEvent(new w.Event('languageChanged'));calculator?.refresh(packet(language));});
  return{w,d,root,shell,content,keys,writes,reads,calls,field,edit,locale,mount,close,calculator:()=>calculator!,landing:()=>landing!,account:()=>account!,currency:()=>currency!,setPaint(value:typeof paintMode){paintMode=value;},onPaint(callback:typeof onPaint){onPaint=callback;}};
}
const flush=async()=>act(async()=>{await new Promise(setImmediate);});
function semantic(node:Node):unknown{
  if(node.nodeType===3)return node.textContent;const element=node as Element;
  return{tag:element.localName,namespace:element.namespaceURI,attributes:Array.from(element.attributes).map(item=>[item.name,item.value]).sort((a,b)=>a[0]!.localeCompare(b[0]!)),children:Array.from(node.childNodes,semantic)};
}

test('composition is one frozen document-scoped owner, creates no root or copy of business state',t=>{
  const f=fixture(t),api=f.content!;assert.ok(api);assert.equal(readTravelComposition(f.d),api);assert.ok(Object.isFrozen(api));assert.ok(Object.isFrozen(api.read()));
  assert.deepEqual(Object.keys(api.read()),['landing','calculator','currency','account']);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
  assert.equal(api.root,f.d.querySelector('[data-travel-page]'));assert.equal(createTravelComposition(api.root,()=>assert.fail('Second constructor'),runtime),api);
  assert.equal(f.calculator().snapshot()!.version,1);assert.equal(Reflect.set(api.read(),'account','foreign'),false);
});

test('real form, landing and save panel render inline, while legitimate summary/review portals remain',t=>{
  const f=fixture(t);assert.ok(!f.keys.includes('calculator-form'));assert.ok(!f.keys.includes('trip-account-panel'));assert.ok(!f.keys.some(key=>key?.startsWith('landing-')));
  assert.ok(f.keys.includes('calculator-status'));assert.ok(f.keys.includes('calculator:tripTotalRange'));assert.equal(f.d.querySelectorAll('#tripTravelers').length,1);
  assert.equal(f.d.querySelectorAll('.tl-hero h1').length,1);assert.equal(f.d.querySelectorAll('.tb-account-save').length,1);
});

test('direct composition preserves the entire visible main DOM of the retained adapters',t=>{
  const before=fixture(t,{compose:false}),expected=semantic(before.root);before.close();
  const after=fixture(t);assert.deepEqual(semantic(after.root),expected);
});

for(const language of ['ru','en','jp']as const)test(`parent paints preserve raw fields, focus, disclosures, currency and canonical calculation (${language})`,t=>{
  const f=fixture(t);f.edit('tripOriginCountry','korea','change');f.edit('tripOriginCity','busan','change');f.edit('tripTravelers','3');
  act(()=>{assert.equal(f.calculator().selectRoute('golden-10'),true);});
  const input=f.field('tripTravelers'),manual=f.field('tripManualRateInput'),currency=f.field('tripCurrencySelect'),form=f.d.getElementById('tripBudgetForm'),image=f.root.querySelector('[data-travel-video-poster]');
  const details=f.d.getElementById('tripBudgetDetails')as HTMLDetailsElement,own=f.d.getElementById('tripManualRate')as HTMLDetailsElement;details.open=true;own.open=true;manual.value='.015';
  f.edit('tripTravelers','');input.focus();const draft=f.w.localStorage.getItem(calculatorDraftKey);f.locale(language);
  for(const value of ['build','routes','build'])act(()=>{assert.equal(f.landing().activate(value,{scroll:false}),true);});
  assert.equal(f.field('tripTravelers'),input);assert.equal(input.value,'');assert.equal(f.d.activeElement,input);assert.equal(f.field('tripManualRateInput'),manual);assert.equal(manual.value,'.015');
  assert.equal(f.field('tripCurrencySelect'),currency);assert.equal(f.d.getElementById('tripBudgetForm'),form);assert.equal(f.root.querySelector('[data-travel-video-poster]'),image);assert.equal(details.open,true);assert.equal(own.open,true);
  assert.equal(f.w.localStorage.getItem(calculatorDraftKey),draft);assert.equal(f.calculator().snapshot(),null);
  f.edit('tripTravelers','3');assert.equal(f.calculator().snapshot()!.total,1275660);assert.equal(f.calculator().snapshot()!.totalLow,704940);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
});

test('valid preboot edits and disabled/read-only flags survive the existing source handoff without a mount write',t=>{
  const f=fixture(t,{setup(w){const d=w.document,people=d.getElementById('tripTravelers')as HTMLInputElement;people.value='3';people.readOnly=true;people.focus();(d.getElementById('tripTravelStyle')as HTMLSelectElement).disabled=true;}});
  assert.equal(f.field('tripTravelers').value,'3');assert.equal((f.field('tripTravelers')as HTMLInputElement).readOnly,true);assert.equal(f.field('tripTravelStyle').disabled,true);assert.equal(f.d.activeElement,f.field('tripTravelers'));
  assert.equal(f.w.localStorage.getItem(calculatorDraftKey),null);assert.deepEqual(f.writes,[]);
});

test('inline form event commands serialize exactly once and refresh never writes a draft',t=>{
  const f=fixture(t),writes:string[]=[],native=f.w.Storage.prototype.setItem;
  f.w.Storage.prototype.setItem=function(key,value){writes.push(key);native.call(this,key,value);};
  f.edit('tripTravelers','2');assert.deepEqual(writes,[calculatorDraftKey]);f.locale('jp');f.locale('en');assert.deepEqual(writes,[calculatorDraftKey]);
  act(()=>f.d.getElementById('tripBuildOwnBtn')!.click());act(()=>f.d.getElementById('tripOpenSelectedRouteBtn')!.click());assert.deepEqual(f.calls,['build','custom']);
});

test('inline save panel retains its actual button and focus through unauthenticated async status updates',async t=>{
  const f=fixture(t),button=f.d.getElementById('tripSaveAccountBtn')as HTMLButtonElement;button.focus();act(()=>button.click());await flush();f.locale('jp');
  assert.equal(f.d.getElementById('tripSaveAccountBtn'),button);assert.equal(f.d.activeElement,button);assert.equal(button.disabled,false);assert.equal(f.d.querySelector('.tb-account-save a')!.getAttribute('href'),'account.html?continue=trip');
  assert.deepEqual(f.reads,[]);assert.deepEqual(f.writes,[]);
});

test('the same account controller still requires explicit review; cancel never writes and confirm saves once',async t=>{
  const f=fixture(t,{authenticated:true}),button=f.d.getElementById('tripSaveAccountBtn')as HTMLButtonElement;
  act(()=>button.click());await flush();const dialog=f.d.querySelector<HTMLDialogElement>('.trip-save-dialog')!;assert.ok(dialog.open);assert.equal(f.writes.length,0);assert.ok(f.keys.includes('trip-account-review'));
  f.locale('jp');assert.equal(f.d.querySelector('.trip-save-dialog'),dialog);act(()=>dialog.querySelector<HTMLButtonElement>('.btn-secondary')!.click());await flush();assert.equal(f.writes.length,0);
  act(()=>button.click());await flush();act(()=>f.d.querySelector<HTMLButtonElement>('.trip-save-dialog .btn-primary')!.click());await flush();assert.equal(f.writes.length,1);assert.equal(f.writes[0]!.itemKey,'personal:travel');assert.equal(f.d.getElementById('tripSaveAccountBtn'),button);
  assert.equal(f.d.querySelector('.tb-account-save [role="status"]')!.textContent,tripAccountCopy.jp.done);
});

test('removing a content owner clears only its own part and stale renders cannot restore it',t=>{
  const f=fixture(t,{widgets:false}),target=f.d.querySelector<HTMLElement>('[data-travel-account-host]')!;let disposed=0;
  const channel=f.content!.join('account',target,()=>disposed++);assert.ok(channel);act(()=>{assert.equal(channel.render(createElement('button',{id:'owned-account'},'Owned')),true);});assert.ok(f.d.getElementById('owned-account'));
  act(()=>channel.owner.retire());assert.equal(disposed,1);assert.equal(f.d.getElementById('owned-account'),null);assert.equal(f.content!.read().account,undefined);assert.equal(channel.render('late'),false);assert.equal(f.shell.active(),true);
});

test('composition refuses duplicate groups, foreign/detached scopes and its own root without extra owners',t=>{
  const f=fixture(t,{widgets:false}),target=f.d.querySelector<HTMLElement>('[data-travel-account-host]')!,api=f.content!,foreign=new JSDOM('<div></div>');t.after(()=>foreign.window.close());
  const first=api.join('account',target,()=>{});assert.ok(first);assert.equal(api.join('account',target,()=>{}),null);assert.equal(api.join('calculator',api.root,()=>{}),null);
  assert.equal(api.join('landing',foreign.window.document.querySelector('div')!,()=>{}),null);assert.equal(api.join('landing',f.d.createElement('div'),()=>{}),null);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
});

test('failed or throwing parent paint restores the presentation snapshot and never corrupts a later render',t=>{
  const f=fixture(t,{widgets:false}),channel=f.content!.join('account',f.d.querySelector<HTMLElement>('[data-travel-account-host]')!,()=>{})!,before=f.content!.read();
  f.setPaint('false');assert.equal(channel.render('rejected'),false);assert.equal(f.content!.read(),before);f.setPaint('throw');assert.throws(()=>channel.render('broken'),/Paint rejected/);assert.equal(f.content!.read(),before);
  f.setPaint('');act(()=>{assert.equal(channel.render('accepted'),true);});assert.equal(f.content!.read().account,'accepted');
});

test('reentrant publishing is rejected before changing the active snapshot',t=>{
  const f=fixture(t,{widgets:false}),channel=f.content!.join('account',f.d.querySelector<HTMLElement>('[data-travel-account-host]')!,()=>{})!;let nested:boolean|undefined;
  f.onPaint(()=>{nested=channel.render('nested');});act(()=>channel.render('outer'));assert.equal(nested,false);assert.equal(f.content!.read().account,'outer');f.onPaint(null);
});

test('bfcache keeps the same composition and controls; full navigation retires every child once',t=>{
  const f=fixture(t),api=f.content!,input=f.field('tripTravelers'),snapshot=api.read();act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true})));
  assert.equal(readTravelComposition(f.d),api);assert.equal(api.read(),snapshot);assert.equal(f.field('tripTravelers'),input);assert.equal(f.calculator().active(),true);
  act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false})));assert.equal(api.active(),false);assert.equal(readTravelComposition(f.d),null);assert.equal(f.calculator().active(),false);assert.equal(f.landing().active(),false);assert.equal(f.account().active(),false);assert.equal(f.d.querySelector('[data-travel-react-root]'),null);
  act(()=>api.retire());assert.equal(api.join('account',f.root,()=>{}),null);
});

test('detaching the real main retires the composition without recreating HTML or leaving a second root',async t=>{
  const f=fixture(t),api=f.content!;f.root.remove();await flush();assert.equal(api.active(),false);assert.equal(f.calculator().active(),false);assert.equal(f.currency().active(),false);assert.equal(Boolean(f.d.querySelector('[data-travel-react-root]')),false);
});

test('detaching the page host also retires the outside currency cohort and blocks late events',async t=>{
  const f=fixture(t),api=f.content!,draft=f.w.localStorage.getItem(calculatorDraftKey);api.root.remove();await flush();
  assert.equal(api.active(),false);assert.equal(f.currency().active(),false);assert.equal(f.account().active(),false);assert.equal(f.landing().active(),false);
  act(()=>f.w.dispatchEvent(new f.w.Event('languageChanged')));assert.equal(f.calculator().selectRoute('golden-10'),false);assert.equal(f.w.localStorage.getItem(calculatorDraftKey),draft);assert.equal(Boolean(f.d.querySelector('[data-travel-react-root]')),false);
});

test('one throwing child disposer does not prevent other owners or composed DOM from being cleaned',t=>{
  const f=fixture(t,{widgets:false}),api=f.content!,disposed:string[]=[];
  const first=api.join('calculator',f.d.getElementById('tripBudgetForm')!,()=>{disposed.push('calculator');throw Error('Dispose rejected');})!;
  const second=api.join('account',f.d.querySelector<HTMLElement>('[data-travel-account-host]')!,()=>{disposed.push('account');})!;
  act(()=>{first.render(createElement('button',{id:'owned-calc'},'Calc'));second.render(createElement('button',{id:'owned-account'},'Account'));});
  act(()=>assert.throws(()=>api.retire(),AggregateError));assert.deepEqual(disposed,['calculator','account']);assert.equal(first.owner.active(),false);assert.equal(second.owner.active(),false);
  assert.deepEqual(Object.keys(api.read()),[]);assert.equal(Boolean(f.d.getElementById('owned-calc')),false);assert.equal(Boolean(f.d.getElementById('owned-account')),false);
});

test('retiring during a parent paint cannot report success or resurrect an old snapshot',t=>{
  const f=fixture(t,{widgets:false}),api=f.content!,channel=api.join('account',f.d.querySelector<HTMLElement>('[data-travel-account-host]')!,()=>{})!;
  f.onPaint(()=>{f.onPaint(null);api.retire();});act(()=>assert.equal(channel.render(createElement('button',{id:'not-retained'},'No')),false));
  assert.equal(api.active(),false);assert.deepEqual(Object.keys(api.read()),[]);assert.equal(Boolean(f.d.getElementById('not-retained')),false);
});

test('cleanup preserves a later namespace replacement instead of deleting or overwriting it',t=>{
  const f=fixture(t),replacement=Object.freeze({foreign:true});Object.defineProperty(f.w,'JSGTravelComposition',{value:replacement,configurable:true});assert.equal(readTravelComposition(f.d),null);
  act(()=>f.shell.retire());assert.equal(Reflect.get(f.w,'JSGTravelComposition'),replacement);
});

test('foreign composition namespace fails before native control handoff and is not overwritten',t=>{
  const dom=new JSDOM(source,{url:'https://example.test/travel.html'}),w=dom.window,d=w.document,globals:{key:string;descriptor:PropertyDescriptor|undefined}[]=[];
  for(const[key,value]of Object.entries({window:w,document:d,HTMLElement:w.HTMLElement,Node:w.Node,IS_REACT_ACT_ENVIRONMENT:true})){globals.push({key,descriptor:Object.getOwnPropertyDescriptor(globalThis,key)});Object.defineProperty(globalThis,key,{configurable:true,value});}
  t.after(()=>{w.close();for(const{key,descriptor}of globals.reverse()){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}});
  const original=d.querySelector('main'),people=d.getElementById('tripTravelers'),foreign=Object.freeze({foreign:true});
  Object.defineProperty(w,'JSGTravelComposition',{value:foreign,configurable:false});let result;
  act(()=>{result=bindTravelShell(d,{language:()=>'ru',translate:key=>legacyMessages.ru[key],state:()=>({mode:'',activeRoute:false}),compose:(root,paint)=>createTravelComposition(root,paint,runtime)},runtime);});
  assert.equal(result,null);assert.equal(d.querySelector('main'),original);assert.equal(d.getElementById('tripTravelers'),people);assert.equal(Reflect.get(w,'JSGTravelComposition'),foreign);assert.equal(d.querySelector('[data-travel-react-root]'),null);
});
