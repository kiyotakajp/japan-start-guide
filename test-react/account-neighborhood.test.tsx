import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {readStudyFixtureFile} from '../test/helpers/study-budget-source.js';
import {createNeighborhoodModel} from '../frontend/account/neighborhood-model';
import type {CampusDirectoryEntry,NeighborhoodModel} from '../frontend/account/neighborhood-model';
import type {AccountNeighborhood} from '../frontend/account/neighborhood-contract';
import type {AccountReactRuntime} from '../frontend/account/runtime';
import type {ArrivalRoute} from '../frontend/account/arrival-model';
import type {Language} from '../frontend/lib/preferences';
import {enhanceVisitorContent} from '../frontend/visitor/enhancements';

const sources=await Promise.all(['guide-catalog','institution-data','college-data','school-profiles','study-plan','campus-access','school-neighborhood-model'].map(name=>readStudyFixtureFile(new URL(`../assets/js/${name}.js`,import.meta.url),'utf8')));
const runtime=['arrival-model','account-arrival','account-neighborhood'].map(name=>readFileSync(`assets/js/${name}.js`,'utf8')).join('\n;\n');
const original=JSON.parse(readFileSync('test/helpers/account-neighborhood-original.json','utf8')) as {base:string;cases:{lang:Language;kind:Kind;hash:string}[]};
type Kind='empty'|'single'|'multiple'|'manual'|'continuation'|'next'|'multiroute'|'imports';
type TestRoute=ArrivalRoute & {itemType:'route';itemKey:string;metadata:{goal:string;answers:{languagePath:string|undefined;studyPlan:{school:string;city:string;months:number;start:string;continuation?:{enabled:boolean;type:string;school:string;city:string}}}};arrivalState?:{schoolAddress?:string;accommodationAddress?:string}};
interface State {user:{id:string}|null;savedItems:TestRoute[]}
type Browser=Window & typeof globalThis & {fixture:{state:State;lang:(value:Language)=>void};JSGAccountNeighborhood:AccountNeighborhood;JSGAccountReact:AccountReactRuntime;JSGCampusAccess:readonly CampusDirectoryEntry[];JSGSchoolNeighborhood:NeighborhoodModel};
const route=(school='language-0',city='Osaka',id='route-1',goal='study'):TestRoute=>({id,itemType:'route',itemKey:'personal:'+goal,title:'Synthetic '+goal,metadata:{goal,answers:{languagePath:goal==='study'?undefined:'school',studyPlan:{school,city,months:12,start:'2028-04'}}}});
function semantic(node:Node):unknown {
  if(node.nodeType===3)return node.textContent;if(node.nodeType!==1)return null;
  const element=node as HTMLElement,field=['INPUT','TEXTAREA','SELECT'].includes(element.tagName),control=element as HTMLInputElement;
  const attrs=Array.from(element.attributes).filter(a=>!['selected','checked','value'].includes(a.name)).map(a=>[a.name,a.value]).sort((a,b)=>a[0]!.localeCompare(b[0]!));
  return[element.localName,attrs,...(field?[{value:control.value,disabled:control.disabled}]:[]),...Array.from(element.childNodes,semantic)];
}
function fixture(t:TestContext,kind:Kind='single',lang:Language='ru'){
  const dom=new JSDOM('<main id="schoolNeighborhood"></main>',{url:'https://example.test/account.html#neighborhood',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window as unknown as Browser,d=w.document,errors:unknown[]=[],navigation:{href:string;rel:string;target:string;policy:string}[]=[],confirmations:string[]=[],writes:unknown[][]=[];
  w.addEventListener('error',event=>errors.push(event.error));
  w.eval(`const translations={ru:{},en:{},jp:{}};let currentLanguage=${JSON.stringify(lang)};const accountState={user:{id:'synthetic-owner'},savedItems:[]};let selectedKey='personal:study';\n${sources.join('\n;\n')}\n;window.JSGAccountRoute={currentBudget:()=>({route:accountState.savedItems.find(r=>r.itemKey===selectedKey)||accountState.savedItems[0]}),displayTitle:r=>r.title,selectRoute:key=>{selectedKey=key;JSGAccountNeighborhood.render();}};function setPlannerView(){JSGAccountNeighborhood.render();}\n${runtime}\nwindow.fixture={state:accountState,lang:value=>{currentLanguage=value;JSGAccountNeighborhood.render();}};`);
  const item=kind==='manual'?route('language-3','Tokyo'):kind==='multiple'?route('language-0','Tokyo'):route();
  if(['continuation','next'].includes(kind))item.metadata.answers.studyPlan.continuation={enabled:true,type:'college',school:'college-0',city:'Kyoto'};
  if(kind==='imports')item.arrivalState={schoolAddress:'Synthetic confirmed campus, Osaka, Japan',accommodationAddress:'Synthetic home, Osaka, Japan'};
  w.fixture.state.savedItems=kind==='empty'?[]:[item];if(kind==='multiroute')w.fixture.state.savedItems.push(route('language-3','Tokyo','route-2','move'));
  let consent=false;w.confirm=message=>{confirmations.push(String(message));return consent;};
  d.addEventListener('click',event=>{const anchor=(event.target as Element).closest?.('a');if(anchor){event.preventDefault();navigation.push({href:anchor.href,rel:anchor.rel,target:anchor.target,policy:anchor.referrerPolicy});}});
  w.fetch=(...args)=>{writes.push(args);throw Error('No network expected');};
  for(const storage of [w.localStorage,w.sessionStorage])Object.defineProperty(storage,'setItem',{value:()=>{throw Error('No storage expected');}});
  w.JSGAccountNeighborhood.render();
  const field=(key:string)=>d.querySelector<HTMLInputElement|HTMLSelectElement>(`[data-neighborhood-focus="${key}"]`)!;
  const button=(key:string)=>d.querySelector<HTMLButtonElement>(`[data-neighborhood-focus="${key}"]`)!;
  const change=(key:string,value:string,bubbles=true)=>{const input=field(key);input.value=value;input.dispatchEvent(new w.Event(input.tagName==='SELECT'?'change':'input',{bubbles}));return input;};
  if(kind==='next')change('stage','next:college-0:Kyoto');
  if(kind==='imports'){button('import-school').click();button('import-housing').click();}
  let closed=false;const close=()=>{if(closed)return;closed=true;w.JSGAccountNeighborhood.retire();dom.window.close();};t.after(()=>{close();assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);});
  return{w,d,item,field,button,change,host:d.getElementById('schoolNeighborhood')!,navigation,confirmations,writes,errors,consent:(value:boolean)=>{consent=value;},close};
}

test('the compiled shared React neighbourhood panel matches all 24 original RU/EN/JP DOM variants',t=>{
  assert.equal(original.base,'fd8e3d8a1d787edaa2192c926c760d59ed83302d');assert.equal(original.cases.length,24);
  for(const item of original.cases){const f=fixture(t,item.kind,item.lang),value=JSON.stringify(Array.from(f.host.childNodes,semantic));assert.equal(createHash('sha256').update(value).digest('hex'),item.hash,`${item.lang}/${item.kind}`);assert.equal(f.host.querySelectorAll('a[href*="google.com"]').length,0);f.close();}
});
test('typed model and compiled model share original copy, catalogue identities and map validation',t=>{
  const f=fixture(t),typed=createNeighborhoodModel(()=>f.w.JSGCampusAccess),compiled=f.w.JSGSchoolNeighborhood;
  for(const language of ['ru','en','jp'])assert.deepEqual(JSON.parse(JSON.stringify(typed.copy(language))),JSON.parse(JSON.stringify(compiled.copy(language))));
  for(const input of [null,{},'Tokyo','Kyoto Station, Japan','<img src=x>','https://evil.test','大阪市中央区南船場3-5-8 日本 &mode=evil #test','あ'.repeat(400)]){
    assert.equal(typed.address(input),compiled.address(input));for(const category of ['',...Object.keys(typed.categories),'__proto__',[],{}])assert.equal(typed.search(input,category),compiled.search(input,category));
    for(const mode of ['walking','transit','bicycling','driving',[],{}])assert.equal(typed.directions('Osaka Station, Japan',input,mode),compiled.directions('Osaka Station, Japan',input,mode));
  }
});
test('live native fields, focus, selection and non-bubbling input survive locale and gating updates',t=>{
  const f=fixture(t,'manual'),address=f.change('address','Synthetic campus, Tokyo, Japan',false),origin=f.change('origin','Synthetic home, Tokyo, Japan',false) as HTMLInputElement;
  origin.focus();origin.setSelectionRange(3,12);assert.equal(f.button('directions').disabled,false);
  for(const language of ['en','jp','ru'] as const){f.w.fixture.lang(language);assert.equal(f.field('origin'),origin);assert.equal(f.field('address'),address);assert.equal(f.d.activeElement,origin);assert.equal(origin.selectionStart,3);assert.equal(origin.selectionEnd,12);}
  f.change('origin','javascript:alert(1)');assert.equal(f.button('directions').disabled,true);assert.equal(f.d.querySelector('img'),null);
  const native=fixture(t,'continuation');native.change('campus','manual',false);assert.ok(native.field('address'));native.change('stage','next:college-0:Kyoto',false);assert.equal(native.field('campus').value,'');native.change('campus','kcg-ekimae',false);assert.equal(native.button('campus-map').disabled,false);
});
test('all map actions require their own exact confirmation and never retain private map URLs in DOM',t=>{
  const f=fixture(t,'imports');f.button('directions').click();assert.equal(f.navigation.length,0);assert.match(f.confirmations[0]!,/Synthetic home/);assert.match(f.confirmations[0]!,/Synthetic confirmed campus/);
  f.consent(true);for(const key of ['campus-map','nearby-atm','directions']){const before=f.confirmations.length;f.button(key).click();assert.equal(f.confirmations.length,before+1);assert.equal(f.host.querySelectorAll('a[href*="google.com"]').length,0);}
  assert.equal(f.navigation.length,3);for(const link of f.navigation){assert.equal(new URL(link.href).origin,'https://www.google.com');assert.equal(link.rel,'noopener noreferrer');assert.equal(link.target,'_blank');assert.equal(link.policy,'no-referrer');}
  assert.equal(new URL(f.navigation[2]!.href).searchParams.get('origin'),'Synthetic home, Osaka, Japan');
});
test('stage, route, city and user changes isolate drafts and deletion cannot revive private text',t=>{
  const f=fixture(t,'continuation'),before=JSON.stringify(f.w.fixture.state.savedItems);f.change('origin','First home, Osaka, Japan');f.change('stage','next:college-0:Kyoto');assert.equal(f.field('origin').value,'');f.change('origin','Second home, Kyoto, Japan');f.change('stage','first:language-0:Osaka');assert.equal(f.field('origin').value,'First home, Osaka, Japan');assert.equal(JSON.stringify(f.w.fixture.state.savedItems),before);
  f.item.metadata.answers.studyPlan.city='Kyoto';f.w.JSGAccountNeighborhood.render();f.item.metadata.answers.studyPlan.city='Osaka';f.w.JSGAccountNeighborhood.render();assert.equal(f.field('origin').value,'');
  f.change('origin','Private owner home, Osaka, Japan');f.w.fixture.state.user={id:'other-owner'};f.w.JSGAccountNeighborhood.render();assert.equal(f.field('origin').value,'');f.w.fixture.state.user=null;f.w.JSGAccountNeighborhood.render();assert.equal(f.host.textContent,'');
});
test('detached, hidden, inert, disabled and readonly controls cannot transmit or mutate address drafts',t=>{
  for(const attribute of ['hidden','inert','disabled','readonly']){const f=fixture(t,'imports'),control=f.button('directions'),before=f.confirmations.length;control.setAttribute(attribute,'');f.consent(true);control.click();assert.equal(f.confirmations.length,before);assert.equal(f.navigation.length,0);f.close();}
  const f=fixture(t,'imports'),old=f.button('directions');f.w.fixture.state.user={id:'new-owner'};f.w.JSGAccountNeighborhood.render();f.consent(true);old.click();assert.equal(f.confirmations.length,0);assert.equal(f.navigation.length,0);
  const input=f.field('origin');input.setAttribute('readonly','');f.change('origin','Blocked edit, Osaka, Japan');input.removeAttribute('readonly');f.consent(true);f.button('directions').click();assert.equal(f.navigation.length,0);
});
test('a session, route or stage change during the confirmation cannot transmit a stale private address',t=>{
  for(const scenario of ['user','route','stage'] as const){const f=fixture(t,'continuation');f.change('origin','Private home, Osaka, Japan');f.w.confirm=()=>{if(scenario==='user')f.w.fixture.state.user=null;else if(scenario==='route')f.w.fixture.state.savedItems=[];else f.item.metadata.answers.studyPlan.city='Kyoto';return true;};f.button('directions').click();assert.equal(f.navigation.length,0);f.close();}
});
test('imports are explicit, use current saved data, reset only native draft buffers and never alter saved records',t=>{
  const f=fixture(t);f.item.arrivalState={schoolAddress:'First saved campus, Osaka, Japan',accommodationAddress:'First saved home, Osaka, Japan'};f.w.JSGAccountNeighborhood.render();assert.equal(f.field('origin').value,'');
  f.item.arrivalState.accommodationAddress='Latest saved home, Osaka, Japan';f.button('import-housing').click();assert.equal(f.field('origin').value,'Latest saved home, Osaka, Japan');f.button('import-school').click();assert.equal(f.field('address').value,'First saved campus, Osaka, Japan');assert.equal(f.field('campus').value,'manual');assert.doesNotMatch(f.host.textContent,/Сверено с источником/);
  const before=JSON.stringify(f.w.fixture.state.savedItems);f.button('clear').click();assert.equal(f.field('origin').value,'');assert.equal(f.field('campus').value,'isi-osaka');assert.equal(JSON.stringify(f.w.fixture.state.savedItems),before);assert.match(f.host.textContent,/Черновики адресов очищены/);
});
test('single shared runtime is idempotent per document, rejects foreign documents and preserves bfcache controls',t=>{
  const f=fixture(t,'imports'),factory=f.w.JSGAccountReact.createNeighborhood;
  assert.equal(factory(f.d,f.w,{} as Parameters<typeof factory>[2]),f.w.JSGAccountNeighborhood);
  const foreign=new JSDOM('');try{assert.throws(()=>factory(foreign.window.document,f.w,{} as Parameters<typeof factory>[2]),/another document/);}finally{foreign.window.close();}
  const input=f.field('origin');f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));assert.equal(f.w.JSGAccountNeighborhood.active(),true);assert.equal(f.field('origin'),input);
  f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));assert.equal(f.w.JSGAccountNeighborhood.active(),false);assert.equal(f.host.textContent,'');assert.equal(factory(f.d,f.w,{} as Parameters<typeof factory>[2]),f.w.JSGAccountNeighborhood);f.w.JSGAccountNeighborhood.render();assert.equal(f.host.textContent,'');
});
test('host removal retires the exact root and stale handlers cannot recreate UI or send URLs',async t=>{
  const f=fixture(t,'imports'),old=f.button('directions');f.host.remove();await new Promise(setImmediate);assert.equal(f.w.JSGAccountNeighborhood.active(),false);f.consent(true);old.click();assert.equal(f.navigation.length,0);f.d.body.append(f.host);f.w.JSGAccountNeighborhood.render();assert.equal(f.host.textContent,'');
});
test('station searches use only the chosen verified campus and every category keeps fixed-origin encoded parameters',t=>{
  const f=fixture(t,'multiple');f.change('campus','isi-shinjuku-main');f.consent(true);const station=f.host.querySelector<HTMLButtonElement>('[data-neighborhood-focus^="station-"]')!;station.click();assert.equal(f.navigation.length,1);assert.match(new URL(f.navigation[0]!.href).searchParams.get('query')!,/Nishi-Shinjuku Station/);
  for(const category of Object.keys(f.w.JSGSchoolNeighborhood.categories)){f.button('nearby-'+category).click();const url=new URL(f.navigation.at(-1)!.href);assert.equal(url.origin,'https://www.google.com');assert.deepEqual([...url.searchParams.keys()].sort(),['api','query']);assert.equal(url.hash,'');}
  f.change('campus','manual');station.click();assert.equal(f.confirmations.length,7);
});
test('declarative Japanese readings share the original dictionary without a second native DOM writer',t=>{
  const f=fixture(t);f.item.title='日本語学校';f.w.fixture.state.savedItems.push(route('language-3','Tokyo','route-2','move'));f.w.JSGAccountNeighborhood.render();
  const legacy=f.d.createElement('p');legacy.textContent='日本語学校';f.d.body.append(legacy);const enhancer=enhanceVisitorContent(f.d.body,{language:()=> 'ru',price:()=>'',open:()=>{},active:()=>true}),before=f.host.innerHTML;t.after(enhancer.dispose);enhancer.refresh();assert.equal(f.host.innerHTML,before);assert.match(legacy.textContent!,/nihongo gakkō/);assert.match(f.field('route').textContent!,/nihongo gakkō/);enhancer.dispose();
});
