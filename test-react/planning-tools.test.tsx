import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { plannerIds, plannerTitles, isPlannerId } from '../frontend/guide/planning-documents';
import { documentCases, documentList, documentSources, type DocumentCase } from '../frontend/guide/document-checklist';
import { calendarSteps, shiftMonths, buildCalendar, foldCalendarLine } from '../frontend/guide/planning-calendar';
import { savePlannerTasks } from '../frontend/guide/practical-api';
import { urgentCases } from '../frontend/guide/urgent-help';
import { schoolPaths } from '../frontend/guide/after-school';
import { japaneseScenes } from '../frontend/guide/everyday-japanese';
import { workScenarios } from '../frontend/guide/work-problems';
import { filterPlannerIds } from '../frontend/guide/planning-documents';
import { isGuideId } from '../frontend/guide/content';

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

test('HSP calculator validates inputs, updates evidence and preserves answers across languages without saving', () => {
  let calls=0; globalThis.fetch=async()=>{calls++;return json({},401);};
  const view=open('hsp-calculator');
  assert.equal(view.getByTestId('hsp-total').textContent,'—');
  fireEvent.click(view.getByRole('button',{name:/Результат пока не готов\s*К результату ↓/}));
  assert.equal(w.document.activeElement?.id,'hsp-result-heading');
  for(const [label,value] of [['Возраст','29'],['Опыт по направлению','5'],['Годовое вознаграждение · JPY','6000000'],['Образование','master']]) fireEvent.change(view.getByLabelText(label!),{target:{value}});
  assert.equal(view.getByTestId('hsp-total').textContent,'65');
  fireEvent.click(view.getByRole('checkbox',{name:'Степени в разных областях · +5'}));
  assert.equal(view.getByTestId('hsp-total').textContent,'70');
  assert.ok(view.getByText(/Порог 70 баллов набран/));
  assert.ok(view.container.querySelector('.hsp-evidence')?.textContent?.includes('Оба диплома'));
  fireEvent.change(view.getByLabelText('Подтверждённый японский'),{target:{value:'n2'}});
  fireEvent.click(view.getByRole('checkbox',{name:'Диплом вуза Японии · +10'}));
  assert.equal(view.getByTestId('hsp-total').textContent,'80');
  assert.ok(view.getByText(/N2 \/ BJT 400–479 не добавлены/));
  fireEvent.change(view.getByLabelText('Годовое вознаграждение · JPY'),{target:{value:'2999999'}});
  assert.ok(view.getByText(/минимум дохода не выполнен/));
  fireEvent.change(view.getByLabelText('Годовое вознаграждение · JPY'),{target:{value:'-2'}});
  assert.equal(view.getByTestId('hsp-total').textContent,'—');
  assert.equal(view.getByLabelText('Годовое вознаграждение · JPY').getAttribute('aria-invalid'),'true');
  fireEvent.click(view.getByRole('button',{name:'English'}));
  assert.equal((view.getByLabelText('Age') as HTMLInputElement).value,'29');
  fireEvent.change(view.getByLabelText('HSP category'),{target:{value:'business'}});
  assert.equal(view.queryByLabelText('Age'),null);
  assert.ok(view.getByText(/revised rules from 16 October 2025/));
  fireEvent.click(view.getByRole('button',{name:'Reset ↺'}));
  assert.equal((view.getByLabelText('Age') as HTMLInputElement).value,'');
  assert.equal(view.getByTestId('hsp-total').textContent,'—');
  assert.equal(calls,0);
});

test('HSP is discoverable through search and visa article links', () => {
  const view=open('guides');
  fireEvent.change(view.getByRole('searchbox'),{target:{value:'hsp'}});
  assert.ok(view.container.querySelector('.planning-hub a[href="#hsp-calculator"]'));
  cleanup();
  const article=open('visa-talent-business');
  assert.ok(article.container.querySelector('.guide-tool-related[href="#hsp-calculator"]'));
});

test('HSP landscape backdrop stays viewport-sized, darkened and scoped to this tool', () => {
  const css=readFileSync(new URL('../frontend/guide/hsp-calculator.css',import.meta.url),'utf8');
  assert.match(css,/html\[data-theme="dark"\] body\.site-refresh\.guide-page:has\(\.hsp-page\)\s*\{\s*--hsp-landscape-shade:linear-gradient/);
  assert.match(css,/html body\.site-refresh\.guide-page:has\(\.hsp-page\)::before\s*\{[^}]*position:fixed;[^}]*pointer-events:none;[^}]*background-image:var\(--hsp-landscape-shade\),url\('\/assets\/images\/ui\/site-background.webp'\)/);
  assert.match(css,/\.guide-main:has\(\.hsp-page\)::before\s*\{\s*display:none;\s*background:none;/);
  assert.ok(readFileSync(new URL('../assets/images/ui/site-background.webp',import.meta.url)).length>1000);
  assert.match(css,/background-size:cover/);
  assert.match(css,/background-repeat:no-repeat/);
  assert.match(css,/forced-colors:active.*::before,\.hsp-heading-art \{ display:none;/);
  assert.match(css,/@media print \{ html body\.site-refresh\.guide-page:has\(\.hsp-page\)::before \{ display:none;/);
  const view=open('hsp-calculator');
  assert.ok(view.container.querySelector('.hsp-page .hsp-art-forest'));
  cleanup();
  assert.equal(open('after-school').container.querySelector('.hsp-page'),null);
});

test('HSP reference layout keeps a separate live input summary, truthful totals and an explicit edit action', () => {
  const view=open('hsp-calculator');
  assert.ok(view.container.querySelector('.hsp-page .hsp-heading-art[aria-hidden="true"]'));
  const summary=view.getByRole('region',{name:'Исходные данные'});
  assert.equal(summary.parentElement?.className,'hsp-results');
  assert.equal(view.container.querySelector('.hsp-total-row dd')?.textContent,'—');
  for(const [label,value] of [['Возраст','29'],['Опыт по направлению','5'],['Годовое вознаграждение · JPY','6000000'],['Образование','master']]) fireEvent.change(view.getByLabelText(label!),{target:{value}});
  assert.match(summary.textContent!,/6\s000\s000/);
  assert.equal(view.container.querySelector('.hsp-total-row dd')?.textContent,'65');
  fireEvent.click(view.getByRole('button',{name:'Изменить'}));
  assert.equal(w.document.activeElement?.id,'hsp-track');
  assert.equal((view.getByLabelText('Возраст') as HTMLInputElement).value,'29');
  fireEvent.click(view.getByRole('checkbox',{name:'Степени в разных областях · +5'}));
  assert.match(summary.textContent!,/Доп. баллы\+5/);
  assert.equal(view.container.querySelector('.hsp-total-row dd')?.textContent,'70');
  fireEvent.change(view.getByLabelText('Годовое вознаграждение · JPY'),{target:{value:'-1'}});
  assert.match(summary.textContent!,/Проверь значение/);
  assert.equal(view.container.querySelector('.hsp-total-row dd')?.textContent,'—');
  cleanup();
  const other=open('after-school');
  assert.equal(other.container.querySelector('.hsp-page'),null);
  assert.equal(other.container.querySelector('.hsp-heading-art'),null);
});

test('new learning and workplace data is complete, original, localized and uses stable task identities', () => {
  assert.equal(schoolPaths.length,4); assert.equal(workScenarios.length,3);
  for (const p of schoolPaths) {
    assert.ok(isGuideId(p.related)); assert.ok(p.sources.length);
    for(const lang of ['ru','en','jp'] as const) for(const value of [p.title,p.fit,p.duration,p.entry,p.cost,p.limit,...p.steps]) assert.ok(value[lang].trim());
  }
  for (const p of workScenarios) {
    assert.ok(isGuideId(p.related)); assert.ok(p.phrase && p.reading);
    for(const lang of ['ru','en','jp'] as const) for(const value of [p.title,p.first,p.contact,p.meaning,...p.steps,...p.rules.flatMap(r=>[r.title,r.text])]) assert.ok(value[lang].trim());
    for(const rule of p.rules) for(const source of rule.sources) assert.match(new URL(source.url).hostname,/\.go\.jp$/);
  }
  for(const p of [...schoolPaths,...workScenarios]) {
    assert.equal(new Set(p.tasks.map(t=>t.key)).size,p.tasks.length);
    for(const t of p.tasks) for(const lang of ['ru','en','jp'] as const) assert.ok(`${p.title[lang]}: ${t.title[lang]}`.length<=200);
  }
  assert.equal(japaneseScenes.length,5);
  const phrases = japaneseScenes.flatMap(s=>s.phrases);
  assert.equal(phrases.length,15); assert.equal(new Set(phrases.map(p=>p.japanese)).size,15);
  for(const p of phrases) {
    assert.match(p.reading,/^[\u3040-\u309fー。、\s]+$/); assert.match(p.replyReading,/^[\u3040-\u309fー。、\s]+$/);
    for(const lang of ['ru','en','jp'] as const) for(const value of [p.meaning,p.replyMeaning,p.note]) assert.ok(value[lang].trim());
  }
  for(const s of japaneseScenes) { assert.equal(s.quiz.choices.length,3); assert.ok(s.quiz.correct>=0 && s.quiz.correct<3); }
});

test('planner discovery works in category filters and search without interpreting markup', () => {
  assert.ok(filterPlannerIds('переработки','work').includes('work-problems'));
  assert.ok(filterPlannerIds('больница','language').includes('everyday-japanese'));
  assert.ok(filterPlannerIds('университет','study').includes('after-school'));
  assert.deepEqual(filterPlannerIds('<script>','all'),[]);
  const view = open('guides');
  fireEvent.change(view.getByRole('searchbox'),{target:{value:'безработица'}});
  assert.ok(view.container.querySelector('.planning-hub a[href="#work-problems"]'));
  assert.equal(view.queryByText('Ничего не найдено'),null);
});

test('after-school comparison preserves four choices and changes only the active preparation plan', () => {
  const view = open('after-school');
  assert.equal(view.container.querySelectorAll('.path-card').length,4);
  fireEvent.click(view.getByRole('button',{name:'План подготовки · Работа ↓'}));
  assert.ok(view.getByRole('heading',{name:'Следующие шаги · Работа'}));
  assert.equal(w.document.activeElement?.id,'after-school-plan');
  assert.ok(view.getByRole('checkbox',{name:'Подготовить резюме и опыт работы'}));
  assert.equal(view.queryByRole('checkbox',{name:'Сравнить 2–3 программы и диплом'}),null);
});

test('language practice reveals hints, scores each situation once, allows retries and resets explicitly', () => {
  const view = open('everyday-japanese');
  fireEvent.click(view.getByRole('checkbox',{name:'Скрыть чтение и перевод'}));
  assert.equal(view.queryByText('こうざを かいせつしたいです。'),null);
  fireEvent.click(view.getAllByRole('button',{name:'Показать чтение и перевод'})[0]!);
  assert.ok(view.getByText('こうざを かいせつしたいです。'));
  fireEvent.click(view.getByRole('button',{name:'口座を開設したいです。'}));
  assert.ok(view.getByText('Пока не то — попробуй ещё раз'));
  assert.equal(view.getByRole('progressbar').getAttribute('value'),'0');
  for(const s of japaneseScenes) {
    fireEvent.click(view.getByRole('button',{name:s.title.ru}));
    fireEvent.click(view.getByRole('button',{name:s.quiz.choices[s.quiz.correct]!}));
    assert.ok((view.getByRole('button',{name:s.quiz.choices[s.quiz.correct]!}) as HTMLButtonElement).disabled);
  }
  assert.equal(view.getByRole('progressbar').getAttribute('value'),'5');
  fireEvent.click(view.getByRole('button',{name:'English'}));
  assert.equal(view.getByRole('progressbar').getAttribute('value'),'5');
  fireEvent.click(view.getByRole('button',{name:'Restart practice'}));
  assert.equal(view.getByRole('progressbar').getAttribute('value'),'0');
});

test('work cases replace steps and checklists, focus the new heading and never save automatically', () => {
  let calls=0; globalThis.fetch=async()=>{calls++;return json({},401);};
  const view=open('work-problems');
  fireEvent.click(view.getByRole('checkbox',{name:'Сохранить договор и условия оплаты'}));
  fireEvent.click(view.getByRole('button',{name:/Потерял работу/}));
  assert.equal(w.document.activeElement?.id,'work-scenario-title');
  assert.ok(view.getByText(/7-дневный период/));
  assert.ok(view.getByRole('checkbox',{name:/Запросить 離職票/}));
  assert.equal(view.queryByRole('checkbox',{name:'Сохранить договор и условия оплаты'}),null);
  assert.equal(calls,0);
});

test('new checklist imports validate scopes and send completion only on explicit save', async () => {
  const payloads:any[]=[];
  globalThis.fetch=async(url,init)=>{
    if(String(url).endsWith('/auth/me'))return json({user:{id:'fixture'},csrfToken:'test'});
    payloads.push(JSON.parse(String(init?.body)));return json({imported:4});
  };
  const view=open('after-school');
  fireEvent.click(view.getByRole('checkbox',{name:'Сравнить 2–3 программы и диплом'}));
  assert.equal(payloads.length,0);
  await act(async()=>fireEvent.click(view.getByRole('button',{name:'Добавить список в мои дела'})));
  assert.equal(payloads[0].items[0].itemKey,'after-school-college:courses');
  assert.equal(payloads[0].items[0].completed,true);
  await act(async()=>fireEvent.click(view.getByRole('button',{name:'Добавить список в мои дела'})));
  assert.deepEqual(payloads[0],payloads[1]);
  assert.equal(await savePlannerTasks('work-problems-job-loss',[{key:'isa',title:'Test',dueDate:'',completed:false}]),'saved');
  const count=payloads.length;
  assert.equal(await savePlannerTasks('work-problems-arbitrary',[{key:'isa',title:'Test',dueDate:'',completed:false}]),'failed');
  assert.equal(await savePlannerTasks('after-school-constructor',[{key:'isa',title:'Test',dueDate:'',completed:false}]),'failed');
  assert.equal(payloads.length,count);
});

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
      if (id === 'student-work') {
        // Only a local JSON journal import and an optional employer alias; no private-document upload.
        assert.equal(view.container.querySelector('input[type=file]')?.getAttribute('accept'),'.json,application/json');
        assert.equal(view.container.querySelectorAll('input[type=file]').length,1);
        assert.equal(view.container.querySelectorAll('input[type=password]').length,0);
      } else assert.equal(view.container.querySelectorAll('input[type=file], input[type=text]:not([inputmode="numeric"]), input[type=password]').length,0);
      if (id === 'hsp-calculator') assert.equal(view.container.querySelectorAll('input[inputmode="numeric"]').length,3);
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
  assert.equal(view.getByRole('link',{name:'Мои документы →'}).getAttribute('href'),'account.html?documents=general#documents');
  globalThis.fetch = async()=>{throw new Error('offline');};
  await act(async()=>fireEvent.click(view.getByRole('button',{name:'Добавить список в мои дела'})));
  assert.ok(view.getByText(/Не удалось подтвердить сохранение/));
  globalThis.fetch = async(url)=>String(url).endsWith('/auth/me') ? json({user:{id:'test'},csrfToken:'token'}) : json({imported:6});
  await act(async()=>fireEvent.click(view.getByRole('button',{name:'Добавить список в мои дела'})));
  assert.ok(view.getByText(/Добавлено в общие документы/));
  assert.equal(view.getByRole('link',{name:'Мои документы →'}).getAttribute('href'),'account.html?documents=general#documents');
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
