import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { evidenceSteps, filingSteps, incomeCases, incomeChecked, incomeFaq, incomeSources } from '../frontend/guide/income-abroad';
import { filterPlannerIds, isPlannerId } from '../frontend/guide/planning-documents';

test('income scenarios contain translated instructions and primary sources',()=>{
  assert.equal(incomeCases.length,5);
  assert.equal(new Set(incomeCases.map(x=>x.id)).size,5);
  assert.equal(evidenceSteps.length,5);
  assert.match(incomeChecked,/^\d{4}-\d{2}-\d{2}$/);
  for(const x of incomeCases){
    assert.equal(x.rows.length,3);
    assert.ok(x.sources.length>=2);
    for(const lang of ['ru','en','jp'] as const){
      for(const value of [x.title,x.summary,x.caution,...x.rows.flatMap(r=>[r.title,r.text])]) assert.ok(value[lang].length>0);
      for(const row of x.rows) assert.ok(row.text[lang].length>30);
    }
  }
  for(const lang of ['ru','en','jp'] as const) for(const value of [...filingSteps,...evidenceSteps.flatMap(x=>[x.title,x.text]),...incomeFaq.flatMap(x=>[x.title,x.text])]) assert.ok(value[lang].length>0);
  for(const source of Object.values(incomeSources)){
    const url=new URL(source.url);assert.equal(url.protocol,'https:');
    assert.ok(['www.nta.go.jp','www.keisan.nta.go.jp','www.moj.go.jp','www.city.yokohama.lg.jp','support.google.com','help.twitch.tv'].includes(url.hostname));
  }
});
test('content separates donations from gifts, filing exceptions from exemptions, and taxes from work permission',()=>{
  assert.match(incomeCases.find(x=>x.id==='donations')!.rows[0]!.text.en,/Practical inference/);
  assert.match(incomeCases.find(x=>x.id==='donations')!.rows[2]!.text.en,/Never invent/);
  assert.match(incomeFaq.find(x=>x.id==='small')!.text.en,/only to qualifying employees/);
  assert.match(incomeFaq.find(x=>x.id==='small')!.text.en,/resident-tax filing separately/);
  assert.match(incomeFaq.find(x=>x.id==='visa')!.text.en,/separate from tax/);
  assert.match(incomeFaq.find(x=>x.id==='storage')!.text.en,/not the business\/miscellaneous boundary/);
  assert.match(incomeCases.find(x=>x.id==='creator')!.rows[1]!.text.en,/not all viewer spending/);
});
test('income hub is searchable in relevant guide categories',()=>{
  assert.ok(isPlannerId('income-abroad'));
  for(const q of ['донаты','налоги','фриланс','зарубежная зарплата','Twitch','AdSense','投げ銭','foreign salary']) assert.ok(filterPlannerIds(q,'all').includes('income-abroad'),q);
  for(const category of ['arrival','work','practical'] as const) assert.ok(filterPlannerIds('',category).includes('income-abroad'));
  assert.ok(!filterPlannerIds('','language').includes('income-abroad'));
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
function open(){w.history.replaceState(null,'','/guide.html#income-abroad');return render(<App page="guide"/>);}

test('scenario buttons, evidence jump, checklist, reset and print work without network calls',async()=>{
  let calls=0;globalThis.fetch=async()=>{calls++;throw Error('unexpected network request');};
  const v=open();
  await act(async()=>{});
  for(const x of incomeCases){
    const button=v.getByRole('button',{name:new RegExp(x.title.ru.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))});
    fireEvent.click(button);
    assert.equal(button.getAttribute('aria-pressed'),'true');
    assert.equal(v.container.querySelector('#income-case-heading')?.textContent,x.title.ru);
    assert.equal(v.container.querySelectorAll('.income-choices [aria-pressed=true]').length,1);
  }
  fireEvent.click(v.getByRole('button',{name:'Как подтвердить доход ↓'}));
  assert.equal(w.document.activeElement?.id,'income-evidence-heading');
  assert.equal(w.location.hash,'#income-abroad');
  for(const checkbox of v.getAllByRole('checkbox'))fireEvent.click(checkbox);
  assert.equal(v.getByRole('progressbar').getAttribute('value'),'5');
  assert.ok(v.getByText('5 / 5 · подготовлено'));
  fireEvent.click(v.getByRole('button',{name:'Сбросить отметки'}));
  assert.equal(v.getByRole('progressbar').getAttribute('value'),'0');
  assert.equal((v.getByRole('button',{name:'Сбросить отметки'}) as HTMLButtonElement).disabled,true);
  let printed=0;w.print=()=>{printed++;};
  fireEvent.click(v.getByRole('button',{name:'Печать / сохранить PDF'}));assert.equal(printed,1);
  const twitch=v.getByText('Twitch',{selector:'summary'});
  fireEvent.click(twitch);assert.equal((twitch.parentElement as HTMLDetailsElement).open,true);
  for(const link of v.container.querySelectorAll<HTMLAnchorElement>('.income-guide a[target="_blank"]'))assert.equal(link.rel,'noopener noreferrer');
  assert.equal(v.container.querySelectorAll('input[type=file]').length,0);
  assert.equal(calls,0);
});
test('direct route renders localized material, valid related routes, and no stored financial inputs',()=>{
  for(const lang of ['ru','en','jp'] as const){
    w.localStorage.setItem('siteLanguage',lang);const v=open();
    assert.equal(v.container.querySelector('time')?.dateTime,incomeChecked);
    assert.equal(v.container.querySelector('#income-case-heading')?.textContent,incomeCases[0]!.title[lang]);
    assert.equal(v.getAllByRole('checkbox').length,5);
    assert.equal(v.container.querySelectorAll('.income-evidence-list li').length,5);
    assert.ok(v.container.querySelector('.income-guide a[href="#arrival-apps"]'));
    assert.ok(v.container.querySelector('.income-guide a[href="#tax-calendar"]'));
    assert.equal(v.container.querySelectorAll('input:not([type=checkbox])').length,0);
    cleanup();
  }
});
