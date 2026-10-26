import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { salaryResult, attendanceResult, emptySalary, sampleSalary, snapshotValues, validDate, shiftDate, daysBetween } from '../frontend/guide/practical-calculations';
import { loadSnapshot, saveSnapshot, saveTasks } from '../frontend/guide/practical-api';
import { practicalIds } from '../frontend/guide/practical-model';
import { practicalEntries } from '../frontend/guide/practical-content';
import { everydayEntries } from '../frontend/guide/everyday-content';
import { insuranceDirection } from '../frontend/guide/PracticalTools';
import { taskTemplates } from '../frontend/guide/practical-tasks';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://guide.example/guide.html', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
const w = dom.window;
for (const key of ['window', 'document', 'Node', 'HTMLElement', 'HTMLInputElement', 'Event', 'MouseEvent', 'FormData', 'StorageEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: w.requestAnimationFrame.bind(w), cancelAnimationFrame: w.cancelAnimationFrame.bind(w) });
w.matchMedia = () => Object.assign(new w.EventTarget(), { matches: false, media: '', onchange: null, addListener() {}, removeListener() {} });
w.HTMLElement.prototype.scrollIntoView = function () {};
const { render, cleanup, fireEvent, act } = await import('@testing-library/react');
const originalFetch = globalThis.fetch;
afterEach(() => { cleanup(); w.localStorage.clear(); w.history.replaceState(null, '', '/guide.html'); globalThis.fetch = originalFetch; });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const open = (id: string) => { w.history.replaceState(null, '', `/guide.html#${id}`); return render(<App page="guide" />); };

test('all six practical articles have distinct tools, primary sources and task templates', () => {
  assert.deepEqual(practicalEntries.map(x => x.id), [...practicalIds]);
  for (const entry of practicalEntries) {
    assert.equal(entry.sections.length, entry.id === 'insurance-pension' ? 12 : 4); assert.equal(entry.facts.length, 3);
    assert.equal(entry.checklist.length, 3);
    assert.ok(taskTemplates[entry.id].length >= 2);
    assert.equal(new Set(taskTemplates[entry.id].map(x => x.key)).size, taskTemplates[entry.id].length);
  }
});
test('salary never treats unknowns as zero; supports deficit and rejects impossible or nonfinite entries', () => {
  assert.equal(salaryResult(emptySalary()), null);
  assert.deepEqual(salaryResult(sampleSalary), {gross:300000, deductions:65000, net:235000, expenses:160000, remaining:75000});
  assert.equal(salaryResult({...sampleSalary, expenses:'300000'})!.remaining, -65000);
  for (const bad of ['', '-1', 'Infinity', 'NaN', '1e9', '1.5', '100000001', '<script>']) assert.equal(salaryResult({...sampleSalary, gross:bad}), null);
  assert.equal(salaryResult({...sampleSalary, insurance:'400000'}), null);
  assert.equal(snapshotValues({gross:'1'}, 'salary'), null);
});
test('attendance weights units, accepts school-converted fractions, and never promises immigration approval', () => {
  assert.equal(attendanceResult({total:'100',missed:'7',target:'95'})!.percentage, 93);
  assert.equal(attendanceResult({total:'20',missed:'0.5',target:'90'})!.percentage, 97.5);
  assert.equal(attendanceResult({total:'100',missed:'7',target:'95'})!.belowTarget, true);
  for (const input of [{total:'0',missed:'0',target:'90'}, {total:'20',missed:'21',target:'90'}, {total:'20',missed:'0',target:'101'}, {total:'20',missed:'-1',target:'90'}]) assert.equal(attendanceResult(input), null);
});
test('date arithmetic is calendar-safe across months, leap days and timezones', () => {
  assert.equal(validDate('2026-02-29'), false); assert.equal(validDate('2028-02-29'), true);
  assert.equal(validDate('2026-10-15T00:00:00Z'), false);
  assert.equal(shiftDate('2027-01-02', -7), '2026-12-26');
  assert.equal(daysBetween('2028-02-28','2028-03-01'), 2);
  assert.equal(daysBetween('2026-10-15','2026-10-14'), -1);
});
test('insurance directions separate student relief, employer coverage, dependent pension and job loss', () => {
  assert.match(insuranceDirection('student','unknown').ru, /学生納付特例.*ежегодная/);
  assert.match(insuranceDirection('student','employer').ru, /HR.*не заменяет/);
  assert.match(insuranceDirection('family','dependent').ru, /не означает автоматически.*супруга/);
  assert.match(insuranceDirection('unemployed','none').ru, /任意継続.*отдельные условия/);
});
test('practical deep link and every tool render in all languages without automatic requests', () => {
  globalThis.fetch = async () => { throw new Error('No browsing-time fetch'); };
  for (const entry of practicalEntries) {
    const view = open(entry.id);
    assert.equal(view.container.querySelectorAll('.guide-tool').length, 1);
    for (const [lang, label] of [['ru','Русский'],['en','English'],['jp','日本語']] as const) {
      fireEvent.click(view.getByRole('button', {name:label}));
      assert.equal(view.getByRole('heading', {level:1}).textContent, entry.title[lang]);
      assert.ok(view.container.querySelectorAll('.guide-tool-task').length >= 2);
    }
    view.unmount();
  }
});
test('life hub lists practical tools and everyday guides and an article returns there', async () => {
  const view = open('life');
  const entries = [...practicalEntries, ...everydayEntries];
  assert.equal(view.container.querySelectorAll('.guide-card').length, entries.length);
  for (const entry of entries) assert.equal(view.getByRole('link', {name:entry.title.ru}).getAttribute('href'), `guide.html#${entry.id}`);
  fireEvent.click(view.getByRole('link', {name:practicalEntries[0]!.title.ru}));
  await act(async () => { w.history.replaceState(null, '', '/guide.html#salary'); w.dispatchEvent(new w.HashChangeEvent('hashchange')); });
  assert.equal(view.container.querySelector('.guide-back')?.getAttribute('href'), '#life');
});
test('salary UI preserves numbers across languages and only saves an explicit scenario, never a ledger transaction', async () => {
  const calls: {url:string; init?:RequestInit}[] = [];
  globalThis.fetch = async (input, init) => { calls.push({url:String(input), ...(init ? {init} : {})}); return String(input) === '/api/auth/me' ? json({user:{id:'u'},csrfToken:'csrf'}) : json({}); };
  const view = open('salary');
  assert.equal(calls.length, 0);
  assert.ok((view.getByRole('button', {name:'Сохранить / заменить снимок в кабинете'}) as HTMLButtonElement).disabled);
  fireEvent.click(view.getByRole('button', {name:'Заполнить вымышленный пример'}));
  assert.match(view.container.querySelector('.guide-tool-result')!.textContent!, /235\s?000/);
  fireEvent.click(view.getByRole('button', {name:'English'}));
  assert.equal((view.getByLabelText('Monthly gross pay · ¥') as HTMLInputElement).value, '300000');
  await act(async () => fireEvent.click(view.getByRole('button', {name:'Save / replace account snapshot'})));
  assert.deepEqual(calls.map(x => x.url), ['/api/auth/me','/api/saved-items']);
  const payload = JSON.parse(String(calls[1]!.init!.body));
  assert.equal(payload.itemKey,'tool:salary'); assert.equal(payload.metadata.kind,'guide-tool');
  assert.deepEqual(payload.metadata.values,sampleSalary);
  assert.equal((calls[1]!.init!.headers as Record<string,string>)['X-CSRF-Token'],'csrf');
  assert.equal(view.container.querySelector('.guide-tool-status a')?.getAttribute('href'),'account.html#budget');
});
test('snapshot loading validates stored values and restores only recognized fields', async () => {
  globalThis.fetch = async input => String(input) === '/api/auth/me' ? json({user:{id:'u'},csrfToken:'csrf'}) : json({savedItems:[{itemType:'study', itemKey:'tool:salary', metadata:{version:1,values:{...sampleSalary, password:'ignored'}}}]});
  const result = await loadSnapshot('salary'); assert.equal(result.status,'loaded'); assert.deepEqual(result.values,sampleSalary);
  globalThis.fetch = async input => String(input) === '/api/auth/me' ? json({user:{id:'u'},csrfToken:'csrf'}) : json({savedItems:[{itemType:'study',itemKey:'tool:salary',metadata:{version:1,values:{...sampleSalary,gross:'NaN'}}}]});
  assert.equal((await loadSnapshot('salary')).status,'failed');
});
test('authentication, capacity and network failures do not report a successful snapshot', async () => {
  globalThis.fetch = async () => json({},401); assert.equal(await saveSnapshot('salary',sampleSalary,'Scenario','Note'),'login');
  globalThis.fetch = async input => String(input) === '/api/auth/me' ? json({user:{id:'u'},csrfToken:'csrf'}) : json({error:{code:'SAVED_LIMIT_REACHED'}},409);
  assert.equal(await saveSnapshot('salary',sampleSalary,'Scenario','Note'),'limit');
  globalThis.fetch = async () => {throw new Error('Offline');}; assert.equal(await saveTasks('salary',[{key:'payslip',title:'Check',dueDate:''}]),'failed');
});
test('task save uses stable identity and validates dates before any request', async () => {
  const calls: {url:string; init?:RequestInit}[] = [];
  globalThis.fetch = async (input,init) => {calls.push({url:String(input), ...(init ? {init} : {})}); return String(input) === '/api/auth/me' ? json({user:{id:'u'},csrfToken:'csrf'}) : json({imported:1});};
  assert.equal(await saveTasks('tax-calendar',[{key:'resident-tax',title:'Tax',dueDate:'2026-02-30'}]),'failed'); assert.equal(calls.length,0);
  for (const dueDate of ['2026-11-01','2026-12-01']) assert.equal(await saveTasks('tax-calendar',[{key:'resident-tax',title:'Tax',dueDate}]),'saved');
  const bodies = calls.filter(c=>c.init?.method === 'POST').map(c=>JSON.parse(String(c.init?.body)));
  assert.equal(bodies[0].items[0].itemKey,bodies[1].items[0].itemKey);
  assert.equal(bodies[0].items[0].category,'guide-tools');
  assert.ok(calls.every(c=>!c.url.includes('budget')));
});
test('departure planner labels dates as suggestions, supports custom instalments and exports only selected tasks', async () => {
  let payload: {items:{title:string;dueDate:string|null}[]} | null = null;
  globalThis.fetch = async (input,init) => {if(String(input)==='/api/auth/me') return json({user:{id:'u'},csrfToken:'csrf'}); payload=JSON.parse(String(init?.body));return json({imported:1});};
  const view=open('leaving-japan');
  fireEvent.change(view.getByLabelText('Дата постоянного отъезда'),{target:{value:'2027-01-02'}});
  fireEvent.click(view.getByRole('button',{name:'Заполнить предложенные даты'}));
  const dates=[...view.container.querySelectorAll<HTMLInputElement>('.guide-tool-task input[type="date"]')].map(x=>x.value);
  assert.equal(dates[0],'2026-12-03'); assert.equal(dates[5],'2026-12-26');
  fireEvent.click(view.getByLabelText(taskTemplates['leaving-japan'][0]!.title.ru));
  fireEvent.change(view.getByLabelText('Ещё одно дело / отдельный взнос'),{target:{value:'Дополнительный счёт'}});
  fireEvent.click(view.getByRole('button',{name:'Добавить строку'}));
  await act(async()=>fireEvent.click(view.getByRole('button',{name:'Добавить выбранные дела в кабинет'})));
  assert.ok(payload); const posted=payload as {items:{title:string;dueDate:string|null}[]};
  assert.equal(posted.items.length,6); assert.equal(posted.items.at(-1)!.dueDate,null);
  assert.ok(!posted.items.some(x=>x.title===taskTemplates['leaving-japan'][0]!.title.ru));
  assert.equal(view.container.querySelector('.guide-tool-status a')?.getAttribute('href'),'account.html#tasks');
});
test('account salary rendering recomputes validated inputs and never trusts stored totals', async () => {
  const context={window:{addEventListener(){},JSGAccountGuideTools:undefined as unknown}};
  runInNewContext(await readFile('assets/js/account-guide-tools.js','utf8'),context);
  const model=context.window.JSGAccountGuideTools as {parseSalary:(data:unknown)=>{net:number;remaining:number}|null};
  const result=model.parseSalary({version:1,kind:'guide-tool',net:9999999,values:sampleSalary});
  assert.equal(result!.net,235000); assert.equal(result!.remaining,75000);
  assert.equal(model.parseSalary({version:1,kind:'guide-tool',values:{...sampleSalary,gross:'Infinity'}}),null);
  const source=await readFile('assets/js/account-guide-tools.js','utf8'); assert.doesNotMatch(source,/innerHTML|fetch\(|budget-entries/);
});
