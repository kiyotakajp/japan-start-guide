import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { emptyJlptPlan, jlptEvents, jlptError, jlptScope, validJlptScope, exportJlpt, jlptTaskTitle, jlptCentres, type JlptPlan } from '../frontend/guide/jlpt-calendar';
import { filterPlannerIds } from '../frontend/guide/planning-documents';
import { savePlannerTasks } from '../frontend/guide/practical-api';
const plan = (patch: Partial<JlptPlan> = {}): JlptPlan => ({ ...emptyJlptPlan(), ...patch });
const event = (p: JlptPlan, key: string) => jlptEvents(p).find(r => r.key === key)!;

test('Japan 2026 uses actual early closure, not the original nominal deadline', () => {
  const p=plan(); assert.equal(jlptError(p),'');
  assert.equal(event(p,'registration').date,'2026-08-24');
  assert.equal(event(p,'deadline').date,'2026-08-31');
  assert.match(event(p,'deadline').note.en,/12:00 JST/);
  assert.equal(event(p,'deadline').window,undefined);
  assert.equal(event(p,'voucher').date,'2026-11-17');
  assert.equal(event(p,'exam').date,'2026-12-06');
  for (const level of ['n3','n4','n5'] as const) { const row=event(plan({level}),'deadline');assert.equal(row.date,'');assert.equal(row.kind,'unknown');assert.match(row.window!.en,/closed/); }
});
test('overseas centres never inherit Japanese application, voucher or result dates', () => {
  for(const country of ['ru','kz','uz','kr'] as const) for(const centre of jlptCentres[country]) {
    const p=plan({country,centre:centre.id});assert.equal(jlptError(p),'');
    for(const key of ['registration','deadline','payment','voucher','results','certificate']) { assert.equal(event(p,key).date,'');assert.equal(event(p,key).kind,'unknown'); }
    assert.equal(event(p,'exam').date,'2026-12-06');
  }
});
test('unconfirmed 2027 dates remain undated and cannot become invented ICS events', () => {
  for (const session of ['2027-07','2027-12'] as const) {
    const p=plan({session,verified:true});assert.equal(jlptEvents(p).length,7);assert.equal(jlptError(p),'');
    assert.equal(exportJlpt(p,jlptEvents(p),'ru'),null);
    assert.ok(jlptEvents(p).every(r=>!r.date && r.kind==='unknown'));
  }
});
test('month windows do not become dates; manually entered dates keep their provenance',()=>{
  const p=plan({verified:true});
  assert.equal(event(p,'results').kind,'window');assert.equal(event(p,'certificate').date,'');
  const text=exportJlpt(p,jlptEvents(p),'en')!;
  assert.equal((text.match(/BEGIN:VEVENT/g)||[]).length,6);
  assert.doesNotMatch(text,/DTSTART;VALUE=DATE:202701|DTSTART;VALUE=DATE:202702/);
  p.dates.results='2027-01-28'; assert.equal(event(p,'results').kind,'entered');
  assert.match(exportJlpt(p,jlptEvents(p),'en')!,/DTSTART;VALUE=DATE:20270128/);
});
test('strict dates, ordering, session months and place bounds are validated',()=>{
  const p=plan({session:'custom',country:'other',centre:'custom',otherCountry:'Testland',otherCentre:'Test centre'});
  assert.equal(jlptError(p),'date');p.dates.exam='2027-02-30';assert.equal(jlptError(p),'date');
  p.dates.exam='2027-07-04';assert.equal(jlptError(p),'');
  p.dates.registration='2027-08-01';assert.equal(jlptError(p),'order');p.dates.registration='2027-03-01';
  p.dates.deadline='2027-02-01';assert.equal(jlptError(p),'order');p.dates.deadline='2027-03-20';
  p.dates.results='2027-07-03';assert.equal(jlptError(p),'order');p.dates.results='2027-08-01';
  p.dates.certificate='2027-07-31';assert.equal(jlptError(p),'order');p.dates.certificate='';
  p.session='2027-12';assert.equal(jlptError(p),'session');p.session='2027-07';assert.equal(jlptError(p),'');
  p.otherCountry='x'.repeat(41);assert.equal(jlptError(p),'place');
  assert.equal(jlptError(plan({centre:'custom',otherCentre:'fake'})),'place');
});
test('stable plan identities survive date edits and differ across levels, centres and sessions',()=>{
  const p=plan();const key=jlptScope(p);p.dates.results='2027-01-28';assert.equal(jlptScope(p),key);assert.ok(validJlptScope(key));
  for(const patch of [{level:'n1' as const},{session:'2027-07' as const},{country:'ru' as const,centre:'moscow'}]) assert.notEqual(jlptScope(plan(patch)),key);
  const custom=plan({country:'other',centre:'custom',otherCountry:'Test',otherCentre:'Centre'});const k=jlptScope(custom);assert.ok(validJlptScope(k));
  custom.otherCentre='Other';assert.notEqual(jlptScope(custom),k);
  for(const bad of ['jlpt-2026-12-jp-moscow-n2','jlpt-2027-07-ru-jees-n2','jlpt-custom-2026-02-30-jp-jees-n2','jlpt-2026-12-other-x-no']) assert.equal(validJlptScope(bad),false);
});
test('ICS needs explicit verification; dates are all-day with exclusive ends, stable UIDs and escaped text',()=>{
  const p=plan();assert.equal(exportJlpt(p,jlptEvents(p),'en'),null);p.verified=true;
  const text=exportJlpt(p,[event(p,'exam')],'en',new Date('2026-10-18T01:00:00Z'))!;
  assert.match(text,/DTSTART;VALUE=DATE:20261206/);assert.match(text,/DTEND;VALUE=DATE:20261207/);
  assert.match(text.replace(/\r\n /g,''),/All-day planning event/);assert.doesNotMatch(text,/BEGIN:VALARM/);
  const custom=plan({country:'other',centre:'custom',otherCountry:'Test,land',otherCentre:'Test;Centre\\Lab',verified:true});
  const escaped=exportJlpt(custom,[event(custom,'exam')],'ru')!;assert.match(escaped.replace(/\r\n /g,''),/Test\\,land/);assert.match(escaped.replace(/\r\n /g,''),/Test\\;Centre\\\\Lab/);
  for(const line of escaped.split('\r\n')) assert.ok(Buffer.byteLength(line)<=75);
});
test('all localized task titles fit account limits even with maximum custom place names',()=>{
  const p=plan({country:'other',centre:'custom',otherCountry:'А'.repeat(40),otherCentre:'Б'.repeat(55)});
  for(const lang of ['ru','en','jp'] as const) for(const row of jlptEvents(p)) assert.ok(jlptTaskTitle(p,row,lang).length<=200);
  for(const q of ['JLPT','экзамен','registration','日本語能力試験']) assert.ok(filterPlannerIds(q,'all').includes('jlpt-calendar'));
  for(const cat of ['language','study','practical'] as const) assert.ok(filterPlannerIds('',cat).includes('jlpt-calendar'));
});

const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'https://guide.example/guide.html',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
const w=dom.window;
for(const key of ['window','document','Node','HTMLElement','HTMLInputElement','Event','MouseEvent','FormData','StorageEvent','navigator'] as const) Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true,writable:true});
Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w)});
w.matchMedia=()=>Object.assign(new w.EventTarget(),{matches:false,media:'',onchange:null,addListener(){},removeListener(){}});
w.HTMLElement.prototype.scrollIntoView=function(){};
const {render,cleanup,fireEvent,act}=await import('@testing-library/react');
const originalFetch=globalThis.fetch;
afterEach(()=>{cleanup();w.localStorage.clear();w.history.replaceState(null,'','/guide.html');globalThis.fetch=originalFetch;});
function open(){w.history.replaceState(null,'','/guide.html#jlpt-calendar');return render(<App page="guide"/>);}
const confirm = (v: ReturnType<typeof open>) => fireEvent.click(v.getByRole('checkbox',{name:/Я сверил/}));

test('calendar renders without requests, past dates are not selected and save requires confirmation',()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;throw Error('unexpected');};const v=open();
  assert.equal((v.getByRole('button',{name:'Добавить JLPT в мои дела'}) as HTMLButtonElement).disabled,true);
  assert.equal((v.getByRole('checkbox',{name:'Начало регистрации'}) as HTMLInputElement).checked,false);
  confirm(v);assert.equal((v.getByRole('button',{name:'Добавить JLPT в мои дела'}) as HTMLButtonElement).disabled,false);assert.equal(calls,0);
});
test('native date input survives rerender; country and level changes reset manual dates and verification',()=>{
  const v=open();fireEvent.input(v.getByLabelText('Дата · Оплата экзамена'),{target:{value:'2026-08-28'}});confirm(v);
  assert.equal((v.getByLabelText('Дата · Оплата экзамена') as HTMLInputElement).value,'2026-08-28');
  fireEvent.change(v.getByLabelText('Страна / регион сдачи'),{target:{value:'ru'}});
  assert.equal((v.getByLabelText('Дата · Оплата экзамена') as HTMLInputElement).value,'');
  assert.equal((v.getByRole('checkbox',{name:/Я сверил/}) as HTMLInputElement).checked,false);
  assert.equal((v.getByLabelText('Дата · Начало регистрации') as HTMLInputElement).value,'');
  fireEvent.input(v.getByLabelText('Дата · Окончание регистрации'),{target:{value:'2026-09-01'}});
  fireEvent.change(v.getByLabelText('Уровень экзамена'),{target:{value:'n5'}});
  assert.equal((v.getByLabelText('Дата · Окончание регистрации') as HTMLInputElement).value,'');
});
test('2027 only exports a user-entered date, not an estimated Sunday; invalid month blocks saving',()=>{
  const v=open();fireEvent.change(v.getByLabelText('Сессия JLPT'),{target:{value:'2027-07'}});confirm(v);
  assert.equal((v.getByRole('button',{name:'Скачать календарь .ics'}) as HTMLButtonElement).disabled,true);
  fireEvent.input(v.getByLabelText('Дата · Экзамен JLPT'),{target:{value:'2027-12-05'}});assert.ok(v.getByRole('alert'));
  fireEvent.input(v.getByLabelText('Дата · Экзамен JLPT'),{target:{value:'2027-07-04'}});confirm(v);
  assert.equal((v.getByRole('button',{name:'Скачать календарь .ics'}) as HTMLButtonElement).disabled,false);
  assert.equal(v.container.querySelectorAll('.jlpt-timeline>li').length,9);
});
test('save uses CSRF and insert-only stable identities, never marks tasks completed',async()=>{
  const writes: {items: {itemKey:string;dueDate:string|null;completed:boolean}[]}[]=[];
  globalThis.fetch=async(path,init)=>{if(String(path)==='/api/auth/me') return new Response(JSON.stringify({user:{id:1},csrfToken:'test-token'}));assert.equal(path,'/api/checklist-items/import');assert.equal((init?.headers as Record<string,string>)['X-CSRF-Token'],'test-token');writes.push(JSON.parse(String(init?.body)));return new Response('{}');};
  const v=open();confirm(v);await act(async()=>fireEvent.click(v.getByRole('button',{name:'Добавить JLPT в мои дела'})));
  assert.match(v.getByRole('status').textContent!,/Добавлено/);assert.equal(writes.length,1);assert.ok(writes[0]!.items.every(i=>!i.completed));
  assert.ok(writes[0]!.items.some(i=>i.itemKey.endsWith(':results') && i.dueDate===null));
  await act(async()=>fireEvent.click(v.getByRole('button',{name:'Добавить JLPT в мои дела'})));assert.deepEqual(writes[0],writes[1]);
});
test('login, failure and capacity responses cannot appear as successful saves',async()=>{
  for(const status of [401,500,409]) {
    globalThis.fetch=async(path)=>String(path)==='/api/auth/me' ? new Response(status===401?'{}':JSON.stringify({user:{id:1},csrfToken:'token'}),{status:status===401?401:200}) : new Response(JSON.stringify({error:{code:status===409?'SAVED_LIMIT_REACHED':'ERROR'}}),{status});
    const v=open();confirm(v);await act(async()=>fireEvent.click(v.getByRole('button',{name:'Добавить JLPT в мои дела'})));
    assert.doesNotMatch(v.getByRole('status').textContent!,/Добавлено/);assert.match(v.getByRole('status').textContent!,status===401?/Войди/:/Не удалось/);v.unmount();
  }
});
test('busy guard prevents duplicate concurrent requests and disables changes',async()=>{
  let resolve!: (r:Response)=>void, calls=0;globalThis.fetch=async()=>{calls++;return new Promise<Response>(r=>{resolve=r;});};
  const v=open();confirm(v);const b=v.getByRole('button',{name:'Добавить JLPT в мои дела'});
  fireEvent.click(b);fireEvent.click(b);assert.equal(calls,1);assert.equal((v.container.querySelector('.jlpt-workspace') as HTMLFieldSetElement).disabled,true);
  await act(async()=>resolve(new Response('{}',{status:401})));assert.equal((v.container.querySelector('.jlpt-workspace') as HTMLFieldSetElement).disabled,false);
});
test('custom centre fields are bounded, localized and never request private documents',()=>{
  const v=open();fireEvent.change(v.getByLabelText('Страна / регион сдачи'),{target:{value:'other'}});
  assert.equal(v.container.querySelectorAll('input[type=text]').length,2);assert.equal(v.container.querySelectorAll('input[type=file],input[type=password]').length,0);
  assert.equal(v.getByLabelText('Город и название центра').getAttribute('maxlength'),'55');
  for(const [button,heading] of [['English','Your JLPT calendar'],['日本語','JLPTの予定表']] as const){fireEvent.click(v.getByRole('button',{name:button}));assert.ok(v.getByRole('heading',{name:heading}));}
});
test('unsupported scopes and invalid dates do not issue account writes',async()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;throw Error('unexpected');};
  const t={key:'exam',title:'Test',dueDate:'2026-12-06',completed:false};
  assert.equal(await savePlannerTasks('jlpt-2026-12-jp-moscow-n2',[t]),'failed');
  assert.equal(await savePlannerTasks(jlptScope(plan()),[{...t,dueDate:'2026-02-30'}]),'failed');
  assert.equal(await savePlannerTasks(jlptScope(plan()),[t,t]),'failed');assert.equal(calls,0);
});
