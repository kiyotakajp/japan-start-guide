import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { scholarships, scholarshipIds, filterScholarships, scholarshipTasks } from '../frontend/guide/scholarships';
import { filterPlannerIds, isPlannerId } from '../frontend/guide/planning-documents';
import { savePlannerTasks } from '../frontend/guide/practical-api';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {url:'https://guide.example/guide.html', pretendToBeVisual:true, virtualConsole:new VirtualConsole()});
const w = dom.window;
for(const key of ['window','document','Node','HTMLElement','HTMLInputElement','Event','MouseEvent','FormData','StorageEvent','navigator'] as const) Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true,writable:true});
Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w)});
w.matchMedia=()=>Object.assign(new w.EventTarget(),{matches:false,media:'',onchange:null,addListener(){},removeListener(){}});
w.HTMLElement.prototype.scrollIntoView=function(){};
const {render,cleanup,fireEvent,act}=await import('@testing-library/react');
const originalFetch=globalThis.fetch;
afterEach(()=>{cleanup();w.localStorage.clear();w.history.replaceState(null,'','/guide.html');globalThis.fetch=originalFetch;});
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
const open=(id='scholarships')=>{w.history.replaceState(null,'',`/guide.html#${id}`);return render(<App page="guide"/>);};

test('scholarship catalogue is localized, sourced and creates bounded stable preparation tasks',()=>{
  assert.deepEqual(scholarships.map(s=>s.id),[...scholarshipIds]);
  for(const s of scholarships){
    assert.ok(s.levels.length && s.locations.length);
    assert.match(new URL(s.source.url).hostname,/^(www\.)?(studyinjapan\.go\.jp|jasso\.go\.jp|hisf\.or\.jp)$/);
    const tasks=scholarshipTasks(s);
    assert.equal(tasks.length,5);assert.equal(new Set(tasks.map(t=>t.key)).size,5);
    for(const lang of ['ru','en','jp'] as const){
      for(const text of [s.title,s.kind,s.amount,s.coverage,s.who,s.apply,s.timing,s.caveat]) assert.ok(text[lang].trim());
      for(const task of tasks) assert.ok(`${s.title[lang]}: ${task.title[lang]}`.length<=200);
    }
  }
  assert.ok(scholarships.find(s=>s.id==='private')!.rules);
});
test('filters never promise MEXT for ordinary language school or JASSO enrolment funding before arrival',()=>{
  const ids=(level:Parameters<typeof filterScholarships>[0],location:Parameters<typeof filterScholarships>[1])=>filterScholarships(level,location).map(s=>s.id);
  assert.deepEqual(ids('language','abroad'),['institution']);
  assert.deepEqual(ids('language','japan'),['jasso','institution']);
  assert.deepEqual(ids('exchange','abroad'),['exchange','institution']);
  assert.deepEqual(ids('graduate','abroad'),['mext','prearrival','institution','private']);
  assert.deepEqual(ids('undergraduate','japan'),['jasso','institution']);
  assert.equal(ids('all','all').length,6);
});
test('scholarships are discoverable through guide search, study category and admission links',()=>{
  assert.ok(isPlannerId('scholarships'));
  for(const q of ['стипендия','JASSO','MEXT','scholarship','奨学金']) assert.ok(filterPlannerIds(q,'study').includes('scholarships'));
  assert.ok(!filterPlannerIds('MEXT','work').includes('scholarships'));
  const view=open('guides');
  fireEvent.change(view.getByRole('searchbox'),{target:{value:'стипендия'}});
  assert.ok(view.container.querySelector('.planning-hub a[href="#scholarships"]'));
  cleanup();
  assert.ok(open('admission').container.querySelector('.guide-tool-related[href="#scholarships"]'));
});
test('filters, plan selection and translations work without writes or budget changes',async()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;return json({},401);};
  const view=open();
  assert.equal(view.container.querySelectorAll('.scholarship-card').length,6);
  assert.ok(view.getByText(/Бюджет не уменьшается автоматически/));
  fireEvent.change(view.getByLabelText('Что планируешь изучать?'),{target:{value:'language'}});
  fireEvent.change(view.getByLabelText('Откуда подаёшься?'),{target:{value:'japan'}});
  assert.equal(view.container.querySelectorAll('.scholarship-card').length,2);
  await act(async()=>{fireEvent.click(view.getByRole('button',{name:'План подготовки · JASSO · после зачисления ↓'}));await new Promise(r=>setTimeout(r,30));});
  assert.equal(w.document.activeElement?.id,'scholarship-plan');
  assert.equal(view.getAllByRole('checkbox').length,5);
  fireEvent.click(view.getAllByRole('checkbox')[0]!);
  fireEvent.click(view.getByRole('button',{name:'English'}));
  assert.equal((view.getByLabelText('Study level') as HTMLSelectElement).value,'language');
  assert.equal((view.getAllByRole('checkbox')[0] as HTMLInputElement).checked,true);
  fireEvent.change(view.getByLabelText('Application situation'),{target:{value:'abroad'}});
  assert.equal(view.container.querySelector('.scholarship-selected'),null);
  fireEvent.click(view.getByRole('button',{name:'Reset filters'}));
  assert.equal(view.container.querySelectorAll('.scholarship-card').length,6);
  assert.equal(calls,0);
});
test('explicit save carries completion with CSRF, stable keys, and never writes to budget APIs',async()=>{
  const bodies:any[]=[];const urls:string[]=[];
  globalThis.fetch=async(url,init)=>{
    urls.push(String(url));
    if(String(url).endsWith('/auth/me'))return json({user:{id:'fixture'},csrfToken:'fixture-csrf'});
    assert.equal(url,'/api/checklist-items/import');
    assert.equal(new Headers(init?.headers).get('X-CSRF-Token'),'fixture-csrf');
    bodies.push(JSON.parse(String(init?.body)));return json({imported:bodies.length===1?5:0});
  };
  const view=open();fireEvent.click(view.getByRole('button',{name:'План подготовки · MEXT · государственная стипендия ↓'}));
  fireEvent.click(view.getAllByRole('checkbox')[0]!);
  const save=view.getByRole('button',{name:'Добавить список в мои дела'});
  await act(async()=>fireEvent.click(save));
  assert.ok(view.getByText(/Добавлено в «Мои дела»/));
  await act(async()=>fireEvent.click(save));
  assert.deepEqual(bodies[0],bodies[1]);
  assert.equal(bodies[0].items.length,5);
  assert.equal(bodies[0].items[0].itemKey,'scholarships-mext:track');
  assert.equal(bodies[0].items[0].completed,true);
  assert.ok(bodies[0].items.every((x:any)=>x.category==='guide-tools'&&x.dueDate===null));
  assert.ok(!urls.some(u=>u.includes('budget')));
});
test('saving explains guest, capacity and network failure without false success',async()=>{
  const view=open();fireEvent.click(view.getByRole('button',{name:'План подготовки · JASSO · после зачисления ↓'}));
  const save=view.getByRole('button',{name:'Добавить список в мои дела'});
  globalThis.fetch=async()=>json({},401);
  await act(async()=>fireEvent.click(save));assert.ok(view.getByText(/Войди в кабинет/));
  globalThis.fetch=async(url)=>String(url).endsWith('/auth/me')?json({user:{id:'fixture'},csrfToken:'fixture'}):json({error:{code:'SAVED_LIMIT_REACHED'}},409);
  await act(async()=>fireEvent.click(save));assert.ok(view.getByText(/проверь доступное место/));
  globalThis.fetch=async()=>{throw new Error('offline');};
  await act(async()=>fireEvent.click(save));assert.ok(view.getByText(/Не удалось подтвердить сохранение/));
  assert.equal(view.queryByText(/Добавлено в «Мои дела»/),null);
});
test('scholarship task import validates scope and duplicates before network access',async()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;return json({},401);};
  const task={key:'deadline',title:'Check deadline',dueDate:'',completed:false};
  assert.equal(await savePlannerTasks('scholarships-fake',[task]),'failed');
  assert.equal(await savePlannerTasks('scholarships-mext',[task,task]),'failed');
  assert.equal(await savePlannerTasks('scholarships-mext',[{...task,dueDate:'2026-02-30'}]),'failed');
  assert.equal(calls,0);
  for(const s of scholarships)assert.equal(await savePlannerTasks(`scholarships-${s.id}`,scholarshipTasks(s).map(t=>({key:t.key,title:t.title.ru,dueDate:'',completed:false}))),'login');
  assert.equal(calls,6);
});
