import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { fundingModes, fundingTitles, fundingIntros, fundingDocuments, fundingMismatches, fundingTasks, fundingSources, schoolQuestionText } from '../frontend/guide/study-funding';
import { filterPlannerIds, isPlannerId } from '../frontend/guide/planning-documents';
import { savePlannerTasks } from '../frontend/guide/practical-api';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {url:'https://guide.example/guide.html',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
const w = dom.window;
for(const key of ['window','document','Node','HTMLElement','HTMLInputElement','Event','MouseEvent','FormData','StorageEvent','navigator'] as const) Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true,writable:true});
Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w)});
w.matchMedia=()=>Object.assign(new w.EventTarget(),{matches:false,media:'',onchange:null,addListener(){},removeListener(){}});
w.HTMLElement.prototype.scrollIntoView=function(){};
const {render,cleanup,fireEvent,act}=await import('@testing-library/react');
const originalFetch=globalThis.fetch;
afterEach(()=>{cleanup();w.localStorage.clear();w.history.replaceState(null,'','/guide.html');globalThis.fetch=originalFetch;Object.defineProperty(w.navigator,'clipboard',{value:undefined,configurable:true});});
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
const open=(id='study-funding')=>{w.history.replaceState(null,'',`/guide.html#${id}`);return render(<App page="guide"/>);};

test('funding scenarios are localized, sourced and create bounded stable tasks without personal financial fields',()=>{
  for(const source of Object.values(fundingSources)) assert.match(new URL(source.url).hostname,/^(www\.studyinjapan\.go\.jp|u-aizu\.ac\.jp|www\.kansai-u\.ac\.jp|global\.support\.ritsumei\.ac\.jp)$/);
  for(const mode of fundingModes){
    assert.equal(fundingDocuments(mode,false).length,mode==='self'?3:mode==='sponsor'?5:6);
    const docs=fundingDocuments(mode,true),tasks=fundingTasks(mode,true);
    assert.equal(new Set(docs.map(d=>d.key)).size,docs.length);
    assert.equal(tasks.length,6);assert.equal(new Set(tasks.map(t=>t.key)).size,6);
    assert.equal(fundingTasks(mode,false).length,5);
    assert.ok(!fundingDocuments(mode,false).some(d=>d.key==='award'));
    for(const lang of ['ru','en','jp'] as const){
      const texts=[fundingTitles[mode],fundingIntros[mode],...docs.flatMap(d=>[d.title,d.purpose,d.check]),...fundingMismatches[mode].flatMap(m=>[m.title,m.example,m.action])];
      assert.ok(texts.every(t=>t[lang].trim()));
      assert.ok(tasks.every(t=>`${fundingTitles[mode][lang]}: ${t.title[lang]}`.length<=200));
      assert.ok(schoolQuestionText(mode,lang,true).includes(fundingTitles[mode][lang]));
      assert.notEqual(schoolQuestionText(mode,lang,true),schoolQuestionText(mode,lang,false));
    }
  }
});

test('funding tool is discoverable in guide and relevant study/visa topics, not work or family visas',()=>{
  assert.ok(isPlannerId('study-funding'));
  for(const q of ['спонсор','финансовые документы','bank balance','経費支弁']) assert.ok(filterPlannerIds(q,'study').includes('study-funding'));
  for(const topic of ['study','documents','procedures'] as const) assert.ok(filterPlannerIds('','visa',topic).includes('study-funding'));
  for(const topic of ['work','family','permanent'] as const) assert.ok(!filterPlannerIds('','visa',topic).includes('study-funding'));
  assert.ok(!filterPlannerIds('','work').includes('study-funding'));
  const view=open('guides');fireEvent.change(view.getByRole('searchbox'),{target:{value:'спонсор'}});
  assert.ok(view.container.querySelector('.planning-hub a[href="#study-funding"]'));
  for(const id of ['admission','coe','visa-documents','visa-study-travel']){cleanup();assert.ok(open(id).container.querySelector('.guide-tool-related[href="#study-funding"]'));}
});

test('scenario and language changes retain separate marks, optional award changes list, no implicit writes',()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;return json({},401);};
  const view=open();
  assert.equal(view.container.querySelectorAll('.funding-document').length,3);
  assert.equal(view.getAllByRole('checkbox').length,6);
  assert.equal(view.container.querySelector('input[type=file]'),null);
  assert.equal(view.container.querySelector('input[type=text],input[type=number]'),null);
  assert.equal((view.getByRole('textbox',{name:'Текст вопросов школе'}) as HTMLTextAreaElement).readOnly,true);
  fireEvent.click(view.getAllByRole('checkbox')[1]!);
  fireEvent.click(view.getByRole('button',{name:/Помогает семья/}));
  assert.equal(view.container.querySelectorAll('.funding-document').length,5);
  assert.equal((view.getAllByRole('checkbox')[1] as HTMLInputElement).checked,false);
  fireEvent.click(view.getByRole('button',{name:/Оплачиваю сам/}));
  assert.equal((view.getAllByRole('checkbox')[1] as HTMLInputElement).checked,true);
  fireEvent.click(view.getAllByRole('checkbox')[0]!);
  assert.equal(view.container.querySelectorAll('.funding-document').length,4);
  assert.equal(view.getAllByRole('checkbox').length,7);
  fireEvent.click(view.getByRole('button',{name:'English'}));
  assert.ok(view.getByRole('button',{name:/I fund myself/}).getAttribute('aria-pressed')==='true');
  assert.equal((view.getAllByRole('checkbox')[1] as HTMLInputElement).checked,true);
  assert.ok(view.getByRole('textbox',{name:'Message to the school'}).textContent?.includes('awarded scholarship'));
  assert.equal(calls,0);
});

test('explicit import uses CSRF and stable scenario keys, completion only, no balance or budget writes',async()=>{
  const bodies:any[]=[];const urls:string[]=[];
  globalThis.fetch=async(url,init)=>{
    urls.push(String(url));
    if(String(url).endsWith('/auth/me')) return json({user:{id:'fixture'},csrfToken:'fixture-csrf'});
    assert.equal(url,'/api/checklist-items/import');assert.equal(new Headers(init?.headers).get('X-CSRF-Token'),'fixture-csrf');
    bodies.push(JSON.parse(String(init?.body)));return json({imported:bodies.length===1?6:0});
  };
  const view=open();fireEvent.click(view.getByRole('button',{name:/Несколько источников/}));
  fireEvent.click(view.getAllByRole('checkbox')[0]!);fireEvent.click(view.getAllByRole('checkbox')[1]!);
  const save=view.getByRole('button',{name:'Добавить проверки в мои дела'});
  await act(async()=>fireEvent.click(save));assert.ok(view.getByText(/Добавлено в «Мои дела»/));
  await act(async()=>fireEvent.click(save));
  assert.deepEqual(bodies[0],bodies[1]);assert.equal(bodies[0].items.length,6);
  assert.equal(bodies[0].items[0].itemKey,'study-funding-mixed:requirements');assert.equal(bodies[0].items[0].completed,true);
  assert.ok(bodies[0].items.every((x:any)=>x.category==='guide-tools'&&x.dueDate===null));
  for(const item of bodies[0].items) assert.deepEqual(Object.keys(item).sort(),['category','completed','dueDate','itemKey','title']);
  assert.ok(!urls.some(u=>u.includes('budget')||u.includes('saved-items')));
});

test('pending import freezes selection and blocks duplicate clicks',async()=>{
  let posts=0;let release:(value:Response)=>void=()=>{};
  globalThis.fetch=async(url)=>{
    if(String(url).endsWith('/auth/me'))return json({user:{id:'fixture'},csrfToken:'fixture'});
    posts++;return new Promise<Response>(resolve=>{release=resolve;});
  };
  const view=open();const save=view.getByRole('button',{name:'Добавить проверки в мои дела'});
  await act(async()=>{fireEvent.click(save);fireEvent.click(save);});
  assert.equal(posts,1);assert.equal((save as HTMLButtonElement).disabled,true);
  assert.equal((view.container.querySelector('fieldset') as HTMLFieldSetElement).disabled,true);
  assert.ok(view.getAllByRole('checkbox').slice(1).every(x=>(x as HTMLInputElement).disabled));
  await act(async()=>release(json({imported:5})));
  assert.equal((save as HTMLButtonElement).disabled,false);
  assert.ok(view.getByText(/Добавлено в «Мои дела»/));
});

test('guest, capacity and network failures never report a successful save',async()=>{
  const view=open();const save=view.getByRole('button',{name:'Добавить проверки в мои дела'});
  globalThis.fetch=async()=>json({},401);
  await act(async()=>fireEvent.click(save));assert.ok(view.getByText(/Войди в кабинет/));
  globalThis.fetch=async(url)=>String(url).endsWith('/auth/me')?json({user:{id:'fixture'},csrfToken:'fixture'}):json({error:{code:'SAVED_LIMIT_REACHED'}},409);
  await act(async()=>fireEvent.click(save));assert.ok(view.getByText(/проверь доступное место/));
  globalThis.fetch=async()=>{throw new Error('offline');};
  await act(async()=>fireEvent.click(save));assert.ok(view.getByText(/Не удалось подтвердить сохранение/));
  assert.equal(view.queryByText(/Добавлено в «Мои дела»/),null);
});

test('questions copy only on request, explain fallback and never send to a school',async()=>{
  let calls=0;let copied='';globalThis.fetch=async()=>{calls++;return json({},401);};
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async(text:string)=>{copied=text;}},configurable:true});
  const view=open();assert.equal(copied,'');
  fireEvent.click(view.getByRole('button',{name:/Несколько источников/}));
  const copy=view.getByRole('button',{name:'Скопировать вопросы'});
  await act(async()=>fireEvent.click(copy));
  assert.equal(copied,schoolQuestionText('mixed','ru',false));
  assert.ok(view.getByText('Вопросы скопированы. Школе ничего не отправлено.'));
  Object.defineProperty(w.navigator,'clipboard',{value:undefined,configurable:true});
  await act(async()=>fireEvent.click(copy));
  const text=view.getByRole('textbox',{name:'Текст вопросов школе'}) as HTMLTextAreaElement;
  assert.equal(w.document.activeElement,text);assert.equal(text.selectionEnd,text.value.length);
  assert.ok(view.getByText(/Автокопирование недоступно/));assert.equal(calls,0);
});

test('funding task import validates scope, date, completion and duplicate keys before fetching',async()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;return json({},401);};
  const task={key:'evidence',title:'Check evidence',dueDate:'',completed:false};
  assert.equal(await savePlannerTasks('study-funding-fake',[task]),'failed');
  assert.equal(await savePlannerTasks('study-funding-self',[task,task]),'failed');
  assert.equal(await savePlannerTasks('study-funding-self',[{...task,dueDate:'2026-02-30'}]),'failed');
  assert.equal(await savePlannerTasks('study-funding-self',[{...task,completed:'false' as unknown as boolean}]),'failed');
  assert.equal(calls,0);
  for(const mode of fundingModes) assert.equal(await savePlannerTasks(`study-funding-${mode}`,fundingTasks(mode,true).map(t=>({key:t.key,title:t.title.ru,dueDate:'',completed:false}))),'login');
  assert.equal(calls,3);
});
