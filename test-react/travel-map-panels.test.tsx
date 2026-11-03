import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { bindMapPanels, readMapPanels, mapPanelCopyKeys } from '../frontend/travel/map-panels';
import type { MapPanelsView, MapPanelsTargets } from '../frontend/travel/map-panels';
import { routeFilters } from '../frontend/travel/ready-routes';
import { customCopyKeys } from '../frontend/travel/custom-places';
const bootstrap = new JSDOM('<!doctype html><body></body>');
Object.defineProperty(globalThis, 'window', { value: bootstrap.window, configurable: true });
Object.defineProperty(globalThis, 'document', { value: bootstrap.window.document, configurable: true });
const { mountCustomPlaces, unmountCustomPlaces, composeMapPanels } = await import('../frontend/travel/custom-places-binding');
bootstrap.window.close();
function packet(): MapPanelsView {
  return { language:'en', filter:'all', activeRouteId:'golden-10', mode:'build', adding:false, copy:Object.fromEntries(mapPanelCopyKeys.map(key=>[key,`Map ${key}`])) as MapPanelsView['copy'],
    filters:routeFilters.map(id=>({id,label:id})),
    cities:['tokyo','kyoto','nara'].map(id=>({id,name:id,popupName:id,status:'none',image:`assets/images/travel/${id}-card.webp`,tags:['One','Two'],description:`About ${id}`,
      places:id==='nara'?[]:[{name:`Visit ${id}`,description:`Place in ${id}`,rating:4,tags:['Tag']}]})),
    routes:[{id:'golden-10',category:'classic',icon:'↗',title:'Golden 10',summary:'A full route',meta:'10 days · 2 stops',cityIds:['tokyo','kyoto']},
      {id:'nara-day',category:'nature',icon:'',title:'Nara day',summary:'A day in Nara',meta:'1 day · 1 stop',cityIds:['nara']}] };
}
function fixture(t: TestContext, mount=true) {
  const dom=new JSDOM('<section class="map-section"><div id="custom"></div><div class="map-toolbar" id="toolbar">Native controls</div><div id="banner">Native banner</div><div class="travel-map-workspace"><aside><div id="choices">Native choices</div></aside><aside><div id="itinerary">Native stops</div></aside></div><div id="editor"></div></section>',{url:'https://example.test',pretendToBeVisual:true});
  const w=dom.window,d=w.document,root=d.getElementById('custom')!,actions:string[]=[],errors:unknown[]=[];
  for(const key of ['window','document','HTMLElement','Node','Event','CustomEvent','MouseEvent','navigator'] as const)
    Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true});
  Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});w.addEventListener('error',event=>errors.push(event.error));
  w.localStorage.setItem('customJapanPlaces','[keep saved record');
  const targets={choices:d.getElementById('choices')!,itinerary:d.getElementById('itinerary')!,toolbar:d.getElementById('toolbar')!,banner:d.getElementById('banner')!};
  const track=(key:string)=>(id:string)=>{actions.push(`${key}:${id}`);};
  const ports={route:track('route'),filter:track('filter'),city:track('city'),all:track('all'),budget:track('budget'),details:track('details'),selectCity:track('select'),setStatus:track('status'),add:track('add'),cancel:track('cancel'),clear:track('clear')};
  let custom!:NonNullable<ReturnType<typeof mountCustomPlaces>>, binding!:NonNullable<ReturnType<typeof bindMapPanels>>;
  act(()=>{custom=mountCustomPlaces(root,{language:'en',items:[],copy:Object.fromEntries(customCopyKeys.map(key=>[key,key]))},{create(){},focus(){},status(){},delete(){}})!;
    if(mount)binding=bindMapPanels(root,targets,packet(),ports,composeMapPanels)!;});
  t.after(()=>{act(()=>unmountCustomPlaces(root));assert.deepEqual(errors,[]);assert.equal(w.localStorage.getItem('customJapanPlaces'),'[keep saved record');w.close();});
  return {w,d,root,targets,ports,actions,errors,custom,binding,
    click(selector:string){const button=d.querySelector<HTMLElement>(selector);assert.ok(button,selector);act(()=>button.click());return button;},
    refresh(view:MapPanelsView){act(()=>assert.equal(binding.refresh(view),true));} };
}

test('city tooltip portals keep one host and root through locale changes and render hostile names as text',t=>{
  const f=fixture(t);let label!:HTMLElement;act(()=>{label=f.binding.tooltip('tokyo')!;});assert.ok(label);assert.equal(label.textContent,'tokyo');assert.equal(f.binding.tooltip('tokyo'),label);
  const tree=f.d.querySelector('[data-travel-react-root]');assert.ok(tree);const v=packet();v.language='jp';v.cities[0]!.name='東京';f.refresh(v);assert.equal(f.binding.tooltip('tokyo'),label);assert.equal(label.textContent,'東京');
  v.cities[0]!.name='<img src=x onerror=bad()>';f.refresh(v);assert.equal(label.textContent,'<img src=x onerror=bad()>');assert.equal(label.querySelector('img'),null);assert.equal(f.d.querySelector('[data-travel-react-root]'),tree);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
});

test('removed cities retire their tooltip contents without replacing retained city hosts',t=>{
  const f=fixture(t);let nara!:HTMLElement,tokyo!:HTMLElement;act(()=>{nara=f.binding.tooltip('nara')!;tokyo=f.binding.tooltip('tokyo')!;});assert.equal(nara.textContent,'nara');
  const v=packet();v.cities=v.cities.filter(city=>city.id!=='nara');v.routes=v.routes.filter(route=>route.id!=='nara-day');f.refresh(v);assert.equal(nara.textContent,'');assert.equal(f.binding.tooltip('nara'),null);assert.equal(f.binding.tooltip('tokyo'),tokyo);assert.equal(tokyo.textContent,'tokyo');
});

test('invalid and retired tooltip requests create no UI and leave the sibling custom-place cohort usable',t=>{
  const f=fixture(t);assert.equal(f.binding.tooltip('missing'),null);assert.equal(f.binding.tooltip('<img>'),null);let label!:HTMLElement;act(()=>{label=f.binding.tooltip('tokyo')!;});assert.equal(label.textContent,'tokyo');
  act(()=>f.binding.retire());assert.equal(label.textContent,'');assert.equal(f.binding.tooltip('tokyo'),null);assert.equal(f.custom.active(),true);const editor=f.d.getElementById('editor')!;act(()=>assert.equal(f.custom.openEditor(editor,{lat:35,lng:139}),true));assert.ok(editor.querySelector('input'));
});

test('route badge portals use a direct span text node and the existing document root',t=>{
  const f=fixture(t);let first!:HTMLElement,second!:HTMLElement;act(()=>{first=f.binding.badge('tokyo')!;second=f.binding.badge('kyoto')!;});assert.equal(first.tagName,'SPAN');assert.equal(first.childElementCount,0);assert.equal(first.textContent,'1');assert.equal(second.textContent,'2');assert.equal(f.binding.badge('tokyo'),first);assert.equal(f.d.querySelectorAll('[data-travel-react-root]').length,1);
});

test('route badge identity survives renumbering and translation in the canonical projection',t=>{
  const f=fixture(t);let first!:HTMLElement;act(()=>{first=f.binding.badge('tokyo')!;});const v=packet();v.routes[0]!.cityIds.reverse();v.language='jp';f.refresh(v);assert.equal(f.binding.badge('tokyo'),first);assert.equal(first.textContent,'2');assert.equal(first.childElementCount,0);
});

test('only cities in the active route can acquire badges and clearing that route empties old contents',t=>{
  const f=fixture(t);assert.equal(f.binding.badge('nara'),null);assert.equal(f.binding.badge('<img>'),null);let first!:HTMLElement;act(()=>{first=f.binding.badge('tokyo')!;});const v=packet();v.activeRouteId='';f.refresh(v);assert.equal(first.textContent,'');assert.equal(f.binding.badge('tokyo'),null);
});

test('retired badge hosts stay empty while the independent custom-place editor remains usable',t=>{
  const f=fixture(t);let first!:HTMLElement;act(()=>{first=f.binding.badge('tokyo')!;});act(()=>f.binding.retire());assert.equal(first.textContent,'');assert.equal(f.binding.badge('tokyo'),null);assert.equal(f.custom.active(),true);act(()=>assert.equal(f.custom.openEditor(f.d.getElementById('editor')!,{lat:35,lng:139}),true));assert.ok(f.d.querySelector('#editor input'));
});
test('map panels read a detached text projection without retaining catalogue objects',()=>{
  const raw=packet(),next=readMapPanels(raw)!;assert.deepEqual(next,raw);next.cities[0]!.tags.push('Changed');next.routes[0]!.cityIds.pop();next.copy.all='Changed';
  assert.equal(raw.cities[0]!.tags.length,2);assert.equal(raw.routes[0]!.cityIds.length,2);assert.equal(raw.copy.all,'Map all');
});
test('invalid map identities, cross references, duplicate records, remote images and unbounded copy fail closed',()=>{
  const bad:unknown[]=[null,[],{}, {...packet(),language:'ja'}, {...packet(),copy:{}}, {...packet(),filter:'__proto__'}, {...packet(),activeRouteId:'unknown'}];
  for(const change of [(v:MapPanelsView)=>{v.cities[0]!.image='https://example.test/tracker';},(v:MapPanelsView)=>{v.cities.push(v.cities[0]!);},
    (v:MapPanelsView)=>{v.routes[0]!.cityIds=['missing'];},(v:MapPanelsView)=>{v.routes[0]!.cityIds=['tokyo','tokyo'];},
    (v:MapPanelsView)=>{v.routes.push(v.routes[0]!);},(v:MapPanelsView)=>{v.filters.reverse();},(v:MapPanelsView)=>{v.copy.intro='x'.repeat(12001);},
    (v:MapPanelsView)=>{v.cities[0]!.id='bad"id';}]){const v=packet();change(v);bad.push(v);}
  for(const value of bad)assert.equal(readMapPanels(value),null);
});
test('the shared cohort owns both panel contents with unchanged direct flex children, routes and numbered stops',t=>{
  const f=fixture(t);assert.ok(f.binding);assert.equal(f.targets.choices.firstElementChild!.tagName,'HEADER');
  assert.equal(f.targets.choices.querySelectorAll(':scope > .tm-route-list').length,1);assert.equal(f.d.querySelectorAll('[data-tm-filter]').length,6);
  assert.equal(f.d.querySelectorAll('[data-tm-route]').length,2);assert.deepEqual([...f.d.querySelectorAll('.tm-photo b')].map(node=>node.textContent),['1','2']);
  assert.equal(f.d.querySelector('[data-tm-route="golden-10"]')!.getAttribute('aria-pressed'),'true');assert.equal(f.targets.itinerary.querySelectorAll('.tm-places li').length,2);
});
test('a filter can hide the active route without losing its stops, while all-cities mode keeps fallback descriptions',t=>{
  const f=fixture(t),view=packet();view.filter='nature';f.refresh(view);assert.equal(f.d.querySelectorAll('[data-tm-route]').length,1);
  assert.deepEqual([...f.d.querySelectorAll('[data-tm-city]')].map(node=>node.getAttribute('data-tm-city')),['tokyo','kyoto']);
  view.activeRouteId='';f.refresh(view);assert.equal(f.d.querySelectorAll('[data-tm-city]').length,3);assert.equal(f.d.querySelectorAll('.tm-photo b').length,0);
  assert.equal(f.d.querySelector('[data-tm-stop="nara"] details p')!.textContent,'About nara');assert.equal(f.d.querySelector('.tm-actions'),null);
});
test('route, filter, city, all-cities, budget and detail buttons each call the original port once',t=>{
  const f=fixture(t);for(const selector of ['[data-tm-route="nara-day"]','[data-tm-filter="nature"]','[data-tm-city="kyoto"]','[data-tm-action="all"]','[data-tm-action="budget"]','[data-tm-action="details"]'])f.click(selector);
  assert.deepEqual(f.actions,['route:nara-day','filter:nature','city:kyoto','all:','budget:golden-10','details:golden-10']);
  assert.ok(f.d.querySelector('[data-tm-stop="kyoto"]')!.classList.contains('is-focused'));
});
test('hostile route, city and place copy stays text, never HTML or executable URLs',t=>{
  const f=fixture(t),v=packet(),hostile='<img src=x onerror=alert(1)>';v.routes[0]!.title=hostile;v.cities[0]!.name=hostile;v.cities[0]!.places[0]!.description='<script>bad()</script>';v.copy.budget=hostile;f.refresh(v);
  assert.equal(f.d.querySelectorAll('script,img[onerror]').length,0);assert.match(f.targets.choices.textContent!,/onerror/);
  assert.equal(f.d.querySelector('[data-tm-stop="tokyo"] details p')!.textContent,'<script>bad()</script>');
});
test('locale and independent place refresh preserve panel buttons, focus, disclosure inspection, scroll and editor drafts',t=>{
  const f=fixture(t),editor=f.d.getElementById('editor')!;act(()=>assert.equal(f.custom.openEditor(editor,{lat:35,lng:139}),true));
  const draft=editor.querySelector<HTMLInputElement>('input')!;draft.value='Do not reset';
  const button=f.d.querySelector<HTMLButtonElement>('[data-tm-city="kyoto"]')!,details=f.d.querySelector<HTMLDetailsElement>('[data-tm-stop="kyoto"] details')!,list=f.d.querySelector<HTMLElement>('.tm-route-list')!;
  details.open=true;button.focus();list.scrollTop=81;
  for(const language of ['jp','ru','en'] as const){const v=packet();v.language=language;v.copy.places='Places '+language;f.refresh(v);
    act(()=>assert.equal(f.custom.refresh({language,items:[],copy:Object.fromEntries(customCopyKeys.map(key=>[key,key]))}),true));
    assert.equal(f.d.activeElement,button);assert.equal(f.d.querySelector('[data-tm-city="kyoto"]'),button);assert.equal(details.open,true);assert.equal(list.scrollTop,81);
    assert.equal(editor.querySelector('input'),draft);assert.equal(draft.value,'Do not reset');}
  assert.deepEqual(f.actions,[]);
});
test('reordering a route preserves retained city inspection and changes numbering without stale focus on an absent city',t=>{
  const f=fixture(t);f.click('[data-tm-city="kyoto"]');const details=f.d.querySelector<HTMLDetailsElement>('[data-tm-stop="kyoto"] details')!;details.open=true;
  const v=packet();v.routes[0]!.cityIds.reverse();f.refresh(v);assert.equal(f.d.querySelector('[data-tm-stop="kyoto"] details'),details);assert.equal(details.open,true);
  assert.equal(f.d.querySelector('[data-tm-stop="kyoto"] .tm-photo b')!.textContent,'1');v.activeRouteId='nara-day';f.refresh(v);assert.equal(f.d.querySelector('.is-focused'),null);
});
test('disabled, hidden, inert and inherited-disabled controls cannot select routes or move the map',t=>{
  const f=fixture(t),button=f.d.querySelector<HTMLButtonElement>('[data-tm-city="kyoto"]')!,scope=f.targets.choices.closest('.travel-map-workspace')!;
  button.disabled=true;act(()=>button.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true})));button.disabled=false;
  for(const attribute of ['hidden','inert']){scope.setAttribute(attribute,'');act(()=>button.click());scope.removeAttribute(attribute);}
  scope.classList.add('hidden-content');act(()=>button.click());scope.classList.remove('hidden-content');
  const fieldset=f.d.createElement('fieldset');fieldset.disabled=true;scope.append(fieldset);fieldset.append(f.targets.itinerary);
  act(()=>button.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true})));assert.deepEqual(f.actions,[]);
});
test('invalid updates are atomic and old route actions cannot act after the active route changes',t=>{
  const f=fixture(t),button=f.d.querySelector<HTMLButtonElement>('[data-tm-action="budget"]')!,old=f.targets.itinerary.innerHTML;
  act(()=>assert.equal(f.binding.refresh({...packet(),copy:{}}),false));assert.equal(f.targets.itinerary.innerHTML,old);
  const v=packet();v.activeRouteId='';f.refresh(v);act(()=>button.click());assert.deepEqual(f.actions,[]);
});
test('missing, duplicate, foreign or nested targets fail atomically without clearing native fallback text',t=>{
  const f=fixture(t,false),foreign=new JSDOM('<div id="foreign"></div>');t.after(()=>foreign.window.close());
  const bad=[{choices:f.targets.choices,itinerary:undefined},{choices:f.targets.choices,itinerary:f.targets.choices},{choices:f.targets.choices,itinerary:foreign.window.document.getElementById('foreign')!}];
  for(const targets of bad)act(()=>assert.equal(bindMapPanels(f.root,targets as MapPanelsTargets,packet(),f.ports,composeMapPanels),null));
  f.targets.choices.append(f.targets.itinerary);act(()=>assert.equal(bindMapPanels(f.root,f.targets,packet(),f.ports,composeMapPanels),null));
  assert.match(f.targets.choices.textContent!,/Native choices/);assert.equal(f.targets.itinerary.textContent,'Native stops');
});
test('no renderer or second panel slot is created when the custom cohort is absent or already owns panels',t=>{
  const f=fixture(t),other=f.d.createElement('div');f.root.parentElement!.append(other);
  act(()=>assert.equal(bindMapPanels(other,f.targets,packet(),f.ports,composeMapPanels),null));const button=f.d.querySelector('[data-tm-route="golden-10"]');
  act(()=>assert.equal(bindMapPanels(f.root,f.targets,packet(),f.ports,composeMapPanels),null));assert.equal(f.d.querySelector('[data-tm-route="golden-10"]'),button);
});
test('explicit panel retirement removes both portals and old actions while leaving the place editor usable',t=>{
  const f=fixture(t),old=f.d.querySelector<HTMLButtonElement>('[data-tm-city="kyoto"]')!,editor=f.d.getElementById('editor')!;
  act(()=>assert.equal(f.custom.openEditor(editor,{lat:35,lng:139}),true));const field=editor.querySelector<HTMLInputElement>('input')!;field.value='Keep me';
  act(()=>{f.binding.retire();f.binding.retire();old.click();});assert.equal(f.binding.active(),false);assert.equal(f.binding.refresh(packet()),false);
  assert.equal(f.targets.choices.childElementCount,0);assert.equal(f.targets.itinerary.childElementCount,0);assert.equal(f.custom.active(),true);assert.equal(field.value,'Keep me');assert.deepEqual(f.actions,[]);
});
test('bfcache retains panel actions and inspection but full navigation retires them with the shared root',t=>{
  const f=fixture(t);act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true})));f.click('[data-tm-city="kyoto"]');assert.equal(f.binding.active(),true);
  const old=f.d.querySelector<HTMLButtonElement>('[data-tm-action="budget"]')!;act(()=>{f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));old.click();});
  assert.equal(f.binding.active(),false);assert.equal(f.binding.refresh(packet()),false);assert.deepEqual(f.actions,['city:kyoto']);assert.equal(f.targets.choices.childElementCount,0);
});
test('detached panel targets and roots reject late actions and updates',t=>{
  const f=fixture(t),old=f.d.querySelector<HTMLButtonElement>('[data-tm-city="kyoto"]')!;f.targets.itinerary.remove();
  act(()=>old.click());assert.equal(f.binding.active(),false);assert.equal(f.binding.refresh(packet()),false);f.root.remove();act(()=>old.click());assert.deepEqual(f.actions,[]);
});
test('retired panel slots may be replaced without reusing prior callbacks or altering native host identity',t=>{
  const f=fixture(t);act(()=>f.binding.retire());let replacement=0;const original=f.targets.choices;
  act(()=>{f.binding=bindMapPanels(f.root,f.targets,packet(),{...f.ports,city(){replacement++;}},composeMapPanels)!;});f.click('[data-tm-city="kyoto"]');
  assert.equal(replacement,1);assert.deepEqual(f.actions,[]);assert.equal(f.targets.choices,original);
});

test('typed map control state rejects unknown modes and non-boolean adding flags atomically',t=>{
  const f=fixture(t),add=f.d.getElementById('addMarkerBtn');
  for(const raw of [{...packet(),mode:'edit'},{...packet(),adding:1},{...packet(),adding:null}])act(()=>assert.equal(f.binding.refresh(raw),false));
  assert.equal(f.d.getElementById('addMarkerBtn'),add);assert.equal(readMapPanels({...packet(),mode:''})!.mode,'');
});
test('React toolbar and route banner preserve native ids, button types, classes and original copy',t=>{
  const f=fixture(t);assert.equal(f.d.querySelectorAll('#addMarkerBtn').length,1);assert.equal(f.d.querySelectorAll('#clearRouteMapBtn').length,1);
  for(const id of ['addMarkerBtn','cancelAddMarkerBtn','clearRouteMapBtn'])assert.equal((f.d.getElementById(id) as HTMLButtonElement).type,'button');
  assert.equal(f.d.getElementById('activeRouteMapTitle')!.textContent,'Golden 10');assert.equal(f.d.getElementById('activeRouteMapText')!.textContent,'Map activeRouteText');
  assert.equal(f.d.getElementById('cancelAddMarkerBtn')!.className,'btn btn-secondary hidden-button');
});
test('canonical adding transitions enable cancel and disable add without replacing either native control',t=>{
  const f=fixture(t),add=f.d.getElementById('addMarkerBtn') as HTMLButtonElement,cancel=f.d.getElementById('cancelAddMarkerBtn')!;
  f.click('#addMarkerBtn');f.click('#cancelAddMarkerBtn');assert.deepEqual(f.actions,['add:']);
  const v=packet();v.adding=true;f.refresh(v);assert.equal(add.disabled,true);assert.equal(cancel.classList.contains('show'),true);
  f.click('#addMarkerBtn');f.click('#cancelAddMarkerBtn');assert.deepEqual(f.actions,['add:','cancel:']);
  v.adding=false;f.refresh(v);assert.equal(add.disabled,false);assert.equal(f.d.getElementById('addMarkerBtn'),add);assert.equal(f.d.getElementById('cancelAddMarkerBtn'),cancel);
});
test('route mode hides add/cancel and cannot start or cancel editing even from synthetic clicks',t=>{
  const f=fixture(t),v=packet();v.mode='routes';v.adding=true;f.refresh(v);assert.equal(f.targets.toolbar.classList.contains('hidden-content'),true);
  f.click('#addMarkerBtn');f.click('#cancelAddMarkerBtn');assert.deepEqual(f.actions,[]);v.mode='build';f.refresh(v);assert.equal(f.targets.toolbar.classList.contains('hidden-content'),false);
});
test('clearing a selected route calls the canonical action once and empty-banner controls are inert',t=>{
  const f=fixture(t);f.click('#clearRouteMapBtn');assert.deepEqual(f.actions,['clear:']);const v=packet();v.activeRouteId='';f.refresh(v);
  assert.equal(f.targets.banner.classList.contains('hidden-content'),true);assert.equal(f.d.getElementById('activeRouteMapTitle')!.textContent,'');
  assert.equal(f.d.getElementById('activeRouteMapText')!.textContent,'');f.click('#clearRouteMapBtn');assert.deepEqual(f.actions,['clear:']);
});
test('control translation retains focus, active adding mode and an unfinished custom-place draft',t=>{
  const f=fixture(t),editor=f.d.getElementById('editor')!;act(()=>f.custom.openEditor(editor,{lat:35,lng:139}));const field=editor.querySelector<HTMLInputElement>('input')!;field.value='Unfinished';
  const cancel=f.d.getElementById('cancelAddMarkerBtn')!,v=packet();v.adding=true;f.refresh(v);cancel.focus();
  for(const language of ['jp','ru','en'] as const){v.language=language;v.copy.cancelMarker='Cancel '+language;f.refresh(v);assert.equal(f.d.activeElement,cancel);assert.equal(cancel.textContent,'Cancel '+language);assert.equal(field.value,'Unfinished');}
});
test('disabled, hidden, inert, detached and retired toolbar actions cannot change the canonical model',t=>{
  const f=fixture(t),add=f.d.getElementById('addMarkerBtn') as HTMLButtonElement;
  add.disabled=true;act(()=>add.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true})));add.disabled=false;
  for(const attr of ['hidden','inert']){f.targets.toolbar.setAttribute(attr,'');f.click('#addMarkerBtn');f.targets.toolbar.removeAttribute(attr);}
  f.targets.toolbar.remove();act(()=>add.click());assert.equal(f.binding.refresh(packet()),false);act(()=>f.binding.retire());act(()=>add.click());assert.deepEqual(f.actions,[]);
});
test('toolbar and banner hosts are validated alongside panels before any fallback contents are cleared',t=>{
  const f=fixture(t,false);for(const targets of [{...f.targets,toolbar:f.targets.banner},{...f.targets,banner:undefined}])
    act(()=>assert.equal(bindMapPanels(f.root,targets as MapPanelsTargets,packet(),f.ports,composeMapPanels),null));
  assert.equal(f.targets.toolbar.textContent,'Native controls');assert.equal(f.targets.banner.textContent,'Native banner');
});
