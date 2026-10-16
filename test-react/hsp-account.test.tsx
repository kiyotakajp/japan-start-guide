import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { initialHsp, calculateHsp } from '../frontend/guide/hsp-model';
import { hspSnapshotValues, readHspSnapshot, saveHspSnapshot, loadHspSnapshot, hspEvidenceTasks, saveHspEvidence } from '../frontend/guide/hsp-account';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url:'https://guide.example/guide.html', pretendToBeVisual:true, virtualConsole:new VirtualConsole() });
const w = dom.window;
for (const key of ['window','document','Node','HTMLElement','HTMLInputElement','Event','MouseEvent','FormData','StorageEvent','navigator'] as const) Object.defineProperty(globalThis, key, {value:key === 'window' ? w : w[key], configurable:true, writable:true});
Object.assign(globalThis, {IS_REACT_ACT_ENVIRONMENT:true, requestAnimationFrame:w.requestAnimationFrame.bind(w), cancelAnimationFrame:w.cancelAnimationFrame.bind(w)});
w.matchMedia = () => Object.assign(new w.EventTarget(), {matches:false,media:'',onchange:null,addListener(){},removeListener(){}});
w.HTMLElement.prototype.scrollIntoView = function() {};
const {render,cleanup,fireEvent,act} = await import('@testing-library/react');
const originalFetch = globalThis.fetch;
afterEach(() => {cleanup();w.localStorage.clear();w.history.replaceState(null,'','/guide.html');globalThis.fetch=originalFetch;});
const sample = {...initialHsp(), age:'29',income:'6000000',experience:'5',education:'master' as const};
const metadata = () => ({kind:'guide-tool',guideId:'hsp-calculator',version:1,values:sample,savedAt:'2026-10-16T10:00:00.000Z',total:999});
const item = () => ({itemType:'study',itemKey:'tool:hsp',metadata:metadata()});
const json = (body:unknown,status=200) => new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json'}});
const open = () => {w.history.replaceState(null,'','/guide.html#hsp-calculator');return render(<App page="guide"/>);};
function fill(view: ReturnType<typeof render>) {
  for (const [label,value] of [['Возраст','29'],['Годовое вознаграждение · JPY','6000000'],['Опыт по направлению','5'],['Образование','master']]) fireEvent.change(view.getByLabelText(label!),{target:{value}});
}

test('HSP snapshots whitelist fields, reject malformed data and recompute instead of trusting stored totals', () => {
  assert.equal(readHspSnapshot(metadata())?.result.total,65);
  assert.equal(hspSnapshotValues(initialHsp()),null);
  for (const patch of [{age:'NaN'},{income:'-1'},{experience:'2.5'},{track:'bogus'},{education:'__proto__'},{japanDegree:'true'},{income:'10000000001'}]) assert.equal(hspSnapshotValues({...sample,...patch}),null);
  assert.deepEqual(hspSnapshotValues({...sample,secret:'discard'}),sample);
  assert.equal(readHspSnapshot({...metadata(),version:2}),null);
  assert.equal(readHspSnapshot({...metadata(),savedAt:'bad'}),null);
  assert.equal(readHspSnapshot({...metadata(),guideId:'salary'}),null);
  assert.equal(hspSnapshotValues({...sample,track:'business',age:'bad'})?.age,'');
});

test('save is an explicit CSRF-protected upsert containing answers, actual score, timestamp and stable identity', async () => {
  const calls:{url:string;init:RequestInit|undefined}[]=[];
  globalThis.fetch=async(url,init)=>{calls.push({url:String(url),init});return calls.length===1?json({user:{id:'owner'},csrfToken:'token'}):json({savedItem:{}},201);};
  assert.equal(await saveHspSnapshot(initialHsp(),'ru'),'failed');assert.equal(calls.length,0);
  assert.equal(await saveHspSnapshot(sample,'ru'),'saved');assert.equal(calls.length,2);
  const req=calls[1]!;assert.equal(req.url,'/api/saved-items');assert.equal(req.init?.credentials,'same-origin');
  assert.equal((req.init?.headers as Record<string,string>)['X-CSRF-Token'],'token');
  const body=JSON.parse(String(req.init?.body));assert.equal(body.itemKey,'tool:hsp');assert.equal(body.itemType,'study');
  assert.equal(body.metadata.total,65);assert.deepEqual(body.metadata.values,sample);assert.ok(Date.parse(body.metadata.savedAt));
  assert.equal(body.metadata.rulesCheckedAt,'2026-10-16');assert.match(body.title,/предварительно/);
});

test('explicit loading follows cursor pages and rejects repeated cursors or malformed snapshots', async () => {
  let paths:string[]=[];
  globalThis.fetch=async(url)=>{paths.push(String(url));return String(url).includes('auth/me')?json({user:{id:'owner'},csrfToken:'token'}):String(url).includes('cursor=')?json({savedItems:[item()],nextCursor:null}):json({savedItems:[],nextCursor:'next'});};
  const loaded=await loadHspSnapshot();assert.equal(loaded.status,'loaded');assert.equal(loaded.snapshot?.result.total,65);assert.equal(paths.at(-1),'/api/saved-items?cursor=next');
  paths=[];globalThis.fetch=async(url)=>{paths.push(String(url));return String(url).includes('auth/me')?json({user:{id:'owner'},csrfToken:'token'}):json({savedItems:[],nextCursor:'repeat'});};
  assert.equal((await loadHspSnapshot()).status,'failed');assert.equal(paths.length,3);
  globalThis.fetch=async(url)=>String(url).includes('auth/me')?json({user:{id:'owner'},csrfToken:'token'}):json({savedItems:[{...item(),metadata:{...metadata(),values:{track:'business'}}}]});
  assert.equal((await loadHspSnapshot()).status,'failed');
});

test('auth, quota and network errors do not report success', async () => {
  let calls=0;globalThis.fetch=async()=>{calls++;return json({},401);};
  assert.equal(await saveHspSnapshot(sample,'en'),'login');assert.equal(calls,1);
  assert.equal((await loadHspSnapshot()).status,'login');
  globalThis.fetch=async(url)=>String(url).includes('auth/me')?json({user:{id:'owner'},csrfToken:'token'}):json({error:{code:'SAVED_LIMIT_REACHED'}},409);
  assert.equal(await saveHspSnapshot(sample,'ru'),'limit');
  globalThis.fetch=async()=>{throw new Error('offline');};assert.equal(await saveHspSnapshot(sample,'ru'),'failed');assert.equal((await loadHspSnapshot()).status,'failed');
});

test('evidence uses only counted criteria and stable per-track keys, independent of language and points', async () => {
  const tasks=hspEvidenceTasks({...sample,japanese:'n2',japanDegree:true},'ru');
  assert.ok(tasks.some(t=>t.itemKey==='hsp-professional:japanDegree'));assert.ok(!tasks.some(t=>t.itemKey.endsWith(':japanese')));
  assert.deepEqual(tasks.map(t=>t.itemKey),hspEvidenceTasks({...sample,japanese:'n2',japanDegree:true},'jp').map(t=>t.itemKey));
  assert.equal(new Set(tasks.map(t=>t.itemKey)).size,tasks.length);
  assert.ok(tasks.every(t=>t.title.length<=200 && t.title.startsWith('HSP') && t.completed===false && t.dueDate===null));
  assert.ok(!hspEvidenceTasks({...sample,track:'business',patents:true,qualifications:'2'},'en').some(t=>/age|research|qualifications/.test(t.itemKey)));
  let posted:unknown;
  globalThis.fetch=async(url,init)=>String(url).includes('auth/me')?json({user:{id:'owner'},csrfToken:'token'}):(assert.equal(url,'/api/checklist-items/import'),posted=JSON.parse(String(init?.body)),json({imported:0}));
  assert.equal(await saveHspEvidence(sample,'ru'),'saved');assert.deepEqual(posted,{items:hspEvidenceTasks(sample,'ru')});
});

test('HSP UI does not fetch on visit/edit, locks pending writes and clears stale success after changes', async () => {
  let writes=0;let release:(r:Response)=>void=()=>{};
  globalThis.fetch=async(url)=>String(url).includes('auth/me')?json({user:{id:'owner'},csrfToken:'token'}):(writes++,new Promise<Response>(resolve=>{release=resolve;}));
  const view=open();fill(view);assert.equal(writes,0);
  const button=view.getByRole('button',{name:'Сохранить / обновить расчёт'});
  await act(async()=>{fireEvent.click(button);fireEvent.click(button);});assert.equal(writes,1);
  assert.equal((view.getByRole('group',{name:'Параметры HSP'}) as HTMLFieldSetElement).disabled,true);
  await act(async()=>{release(json({},201));});assert.ok(view.getByText(/Расчёт сохранён в «Сохранено»/));
  assert.equal((view.getByRole('group',{name:'Параметры HSP'}) as HTMLFieldSetElement).disabled,false);
  fireEvent.change(view.getByLabelText('Возраст'),{target:{value:'35'}});assert.equal(view.queryByText(/Расчёт сохранён в «Сохранено»/),null);
  assert.equal(view.getByRole('link',{name:/Мои дела/}).getAttribute('href'),'account.html#tasks');
});

test('manual load asks before replacing a draft and leaves it intact on failure', async () => {
  let calls=0;globalThis.fetch=async()=>{calls++;return json({},503);};
  const view=open();fill(view);fireEvent.click(view.getByRole('button',{name:'Загрузить сохранённый'}));
  assert.equal(calls,0);fireEvent.click(view.getByRole('button',{name:'Отмена'}));assert.equal((view.getByLabelText('Возраст') as HTMLInputElement).value,'29');
  fireEvent.click(view.getByRole('button',{name:'Загрузить сохранённый'}));
  await act(async()=>{fireEvent.click(view.getByRole('button',{name:'Заменить текущие ответы'}));});
  assert.ok(view.getByText(/Не удалось завершить действие/));assert.equal(view.getByTestId('hsp-total').textContent,'65');
});

test('account restore link reloads answers, recomputes score and does not save or import automatically', async () => {
  const paths:string[]=[];
  globalThis.fetch=async(url,init)=>{paths.push(String(url));assert.notEqual(init?.method,'POST');return String(url).includes('auth/me')?json({user:{id:'owner'},csrfToken:'token'}):json({savedItems:[item()],nextCursor:null});};
  w.history.replaceState(null,'','/guide.html?restore=hsp#hsp-calculator');
  let view!:ReturnType<typeof render>;await act(async()=>{view=render(<App page="guide"/>);});
  assert.equal(view.getByTestId('hsp-total').textContent,String(calculateHsp(sample).total));assert.equal((view.getByLabelText('Возраст') as HTMLInputElement).value,'29');
  assert.ok(view.getByText(/Ответы загружены, баллы пересчитаны/));assert.equal(w.location.search,'');assert.equal(paths.length,2);
  fireEvent.click(view.getByRole('button',{name:'Сбросить ↺'}));assert.equal(paths.length,2);assert.equal(view.getByTestId('hsp-total').textContent,'—');
});

test('account destinations are fixed local restore links, and HSP is a guide, not a school', () => {
  const source=readFileSync('assets/js/account.js','utf8');
  const context=runInNewContext(`${source.slice(source.indexOf('function savedItemDestination('),source.indexOf('function renderSavedItems('))}; savedItemDestination;`,{});
  assert.equal(context({...item(),metadata:{url:'https://evil.example/'}}).href,'guide.html?restore=hsp#hsp-calculator');
  const sandbox={} as {JSGPlanner?:{saved:(items:unknown[],type:string)=>unknown[]}};
  runInNewContext(readFileSync('assets/js/planner-model.js','utf8'),sandbox);
  assert.equal(sandbox.JSGPlanner?.saved([item()],'guides').length,1);assert.equal(sandbox.JSGPlanner?.saved([item()],'schools').length,0);
});
