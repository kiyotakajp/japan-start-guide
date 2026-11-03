import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { bindMapPanels, readMapPanels, mapPanelCopyKeys } from '../frontend/travel/map-panels';
import type { MapPanelsView, MapPopupKind } from '../frontend/travel/map-panels';
import { routeFilters } from '../frontend/travel/ready-routes';
import { customCopyKeys } from '../frontend/travel/custom-places';
const bootstrap=new JSDOM('<body></body>');
for(const [key,value] of Object.entries({window:bootstrap.window,document:bootstrap.window.document}))Object.defineProperty(globalThis,key,{value,configurable:true});
const {mountCustomPlaces,unmountCustomPlaces,composeMapPanels}=await import('../frontend/travel/custom-places-binding');bootstrap.window.close();
function packet():MapPanelsView {
  return {language:'en',filter:'all',activeRouteId:'trip',mode:'build',adding:false,copy:Object.fromEntries(mapPanelCopyKeys.map(key=>[key,key])) as MapPanelsView['copy'],filters:routeFilters.map(id=>({id,label:id})),
    routes:[{id:'trip',category:'classic',title:'Trip',icon:'',summary:'Summary',meta:'2 stops',cityIds:['kyoto','tokyo']}],
    cities:['tokyo','kyoto'].map(id=>({id,name:id,popupName:id==='tokyo'?'Tokyo':'Kyoto',image:`assets/images/travel/${id}-card.webp`,status:'none',description:`About ${id}`,tags:['Culture'],
      places:[{name:`Place ${id}`,description:`Visit ${id}`,rating:4,tags:['Temple','Park']}]}))};
}
function fixture(t:TestContext){
  const dom=new JSDOM('<section class="map-section"><div id="custom"></div><div id="toolbar"></div><div id="banner"></div><div class="travel-map-workspace"><div id="choices"></div><div id="itinerary"></div></div><div id="editor"></div></section>',{url:'https://example.test',pretendToBeVisual:true});
  const w=dom.window,d=w.document,root=d.getElementById('custom')!,actions:string[]=[],errors:unknown[]=[];
  for(const key of ['window','document','HTMLElement','Node','Event','CustomEvent','MouseEvent','navigator'] as const)Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true});
  Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});w.addEventListener('error',event=>errors.push(event.error));w.localStorage.setItem('japanPlaceStatuses','{"keep":"favorite"}');
  let custom!:NonNullable<ReturnType<typeof mountCustomPlaces>>,binding!:NonNullable<ReturnType<typeof bindMapPanels>>;
  act(()=>{custom=mountCustomPlaces(root,{language:'en',items:[],copy:Object.fromEntries(customCopyKeys.map(key=>[key,key]))},{create(){},focus(){},status(){},delete(){}})!;
    binding=bindMapPanels(root,{choices:d.getElementById('choices')!,itinerary:d.getElementById('itinerary')!,toolbar:d.getElementById('toolbar')!,banner:d.getElementById('banner')!},packet(),{route(){},filter(){},city(){},all(){},budget(){},details(){},add(){},cancel(){},clear(){},
      selectCity:id=>{actions.push(`select:${id}`);},setStatus:(id,status)=>{actions.push(`${status}:${id}`);}},composeMapPanels)!;});
  t.after(()=>{act(()=>unmountCustomPlaces(root));assert.deepEqual(errors,[]);assert.equal(w.localStorage.getItem('japanPlaceStatuses'),'{"keep":"favorite"}');w.close();});
  return {w,d,root,custom,binding,actions,
    popup(kind:MapPopupKind,id='tokyo',index=0,attach=true){let target:HTMLElement|null=null;act(()=>{target=binding.popup(kind,id,index);});assert.ok(target);if(attach)d.body.append(target);return target as HTMLElement;},
    refresh(view:MapPanelsView){act(()=>assert.equal(binding.refresh(view),true));},
    click(target:HTMLElement,selector:string){const button=target.querySelector<HTMLButtonElement>(selector);assert.ok(button);act(()=>button.click());return button;}};
}
test('popup projection rejects invalid statuses, ratings and missing popup names without coercing saved data',()=>{
  for(const mutate of [(v:MapPanelsView)=>{Reflect.set(v.cities[0]!,'status','unknown');},(v:MapPanelsView)=>{v.cities[0]!.places[0]!.rating=5.1;},
    (v:MapPanelsView)=>{Reflect.deleteProperty(v.cities[0]!,'popupName');},(v:MapPanelsView)=>{v.cities[0]!.places[0]!.tags=['x'.repeat(501)];}]){const v=packet();mutate(v);assert.equal(readMapPanels(v),null);}
});
test('city, numbered-route and attraction popups are real detached elements owned by the existing cohort',t=>{
  const f=fixture(t),city=f.popup('city','tokyo',0,false),route=f.popup('route','tokyo',0,false),place=f.popup('place','tokyo',0,false);
  assert.equal(city.isConnected,false);assert.equal(city.querySelector('h3')!.textContent,'Tokyo');assert.equal(route.querySelector('h3')!.textContent,'2. Tokyo');
  assert.equal(place.querySelector('h3')!.textContent,'Place tokyo');assert.equal(city.dataset.summaryRoot,'');assert.equal(city.dataset.travelMapOwned,'');
  assert.equal(f.binding.popup('city','tokyo'),city);
});
test('city selection and each status call their canonical port once, without a document click handler',t=>{
  const f=fixture(t),target=f.popup('city');f.click(target,'[data-travel-action="select-city"]');
  for(const status of ['visited','want','favorite'])f.click(target,`[data-status="${status}"]`);
  assert.deepEqual(f.actions,['select:tokyo','visited:tokyo','want:tokyo','favorite:tokyo']);
});
test('numbered route popups only choose their current city and follow the original route order',t=>{
  const f=fixture(t),target=f.popup('route','kyoto');assert.equal(target.querySelector('h3')!.textContent,'1. Kyoto');assert.equal(target.querySelectorAll('button').length,1);
  assert.equal(target.querySelector('.map-status')!.textContent,'popupActive');f.click(target,'button');assert.deepEqual(f.actions,['select:kyoto']);
});
test('attraction popups keep their full description, five-star display and tags without adding actions',t=>{
  const f=fixture(t),target=f.popup('place');assert.equal(target.querySelector('p')!.textContent,'Visit tokyo');assert.equal(target.querySelector('.rating')!.textContent,'★★★★☆');
  assert.deepEqual([...target.querySelectorAll('.place-tags span')].map(node=>node.textContent),['Temple','Park']);assert.equal(target.querySelector('button'),null);
});
test('hostile city, attraction and translated copy is escaped as text in every popup type',t=>{
  const f=fixture(t),city=f.popup('city'),route=f.popup('route'),place=f.popup('place'),v=packet();
  v.cities[0]!.popupName='<img src=x onerror=alert(1)>';v.cities[0]!.places[0]!.name='<script>bad</script>';v.copy.popupSelect='<svg onload=bad>';f.refresh(v);
  for(const target of [city,route,place])assert.equal(target.querySelector('img,svg,script'),null);assert.match(city.textContent!,/onerror/);assert.match(place.textContent!,/<script>/);
});
test('status and locale updates preserve popup target, button identity, focus and an open attraction',t=>{
  const f=fixture(t),target=f.popup('city'),button=target.querySelector<HTMLButtonElement>('[data-status="favorite"]')!,place=f.popup('place');button.focus();
  for(const language of ['jp','ru','en'] as const){const v=packet();v.language=language;v.cities[0]!.status='favorite';v.copy.popupFavorite='Saved '+language;f.refresh(v);
    assert.equal(f.binding.popup('city','tokyo'),target);assert.equal(target.querySelector('[data-status="favorite"]'),button);assert.equal(f.d.activeElement,button);
    assert.equal(target.querySelector('.map-status')!.textContent,'Saved '+language);assert.equal(f.binding.popup('place','tokyo',0),place);}
  assert.deepEqual(f.actions,[]);
});
test('detached, hidden, inert and disabled popup controls cannot change preferences or select a city',t=>{
  const f=fixture(t),target=f.popup('city'),button=target.querySelector<HTMLButtonElement>('[data-status="favorite"]')!;
  button.disabled=true;act(()=>button.dispatchEvent(new f.w.MouseEvent('click',{bubbles:true})));button.disabled=false;
  for(const attribute of ['hidden','inert']){target.setAttribute(attribute,'');act(()=>button.click());target.removeAttribute(attribute);}
  f.d.querySelector('.travel-map-workspace')!.classList.add('hidden-content');act(()=>button.click());f.d.querySelector('.travel-map-workspace')!.classList.remove('hidden-content');
  target.remove();act(()=>button.click());assert.deepEqual(f.actions,[]);
});
test('changing or clearing a route retires its old popup actions and invalid places never create hosts',t=>{
  const f=fixture(t),target=f.popup('route'),old=target.querySelector<HTMLButtonElement>('button')!,v=packet();v.activeRouteId='';f.refresh(v);
  act(()=>old.click());assert.equal(target.childElementCount,0);assert.equal(f.binding.popup('route','tokyo'),null);assert.equal(f.binding.popup('place','tokyo',99),null);
  assert.equal(f.binding.popup('city','unknown'),null);assert.equal(f.binding.popup('place','tokyo',-1),null);assert.deepEqual(f.actions,[]);
});
test('malformed updates preserve an existing popup and removing a catalogue place unmounts only that content',t=>{
  const f=fixture(t),city=f.popup('city'),place=f.popup('place'),before=city.innerHTML;act(()=>assert.equal(f.binding.refresh({...packet(),copy:{}}),false));assert.equal(city.innerHTML,before);
  const v=packet();v.cities[0]!.places=[];f.refresh(v);assert.equal(place.childElementCount,0);assert.equal(city.querySelector('h3')!.textContent,'Tokyo');
});
test('full navigation retires popup controls but bfcache retains them without storing preferences',t=>{
  const f=fixture(t),target=f.popup('city');act(()=>f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true})));f.click(target,'[data-status="visited"]');
  const old=target.querySelector<HTMLButtonElement>('[data-status="favorite"]')!;act(()=>{f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:false}));old.click();});
  assert.equal(target.childElementCount,0);assert.equal(f.binding.popup('city','tokyo'),null);assert.deepEqual(f.actions,['visited:tokyo']);
});
test('popup refreshes and explicit map retirement preserve the independent place editor and raw draft',t=>{
  const f=fixture(t),target=f.popup('city'),editor=f.d.getElementById('editor')!;act(()=>assert.equal(f.custom.openEditor(editor,{lat:35,lng:139}),true));
  const field=editor.querySelector<HTMLInputElement>('input')!;field.value='Unfinished';f.refresh(packet());act(()=>f.binding.retire());
  assert.equal(target.childElementCount,0);assert.equal(f.custom.active(),true);assert.equal(field.value,'Unfinished');assert.equal(editor.querySelector('input'),field);
});
