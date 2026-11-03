import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { createHash } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { act } from 'react';
import type { Language } from '../frontend/lib/i18n';
import type { ChecklistItem } from '../frontend/route/route-save-payload';
import { calculateTripBudget, normalizeTripBudget } from '../frontend/route/trip-budget-model';
import type { TripRates, TripRoute } from '../frontend/route/trip-budget-model';
import { tripAccountCopy } from '../frontend/travel/trip-account-copy';
import { readPreviousTrip, readTripSnapshot, readTripTasks, describeTrip, prepareTripAccountItem } from '../frontend/travel/trip-account-model';
import type { PreviousTrip, TripSaveItem } from '../frontend/travel/trip-account-model';
import type { TripAccountApi } from '../frontend/travel/trip-account-binding';

const bootstrap=new JSDOM('<!doctype html><body></body>');
Object.defineProperty(globalThis,'window',{value:bootstrap.window,configurable:true});Object.defineProperty(globalThis,'document',{value:bootstrap.window.document,configurable:true});
const runtime=await import('../frontend/travel-view');
const {bindTripAccount}=await import('../frontend/travel/trip-account-binding');bootstrap.window.close();
// The real task provider also registers an unrelated afterprint listener.
const scope:Record<string,unknown>={addEventListener(){}};scope.window=scope;
for(const file of ['assets/js/trip-rates.js','assets/js/guide-catalog.js','assets/js/trip-plan.js'])runInNewContext(await readFile(file,'utf8'),scope);
const rates=scope.JSGTripRates as TripRates,catalog=scope.JSGGuideCatalog as {routes:TripRoute[]},taskModel=scope.JSGTripPlan as {tasks:(language:Language)=>ChecklistItem[]};
const models={calculate:(value:unknown)=>calculateTripBudget(value,{},rates,{JSGGuideCatalog:catalog}),normalize:(value:unknown)=>normalizeTripBudget(value,{},rates,{JSGGuideCatalog:catalog})};
const trip=(overrides:Record<string,unknown>={})=>models.calculate({days:8,start:'2027-04-05',end:'2027-04-12',travelers:3,routeId:'golden-10',country:'russia',origin:'moscow',arrival:'tokyo',city:'tokyo',housing:'business',style:'standard',transport:'regional',reserve:30000,extra:0,...overrides});
const clone=<T,>(value:T):T=>JSON.parse(JSON.stringify(value)) as T;
const prior=():PreviousTrip=>({id:'22222222-2222-4222-8222-222222222222',title:'Old <img src=x onerror=alert(1)>',metadata:{goal:'travel',answers:{travelStyle:'food',privateNote:'Keep my note',tripPlan:{funds:123000}},extra:{keep:['all','metadata']}}});
const flush=async()=>{await act(async()=>{await new Promise(setImmediate);});};
function deferred<T>(){let resolve!:(value:T)=>void,reject!:(error:unknown)=>void;const promise=new Promise<T>((yes,no)=>{resolve=yes;reject=no;});return{promise,resolve,reject};}
const html=await readFile('travel.html','utf8');

function fixture(t:TestContext,overrides:Partial<TripAccountApi>={},setup:(w:JSDOM['window'])=>void=()=>{}){
  const dom=new JSDOM(html,{url:'https://example.test/travel.html',pretendToBeVisual:true}),w=dom.window,d=w.document;
  const changes:{key:string;descriptor:PropertyDescriptor|undefined}[]=[],errors:unknown[]=[],writes:{item:TripSaveItem;expected:PreviousTrip|null}[]=[],imports:ChecklistItem[][]=[];
  for(const [key,value]of Object.entries({window:w,document:d,HTMLElement:w.HTMLElement,Node:w.Node,navigator:w.navigator,IS_REACT_ACT_ENVIRONMENT:true})){
    changes.push({key,descriptor:Object.getOwnPropertyDescriptor(globalThis,key)});Object.defineProperty(globalThis,key,{configurable:true,value});
  }
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.addEventListener('error',event=>errors.push(event.error));w.localStorage.setItem('customJapanPlaces','[kept map data');setup(w);
  let current:unknown=trip(),language:Language='ru',reads=0,taskCalls=0;
  const account:TripAccountApi={ready:Promise.resolve(true),findPersonalRoute:async()=>{reads++;return null;},saveConfirmedTrip:async(item,expected)=>{writes.push(clone({item,expected}));return{ok:true};},saveChecklistItems:async items=>{imports.push(clone(items));return true;},...overrides};
  const root=d.getElementById('tripBudgetCalculator')!;
  const ports={account,models,snapshot:()=>current,tasks:(lang:Language)=>{taskCalls++;return taskModel.tasks(lang);},language:()=>language};
  let binding!:NonNullable<ReturnType<typeof bindTripAccount>>;act(()=>{binding=bindTripAccount(root,ports,runtime)!;});assert.ok(binding);
  t.after(async()=>{act(()=>binding.retire());await new Promise(setImmediate);assert.deepEqual(errors,[]);assert.equal(w.localStorage.getItem('customJapanPlaces'),'[kept map data');w.close();for(const{key,descriptor}of changes.reverse()){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}});
  const button=()=>{const node=d.getElementById('tripSaveAccountBtn');assert.ok(node instanceof w.HTMLButtonElement);return node;};
  const dialog=()=>{const node=root.querySelector<HTMLDialogElement>('.trip-save-dialog');assert.ok(node);return node;};
  const click=(selector:string)=>act(()=>{const node=root.querySelector<HTMLButtonElement>(selector);assert.ok(node,selector);node.click();});
  const start=async()=>{act(()=>button().click());await flush();};
  const confirm=async()=>{click('.trip-save-dialog .btn-primary');await flush();};
  const status=()=>root.querySelector('[role="status"][aria-live="polite"]')!.textContent!;
  return{w,d,root,binding,ports,account,writes,imports,button,dialog,click,start,confirm,status,reads:()=>reads,taskCalls:()=>taskCalls,
    change(value:unknown,notify=true){current=value;if(notify)act(()=>w.dispatchEvent(new w.Event('jsg:trip-budget-updated')));},
    language(lang:Language){language=lang;act(()=>w.dispatchEvent(new w.Event('languageChanged')));}};
}

test('all account-save translations exactly match the legacy copy, with complete English/Japanese messages',()=>{
  assert.equal(createHash('sha256').update(JSON.stringify(tripAccountCopy)).digest('hex'),'5615b84134cce76ab630571bba7723cd23e78982cc97cbd89298e1fd6b90039a');
  for(const language of ['ru','en','jp'] as const){assert.deepEqual(Object.keys(tripAccountCopy[language]),Object.keys(tripAccountCopy.ru));for(const value of Object.values(tripAccountCopy[language])){assert.ok(value);if(language!=='ru')assert.doesNotMatch(value,/[А-Яа-яЁё]/);}}
});

test('payload uses the exact reviewed trip, prior funding/answers and original account identities without recomputing prices',()=>{
  const source=trip(),previous=prior(),before=clone(previous),item=prepareTripAccountItem(source,previous,'ru',models,'2026-11-03T00:00:00.000Z');
  assert.equal(describeTrip(null,'en'),'—');assert.match(describeTrip(source,'ru'),/8 дн\. · 3 чел\./);
  assert.equal(item.itemType,'route');assert.equal(item.itemKey,'personal:travel');assert.equal(item.title,'Моя поездка · 8 дн. · 3 чел.');
  assert.equal(item.metadata.url,'personal-route.html?saved=travel#result');assert.equal(item.metadata.source,'travel-calculator');assert.equal(item.metadata.generatedAt,'2026-11-03T00:00:00.000Z');
  assert.equal(item.metadata.answers.travelStyle,'food');assert.equal(item.metadata.answers.companions,'unknown');assert.equal(item.metadata.answers.privateNote,'Keep my note');
  assert.equal(item.metadata.answers.budget,123000);assert.equal((item.metadata.answers.tripPlan as Record<string,unknown>).funds,123000);
  const restored=models.calculate(item.metadata.answers.tripPlan);assert.equal(restored.total,source.total);assert.equal(restored.totalLow,source.totalLow);assert.deepEqual(clone(restored.lines),clone(source.lines));assert.deepEqual(previous,before);
  const fresh=prepareTripAccountItem(trip({travelers:1,city:'ishigaki'}),null,'jp',models);assert.equal(fresh.metadata.answers.companions,'solo');assert.equal(fresh.metadata.answers.city,'any');assert.equal(fresh.metadata.answers.budget,null);
});

test('saved-record and current-snapshot readers detach mutable data and reject unreadable or invalid records',()=>{
  const source=prior(),read=readPreviousTrip(source)!;source.title='Changed later';(source.metadata.extra as {keep:string[]}).keep.push('later');assert.notEqual(read.title,source.title);assert.deepEqual((read.metadata.extra as {keep:string[]}).keep,['all','metadata']);
  assert.equal(readPreviousTrip(null),null);for(const value of [undefined,[],{}, {id:'',title:'x',metadata:{}},{id:'x',title:'x',metadata:[]}])assert.throws(()=>readPreviousTrip(value));
  const model=trip(),copy=readTripSnapshot(model)!;copy.state.country='changed';assert.equal(model.state.country,'russia');
  for(const value of [null,{},[],{...model,total:NaN},{...model,totalLow:model.total!+1},{...model,days:61},{...model,travelers:0},{...model,invalid:['dates']},{...model,state:{...model.state,travelers:2}},{...model,state:{...model.state,country:{}}}])assert.equal(readTripSnapshot(value),null);
});

test('shared task records keep their canonical five identities and reject malformed, duplicate or executable data',()=>{
  const raw=taskModel.tasks('jp'),tasks=readTripTasks(raw);assert.deepEqual(clone(tasks),clone(raw));assert.equal(tasks.length,5);
  for(const [index,item]of tasks.entries())assert.equal(item.itemKey,`personal-route:travel:trip:v1:${index+1}`);
  tasks[0]!.title='Changed';assert.notEqual(tasks[0]!.title,raw[0]!.title);
  for(const bad of [null,{},[],[raw[0],raw[0]],[{...raw[0],completed:'yes'}],[{...raw[0],dueDate:'<img>'}],[{...raw[0],title:'x'.repeat(181)}]])assert.throws(()=>readTripTasks(bad));
});

test('initial mount, refresh and locale changes are presentation-only; repeated mounts never duplicate the panel/root',t=>{
  const f=fixture(t),button=f.button();for(const lang of ['en','jp','ru']as const)f.language(lang);
  act(()=>assert.equal(bindTripAccount(f.root,f.ports,runtime),f.binding));assert.equal(f.button(),button);assert.equal(f.root.querySelectorAll('.tb-account-save').length,1);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
  assert.equal(f.reads(),0);assert.deepEqual(f.writes,[]);assert.deepEqual(f.imports,[]);
});

test('one explicit confirmation saves exactly one captured estimate and imports only canonical preparation tasks',async t=>{
  const f=fixture(t);await f.start();act(()=>f.button().click());assert.equal(f.reads(),1);assert.equal(f.writes.length,0);assert.equal(f.dialog().open,true);assert.equal(f.d.activeElement?.textContent,'Отмена');
  await f.confirm();assert.equal(f.writes.length,1);assert.equal(f.writes[0]!.expected,null);assert.equal(f.writes[0]!.item.title,'Моя поездка · 8 дн. · 3 чел.');assert.deepEqual(f.imports[0],clone(taskModel.tasks('ru')));
  assert.match(f.status(),/шаги подготовки сохранены/);assert.equal(f.button().disabled,true);assert.equal(f.root.querySelector('.tb-account-save a')!.getAttribute('href'),'account.html?route=travel#overview');assert.equal(f.d.activeElement,f.root.querySelector('.tb-account-save a'));await f.start();assert.equal(f.writes.length,1);
});

for(const kind of ['button','escape','native-close']as const)test(`review cancellation through ${kind} never writes and restores the save action`,async t=>{
  const f=fixture(t);await f.start();const node=f.dialog();
  act(()=>{if(kind==='button')node.querySelector<HTMLButtonElement>('.btn-secondary')!.click();else if(kind==='escape')node.dispatchEvent(new f.w.Event('cancel',{cancelable:true}));else node.close();});await flush();
  assert.equal(f.root.querySelector('.trip-save-dialog'),null);assert.deepEqual(f.writes,[]);assert.deepEqual(f.imports,[]);assert.equal(f.button().disabled,false);assert.equal(f.d.activeElement,f.button());
});

test('replacement review escapes old titles, keeps the exact prior CAS snapshot and retains dialog identity/focus on translation',async t=>{
  const previous=prior(),expected=clone(previous),f=fixture(t,{findPersonalRoute:async()=>previous});await f.start();const dialog=f.dialog(),cancel=dialog.querySelector<HTMLButtonElement>('.btn-secondary')!;
  assert.equal(dialog.querySelector('img'),null);assert.match(dialog.textContent!,/Old <img/);previous.title='Unreviewed mutation';
  for(const lang of ['en','jp']as const){f.language(lang);assert.equal(f.dialog(),dialog);assert.equal(dialog.querySelector('.btn-secondary'),cancel);assert.equal(f.d.activeElement,cancel);}
  assert.match(dialog.textContent!,/Old <img/);await f.confirm();assert.deepEqual(f.writes[0]!.expected,expected);assert.match(f.writes[0]!.item.title,/旅行/);assert.equal(f.writes[0]!.item.metadata.answers.budget,123000);
});

test('guest readiness offers only the original sign-in/return link, never reads or writes private account data',async t=>{
  const f=fixture(t,{ready:Promise.resolve(false)});await f.start();assert.match(f.status(),/Войди/);assert.equal(f.reads(),0);assert.equal(f.root.querySelector('.trip-save-dialog'),null);assert.deepEqual(f.writes,[]);assert.deepEqual(f.imports,[]);assert.equal(f.root.querySelector('.tb-account-save a')!.getAttribute('href'),'account.html?continue=trip');
});

for(const kind of ['offline','undefined','malformed']as const)test(`a ${kind} prior-record read cannot fall through to a new-record write`,async t=>{
  const f=fixture(t,{findPersonalRoute:async()=>{if(kind==='offline')throw Error('offline');return kind==='undefined'?undefined:{id:'x',title:'x',metadata:[]};}});await f.start();assert.match(f.status(),/Для защиты/);assert.equal(f.root.querySelector('.trip-save-dialog'),null);assert.deepEqual(f.writes,[]);assert.deepEqual(f.imports,[]);
});

for(const code of ['AUTH_REQUIRED','SAVED_ROUTE_CONFLICT','SAVED_LIMIT_REACHED','OTHER','THROW','MALFORMED'])test(`a ${code} save result is retryable and cannot appear as success or import tasks`,async t=>{
  let calls=0;const f=fixture(t,{saveConfirmedTrip:async()=>{calls++;if(code==='THROW')throw Error('offline');return code==='MALFORMED'?{ok:'yes'}:{ok:false,code};}});await f.start();await f.confirm();assert.equal(calls,1);assert.equal(f.imports.length,0);assert.ok(f.status());assert.doesNotMatch(f.status(),/шаги подготовки сохранены/);assert.equal(f.button().disabled,false);
  if(code==='AUTH_REQUIRED')assert.equal(f.root.querySelector('.tb-account-save a')!.getAttribute('href'),'account.html?continue=trip');
});

test('partial task saves retry the same tasks without another account overwrite or review',async t=>{
  let calls=0;const sent:ChecklistItem[][]=[];const f=fixture(t,{saveChecklistItems:async items=>{sent.push(clone(items));return++calls>1;}});await f.start();await f.confirm();assert.equal(f.writes.length,1);assert.match(f.status(),/Поездка сохранена, но/);assert.match(f.button().textContent!,/Добавить шаги/);
  f.language('jp');await f.start();assert.equal(f.reads(),1);assert.equal(f.writes.length,1);assert.equal(f.root.querySelector('.trip-save-dialog'),null);assert.deepEqual(sent[0],sent[1]);assert.equal(f.button().disabled,true);
});

test('a failing task provider after a confirmed route write remains a task-only retry, never another overwrite',async t=>{
  const f=fixture(t);let calls=0;f.ports.tasks=lang=>{if(++calls===1)throw Error('tasks unavailable');return taskModel.tasks(lang);};await f.start();await f.confirm();assert.equal(f.writes.length,1);assert.match(f.status(),/Поездка сохранена, но/);assert.equal(f.imports.length,0);
  await f.start();assert.equal(f.writes.length,1);assert.equal(f.reads(),1);assert.equal(f.imports.length,1);assert.match(f.status(),/шаги подготовки сохранены/);
});

test('changed calculator state during review invalidates confirmation without losing the new input',async t=>{
  const f=fixture(t);await f.start();const dialog=f.dialog(),next=trip({travelers:2});f.change(next);assert.equal(f.dialog(),dialog);assert.match(dialog.textContent!,/3 чел/);await f.confirm();assert.deepEqual(f.writes,[]);assert.deepEqual(f.imports,[]);assert.match(f.status(),/Параметры изменены/);
});

test('a state change while the confirmed write is in flight reports the saved older estimate, not the current estimate',async t=>{
  const gate=deferred<unknown>(),sent:TripSaveItem[]=[];const f=fixture(t,{saveConfirmedTrip:(item)=>{sent.push(clone(item));return gate.promise;}});await f.start();f.click('.trip-save-dialog .btn-primary');await flush();f.change(trip({travelers:2}));
  await act(async()=>{gate.resolve({ok:true});await new Promise(setImmediate);});assert.equal(sent.length,1);assert.equal((sent[0]!.metadata.answers.tripPlan as Record<string,unknown>).travelers,3);assert.match(f.status(),/предыдущий расчёт/);assert.equal(f.button().disabled,false);assert.equal(f.imports.length,1);
});

test('changes after success clear only save feedback and require a new explicit review',async t=>{
  const f=fixture(t);await f.start();await f.confirm();f.change(trip({travelers:2}));assert.equal(f.button().disabled,false);assert.match(f.status(),/Параметры изменены/);assert.equal(f.writes.length,1);await f.start();assert.equal(f.reads(),2);assert.ok(f.dialog());assert.equal(f.writes.length,1);
});

test('a changed snapshot without a budget event cannot silently reuse a partial task retry for another trip',async t=>{
  const f=fixture(t,{saveChecklistItems:async()=>false});await f.start();await f.confirm();f.change(trip({travelers:2}),false);await f.start();assert.equal(f.writes.length,1);assert.equal(f.reads(),1);assert.match(f.status(),/Параметры изменены/);await f.start();assert.equal(f.reads(),2);assert.ok(f.dialog());
});

for(const stage of ['auth','read','review','write','tasks']as const)test(`retirement during ${stage} rejects late callbacks, follow-up writes, dialogs and false success`,async t=>{
  const ready=deferred<unknown>(),read=deferred<unknown>(),write=deferred<unknown>(),tasks=deferred<boolean>();let finds=0,writes=0,imports=0;
  const f=fixture(t,{ready:stage==='auth'?ready.promise:Promise.resolve(true),findPersonalRoute:()=>{finds++;return stage==='read'?read.promise:Promise.resolve(null);},saveConfirmedTrip:()=>{writes++;return stage==='write'?write.promise:Promise.resolve({ok:true});},saveChecklistItems:()=>{imports++;return stage==='tasks'?tasks.promise:Promise.resolve(true);}});
  await f.start();if(stage==='write'||stage==='tasks'){f.click('.trip-save-dialog .btn-primary');await flush();}
  act(()=>f.binding.retire());const before={finds,writes,imports};await act(async()=>{ready.resolve(true);read.resolve(null);write.resolve({ok:true});tasks.resolve(true);await new Promise(setImmediate);});
  assert.deepEqual({finds,writes,imports},before);assert.equal(f.root.querySelector('.tb-account-save,.trip-save-dialog'),null);assert.equal(f.binding.active(),false);assert.equal(f.binding.refresh(),false);assert.equal(bindTripAccount(f.root,f.ports,runtime),null);
});

test('bfcache keeps an open modal; a full navigation cancels it and retires the tree without saving',async t=>{
  const f=fixture(t);await f.start();const dialog=f.dialog();act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true})));assert.equal(f.dialog(),dialog);assert.equal(f.binding.active(),true);
  act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false})));await flush();assert.equal(f.binding.active(),false);assert.equal(f.root.querySelector('.trip-save-dialog'),null);assert.deepEqual(f.writes,[]);assert.deepEqual(f.imports,[]);assert.equal(f.d.querySelector('[data-travel-react-root]'),null);
});

test('hidden, inert, disabled, detached and forged controls cannot approve or start a save',async t=>{
  const f=fixture(t),button=f.button();for(const attr of ['hidden','inert']){f.root.setAttribute(attr,'');act(()=>button.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true})));f.root.removeAttribute(attr);}
  button.disabled=true;act(()=>button.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true})));button.disabled=false;await flush();assert.equal(f.reads(),0);
  await f.start();const confirm=f.dialog().querySelector<HTMLButtonElement>('.btn-primary')!;confirm.disabled=true;act(()=>confirm.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true})));confirm.disabled=false;
  const forged=f.d.createElement('button');forged.className='btn btn-primary';f.dialog().append(forged);act(()=>forged.click());forged.remove();assert.equal(f.writes.length,0);
  f.root.remove();act(()=>confirm.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true})));await flush();assert.equal(f.binding.active(),false);assert.equal(f.writes.length,0);
});

test('missing modal support or a throwing close API cannot leave the UI locked or produce a confirmed write',async t=>{
  const f=fixture(t,{},w=>{w.HTMLDialogElement.prototype.showModal=function(){throw Error('unavailable');};});await f.start();assert.equal(f.button().disabled,false);assert.match(f.status(),/Не удалось/);assert.equal(f.root.querySelector('.trip-save-dialog'),null);assert.deepEqual(f.writes,[]);
  f.w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};f.w.HTMLDialogElement.prototype.close=function(){throw Error('cannot close');};await f.start();await f.confirm();assert.equal(f.button().disabled,false);assert.match(f.status(),/Не удалось/);assert.deepEqual(f.writes,[]);
});

test('invalid snapshots focus the current invalid field without reading or saving the account',async t=>{
  const f=fixture(t);f.change(null);const people=f.d.getElementById('tripTravelers')!;people.setAttribute('aria-invalid','true');await f.start();assert.equal(f.d.activeElement,people);assert.match(f.status(),/Исправь/);assert.equal(f.reads(),0);assert.deepEqual(f.writes,[]);
});

test('account retirement leaves another client and its native draft/focus alive in the same React tree',async t=>{
  const f=fixture(t),host=f.d.createElement('div');f.d.body.append(host);const sibling=runtime.joinTravelTree(host,()=>{})!;assert.ok(sibling);
  act(()=>sibling.render(runtime.createPortal(runtime.createElement('input',{defaultValue:''}),host)));const input=host.querySelector('input')!;input.value='Kept';input.focus();
  act(()=>f.binding.retire());assert.equal(f.d.activeElement,input);assert.equal(input.value,'Kept');assert.equal(sibling.active(),true);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);act(()=>sibling.retire());
});

test('missing prerequisites do not modify native content or create another account panel',t=>{
  const f=fixture(t),root=f.d.createElement('section');root.textContent='Keep native UI';f.d.body.append(root);const before=root.outerHTML;
  assert.equal(bindTripAccount(root,f.ports,runtime),null);assert.equal(root.outerHTML,before);assert.equal(bindTripAccount(root,{...f.ports,account:null}as unknown as typeof f.ports,runtime),null);assert.equal(root.outerHTML,before);assert.equal(f.root.querySelectorAll('.tb-account-save').length,1);
});

test('an authentication readiness rejection is handled without private reads, writes or a locked button',async t=>{
  const f=fixture(t,{ready:Promise.reject(Error('session unavailable'))});await f.start();assert.equal(f.reads(),0);assert.deepEqual(f.writes,[]);assert.deepEqual(f.imports,[]);assert.equal(f.button().disabled,false);assert.match(f.status(),/Не удалось/);
});

test('detaching the scoped page while authentication is pending prevents a late account read or write',async t=>{
  const ready=deferred<unknown>(),f=fixture(t,{ready:ready.promise});await f.start();f.root.remove();await act(async()=>{ready.resolve(true);await new Promise(setImmediate);});assert.equal(f.reads(),0);assert.deepEqual(f.writes,[]);assert.deepEqual(f.imports,[]);assert.equal(f.binding.active(),false);
});
