import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM, VirtualConsole } from 'jsdom';
import { useState } from 'react';
import { WorkRegionPicker } from '../frontend/work/WorkRegionPicker';
import { normalizePreferences, regions } from '../frontend/work/regions';
import { photoFor, visualFor } from '../frontend/work/visuals';
import { clearPending, readPending, savePending } from '../frontend/work/pending';
import { MapApp } from '../frontend/map/MapApp';
import type { MapFactory, MapState } from '../frontend/map/leaflet-map';

const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'https://guide.example/map.html',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
const w=dom.window;
for(const key of ['window','document','HTMLElement','HTMLButtonElement','Element','Node','Event','CustomEvent','navigator','history','location','localStorage'] as const)Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true,writable:true});
Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:w.requestAnimationFrame.bind(w),cancelAnimationFrame:w.cancelAnimationFrame.bind(w)});
w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}} as unknown as MediaQueryList);
Object.defineProperty(globalThis,'matchMedia',{value:w.matchMedia,configurable:true});
w.HTMLElement.prototype.scrollIntoView=function(){};
w.HTMLDialogElement.prototype.show=function(){this.open=true;};w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
const {render,cleanup,fireEvent,waitFor,act}=await import('@testing-library/react');
const catalog=JSON.parse(await readFile('dist/data/opportunity-catalog.json','utf8')) as unknown;
const fetchData: typeof fetch=async input=>new Response(JSON.stringify(String(input).includes('map-access')?{available:true}:catalog));
globalThis.fetch=fetchData;
afterEach(()=>{cleanup();w.localStorage.clear();w.history.replaceState(null,'','/map.html');globalThis.fetch=fetchData;});
const click=(container:HTMLElement,selector:string)=>{const el=container.querySelector<HTMLElement>(selector);assert.ok(el,selector);fireEvent.click(el);};

test('picker progressively reveals three regions, compares three at most, and handles unresearched fields honestly',()=>{
  function Harness(){const [value,setValue]=useState(()=>normalizePreferences(null));const [city,setCity]=useState('');return <WorkRegionPicker language="ru" value={value} city={city} profile={{japanese:'none',english:'advanced',experience:'none',budget:500000}} onChange={setValue} onPick={(row,prefs)=>{setCity(row.city);setValue(prefs);}}/>;}
  const view=render(<Harness/>);
  assert.equal(view.container.querySelectorAll('[data-work-region]').length,0);
  click(view.container,'[data-work-field=software]');assert.equal(view.container.querySelectorAll('[data-work-region]').length,3);
  assert.match(view.container.textContent!,/Английский учтён/);
  const button=view.getByText('Другие регионы · 2');fireEvent.click(button);assert.equal(view.container.querySelectorAll('[data-work-region]').length,5);
  const checks=view.container.querySelectorAll<HTMLInputElement>('.wr-compare input');
  for(const node of [...checks].slice(0,3))fireEvent.click(node);
  assert.equal(checks[3]!.disabled,true);assert.equal(view.container.querySelectorAll('.wr-comparison .wr-card').length,3);
  click(view.container,'[data-work-specialty=embedded]');assert.equal(view.container.querySelectorAll('[data-work-region]').length,2);assert.equal(view.container.querySelector('.wr-comparison'),null);
  click(view.container,'[data-work-pick=aichi]');assert.match(view.container.querySelector('[data-work-pick=aichi]')!.textContent!,/Выбран/);
  click(view.container,'[data-work-field=care]');assert.match(view.container.textContent!,/Это не значит, что работы нет/);assert.match(view.container.textContent!,/Твой город сохранён/);
});
test('map transfer is explicit, validates stored data, expires, and never silently changes a route',async()=>{
  const target=regions.find(row=>row.id==='kumamoto')!;
  assert.equal(savePending(target,{field:'engineering',specialty:'chips'}),true);
  const picks:unknown[]=[];
  const view=render(<WorkRegionPicker language="ru" value={{field:'software',specialty:'web'}} city="Tokyo" study onChange={()=>assert.fail('No silent preference change')} onPick={(row,prefs)=>picks.push([row.id,prefs])}/>);
  await waitFor(()=>assert.match(view.container.textContent!,/На карте выбран регион/));assert.deepEqual(picks,[]);
  fireEvent.click(view.getByText('Применить выбор с карты'));assert.deepEqual(picks,[['kumamoto',{field:'engineering',specialty:'chips'}]]);assert.equal(readPending(),null);
  w.localStorage.setItem('jsg.work-region-choice.v1',JSON.stringify({region:'<script>',savedAt:Date.now()}));assert.equal(readPending(),null);
  w.localStorage.setItem('jsg.work-region-choice.v1',JSON.stringify({region:'tokyo',savedAt:Date.now()-8*86400000}));assert.equal(readPending(),null);
  clearPending();assert.equal(readPending(),null);
});
test('RU EN JP cards keep source scope, busy controls and translated empty states',()=>{
  for(const language of ['ru','en','jp'] as const){
    const view=render(<WorkRegionPicker language={language} value={{field:'engineering',specialty:'chips'}} city="" disabled onChange={()=>assert.fail()} onPick={()=>assert.fail()}/>);
    assert.equal(view.container.querySelectorAll('[data-work-region]').length,3);
    for(const b of view.container.querySelectorAll<HTMLButtonElement>('[data-work-pick]'))assert.equal(b.disabled,true);
    if(language!=='ru')assert.doesNotMatch(view.container.textContent!,/[А-Яа-яЁё]/);
    for(const a of view.container.querySelectorAll<HTMLAnchorElement>('a[target=_blank]'))assert.match(a.rel,/noopener/);
    view.unmount();
  }
});
test('work map uses work evidence, keeps filters in URL and saves only an explicit pending choice',async()=>{
  w.history.replaceState(null,'','/map.html?mode=work&field=software&specialty=embedded');
  const updates:MapState[]=[];let destroyed=false;
  const factory:MapFactory=async()=>({update(value){updates.push(value);},fit(){},resize(){},destroy(){destroyed=true;}});
  const view=render(<MapApp mapFactory={factory}/>);
  await waitFor(()=>assert.ok(updates.length));
  assert.equal(updates.at(-1)?.kind,'work');assert.equal(updates.at(-1)?.results.filter(row=>row.matches).length,2);
  assert.equal(w.location.search.includes('mode=work'),true);
  assert.equal(view.container.querySelector('[data-lang=ru]')!==null,true);
  click(view.container,'[data-work-pick=aichi]');assert.equal(readPending()?.region.id,'aichi');
  assert.match(view.container.textContent!,/Выбор подготовлен/);
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'),null);
  click(view.container,'[data-work-field=creative]');await waitFor(()=>assert.equal(updates.at(-1)?.results.filter(row=>row.matches).length,2));
  assert.match(w.location.search,/field=creative/);
  globalThis.fetch=async()=>new Response('',{status:503});await act(async()=>{w.dispatchEvent(new w.Event('pageshow'));await new Promise(setImmediate);});
  await waitFor(()=>assert.equal(Boolean(view.container.querySelector('.work-regions')),false));assert.equal(destroyed,true);
});

test('compact cards keep photos and actions visible while evidence and photo credits stay expandable', async () => {
  for (const language of ['ru','en','jp'] as const) {
    const view = render(<WorkRegionPicker language={language} value={{field:'engineering',specialty:'any'}} city="Nagoya" onChange={()=>{}} onPick={()=>{}}/>);
    assert.equal(view.container.querySelector('.wr-other-fields')?.hasAttribute('open'), false);
    assert.equal(view.container.querySelectorAll('fieldset > .wr-field-options > button').length, 5);
    for (const card of view.container.querySelectorAll<HTMLElement>('[data-work-region]')) {
      assert.ok(card.querySelector('header .wr-photo img'));
      assert.ok(card.querySelector('footer [data-work-pick]'));
      assert.ok(card.querySelectorAll('.wr-tags span').length >= 2);
      const details = card.querySelector<HTMLDetailsElement>('.wr-card-details')!;
      assert.equal(details.open, false);
      const region = regions.find(row => row.id === card.dataset.workRegion)!;
      assert.ok(details.textContent?.includes(region.why[language]));
      assert.ok(details.querySelector(`a[href="${region.source.url}"]`));
      assert.equal(card.querySelectorAll(':scope > p').length, 0);
      details.open = true;
      assert.equal(details.open, true);
    }
    const nagoya = view.container.querySelector('[data-work-region=aichi]')!;
    assert.equal(nagoya.getAttribute('data-selected'), 'true');
    assert.match(nagoya.querySelector('.wr-photo-credit')!.textContent!, /Base64.*CC BY-SA 3\.0/);
    fireEvent.error(nagoya.querySelector('.wr-photo img')!);
    assert.ok(nagoya.querySelector('.wr-photo svg'));
    assert.ok(nagoya.querySelector('[data-work-pick=aichi]'));
    view.unmount();
  }
  for (const region of regions) {
    assert.ok(visualFor(region));
    const src = photoFor(region);
    const file = src.startsWith('/map-assets/') ? src.replace('/map-assets/','server/owner-map/assets/') : src.slice(1);
    assert.ok((await readFile(file)).length > 1000, `Missing local city photo: ${region.id}`);
  }
});

test('restored secondary fields stay discoverable, with full accessible labels and concise visible copy', () => {
  const view = render(<WorkRegionPicker language="ru" value={{field:'care',specialty:'any'}} city="Kyoto" onChange={()=>{}} onPick={()=>{}}/>);
  assert.equal(view.container.querySelector<HTMLDetailsElement>('.wr-other-fields')!.open, true);
  assert.equal(view.container.querySelector('[data-work-field=care]')!.getAttribute('aria-pressed'), 'true');
  const engineering = view.getByRole('button', {name:'Инженерия и производство'});
  assert.equal(engineering.textContent, 'Инженерия');
  assert.ok(engineering.querySelector('svg[aria-hidden=true]'));
  for (const [name,label] of [['IT и разработка','IT'],['Гостиницы и общепит','Сервис'],['Строительство','Стройка']] as const) {
    const button = view.getByRole('button', {name});
    assert.equal(button.textContent, label);
    assert.equal(button.getAttribute('title'), name);
  }
  assert.equal(view.container.querySelector<HTMLDetailsElement>('.wr-city-kept')!.open, false);
});

test('compact styles wrap field labels, retain touch targets and scope their font above the map reset', async () => {
  const style = document.createElement('style');
  style.textContent = await readFile('assets/css/work-regions.css','utf8');
  assert.match(style.textContent, /\.work-regions \.wr-options button\s*\{[^}]*font-size: \.8rem/s);
  // Component style checks only; jsdom does not reliably cascade font shorthands
  // across sheets. Browser layout/cascade still requires a visual review.
  document.head.append(style); document.body.className = 'site-refresh opportunity-page';
  try {
    const view = render(<WorkRegionPicker language="ru" value={{field:'engineering',specialty:'any'}} city="" onChange={()=>{}} onPick={()=>{}}/>);
    const button = view.container.querySelector<HTMLButtonElement>('[data-work-field=engineering]')!;
    assert.equal(w.getComputedStyle(button).fontSize, '12.8px');
    assert.equal(w.getComputedStyle(button).minHeight, '68px');
    assert.equal(w.getComputedStyle(button).whiteSpace, 'normal');
    assert.equal(w.getComputedStyle(button).overflowWrap, 'normal');
    assert.equal(w.getComputedStyle(button).flexDirection, 'column');
    assert.equal(w.getComputedStyle(button.querySelector('span')!).whiteSpace, 'nowrap');
    assert.equal(w.getComputedStyle(view.container.querySelector('.wr-field-options')!).gridTemplateColumns, 'repeat(auto-fit, minmax(min(100%, 7rem), 1fr))');
  } finally { style.remove(); document.body.className = ''; }
});
