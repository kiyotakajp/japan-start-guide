import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { familyIds, familyCases, familyCostFields, familyAmount, familyCostSummary, familySources } from '../frontend/guide/family-life';
import { filterPlannerIds } from '../frontend/guide/planning-documents';
import { savePlannerTasks } from '../frontend/guide/practical-api';
import { isGuideId } from '../frontend/guide/content';

test('family scenarios are localized, sourced and have bounded stable task keys', () => {
  for (const id of familyIds) {
    const c=familyCases[id];
    assert.ok(c.facts.length>=3);assert.ok(c.tasks.length>0 && c.tasks.length<=12);
    assert.equal(new Set(c.tasks.map(t=>t.key)).size,c.tasks.length);
    for(const lang of ['ru','en','jp'] as const) {
      assert.ok(c.title[lang] && c.intro[lang] && c.caution[lang] && c.meaning[lang]);
      for(const fact of c.facts) {assert.ok(fact.title[lang] && fact.text[lang]);assert.ok(fact.sources.length);}
      for(const t of c.tasks) {assert.match(t.key,/^[a-z0-9-]{1,40}$/);assert.ok(`${c.title[lang]}: ${t.title[lang]}`.length<=200);}
    }
  }
  for(const source of Object.values(familySources)) assert.match(new URL(source.url).hostname,/(?:^|\.)(?:go\.jp|lg\.jp)$/);
});
test('content distinguishes 2026 tax reforms, health coverage and conditional benefits',()=>{
  const spouse=familyCases.spouse.facts.map(f=>f.text.en).join(' ');
  assert.match(spouse,/1 December 2026/);assert.match(spouse,/1,360,000/);assert.match(spouse,/1 October 2026/);assert.match(spouse,/not a cash payment/);
  const child=familyCases.child.facts.map(f=>f.text.en).join(' ');
  assert.match(child,/15 days/);assert.match(child,/Paid every two months/);assert.match(child,/not universally free meals/);
  assert.match(familyCases.overseas.facts[0]!.text.en,/Spouse deductions follow separate rules/);
  assert.match(familyCases.overseas.facts[2]!.text.en,/does not gain coverage merely/);
});
test('family tool is discoverable in relevant filters but not unrelated visa categories',()=>{
  for(const query of ['семья','ребёнок','страхование','spouse','扶養']) assert.ok(filterPlannerIds(query,'all').includes('family-life'));
  for(const category of ['arrival','work','practical'] as const) assert.ok(filterPlannerIds('',category).includes('family-life'));
  assert.ok(filterPlannerIds('','visa','family').includes('family-life'));
  assert.ok(!filterPlannerIds('','visa','study').includes('family-life'));
  assert.ok(!filterPlannerIds('','visa','permanent').includes('family-life'));
  for(const id of ['visa-family','tax-calendar','insurance-pension','money-from-russia']) assert.ok(isGuideId(id));
});
test('costs keep blanks unknown and explicit zero valid; reject ambiguous and unsafe amounts',()=>{
  for(const value of ['',undefined,'  ']) assert.equal(familyAmount(value),null);
  for(const value of ['-1','1.5','1e3','10,000','Infinity','NaN','10000001','١٢٣','<script>']) assert.equal(familyAmount(value),'invalid');
  assert.equal(familyAmount('0'),0);assert.equal(familyAmount(' 2500 '),2500);assert.equal(familyAmount('10000000'),10000000);
  assert.deepEqual(familyCostSummary({}),{monthly:null,once:null,filled:0,invalid:[],complete:false});
  assert.deepEqual(familyCostSummary({housing:'100000',food:'50000',setup:'20000',reserve:'30000'}),{monthly:150000,once:50000,filled:4,invalid:[],complete:false});
  const all=Object.fromEntries(familyCostFields.map(f=>[f.key,'0']));assert.equal(familyCostSummary(all).complete,true);assert.equal(familyCostSummary(all).monthly,0);
  assert.equal(familyCostSummary({housing:'-1',food:'50000'}).monthly,null);
});

const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'https://guide.example/guide.html',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
const w=dom.window;
for(const key of ['window','document','Node','HTMLElement','HTMLInputElement','Event','MouseEvent','FormData','StorageEvent','navigator'] as const) Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true,writable:true});
Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w)});
w.matchMedia=()=>Object.assign(new w.EventTarget(),{matches:false,media:'',onchange:null,addListener(){},removeListener(){}});
w.HTMLElement.prototype.scrollIntoView=function(){};
const {render,cleanup,fireEvent,act}=await import('@testing-library/react');
const originalFetch=globalThis.fetch;
afterEach(()=>{cleanup();w.localStorage.clear();w.history.replaceState(null,'','/guide.html');globalThis.fetch=originalFetch;Object.defineProperty(w.navigator,'clipboard',{value:undefined,configurable:true});});
function open(){w.history.replaceState(null,'','/guide.html#family-life');return render(<App page="guide"/>);}
const buttonName='Добавить семейный план в мои дела';

test('opening is read-only; checklist marks are scoped and survive scenario / language changes',()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;throw Error('unexpected');};const v=open();
  const first=familyCases.spouse.tasks[0]!.title.ru;
  fireEvent.click(v.getByRole('checkbox',{name:first}));
  fireEvent.click(v.getByRole('button',{name:/Ребёнок в Японии/}));
  assert.equal(v.container.querySelectorAll('input[type=checkbox]:checked').length,0);
  assert.equal(w.document.activeElement?.id,'family-case-title');
  fireEvent.click(v.getByRole('button',{name:/Супруг \/ супруга/}));
  assert.equal((v.getByRole('checkbox',{name:first}) as HTMLInputElement).checked,true);
  fireEvent.click(v.getByRole('button',{name:'English'}));
  assert.equal((v.getByRole('checkbox',{name:familyCases.spouse.tasks[0]!.title.en}) as HTMLInputElement).checked,true);
  fireEvent.click(v.getByRole('button',{name:'日本語'}));assert.ok(v.getByRole('heading',{name:'家族のチェックリスト'}));
  assert.equal(v.container.querySelectorAll('input[type=file],input[type=password]').length,0);assert.equal(calls,0);
});
test('budget uses native input, no network, clear action and shared household values',()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;throw Error('unexpected');};const v=open();
  assert.equal(v.getByTestId('family-monthly').textContent,'—');
  const housing=v.container.querySelector('#family-cost-housing')!;
  fireEvent.input(housing,{target:{value:'100000'}});fireEvent.input(v.container.querySelector('#family-cost-setup')!,{target:{value:'25000'}});
  assert.equal(v.getByTestId('family-first').textContent?.replace(/\s/g,''),'¥125000');
  fireEvent.click(v.getByRole('button',{name:/Родственник за границей/}));assert.equal((housing as HTMLInputElement).value,'100000');
  fireEvent.input(housing,{target:{value:'-1'}});assert.ok(v.getByRole('alert'));assert.equal(housing.getAttribute('aria-invalid'),'true');assert.equal(v.getByTestId('family-first').textContent,'—');
  fireEvent.click(v.getByRole('button',{name:'Очистить расчёт'}));assert.equal((housing as HTMLInputElement).value,'');assert.equal(v.queryByRole('alert'),null);assert.equal(calls,0);
});
test('save sends only task titles and marks with CSRF; identities are stable across languages',async()=>{
  const writes:{items:{itemKey:string;title:string;completed:boolean;dueDate:null}[]}[]=[];
  globalThis.fetch=async(path,init)=>{
    if(String(path)==='/api/auth/me')return new Response(JSON.stringify({user:{id:1},csrfToken:'test-token'}));
    assert.equal(path,'/api/checklist-items/import');assert.equal((init?.headers as Record<string,string>)['X-CSRF-Token'],'test-token');writes.push(JSON.parse(String(init?.body)));return new Response('{}');
  };
  const v=open();fireEvent.click(v.getByRole('checkbox',{name:familyCases.spouse.tasks[0]!.title.ru}));
  fireEvent.input(v.container.querySelector('#family-cost-housing')!,{target:{value:'123456'}});
  await act(async()=>fireEvent.click(v.getByRole('button',{name:buttonName})));
  assert.equal(writes.length,1);assert.equal(writes[0]!.items.length,6);assert.equal(writes[0]!.items[0]!.completed,true);
  assert.ok(writes[0]!.items.every(t=>t.itemKey.startsWith('family-life-spouse:') && t.dueDate===null));
  assert.doesNotMatch(JSON.stringify(writes),/123456|"message":|"costs":/);
  for(const item of writes[0]!.items) assert.deepEqual(Object.keys(item).sort(),['category','completed','dueDate','itemKey','title']);
  fireEvent.click(v.getByRole('button',{name:'English'}));await act(async()=>fireEvent.click(v.getByRole('button',{name:'Add family plan to my tasks'})));
  assert.deepEqual(writes[0]!.items.map(t=>t.itemKey),writes[1]!.items.map(t=>t.itemKey));
  assert.match(v.container.textContent!,/Existing tasks and completion marks were preserved/);
});
test('save failures and account limits never report success',async()=>{
  for(const status of [401,500,409]) {
    globalThis.fetch=async(path)=>String(path)==='/api/auth/me'?new Response(status===401?'{}':JSON.stringify({user:{id:1},csrfToken:'token'}),{status:status===401?401:200}):new Response(JSON.stringify({error:{code:status===409?'SAVED_LIMIT_REACHED':'ERROR'}}),{status});
    const v=open();await act(async()=>fireEvent.click(v.getByRole('button',{name:buttonName})));
    assert.doesNotMatch(v.container.querySelector('.family-plan .planning-status')!.textContent!,/Добавлено/);
    assert.match(v.container.querySelector('.family-plan .planning-status')!.textContent!,status===401?/Войди/:/Не удалось/);v.unmount();
  }
});
test('synchronous busy lock prevents duplicate writes and scope switching during save',async()=>{
  let resolve!:(r:Response)=>void,calls=0;globalThis.fetch=async()=>{calls++;return new Promise<Response>(r=>{resolve=r;});};
  const v=open(),button=v.getByRole('button',{name:buttonName});fireEvent.click(button);fireEvent.click(button);assert.equal(calls,1);
  assert.equal((v.container.querySelector('.family-choice') as HTMLFieldSetElement).disabled,true);
  assert.ok([...v.container.querySelectorAll<HTMLInputElement>('input[type=checkbox]')].every(i=>i.disabled));
  await act(async()=>resolve(new Response('{}',{status:401})));assert.equal((v.container.querySelector('.family-choice') as HTMLFieldSetElement).disabled,false);
});
test('Japanese template is copied only explicitly, with a manual fallback',async()=>{
  let text='';Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async(t:string)=>{text=t;}},configurable:true});
  const v=open();
  // Let the route's scheduled initial heading focus finish before testing clipboard fallback focus.
  await act(async()=>{await new Promise<void>(resolve=>w.requestAnimationFrame(()=>resolve()));});
  assert.equal(text,'');await act(async()=>fireEvent.click(v.getByRole('button',{name:'Скопировать японский текст'})));assert.equal(text,familyCases.spouse.message);
  fireEvent.click(v.getByRole('button',{name:/Родственник за границей/}));
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async()=>{throw Error('denied');}},configurable:true});
  await act(async()=>fireEvent.click(v.getByRole('button',{name:'Скопировать японский текст'})));
  assert.match(v.container.querySelector('.family-message .planning-status')!.textContent!,/вручную/);assert.equal(w.document.activeElement?.id,'family-message');
});
test('family account scopes reject unknown cases before any requests',async()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;return new Response('{}',{status:401});};
  const t={key:'test',title:'Test',dueDate:'',completed:false};
  for(const scope of ['family-life','family-life-parents','family-life-spouse:extra'])assert.equal(await savePlannerTasks(scope,[t]),'failed');
  assert.equal(calls,0);
  for(const id of familyIds)assert.equal(await savePlannerTasks(`family-life-${id}`,[t]),'login');
  assert.equal(calls,3);
});
