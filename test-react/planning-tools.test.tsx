import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { plannerIds, plannerTitles, documentCases, documentList, documentSources, isPlannerId, type DocumentCase } from '../frontend/guide/planning-documents';
import { calendarSteps, shiftMonths, buildCalendar, foldCalendarLine } from '../frontend/guide/planning-calendar';
import { savePlannerTasks } from '../frontend/guide/practical-api';
import { urgentCases } from '../frontend/guide/urgent-help';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'https://guide.example/guide.html', pretendToBeVisual:true, virtualConsole:new VirtualConsole() });
const w = dom.window;
for (const key of ['window','document','Node','HTMLElement','HTMLInputElement','Event','MouseEvent','FormData','StorageEvent','navigator'] as const) Object.defineProperty(globalThis, key, {value:key === 'window' ? w : w[key], configurable:true, writable:true});
Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT:true, requestAnimationFrame:w.requestAnimationFrame.bind(w), cancelAnimationFrame:w.cancelAnimationFrame.bind(w)});
w.matchMedia = () => Object.assign(new w.EventTarget(), {matches:false, media:'', onchange:null, addListener(){}, removeListener(){}});
w.HTMLElement.prototype.scrollIntoView = function () {};
const { render, cleanup, fireEvent, act } = await import('@testing-library/react');
const originalFetch = globalThis.fetch;
afterEach(() => {cleanup(); w.localStorage.clear(); w.history.replaceState(null,'','/guide.html'); globalThis.fetch = originalFetch;});
const open = (id:string) => {w.history.replaceState(null,'',`/guide.html#${id}`); return render(<App page="guide"/>);};
const json = (body:unknown, status=200) => new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});

test('document cases stay distinct, localized and link to official forms without sensitive inputs', () => {
  for (const kind of Object.keys(documentCases) as DocumentCase[]) {
    for (const funding of ['self','sponsor','scholarship'] as const) {
      const list = documentList(kind,funding);
      assert.ok(list.length >= 5 && list.length <= 12);
      assert.equal(new Set(list.map(x=>x.key)).size,list.length);
      for (const x of list) for (const lang of ['ru','en','jp'] as const) {
        assert.ok(x.title[lang] && x.note[lang]);
        assert.ok(`${documentCases[kind][lang]}: ${x.title[lang]}`.length <= 200);
      }
    }
    for (const source of documentSources[kind]) assert.match(new URL(source.url).hostname, /\.(go\.jp|emb-japan\.go\.jp)$/);
  }
  assert.ok(documentList('student-coe','sponsor').some(x=>x.key==='funding-sponsor'));
  assert.ok(!documentList('student-visa','sponsor').some(x=>x.key==='funding-sponsor'));
  assert.ok(documentList('renewal','self').some(x=>x.key==='residence-card'));
  assert.ok(!documentList('work-coe','self').some(x=>x.key==='residence-card'));
  assert.equal(isPlannerId('__proto__'),false);
});

test('month arithmetic clamps at month end and is timezone independent', () => {
  assert.equal(shiftMonths('2028-05-31',-3),'2028-02-29');
  assert.equal(shiftMonths('2027-05-31',-3),'2027-02-28');
  assert.equal(shiftMonths('2027-01-31',-3),'2026-10-31');
  assert.equal(shiftMonths('2027-02-30',-3),'');
  assert.equal(shiftMonths('2000-01-01',-1),'');
});

test('calendar separates personal dates, planning estimates and conditional ISA window', () => {
  assert.deepEqual(calendarSteps('study','','',false),[]);
  const study = calendarSteps('study','2027-09-01','2027-03-01',false);
  assert.equal(study.find(x=>x.key==='research')?.date,'2026-11-01');
  assert.equal(study.find(x=>x.key==='school-deadline')?.kind,'entered');
  assert.ok(!study.some(x=>x.kind==='rule'));
  assert.deepEqual(study.map(x=>x.date),study.map(x=>x.date).sort());
  assert.equal(calendarSteps('renewal','2027-05-31','',false).length,3);
  const renewal = calendarSteps('renewal','2027-05-31','',true);
  assert.equal(renewal.find(x=>x.key==='window')?.date,'2027-02-28');
  assert.equal(renewal.find(x=>x.key==='window')?.kind,'rule');
  assert.equal(renewal.find(x=>x.key==='expiry')?.kind,'entered');
});

test('ICS uses exclusive all-day end, stable IDs, escaping and UTF-8 octet folding', () => {
  const event = {key:'one',title:'資料, тест; \\ \\n\nEND:VEVENT',note:'Line 1\r\nLine 2',date:'2028-02-29'};
  const text = buildCalendar('calendar-study-2028-02-29',[event],'ru',new Date('2026-10-15T00:00:00Z'))!;
  assert.match(text,/DTSTART;VALUE=DATE:20280229\r\nDTEND;VALUE=DATE:20280301/);
  assert.equal(text.split('\r\n').filter(x=>x==='END:VEVENT').length,1);
  assert.match(text,/DESCRIPTION:Line 1\\nLine 2/);
  assert.match(text,/UID:calendar-study-2028-02-29-one@japan-start-guide/);
  assert.ok(!text.includes('VALARM'));
  const long = foldCalendarLine('SUMMARY:'+ '日本, Япония 🗾'.repeat(40));
  for (const line of long.split('\r\n')) assert.ok(new TextEncoder().encode(line).length <= 75);
  assert.equal(long.replace(/\r\n /g,''),'SUMMARY:'+ '日本, Япония 🗾'.repeat(40));
  assert.equal(buildCalendar('bad\nUID:x',[event],'ru'),null);
  assert.equal(buildCalendar('good',[],'ru'),null);
  assert.equal(buildCalendar('good',[{...event,date:'2100-12-31'}],'ru'),null);
  assert.equal(buildCalendar('good',[event,event],'ru'),null);
});

test('tool routes render in all languages and do not auto-save or request private data', () => {
  globalThis.fetch = async()=>{throw new Error('No automatic calls');};
  for (const id of plannerIds) {
    const view = open(id);
    for (const [lang,label] of [['ru','Русский'],['en','English'],['jp','日本語']] as const) {
      fireEvent.click(view.getByRole('button',{name:label}));
      assert.equal(view.getByRole('heading',{level:1}).textContent,plannerTitles[id][lang]);
      assert.equal(view.container.querySelectorAll('input[type=file], input[type=text], input[type=password]').length,0);
    }
    view.unmount();
  }
});

test('documents react to case and funding; progress stays scoped to each procedure', () => {
  const view = open('documents-helper');
  fireEvent.click(view.getByRole('checkbox',{name:/Паспорт и совпадение/}));
  assert.equal(view.getByRole('progressbar').getAttribute('value'),'1');
  fireEvent.change(view.getByLabelText('Кто оплачивает учёбу?'),{target:{value:'sponsor'}});
  assert.ok(view.getByRole('checkbox',{name:/Документы спонсора/}));
  fireEvent.change(view.getByLabelText('Что готовишь?'),{target:{value:'student-visa'}});
  assert.equal(view.getByRole('progressbar').getAttribute('value'),'0');
  assert.equal(view.queryByLabelText('Кто оплачивает учёбу?'),null);
  fireEvent.change(view.getByLabelText('Что готовишь?'),{target:{value:'admission'}});
  assert.equal(view.getByRole('progressbar').getAttribute('value'),'1');
});

test('calendar requires dates, blocks conflicting deadline and keeps conditional window opt-in', () => {
  const view = open('preparation-calendar');
  const button = view.getByRole('button',{name:'Скачать календарь .ics'}) as HTMLButtonElement;
  assert.ok(button.disabled);
  fireEvent.change(view.getByLabelText('Дата начала учёбы'),{target:{value:'2027-09-01'}});
  assert.equal(button.disabled,false);
  fireEvent.change(view.getByLabelText('Дедлайн школы, если известен'),{target:{value:'2027-10-01'}});
  assert.ok(button.disabled); assert.ok(view.getByRole('alert'));
  fireEvent.change(view.getByLabelText('Что планируешь?'),{target:{value:'renewal'}});
  assert.ok(button.disabled);
  fireEvent.change(view.getByLabelText('Окончание срока пребывания'),{target:{value:'2027-05-31'}});
  assert.equal(view.queryByText('Проверить открытие приёма заявления'),null);
  fireEvent.click(view.getByRole('checkbox',{name:/Текущий разрешённый срок/}));
  assert.ok(view.getByText('Проверить открытие приёма заявления'));
  assert.ok(view.getByText('28.02.2027'));
});

test('planner save validates before fetching; sends current marks with CSRF and stable identities', async () => {
  let calls = 0; let payload: any;
  globalThis.fetch = async (url,init) => {
    calls++;
    if(String(url).endsWith('/auth/me')) return json({user:{id:'test'},csrfToken:'token'});
    assert.equal(new Headers(init?.headers).get('X-CSRF-Token'),'token');
    assert.equal(init?.credentials,'same-origin');
    payload = JSON.parse(String(init?.body)); return json({imported:1});
  };
  const task = {key:'passport',title:'Паспорт',dueDate:'',completed:true};
  assert.equal(await savePlannerTasks('bad',[task]),'failed');
  assert.equal(await savePlannerTasks('documents-admission',[{...task,dueDate:'2026-02-30'}]),'failed');
  assert.equal(calls,0);
  assert.equal(await savePlannerTasks('documents-admission',[task]),'saved');
  assert.deepEqual(payload.items,[{category:'guide-tools',itemKey:'documents-admission:passport',title:'Паспорт',completed:true,dueDate:null}]);
});

test('save UI explains unauthenticated and failure states without claiming success', async () => {
  globalThis.fetch = async()=>json({},401);
  const view = open('documents-helper');
  await act(async()=>fireEvent.click(view.getByRole('button',{name:'Добавить список в мои дела'})));
  assert.ok(view.getByText(/Войди в кабинет/));
  assert.equal(view.getByRole('link',{name:/^Мои дела/}).getAttribute('href'),'account.html#tasks');
  globalThis.fetch = async()=>{throw new Error('offline');};
  await act(async()=>fireEvent.click(view.getByRole('button',{name:'Добавить список в мои дела'})));
  assert.ok(view.getByText(/Не удалось подтвердить сохранение/));
});

test('urgent cases include contacts, evidence and Japanese phrases; changing case replaces instructions', () => {
  assert.equal(new Set(urgentCases.map(x=>x.id)).size,5);
  for (const x of urgentCases) {
    assert.ok(x.sources.length && x.phrase && x.reading);
    for (const lang of ['ru','en','jp'] as const) for (const value of [x.title,x.first,x.bring,x.contact,x.meaning,...x.steps]) assert.ok(value[lang]);
  }
  const view = open('urgent-help');
  assert.equal(view.getByRole('link',{name:'119 · Скорая / пожар'}).getAttribute('href'),'tel:119');
  fireEvent.click(view.getByRole('button',{name:/Потеряна карта/}));
  assert.ok(view.getByText(/в течение 14 дней/));
  assert.equal(view.queryByText('救急車を呼んでください。'),null);
  fireEvent.click(view.getByRole('button',{name:/Не платят/}));
  assert.ok(view.getByText('給料が支払われていません。相談したいです。'));
  assert.equal(w.document.activeElement?.id,'planning-urgent-title');
});

test('print is explicit and calendar download includes only selected steps', async () => {
  let prints = 0; const oldPrint = w.print; w.print = () => {prints++;};
  const oldCreate = URL.createObjectURL, oldRevoke = URL.revokeObjectURL, oldClick = w.HTMLAnchorElement.prototype.click;
  let blob: Blob | undefined; let filename = '';
  URL.createObjectURL = value => {blob = value as Blob; return 'blob:fixture';};
  URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () {filename = this.download;};
  try {
    const view = open('preparation-calendar');
    fireEvent.change(view.getByLabelText('Дата начала учёбы'),{target:{value:'2027-09-01'}});
    fireEvent.click(view.getByRole('checkbox',{name:/Выбрать программы/}));
    fireEvent.click(view.getByRole('button',{name:'Скачать календарь .ics'}));
    assert.equal(filename,'japan-plan-study-2027-09-01.ics');
    const text = await blob!.text();
    assert.equal(text.split('BEGIN:VEVENT').length-1,4);
    assert.ok(!text.includes('-research@'));
    assert.equal(prints,0);
    fireEvent.click(view.getByRole('button',{name:'Печать / сохранить PDF'}));
    assert.equal(prints,1);
  } finally {w.print=oldPrint; URL.createObjectURL=oldCreate; URL.revokeObjectURL=oldRevoke; w.HTMLAnchorElement.prototype.click=oldClick;}
});
