import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {arrivalModel} from '../frontend/account/arrival-model';
import type {ArrivalRoute,ArrivalTask,ArrivalState} from '../frontend/account/arrival-model';
import type {AccountArrival,ArrivalAccountState,ArrivalBudgetContext,ArrivalPorts} from '../frontend/account/arrival-contract';
import type {Language} from '../frontend/lib/preferences';
import {visitorTerms} from '../frontend/visitor/data';
import {visitorReadingText} from '../frontend/visitor/readings';
import {enhanceVisitorContent} from '../frontend/visitor/enhancements';

const source=readFileSync('assets/js/arrival-model.js','utf8')+'\n'+readFileSync('assets/js/account-arrival.js','utf8');
const original=JSON.parse(readFileSync('test/helpers/account-arrival-original.json','utf8')) as {base:string;cases:{lang:Language;kind:Kind;hash:string}[];offline:{lang:Language;privateDetails:boolean;hash:string}[]};
type Kind='empty'|'preparation'|'study'|'work'|'travel'|'partial';
type Browser=Window & typeof globalThis & {accountState:ArrivalAccountState;currentLanguage:Language;plannerUi:{view:string};
  accountT:(key:string)=>string;formatDate:(date:string)=>string;setPlannerView:(value:string)=>void;
  JSGArrival:typeof arrivalModel;JSGAccountArrival:AccountArrival;
  JSGAccountRoute:{currentBudget:()=>ArrivalBudgetContext|null;selectRoute:(key:string)=>void};
  JSGGuideCatalog:{cityLabel:(city:unknown)=>unknown;campusName:(school:{name?:string})=>string|undefined;campusUrl:(school:{url?:string})=>string|undefined};
  JSGStudyPlan:{schools:()=>{id:string;name:string;url:string}[]};
  accountApi:ArrivalPorts['api'];updateChecklistItem:ArrivalPorts['updateTask'];renderChecklist:()=>void;
};
const tick=async()=>{for(let i=0;i<4;i++)await new Promise(setImmediate);};
function semantic(node:Node):unknown {
  if(node.nodeType===3)return node.textContent;if(node.nodeType!==1)return null;
  const e=node as HTMLElement,field=['INPUT','TEXTAREA','SELECT'].includes(e.tagName),control=e as HTMLInputElement;
  const attrs=Array.from(e.attributes).filter(a=>!['selected','checked','value','data-account-arrival-owned'].includes(a.name)).map(a=>[a.name,a.value]).sort((a,b)=>a[0]!.localeCompare(b[0]!));
  return[e.localName,attrs,...(field?[{value:control.value,...(control.type==='checkbox'?{checked:control.checked}:{}),disabled:control.disabled}]:[]),...(e.tagName==='TEXTAREA'?[]:Array.from(e.childNodes,semantic))];
}
const hash=(value:unknown)=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex');
function fixture(t:TestContext,kind:Kind='study',language:Language='ru'){
  const dom=new JSDOM('<main><h1 id="plannerViewTitle"></h1><p id="plannerViewDescription"></p><section id="view-overview"><div id="accountArrival"></div></section></main>',{url:'https://example.test/account.html',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window as unknown as Browser,d=w.document;
  const errors:unknown[]=[],calls:{path:string;method?:string;body?:unknown}[]=[],downloads:Blob[]=[],revoked:string[]=[];
  w.Date=class extends Date{constructor(value?:string|number){super(value??'2026-11-04T12:00:00.000Z');}} as DateConstructor;
  const goal=kind==='work'||kind==='travel'?kind:'study';
  const route:ArrivalRoute={id:'22222222-2222-4222-8222-222222222222',itemType:'route',itemKey:'personal:'+goal,title:'Synthetic route',metadata:{goal,answers:{city:'Osaka'}},arrivalState:{enabled:!['empty','preparation'].includes(kind),arrivalDate:'2026-01-01',accommodationAddress:'Synthetic address',schoolAddress:'Synthetic campus',contactNote:'Synthetic contact'},arrivalVersion:2};
  w.accountState={user:{id:'owner'},savedItems:[route],checklistItems:[]};w.currentLanguage=language;w.plannerUi={view:'overview'};w.accountT=key=>key;w.formatDate=x=>x;w.confirm=()=>true;
  w.setPlannerView=view=>{w.plannerUi.view=view;};w.JSGGuideCatalog={cityLabel:x=>x,campusName:school=>school.name,campusUrl:school=>school.url};w.JSGStudyPlan={schools:()=>[{id:'isi',name:'Synthetic school',url:'https://school.example/'}]};
  let selected=route.itemKey,contextEmpty=kind==='empty';
  w.JSGAccountRoute={currentBudget:()=>{const item=w.accountState.savedItems.find(item=>item.itemKey===selected);return contextEmpty||!item?null:{route:item,a:{city:'Osaka'},study:goal==='study',state:{city:'Osaka',school:'isi'},work:goal==='work'?{state:{city:'Osaka'}}:null,trip:goal==='travel'?{state:{city:'Osaka'}}:null};},selectRoute:key=>{selected=key;w.JSGAccountArrival.render();}};
  if(kind==='partial')w.accountState.checklistItems=[{id:'one',category:'arrival',itemKey:`arrival-v1:${route.id}:settle`,title:'Synthetic edited task',completed:true,dueDate:'2026-11-01'}];
  const server={state:structuredClone(route.arrivalState) as ArrivalState,version:2,tasks:structuredClone(w.accountState.checklistItems)};
  let response:ArrivalPorts['api']=async(path,options)=>{
    if(path.endsWith('/arrival')&&options?.method==='PATCH'){const body=options.body as {arrivalState:ArrivalState;arrivalVersion:number};if(body.arrivalVersion!==server.version)throw Object.assign(Error('Stale'),{code:'ARRIVAL_CONFLICT'});server.state=structuredClone(body.arrivalState);server.version++;return{savedItem:{arrivalState:structuredClone(server.state),arrivalVersion:server.version}};}
    if(path.endsWith('/arrival'))return{arrivalState:structuredClone(server.state),arrivalVersion:server.version};
    if(path.endsWith('/import')){const body=options!.body as{items:ArrivalTask[]};for(const item of body.items)if(!server.tasks.some(old=>old.itemKey===item.itemKey))server.tasks.push({...structuredClone(item),id:`task-${server.tasks.length}`});return{};}
    if(path==='/api/checklist-items')return{checklistItems:structuredClone(server.tasks)};
    throw Error('Unexpected API: '+path);
  };
  w.accountApi=(path,options)=>{calls.push({path,...options});return response(path,options);};w.renderChecklist=()=>w.JSGAccountArrival.render();
  w.updateChecklistItem=async(id,changes)=>{const task=w.accountState.checklistItems.find(task=>task.id===id)!;Object.assign(task,changes);w.renderChecklist();return true;};
  w.Blob=Blob;w.URL.createObjectURL=blob=>{assert.ok(blob instanceof Blob);downloads.push(blob);return`blob:test-${downloads.length}`;};w.URL.revokeObjectURL=url=>{revoked.push(url);};w.HTMLAnchorElement.prototype.click=function(){};
  w.addEventListener('error',event=>errors.push(event.error));let closed=false;
  const close=()=>{if(closed)return;closed=true;w.JSGAccountArrival?.retire();dom.window.close();};t.after(()=>{close();assert.deepEqual(errors,[]);});
  w.eval(source);w.JSGAccountArrival.render();
  const field=(name:string)=>d.querySelector<HTMLInputElement|HTMLTextAreaElement>(`[name="${name}"]`)!;
  const input=(name:string,value:string,bubbles=true)=>{const node=field(name);node.value=value;node.dispatchEvent(new w.Event('input',{bubbles}));return node;};
  const press=async(key:string)=>{d.querySelector<HTMLButtonElement>(`[data-arrival-focus="${key}"]`)!.click();await tick();};
  const submit=async()=>{d.querySelector('form')!.dispatchEvent(new w.Event('submit',{cancelable:true}));await tick();};
  return{w,d,route,server,calls,downloads,revoked,field,input,press,submit,close,errors,respond:(handler:ArrivalPorts['api'])=>{response=handler;},setEmpty:(value:boolean)=>{contextEmpty=value;}};
}

test('the real compiled React arrival view matches all 18 original DOM variants and six original offline files',t=>{
  assert.equal(original.base,'84814a39f1f1287bc0a207414899861d8ab4249f');assert.equal(original.cases.length,18);assert.equal(original.offline.length,6);
  for(const item of original.cases){const f=fixture(t,item.kind,item.lang);assert.equal(hash(Array.from(f.d.getElementById('accountArrival')!.childNodes,semantic)),item.hash,`${item.lang}/${item.kind}`);assert.equal(f.calls.length,0);f.close();}
  for(const item of original.offline){const f=fixture(t,'study',item.lang);assert.equal(hash(f.w.JSGArrival.offlineDocument(f.w.JSGAccountArrival.currentModel()!,item.privateDetails,new Date('2026-11-04T12:00:00.000Z'))),item.hash);f.close();}
});

test('typed and compiled arrival models share the canonical copy, templates and bounded normalization',t=>{
  const f=fixture(t);for(const language of ['ru','en','jp'])assert.deepEqual(JSON.parse(JSON.stringify(f.w.JSGArrival.copy(language))),arrivalModel.copy(language));
  for(const value of [null,{},false,{enabled:true,arrivalDate:'2026-02-30',contactNote:'x'.repeat(601),schoolAddress:4},{enabled:true,arrivalDate:'2024-02-29'}])assert.deepEqual(JSON.parse(JSON.stringify(f.w.JSGArrival.normalize(value))),arrivalModel.normalize(value));
  const model=f.w.JSGAccountArrival.currentModel()!;assert.deepEqual(JSON.parse(JSON.stringify(f.w.JSGArrival.tasks(model.route,'en'))),JSON.parse(JSON.stringify(arrivalModel.tasks(model.route,'en'))));
  assert.equal(f.w.JSGArrival.https('https://user:pass@example.com/'),null);assert.equal(f.w.JSGArrival.validDate('2026-02-30'),false);assert.equal(f.w.JSGArrival.validDate('2024-02-29'),true);assert.equal(f.calls.length,0);
});

test('native fields retain identity, focus, selection and non-bubbling edits through locale and task refreshes',async t=>{
  const f=fixture(t),input=f.input('accommodationAddress','Unfinished input',false),note=f.input('contactNote','Private draft',false),date=f.field('arrivalDate');note.focus();note.setSelectionRange(3,7);
  for(const language of ['en','jp','ru'] as const){f.w.currentLanguage=language;f.w.JSGAccountArrival.render();assert.equal(f.field('accommodationAddress'),input);assert.equal(f.field('contactNote'),note);assert.equal(f.field('arrivalDate'),date);assert.equal(f.d.activeElement,note);assert.equal(note.selectionStart,3);assert.equal(note.selectionEnd,7);assert.equal(note.value,'Private draft');}
  await f.press('add-tasks');assert.equal(f.field('contactNote'),note);assert.equal(note.value,'Private draft');await f.submit();assert.equal(f.server.state.accommodationAddress,'Unfinished input');assert.equal(f.server.state.contactNote,'Private draft');
});

test('malformed successful replies do not replace saved state, clear drafts or announce a false save',async t=>{
  const f=fixture(t),before=JSON.stringify(f.route),input=f.input('contactNote','Keep this draft');f.respond(async()=>({savedItem:{arrivalState:{enabled:true},arrivalVersion:3}}));await f.submit();
  assert.equal(JSON.stringify(f.route),before);assert.equal(f.field('contactNote'),input);assert.equal(input.value,'Keep this draft');assert.match(f.d.querySelector('[role="alert"]')!.textContent!,/Не удалось/);
});

test('an older save reply cannot overwrite a newer confirmed arrival version',async t=>{
  const f=fixture(t);f.input('contactNote','My new draft');let release:(value:unknown)=>void=()=>assert.fail('Request was not started');f.respond(()=>new Promise(resolve=>{release=resolve;}));
  f.d.querySelector('form')!.dispatchEvent(new f.w.Event('submit',{cancelable:true}));f.route.arrivalVersion=5;f.route.arrivalState={...f.server.state,contactNote:'New confirmed state'};
  release({savedItem:{arrivalState:{...f.server.state,contactNote:'Old response'},arrivalVersion:3}});await tick();assert.equal(f.route.arrivalVersion,5);assert.equal((f.route.arrivalState as ArrivalState).contactNote,'New confirmed state');assert.equal(f.field('contactNote').value,'My new draft');assert.match(f.d.querySelector('[role="alert"]')!.textContent!,/другом устройстве/);
});

test('late writes cannot revive a removed route or restore private data after account replacement',async t=>{
  const f=fixture(t);f.input('contactNote','PRIVATE OLD OWNER');let release:(value:unknown)=>void=()=>assert.fail('No save');f.respond(()=>new Promise(resolve=>{release=resolve;}));
  f.d.querySelector('form')!.dispatchEvent(new f.w.Event('submit',{cancelable:true}));f.w.JSGAccountArrival.reset();f.w.accountState.user={id:'another-owner'};f.w.accountState.savedItems=[];f.w.JSGAccountArrival.render();
  release({savedItem:{arrivalState:{...f.server.state,contactNote:'PRIVATE OLD OWNER'},arrivalVersion:3}});await tick();assert.doesNotMatch(f.d.body.textContent!,/PRIVATE OLD OWNER/);assert.equal(f.w.accountState.savedItems.length,0);assert.equal(f.w.JSGAccountArrival.currentModel(),null);
});

test('bfcache retains one root and controls; full navigation retires commands, listeners, requests and private state',async t=>{
  const f=fixture(t),field=f.input('contactNote','Retained across bfcache');f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));f.w.JSGAccountArrival.render();assert.equal(f.field('contactNote'),field);assert.equal(field.value,'Retained across bfcache');
  const button=f.d.querySelector<HTMLButtonElement>('[data-arrival-focus="mode"]')!;f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));assert.equal(f.w.JSGAccountArrival.active(),false);assert.equal(f.d.getElementById('accountArrival')!.textContent,'');assert.equal(f.w.JSGAccountArrival.currentModel(),null);
  button.click();f.w.JSGAccountArrival.render();f.w.dispatchEvent(new f.w.PageTransitionEvent('pageshow',{persisted:true}));await tick();assert.equal(f.calls.length,0);assert.equal(f.d.getElementById('accountArrival')!.textContent,'');
  const detached=fixture(t);detached.d.getElementById('accountArrival')!.remove();await tick();assert.equal(detached.w.JSGAccountArrival.active(),false);assert.equal(detached.w.JSGAccountArrival.currentModel(),null);assert.equal(detached.calls.length,0);
});

test('readonly, inert and disabled controls cannot mutate drafts or dispatch saved-item writes',async t=>{
  const f=fixture(t),field=f.field('contactNote');field.readOnly=true;f.input('contactNote','Not an authorized edit',false);const button=f.d.querySelector<HTMLButtonElement>('[data-arrival-focus="mode"]')!;
  f.d.getElementById('accountArrival')!.setAttribute('inert','');button.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true}));assert.equal(f.calls.length,0);f.d.getElementById('accountArrival')!.removeAttribute('inert');
  button.disabled=true;button.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true}));assert.equal(f.calls.length,0);await f.submit();assert.equal(f.server.state.contactNote,'Synthetic contact');
});

test('conflict reload is explicit and replaces an unsaved draft only after confirmation',async t=>{
  const f=fixture(t);f.input('contactNote','Unsaved conflict text');f.server.version=3;f.server.state.contactNote='Confirmed account text';await f.submit();f.w.confirm=()=>false;const count=f.calls.length;await f.press('reload');assert.equal(f.calls.length,count);assert.equal(f.field('contactNote').value,'Unsaved conflict text');
  f.w.confirm=()=>true;await f.press('reload');assert.equal(f.field('contactNote').value,'Confirmed account text');assert.equal(f.route.arrivalVersion,3);
});

test('offline downloads use only confirmed values, require per-export opt-in and release local object URLs',async t=>{
  const f=fixture(t);f.input('contactNote','UNSAVED SECRET');await f.press('download');assert.doesNotMatch(await f.downloads[0]!.text(),/Synthetic address|Synthetic contact|UNSAVED SECRET/);
  f.d.querySelector<HTMLInputElement>('#arrivalIncludePrivate')!.checked=true;await f.press('download');const html=await f.downloads[1]!.text();assert.match(html,/Synthetic address/);assert.match(html,/Synthetic contact/);assert.doesNotMatch(html,/UNSAVED SECRET/);assert.equal(f.d.querySelector<HTMLInputElement>('#arrivalIncludePrivate')!.checked,false);
  const copied=new JSDOM(html);t.after(()=>copied.window.close());assert.equal(copied.window.document.querySelectorAll('script,img,iframe,form,link,object').length,0);assert.match(copied.window.document.querySelector('meta[http-equiv="Content-Security-Policy"]')!.getAttribute('content')!,/default-src 'none'/);
  f.w.JSGAccountArrival.reset();assert.deepEqual(f.revoked,['blob:test-1','blob:test-2']);assert.equal(f.calls.length,0);
});

test('confirmed reload accepts the existing empty initial-state GET contract without treating partial PATCH replies as saved',async t=>{
  const f=fixture(t);f.input('contactNote','Keep until explicit reload');f.respond(async(_path,options)=>{if(options?.method==='PATCH')throw Object.assign(Error('Conflict'),{code:'ARRIVAL_CONFLICT'});return{arrivalState:{},arrivalVersion:0};});
  await f.submit();assert.equal(f.field('contactNote').value,'Keep until explicit reload');await f.press('reload');assert.equal(f.d.getElementById('view-overview')!.dataset.arrived,'false');assert.equal(f.d.querySelector('form'),null);assert.deepEqual(JSON.parse(JSON.stringify(f.route.arrivalState)),arrivalModel.normalize({}));
});

test('a malformed task list never replaces confirmed tasks, loses form text or reports successful import',async t=>{
  const f=fixture(t,'partial'),before=JSON.stringify(f.w.accountState.checklistItems);f.input('contactNote','Keep the private draft');f.respond(async path=>path.endsWith('/import')?{}:{checklistItems:[{id:'bad',category:'arrival',title:4,completed:false}]});
  await f.press('add-tasks');assert.equal(JSON.stringify(f.w.accountState.checklistItems),before);assert.equal(f.field('contactNote').value,'Keep the private draft');assert.match(f.d.querySelector('[role="alert"]')!.textContent!,/Не удалось/);
});

test('Japanese readings remain declarative inside the account root and native decoration cannot rewrite its children',t=>{
  const f=fixture(t,'partial'),task=f.w.accountState.checklistItems[0]!;task.title='在留カード';f.route.title='日本語学校';f.w.JSGAccountArrival.render();
  const host=f.d.getElementById('accountArrival')!,input=f.field('contactNote');assert.ok(host.hasAttribute('data-summary-root'));assert.match(host.querySelector('option')!.textContent!,/nihongo gakkō/);assert.equal(host.querySelectorAll('.visitor-term-original').length,1);
  const native=f.d.createElement('p');native.textContent='在留カード';f.d.querySelector('main')!.append(native);
  const enhancement=enhanceVisitorContent(f.d.querySelector('main')!,{language:()=>f.w.currentLanguage,price:()=>'Convert',open(){assert.fail('Reading must not open a price dialog');},active:f.w.JSGAccountArrival.active});t.after(enhancement.dispose);
  const before=host.innerHTML;enhancement.refresh();assert.equal(host.innerHTML,before);assert.equal(native.querySelectorAll('.visitor-term').length,1);
  for(const language of ['jp','en','ru'] as const){f.w.currentLanguage=language;f.w.JSGAccountArrival.render();enhancement.refresh();assert.equal(f.field('contactNote'),input);assert.equal(host.querySelectorAll('.visitor-term-original').length,language==='jp'?0:1);}
  assert.equal(task.title,'在留カード');assert.equal(f.route.title,'日本語学校');enhancement.dispose();assert.equal(f.calls.length,0);
});

test('the shared reading projection retains every old longest-term boundary and existing-reading rule',()=>{
  const pattern=new RegExp(`(?<![\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー])(?:${Object.keys(visitorTerms).sort((a,b)=>b.length-a.length).join('|')})(?![\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}ー])`,'gu');
  for(const term of Object.keys(visitorTerms))for(const text of [term,`Before ${term} after`,`${term} (${visitorTerms[term]})`,`${term}語`,`${term} ${term}`])for(const language of ['ru','en','jp'] as const){
    const old=language==='jp'?text:text.replace(pattern,(word,offset:number)=>text.slice(offset+word.length).startsWith(` (${visitorTerms[word]})`)?word:`${word} (${visitorTerms[word]})`);
    assert.equal(visitorReadingText(text,language),old);
  }
});
