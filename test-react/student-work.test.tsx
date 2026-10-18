import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { emptyJournal, stamp, weekReport, workMinutes, shiftError, parseJournal, journalKey, type Shift } from '../frontend/guide/student-work-model';
import { filterPlannerIds, isPlannerId } from '../frontend/guide/planning-documents';
import { workRules, workSources } from '../frontend/guide/student-work-copy';
const shift = (patch: Partial<Shift> = {}): Shift => ({ id:'a', employer:'Cafe', start:'2026-10-12T09:00', end:'2026-10-12T13:00', rate:'1200', kind:'actual', breaks:[], ...patch });

test('strict dates, rates, intervals and cross-employer collisions', () => {
  assert.ok(Number.isNaN(stamp('2026-02-30T09:00')));
  assert.ok(Number.isNaN(stamp('2026-10-12T24:00')));
  assert.ok(Number.isFinite(stamp('2024-02-29T09:00')));
  assert.equal(shiftError(shift()),'');
  assert.equal(shiftError(shift({ end:'2026-10-13T10:00' })),'time');
  assert.equal(shiftError(shift({ end:'2026-10-12T09:00' })),'time');
  assert.equal(shiftError(shift({ rate:'1e3' })),'rate');
  assert.equal(shiftError(shift({ rate:'0' })),'rate');
  assert.equal(shiftError(shift({ rate:'' })),'');
  assert.equal(shiftError(shift({ id:'b', employer:'Shop' }),[shift()]),'overlap');
  assert.equal(shiftError(shift({ id:'b', start:'2026-10-12T13:00',end:'2026-10-12T17:00' }),[shift()]),'');
  assert.equal(shiftError(shift({ breaks:[{start:'2026-10-12T08:00',end:'2026-10-12T10:00'}] })),'breaks');
  assert.equal(shiftError(shift({ breaks:[{start:'2026-10-12T10:00',end:'2026-10-12T11:00'},{start:'2026-10-12T10:30',end:'2026-10-12T11:30'}] })),'breaks');
});
test('overnight break splits exactly at the Sunday/Monday boundary without timezone conversion', () => {
  const s=shift({start:'2026-10-18T22:00',end:'2026-10-19T03:00',breaks:[{start:'2026-10-18T23:30',end:'2026-10-19T00:30'}]});
  assert.equal(workMinutes(s),240);
  const j={...emptyJournal(),shifts:[s]};
  const a=weekReport(j,'2026-10-18'),b=weekReport(j,'2026-10-19');
  assert.equal(a.actual,90);assert.equal(b.actual,150);
  assert.equal(a.actualPay,1800);assert.equal(b.actualPay,3000);
  assert.equal(a.days[6]!.actual,90);assert.equal(b.days[0]!.actual,150);
});
test('worked and planned hours, all employers and unknown pay remain distinct', () => {
  const j={...emptyJournal(),shifts:[shift(),shift({id:'b',employer:'Shop',start:'2026-10-13T09:00',end:'2026-10-13T12:00',kind:'planned',rate:''})]};
  const r=weekReport(j,'2026-10-12');
  assert.equal(r.actual,240);assert.equal(r.planned,180);assert.equal(r.actualPay,4800);assert.equal(r.plannedPay,0);assert.equal(r.missingRate,1);assert.equal(r.employers.length,2);
});
test('rolling planning check catches split weeks, holidays do not certify compliance', () => {
  const shifts=[16,17,18,19,20].map((d,i)=>shift({id:String(i),start:`2026-10-${d}T09:00`,end:`2026-10-${d}T16:00`,breaks:[{start:`2026-10-${d}T12:00`,end:`2026-10-${d}T13:00`}]}));
  const j={...emptyJournal(),shifts};
  const r=weekReport(j,'2026-10-12');assert.equal(r.actual,1080);assert.equal(r.rolling,1800);
  const mixed=weekReport({...j,holiday:true,from:'2026-10-19',to:'2026-10-23'},'2026-10-19');assert.equal(mixed.mixed,true);
  const long=shift({start:'2026-10-19T20:00',end:'2026-10-20T06:00',breaks:[{start:'2026-10-19T23:30',end:'2026-10-20T00:30'}]});
  assert.equal(weekReport({...j,shifts:[long],holiday:true,from:'2026-10-19',to:'2026-10-23'},'2026-10-19').holidayExceeded,true);
});
test('break checks use net work and exact thresholds',()=>{
  const check=(end:string,breaks:Shift['breaks'])=>weekReport({...emptyJournal(),shifts:[shift({end,breaks})]},'2026-10-12').shortBreak;
  assert.equal(check('2026-10-12T15:00',[]),false);
  assert.equal(check('2026-10-12T15:01',[]),true);
  assert.equal(check('2026-10-12T16:00',[{start:'2026-10-12T12:00',end:'2026-10-12T12:45'}]),false);
  assert.equal(check('2026-10-12T18:00',[{start:'2026-10-12T12:00',end:'2026-10-12T12:45'}]),true);
});
test('import validates the entire journal without accepting extra fields, duplicate ids or overlapping shifts',()=>{
  const j={...emptyJournal(),shifts:[shift()]};
  assert.deepEqual(parseJournal(JSON.parse(JSON.stringify(j))).journal,j);
  for(const x of [null,{}, {...j,version:2},{...j,extra:1},{...j,permission:'yes'}, {...j,shifts:[shift(),shift()]},{...j,shifts:[shift({id:'b'}),shift()]},{...j,shifts:[{...shift(),breaks:null}]}]) assert.ok(parseJournal(x).error);
  assert.equal(parseJournal({...j,shifts:Array.from({length:61},()=>shift())}).error,'limit');
  assert.equal(parseJournal({...j,holiday:true}).error,'holiday');
  assert.equal(parseJournal({...j,holiday:true,from:'2026-10-20',to:'2026-10-19'}).error,'holiday');
});
test('journal is discoverable in study, work and practical topics with localized primary-source guidance',()=>{
  assert.ok(isPlannerId('student-work'));
  for(const category of ['study','work','practical'] as const) assert.ok(filterPlannerIds('',category).includes('student-work'));
  for(const q of ['подработка','смены','shift','アルバイト']) assert.ok(filterPlannerIds(q,'all').includes('student-work'));
  for(const rule of workRules) for(const lang of ['ru','en','jp'] as const) assert.ok(rule.title[lang] && rule.text[lang]);
  assert.ok(workSources.every(s=>new URL(s.url).hostname.endsWith('.go.jp')));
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
function open(){w.history.replaceState(null,'','/guide.html#student-work');return render(<App page="guide"/>);}
function fill(view:ReturnType<typeof open>){
  fireEvent.change(view.getByLabelText('Место работы / псевдоним'),{target:{value:'Test cafe'}});
  fireEvent.change(view.getByLabelText('Начало смены'),{target:{value:'2026-10-12T09:00'}});
  fireEvent.change(view.getByLabelText('Конец смены'),{target:{value:'2026-10-12T13:00'}});
  fireEvent.change(view.getByLabelText('Ставка · JPY / час'),{target:{value:'1200'}});
}
test('journal adds, edits and confirms deletion without network or implicit storage',()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;throw Error('unexpected');};
  const view=open();fill(view);fireEvent.click(view.getByRole('button',{name:'Добавить в журнал'}));
  assert.equal(view.container.querySelectorAll('.sw-record').length,1);assert.equal(w.localStorage.getItem(journalKey),null);
  fireEvent.click(view.getByRole('button',{name:'Изменить'}));
  fireEvent.change(view.getByLabelText('Конец смены'),{target:{value:'2026-10-12T14:00'}});
  fireEvent.click(view.getByRole('button',{name:'Применить изменения'}));
  assert.match(view.container.querySelector('.sw-record')!.textContent!,/5 ч 0 мин/);
  fireEvent.click(view.getByRole('button',{name:'Удалить'}));assert.equal(view.container.querySelectorAll('.sw-record').length,1);
  fireEvent.click(view.getByRole('button',{name:'Да, удалить'}));assert.equal(view.container.querySelectorAll('.sw-record').length,0);assert.equal(calls,0);
});
test('explicit browser save and staged reload preserve saved data until confirmed',()=>{
  const view=open();fill(view);fireEvent.click(view.getByRole('button',{name:'Добавить в журнал'}));fireEvent.click(view.getByRole('button',{name:'Сохранить в браузере'}));
  const saved=w.localStorage.getItem(journalKey)!;assert.equal(JSON.parse(saved).shifts.length,1);
  fireEvent.click(view.getByRole('button',{name:'Начать новый журнал'}));assert.equal(view.container.querySelectorAll('.sw-record').length,1);
  fireEvent.click(view.getByRole('button',{name:'Заменить черновик'}));assert.equal(view.container.querySelectorAll('.sw-record').length,0);assert.equal(w.localStorage.getItem(journalKey),saved);
  fireEvent.click(view.getByRole('button',{name:'Загрузить из браузера'}));fireEvent.click(view.getByRole('button',{name:'Заменить черновик'}));assert.equal(view.container.querySelectorAll('.sw-record').length,1);
  fireEvent.click(view.getByRole('button',{name:'English'}));assert.ok(view.getByRole('heading',{name:'Your week'}));assert.equal(view.container.querySelectorAll('.sw-record').length,1);
  fireEvent.click(view.getByRole('button',{name:'日本語'}));assert.ok(view.getByRole('heading',{name:'今週の記録'}));
});
test('malformed import cannot replace records, valid import requires confirmation',async()=>{
  const view=open();fill(view);fireEvent.click(view.getByRole('button',{name:'Добавить в журнал'}));
  const input=view.getByLabelText('Импорт JSON-копии · до 150 КБ');
  await act(async()=>{fireEvent.change(input,{target:{files:[{size:12,text:async()=>'{broken'}]}});});
  assert.ok(view.getByRole('alert'));assert.equal(view.container.querySelectorAll('.sw-record').length,1);
  await act(async()=>{fireEvent.change(input,{target:{files:[{size:200,text:async()=>JSON.stringify(emptyJournal())}]}});});
  assert.equal(view.container.querySelectorAll('.sw-record').length,1);fireEvent.click(view.getByRole('button',{name:'Заменить черновик'}));assert.equal(view.container.querySelectorAll('.sw-record').length,0);
});
test('native date input events survive other field changes and update the report',()=>{
  const view=open();fill(view);
  fireEvent.input(view.getByLabelText('Начало смены'),{target:{value:'2026-10-18T22:00'}});
  fireEvent.input(view.getByLabelText('Конец смены'),{target:{value:'2026-10-19T03:00'}});
  fireEvent.change(view.getByLabelText('Ставка · JPY / час'),{target:{value:'1500'}});
  fireEvent.click(view.getByRole('button',{name:'Добавить в журнал'}));
  assert.match(view.container.querySelector('.sw-record')!.textContent!,/2026-10-18 22:00/);
  assert.match(view.container.querySelector('.sw-totals')!.textContent!,/2 ч 0 мин/);
  fireEvent.click(view.getByRole('button',{name:'Следующая неделя'}));assert.match(view.container.querySelector('.sw-totals')!.textContent!,/3 ч 0 мин/);
});
test('storage failure keeps the draft and oversized import is not read',async()=>{
  const view=open();fill(view);fireEvent.click(view.getByRole('button',{name:'Добавить в журнал'}));
  const original=w.Storage.prototype.setItem;
  w.Storage.prototype.setItem=function(){throw new Error('quota');};
  try { fireEvent.click(view.getByRole('button',{name:'Сохранить в браузере'}));assert.match(view.getByRole('status').textContent!,/не разрешил сохранение/);assert.equal(view.container.querySelectorAll('.sw-record').length,1); }
  finally { w.Storage.prototype.setItem=original; }
  let reads=0;await act(async()=>{fireEvent.change(view.getByLabelText('Импорт JSON-копии · до 150 КБ'),{target:{files:[{size:150001,text:async()=>{reads++;return '{}';}}]}});});
  assert.equal(reads,0);assert.equal(view.container.querySelectorAll('.sw-record').length,1);
});
