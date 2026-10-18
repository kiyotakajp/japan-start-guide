import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { rentalCases, rentalIds, rentalSources, rentalTasks } from '../frontend/guide/rental-help';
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
const open=(id='rental-help')=>{w.history.replaceState(null,'',`/guide.html#${id}`);return render(<App page="guide"/>);};

test('four sourced rental scenarios are complete and localized with bounded stable task keys',()=>{
  assert.equal(rentalIds.length,4);
  for(const source of Object.values(rentalSources)) assert.match(new URL(source.url).hostname,/^(www\.mlit\.go\.jp|www\.kokusen\.go\.jp|www\.city\.fukuoka\.lg\.jp|www\.houterasu\.or\.jp)$/);
  for(const id of rentalIds){
    const entry=rentalCases[id],tasks=rentalTasks(id);
    assert.equal(entry.checks.length,3);assert.equal(entry.evidence.length,3);assert.equal(entry.steps.length,3);assert.ok(entry.sources.length);
    assert.equal(tasks.length,5);assert.equal(new Set(tasks.map(t=>t.key)).size,5);
    assert.ok(entry.message.includes('\n'));assert.ok(!entry.message.includes('\\n'));
    for(const lang of ['ru','en','jp'] as const){
      assert.ok([entry.title,entry.intro,entry.principle,...entry.checks,...entry.evidence,...entry.steps,entry.caution,entry.meaning].every(x=>x[lang].trim()));
      assert.ok(tasks.every(t=>`${entry.title[lang]}: ${t.title[lang]}`.length<=200));
    }
  }
  assert.match(rentalCases['early-exit'].caution.ru,/менее 200 м²/);
  assert.match(rentalCases['early-exit'].caution.ru,/один месяц/);
  assert.match(rentalCases['early-exit'].message,/正式な解約通知ではありません/);
  assert.match(rentalCases['rent-increase'].caution.ru,/Не прекращай платить/);
  assert.match(rentalCases.repair.caution.ru,/не становятся недействительными автоматически/);
});

test('rental help is discoverable in housing topics and linked from existing relevant articles',()=>{
  assert.ok(isPlannerId('rental-help'));
  for(const q of ['депозит','аренда','ремонт','early exit','敷金']) assert.ok(filterPlannerIds(q,'arrival').includes('rental-help'));
  assert.ok(filterPlannerIds('','practical').includes('rental-help'));
  for(const category of ['study','visa','work'] as const) assert.ok(!filterPlannerIds('',category).includes('rental-help'));
  const view=open('guides');fireEvent.change(view.getByRole('searchbox'),{target:{value:'депозит'}});
  assert.ok(view.container.querySelector('.planning-hub a[href="#rental-help"]'));
  for(const id of ['daily-life','arrival','leaving-japan']){cleanup();assert.ok(open(id).container.querySelector('.guide-tool-related[href="#rental-help"]'));}
  cleanup();const detail=open();assert.ok(detail.container.querySelector('.rental-links a[href="#leaving-japan"]'));
});

test('scenario changes retain isolated marks, move focus to details and never write implicitly',()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;return json({},401);};
  const view=open();assert.equal(view.getAllByRole('checkbox').length,5);
  assert.equal(view.container.querySelector('input[type=file],input[type=text],input[type=number]'),null);
  assert.equal((view.getByRole('textbox',{name:'Текст обращения на японском'}) as HTMLTextAreaElement).readOnly,true);
  fireEvent.click(view.getAllByRole('checkbox')[0]!);
  fireEvent.click(view.getByRole('button',{name:/Удерживают депозит/}));
  assert.equal((view.getAllByRole('checkbox')[0] as HTMLInputElement).checked,false);
  assert.equal(w.document.activeElement?.id,'rental-case-title');
  fireEvent.click(view.getByRole('button',{name:/Повышают аренду/}));
  assert.equal((view.getAllByRole('checkbox')[0] as HTMLInputElement).checked,true);
  fireEvent.click(view.getByRole('button',{name:'English'}));
  assert.equal((view.getAllByRole('checkbox')[0] as HTMLInputElement).checked,true);
  assert.ok(view.getByRole('button',{name:/Rent increase/}).getAttribute('aria-pressed')==='true');
  assert.equal(calls,0);
});

test('explicit import sends only task data with CSRF and repeat-stable scenario keys',async()=>{
  const bodies:any[]=[];const urls:string[]=[];
  globalThis.fetch=async(url,init)=>{
    urls.push(String(url));
    if(String(url).endsWith('/auth/me'))return json({user:{id:'fixture'},csrfToken:'fixture-csrf'});
    assert.equal(url,'/api/checklist-items/import');assert.equal(new Headers(init?.headers).get('X-CSRF-Token'),'fixture-csrf');
    bodies.push(JSON.parse(String(init?.body)));return json({imported:bodies.length===1?5:0});
  };
  const view=open();fireEvent.click(view.getByRole('button',{name:/Нужно съехать раньше/}));fireEvent.click(view.getAllByRole('checkbox')[0]!);
  const save=view.getByRole('button',{name:'Добавить план в мои дела'});
  await act(async()=>fireEvent.click(save));assert.ok(view.getByText(/Добавлено в «Мои дела»/));
  await act(async()=>fireEvent.click(save));assert.deepEqual(bodies[0],bodies[1]);
  assert.equal(bodies[0].items.length,5);assert.equal(bodies[0].items[0].itemKey,'rental-help-early-exit:contract');
  assert.equal(bodies[0].items[0].completed,true);
  for(const item of bodies[0].items){assert.equal(item.category,'guide-tools');assert.equal(item.dueDate,null);assert.deepEqual(Object.keys(item).sort(),['category','completed','dueDate','itemKey','title']);}
  assert.ok(urls.every(u=>u==='/api/auth/me'||u==='/api/checklist-items/import'));
});

test('pending save locks scenario and marks and rejects duplicate clicks',async()=>{
  let posts=0;let release:(value:Response)=>void=()=>{};
  globalThis.fetch=async(url)=>{
    if(String(url).endsWith('/auth/me'))return json({user:{id:'fixture'},csrfToken:'fixture'});
    posts++;return new Promise<Response>(resolve=>{release=resolve;});
  };
  const view=open(),save=view.getByRole('button',{name:'Добавить план в мои дела'});
  await act(async()=>{fireEvent.click(save);fireEvent.click(save);});
  assert.equal(posts,1);assert.equal((save as HTMLButtonElement).disabled,true);
  assert.equal((view.container.querySelector('fieldset') as HTMLFieldSetElement).disabled,true);
  assert.ok(view.getAllByRole('checkbox').every(x=>(x as HTMLInputElement).disabled));
  await act(async()=>release(json({imported:5})));assert.equal((save as HTMLButtonElement).disabled,false);
});

test('guest, capacity and network failures never claim success',async()=>{
  const view=open(),save=view.getByRole('button',{name:'Добавить план в мои дела'});
  globalThis.fetch=async()=>json({},401);
  await act(async()=>fireEvent.click(save));assert.ok(view.getByText(/Войди в кабинет/));
  globalThis.fetch=async(url)=>String(url).endsWith('/auth/me')?json({user:{id:'fixture'},csrfToken:'fixture'}):json({error:{code:'SAVED_LIMIT_REACHED'}},409);
  await act(async()=>fireEvent.click(save));assert.ok(view.getByText(/проверь доступное место/));
  globalThis.fetch=async()=>{throw new Error('offline');};
  await act(async()=>fireEvent.click(save));assert.ok(view.getByText(/Не удалось подтвердить сохранение/));
  assert.equal(view.queryByText(/Добавлено в «Мои дела»/),null);
});

test('copy is explicit, Japanese only, has selection fallback and sends nothing',async()=>{
  let calls=0,copied='';globalThis.fetch=async()=>{calls++;return json({},401);};
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async(text:string)=>{copied=text;}},configurable:true});
  const view=open();fireEvent.click(view.getByRole('button',{name:/Нужно съехать раньше/}));assert.equal(copied,'');
  const copy=view.getByRole('button',{name:'Скопировать японский текст'});
  await act(async()=>fireEvent.click(copy));assert.equal(copied,rentalCases['early-exit'].message);assert.ok(!/[А-Яа-яЁё]/.test(copied));
  assert.ok(view.getByText('Скопировано. Сообщение никому не отправлено.'));
  Object.defineProperty(w.navigator,'clipboard',{value:undefined,configurable:true});
  await act(async()=>fireEvent.click(copy));
  const box=view.getByRole('textbox',{name:'Текст обращения на японском'}) as HTMLTextAreaElement;
  assert.equal(w.document.activeElement,box);assert.equal(box.selectionEnd,box.value.length);assert.equal(calls,0);
});

test('copy locks the scenario until the selected message is copied',async()=>{
  let release:()=>void=()=>{};let writes=0;
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async()=>{writes++;return new Promise<void>(resolve=>{release=resolve;});}},configurable:true});
  const view=open(),copy=view.getByRole('button',{name:'Скопировать японский текст'});
  await act(async()=>{fireEvent.click(copy);fireEvent.click(copy);});
  assert.equal(writes,1);assert.equal((view.container.querySelector('fieldset') as HTMLFieldSetElement).disabled,true);
  await act(async()=>release());assert.equal((copy as HTMLButtonElement).disabled,false);
});

test('rental imports validate allowed scopes and task data before any network request',async()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;return json({},401);};
  const task={key:'contract',title:'Check lease',dueDate:'',completed:false};
  for(const scope of ['rental-help','rental-help-unknown','rental-help-deposit-extra'])assert.equal(await savePlannerTasks(scope,[task]),'failed');
  assert.equal(await savePlannerTasks('rental-help-deposit',[task,task]),'failed');
  assert.equal(await savePlannerTasks('rental-help-repair',[{...task,dueDate:'2026-02-30'}]),'failed');
  assert.equal(await savePlannerTasks('rental-help-repair',[{...task,title:'a'.repeat(201)}]),'failed');
  assert.equal(calls,0);
  for(const id of rentalIds)assert.equal(await savePlannerTasks(`rental-help-${id}`,[task]),'login');
  assert.equal(calls,4);
});

test('print version contains the complete selected message and prints only on request',()=>{
  let printed=0;const original=w.print;w.print=()=>{printed++;};
  try {const view=open();fireEvent.click(view.getByRole('button',{name:/Выставили счёт за ремонт/}));assert.equal(printed,0);assert.equal(view.container.querySelector('.rental-print-message')?.textContent,rentalCases.repair.message);const print=view.container.querySelector('.rental-plan .planning-actions button:last-child') as HTMLButtonElement;fireEvent.click(print);assert.equal(printed,1);}finally{w.print=original;}
});
