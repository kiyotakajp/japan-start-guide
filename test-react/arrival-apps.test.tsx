import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { arrivalApps, aiPrompts, appCategories, appsChecked } from '../frontend/guide/arrival-apps';
import { filterPlannerIds, isPlannerId } from '../frontend/guide/planning-documents';

test('arrival recommendations have unique ids, localized purpose, three steps and official sources', () => {
  assert.equal(arrivalApps.length,10);
  assert.equal(new Set(arrivalApps.map(a=>a.id)).size,arrivalApps.length);
  assert.match(appsChecked,/^\d{4}-\d{2}-\d{2}$/);
  for(const app of arrivalApps) {
    assert.equal(app.steps.length,3);
    for(const lang of ['ru','en','jp'] as const) {
      for(const value of [app.purpose,app.caution,...app.steps]) assert.ok(value[lang].length>10);
      assert.ok(app.when[lang].length>0);
      assert.ok(appCategories[app.category][lang]);
    }
    for(const link of [app.link,...app.sources]) assert.equal(new URL(link.url).protocol,'https:');
  }
  const ai=arrivalApps.find(a=>a.id==='ai')!;
  assert.match(ai.purpose.ru,/Рекомендация автора/);
  assert.match(ai.caution.en,/not a claim of greater accuracy/);
  assert.match(arrivalApps.find(a=>a.id==='nerv')!.caution.en,/late or not at all/);
  assert.match(arrivalApps.find(a=>a.id==='paypay')!.steps[0]!.en,/Overseas numbers are not accepted/);
  assert.match(arrivalApps.find(a=>a.id==='safety-tips')!.caution.en,/Russian is not/);
  assert.match(arrivalApps.find(a=>a.id==='garbage')!.caution.en,/Not every municipality/);
});
test('new guide is discoverable by app name and purpose without changing unrelated categories',()=>{
  assert.ok(isPlannerId('arrival-apps'));
  for(const query of ['NERV','ИИ','переводчик','PayPay','мусор','翻訳','ChatGPT']) assert.ok(filterPlannerIds(query,'all').includes('arrival-apps'));
  for(const c of ['arrival','language','practical'] as const) assert.ok(filterPlannerIds('',c).includes('arrival-apps'));
  assert.ok(!filterPlannerIds('','visa').includes('arrival-apps'));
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
function open(){w.history.replaceState(null,'','/guide.html#arrival-apps');return render(<App page="guide"/>);}

test('filters, instructions, prompt navigation and external links work without network writes',()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;throw Error('unexpected request');};
  const v=open();
  assert.equal(v.container.querySelectorAll('.apps-card').length,10);
  fireEvent.click(v.getByRole('button',{name:'ИИ и перевод'}));
  assert.equal(v.container.querySelectorAll('.apps-card').length,2);
  assert.equal(v.getByRole('button',{name:'ИИ и перевод'}).getAttribute('aria-pressed'),'true');
  fireEvent.click(v.getByRole('button',{name:'Все задачи'}));
  const first=v.container.querySelector('.apps-card details') as HTMLDetailsElement;
  fireEvent.click(first.querySelector('summary')!);
  assert.equal(first.open,true);
  assert.equal(first.querySelectorAll('ol li').length,3);
  fireEvent.click(v.getByRole('button',{name:'Готовые запросы для ИИ ↓'}));
  assert.equal(w.document.activeElement?.id,'apps-prompt-heading');
  assert.equal(w.location.hash,'#arrival-apps');
  for(const link of v.container.querySelectorAll<HTMLAnchorElement>('.arrival-apps a[target="_blank"]')) assert.equal(link.rel,'noopener noreferrer');
  assert.equal(calls,0);
});
test('prompt copy uses selected language and scenario; failure offers manual selection',async()=>{
  const v=open();let written='';
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async(value:string)=>{written=value;}},configurable:true});
  fireEvent.click(v.getByRole('button',{name:'Написать ответ'}));
  await act(async()=>{fireEvent.click(v.getByRole('button',{name:'Скопировать запрос'}));});
  assert.equal(written,aiPrompts.find(p=>p.id==='reply')!.text.ru);
  assert.ok(v.getByText('Запрос скопирован. Замени […] перед отправкой.'));
  fireEvent.click(v.getByRole('button',{name:'Разобрать уведомление'}));
  assert.equal(v.queryByText('Запрос скопирован. Замени […] перед отправкой.'),null);
  Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async()=>{throw Error('denied');}},configurable:true});
  await act(async()=>{fireEvent.click(v.getByRole('button',{name:'Скопировать запрос'}));});
  assert.ok(v.getByText(/Копирование недоступно/));
  fireEvent.click(v.getByRole('button',{name:'Выделить текст'}));
  const field=v.getByLabelText('Разобрать уведомление') as HTMLTextAreaElement;
  assert.equal(field.readOnly,true);
  assert.equal(field.selectionStart,0);assert.equal(field.selectionEnd,field.value.length);
  assert.equal(v.container.querySelectorAll('input[type=file]').length,0);
});
test('all languages render real localized content and fresh-page hash opens the app guide',()=>{
  for(const language of ['ru','en','jp'] as const) {
    w.localStorage.setItem('siteLanguage',language);
    const v=open();
    assert.equal(v.container.querySelectorAll('.apps-card').length,10);
    assert.equal(v.container.querySelector('time')?.dateTime,appsChecked);
    assert.equal(v.getByLabelText(aiPrompts[0]!.title[language]).getAttribute('readonly'),'');
    assert.equal((v.getByLabelText(aiPrompts[0]!.title[language]) as HTMLTextAreaElement).value,aiPrompts[0]!.text[language]);
    cleanup();
  }
});
