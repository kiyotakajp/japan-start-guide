import test from 'node:test';
import assert from 'node:assert/strict';
import { createTravelPlaceRecords } from '../frontend/travel/place-records';
import type { TravelPlaceRecordPorts, TravelPlacePayload } from '../frontend/travel/place-records';

const originalPlace = { id:'kept', name:'Kept place', note:'Keep note', status:'want', lat:35, lng:139, extra:{ untouched:true } };
const point = { lat:35.5, lng:139.5 }, draft = { name:'New place', note:'New note', status:'favorite' };
function fixture(options: { places?:unknown; statuses?:unknown; corrupt?:Record<string,string> } = {}) {
  const local = new Map<string,string>([
    ['customJapanPlaces', JSON.stringify(Object.hasOwn(options,'places') ? options.places : [originalPlace])],
    ['japanPlaceStatuses', JSON.stringify(Object.hasOwn(options,'statuses') ? options.statuses : {tokyo:'favorite',extra:'keep'})],
  ]);
  for (const [key,value] of Object.entries(options.corrupt ?? {})) local.set(key,value);
  const events:string[]=[], reads:string[]=[], saved:TravelPlacePayload[]=[], removed:string[]=[];
  const state = { active:true, failRead:false, failWrite:false, name:'My place', time:123 };
  const ports:TravelPlaceRecordPorts = {
    read(key) { reads.push(key); if(state.failRead)throw Error('storage blocked'); return local.get(key) ?? null; },
    write(key,value) { events.push('local:'+key); if(state.failWrite)throw Error('quota'); local.set(key,value); },
    active:()=>state.active, cities:()=>[{id:'tokyo',name:'Tokyo'},{id:'kyoto',name:'Kyoto'}],
    defaultName:()=>state.name, now:()=>state.time,
    saveItem(payload) { saved.push(structuredClone(payload)); events.push('save:'+payload.itemKey); },
    removeItem(id) { removed.push(id); events.push('remove:'+id); },
    renderCustom:()=>{events.push('render');},addMarker:id=>{events.push('addMarker:'+id);},removeMarker:id=>{events.push('removeMarker:'+id);},
    openCustom:id=>{events.push('openCustom:'+id);},openCity:id=>{events.push('openCity:'+id);},refreshPopups:()=>{events.push('popups');},
    stopAdding:()=>{events.push('stopAdding');},closePopup:()=>{events.push('closePopup');},cancelFocus:()=>{events.push('cancelFocus');},
  };
  const records = createTravelPlaceRecords(ports);
  return { records, ports, state, local, events, saved, removed, reads };
}

test('place records read the two existing keys once without a startup write or account request',()=>{
  const f=fixture();assert.deepEqual(f.reads,['japanPlaceStatuses','customJapanPlaces']);assert.deepEqual(f.events,[]);
  assert.deepEqual(f.records.places,[originalPlace]);assert.deepEqual({...f.records.statuses},{tokyo:'favorite',extra:'keep'});assert.equal(Object.getPrototypeOf(f.records.statuses),null);
});
test('malformed JSON is left byte-for-byte in storage rather than repaired destructively',()=>{
  const f=fixture({corrupt:{customJapanPlaces:'{broken',japanPlaceStatuses:'not-json'}});
  assert.deepEqual(f.records.places,[]);assert.deepEqual({...f.records.statuses},{});assert.equal(f.local.get('customJapanPlaces'),'{broken');assert.equal(f.local.get('japanPlaceStatuses'),'not-json');assert.deepEqual(f.events,[]);
});
test('non-object status records and non-array place records have safe read-only fallbacks',()=>{
  for(const value of [null,[],true,2,'text']) {const f=fixture({statuses:value,places:typeof value==='object'?{}:value});assert.deepEqual({...f.records.statuses},{});assert.deepEqual(f.records.places,[]);assert.deepEqual(f.events,[]);}
});
test('restored places use the original coordinate and nonempty string identity filter',()=>{
  const invalid=[null,{},[],{...originalPlace,id:''},{...originalPlace,id:3},{...originalPlace,lat:'35'},{...originalPlace,lat:91},{...originalPlace,lng:-181}];
  const f=fixture({places:[...invalid,originalPlace,{id:'edge',lat:-90,lng:180}]});assert.equal(f.records.places.length,2);assert.equal(f.records.places[0]!.id,'kept');assert.equal(f.records.places[1]!.id,'edge');assert.deepEqual(f.events,[]);
});
test('restored optional and unknown fields are retained, not normalized away on load',()=>{
  const value={id:'unusual',lat:0,lng:0,name:17,note:{keep:'object'},status:'future',nested:[1,2]};const f=fixture({places:[value]});assert.deepEqual(f.records.places,[value]);assert.equal(f.records.displayName(f.records.places[0]),'My place');assert.deepEqual(f.events,[]);
});
test('localization reads the live default name without touching any saved record',()=>{
  const f=fixture({places:[{...originalPlace,name:'__custom_default__'}]}), before=[...f.local];
  for(const name of ['Моё место','自分の場所','My place']){f.state.name=name;assert.equal(f.records.displayName(f.records.places[0]),name);}
  assert.deepEqual([...f.local],before);assert.deepEqual(f.events,[]);assert.equal(f.reads.length,2);
});
test('storage reads can throw while in-memory places and explicit account saving stay usable',()=>{
  const f=fixture();f.state.failRead=true;const records=createTravelPlaceRecords(f.ports);assert.deepEqual(records.places,[]);assert.deepEqual({...records.statuses},{});
  assert.equal(records.create(point,draft),'custom_123');assert.equal(f.saved.length,1);assert.equal(records.places.length,1);
});
test('a failed local write does not disable the independent account save and visible map effects',()=>{
  const f=fixture(), before=[...f.local];f.state.failWrite=true;assert.equal(f.records.create(point,draft),'custom_123');assert.equal(f.records.places.length,2);assert.deepEqual([...f.local],before);
  assert.equal(f.saved.length,1);assert.deepEqual(f.events,['local:customJapanPlaces','save:custom_123','render','addMarker:custom_123','stopAdding','closePopup']);
});
test('a city status uses the same canonical object, payload and local/account/popup order',()=>{
  const f=fixture(), statuses=f.records.statuses;assert.equal(f.records.setCityStatus('tokyo','visited'),true);assert.equal(f.records.statuses,statuses);assert.equal(statuses.tokyo,'visited');
  assert.deepEqual(f.saved,[{itemType:'city',itemKey:'tokyo',title:'Tokyo',metadata:{status:'visited'}}]);assert.deepEqual(f.events,['local:japanPlaceStatuses','save:tokyo','popups','openCity:tokyo']);assert.equal(f.records.places.length,1);
});
test('all three city states remain explicit saves, including a repeated selected state',()=>{
  const f=fixture();for(const status of ['visited','want','favorite','favorite'])assert.equal(f.records.setCityStatus('tokyo',status),true);assert.equal(f.saved.length,4);assert.deepEqual(f.saved.map(item=>item.metadata.status),['visited','want','favorite','favorite']);
});
test('unknown city identities, object identities and unsupported states cannot write',()=>{
  const f=fixture();for(const [id,status]of [['missing','visited'],['__proto__','want'],['constructor','favorite'],['tokyo','none'],['tokyo','<img>'],[{},'visited'],['tokyo',null]])assert.equal(f.records.setCityStatus(id,status),false);assert.deepEqual(f.events,[]);
});
test('city account titles retain the existing 180-character maximum',()=>{
  const f=fixture();f.ports.cities=()=>[{id:'long',name:'界'.repeat(200)}];assert.equal(f.records.setCityStatus('long','want'),true);assert.equal(f.saved[0]!.title,'界'.repeat(180));
});
test('creating a place keeps its exact format and performs one ordered local/account/map action',()=>{
  const f=fixture(), places=f.records.places;assert.equal(f.records.create(point,draft),'custom_123');assert.equal(f.records.places,places);
  const expected={id:'custom_123',name:'New place',note:'New note',status:'favorite',lat:35.5,lng:139.5};assert.deepEqual(places,[originalPlace,expected]);assert.deepEqual(JSON.parse(f.local.get('customJapanPlaces')!),[originalPlace,expected]);
  assert.deepEqual(f.saved,[{itemType:'place',itemKey:'custom_123',title:'New place',metadata:{note:'New note',status:'favorite',lat:35.5,lng:139.5}}]);assert.deepEqual(f.events,['local:customJapanPlaces','save:custom_123','render','addMarker:custom_123','stopAdding','closePopup']);
});
test('same-millisecond place IDs use the original underscore collision rule',()=>{
  const f=fixture();assert.deepEqual([f.records.create(point,draft),f.records.create(point,draft),f.records.create(point,draft)],['custom_123','custom_123_','custom_123__']);assert.equal(f.saved.length,3);assert.equal(f.records.places.length,4);
});
test('zero latitude/longitude and coordinate boundaries are valid stored places',()=>{
  const f=fixture();for(const coordinates of [{lat:0,lng:0},{lat:-90,lng:180},{lat:90,lng:-180}])assert.ok(f.records.create(coordinates,draft));assert.equal(f.records.places.length,4);
});
test('invalid place coordinates never call storage, account or map effects',()=>{
  const f=fixture();for(const coordinates of [null,[],{},[35,139],{lat:'35',lng:139},{lat:NaN,lng:139},{lat:35,lng:Infinity},{lat:90.1,lng:139},{lat:35,lng:-180.1}])assert.equal(f.records.create(coordinates,draft),null);assert.deepEqual(f.events,[]);
});
test('malformed and oversized drafts fail at the write boundary without side effects',()=>{
  const f=fixture();for(const value of [null,[],{}, {...draft,name:2},{...draft,note:{}},{...draft,status:'none'},{...draft,name:'x'.repeat(16001)},{...draft,note:'x'.repeat(65537)}])assert.equal(f.records.create(point,value),null);assert.deepEqual(f.events,[]);
});
test('empty names keep the default-name sentinel while the account title follows the current language',()=>{
  const f=fixture();f.state.name='自分の場所';assert.equal(f.records.create(point,{...draft,name:''}),'custom_123');assert.equal(f.records.places[1]!.name,'__custom_default__');assert.equal(f.saved[0]!.title,'自分の場所');
});
test('invalid custom-place states and absent identities do not save or reopen popups',()=>{
  const f=fixture();for(const [id,status]of [['missing','want'],[{},'want'],['kept','none'],['kept',null]])assert.equal(f.records.setCustomStatus(id,status),false);assert.deepEqual(f.events,[]);
});
test('custom status changes the same stored object and preserves all unrelated fields and rows',()=>{
  const f=fixture(), places=f.records.places, place=places[0];assert.equal(f.records.setCustomStatus('kept','visited'),true);assert.equal(f.records.places,places);assert.equal(f.records.places[0],place);assert.deepEqual(place,{...originalPlace,status:'visited'});
  assert.deepEqual(f.events,['local:customJapanPlaces','save:kept','render','openCustom:kept']);assert.equal(f.saved[0]!.metadata.note,'Keep note');
});
test('all custom statuses retain current-language account titles and the original title truncation',()=>{
  const f=fixture({places:[{...originalPlace,name:'__custom_default__'}]});for(const status of ['visited','want','favorite'])assert.equal(f.records.setCustomStatus('kept',status),true);assert.equal(f.saved.length,3);
  const long=fixture({places:[{...originalPlace,name:'あ'.repeat(200)}]});long.records.setCustomStatus('kept','want');assert.equal(long.saved[0]!.title.length,180);
});
test('delete affects only the selected row and retains the shared array identity and effect order',()=>{
  const other={...originalPlace,id:'other'}, f=fixture({places:[originalPlace,other]}), places=f.records.places;assert.equal(f.records.remove('kept'),true);assert.equal(f.records.places,places);assert.deepEqual(places,[other]);assert.deepEqual(f.removed,['kept']);
  assert.deepEqual(f.events,['cancelFocus','remove:kept','removeMarker:kept','local:customJapanPlaces','render','closePopup']);assert.equal(f.saved.length,0);
});
test('unknown or repeated deletion never deletes another record or calls the account twice',()=>{
  const f=fixture();assert.equal(f.records.remove('absent'),false);assert.equal(f.records.remove({}),false);assert.deepEqual(f.events,[]);assert.equal(f.records.remove('kept'),true);const before=f.events.slice();assert.equal(f.records.remove('kept'),false);assert.deepEqual(f.events,before);assert.deepEqual(f.removed,['kept']);
});
test('prototype-shaped custom IDs and restored status keys remain data, not prototype mutations',()=>{
  const f=fixture({places:[{...originalPlace,id:'__proto__'}],statuses:JSON.parse('{"__proto__":{"safe":true},"tokyo":"want"}')});const prototype=Object.getPrototypeOf(f.records.statuses);assert.equal(f.records.setCustomStatus('__proto__','visited'),true);assert.equal(f.records.remove('__proto__'),true);assert.equal(f.records.setCityStatus('tokyo','favorite'),true);
  assert.equal(Object.getPrototypeOf(f.records.statuses),prototype);assert.deepEqual(JSON.parse(f.local.get('japanPlaceStatuses')!).__proto__,{safe:true});assert.equal(({} as Record<string,unknown>).safe,undefined);
});
test('all write actions reject a retired map owner without changing canonical data',()=>{
  const f=fixture(), before=[...f.local];f.state.active=false;assert.equal(f.records.create(point,draft),null);assert.equal(f.records.setCityStatus('tokyo','visited'),false);assert.equal(f.records.setCustomStatus('kept','favorite'),false);assert.equal(f.records.remove('kept'),false);assert.deepEqual(f.events,[]);assert.deepEqual(f.records.places,[originalPlace]);assert.deepEqual([...f.local],before);
});
test('read-only name projection remains usable when the effect owner is inactive',()=>{
  const f=fixture();f.state.active=false;assert.equal(f.records.displayName(f.records.places[0]),'Kept place');assert.equal(f.records.displayName(null),'My place');assert.deepEqual(f.events,[]);
});
test('the current account adapter is used at action time rather than captured at startup',()=>{
  const f=fixture(), later:TravelPlacePayload[]=[];f.ports.saveItem=item=>{later.push(item);};f.records.setCityStatus('tokyo','want');assert.equal(later.length,1);assert.equal(f.saved.length,0);
});
test('a synchronous account-save failure preserves local-first ordering and is not retried',()=>{
  const f=fixture(), failure=Error('account failed');let calls=0;f.ports.saveItem=()=>{calls++;throw failure;};assert.throws(()=>f.records.create(point,draft),error=>error===failure);assert.equal(calls,1);assert.equal(f.records.places.length,2);assert.equal(JSON.parse(f.local.get('customJapanPlaces')!).length,2);assert.deepEqual(f.events,['local:customJapanPlaces']);
});
test('a synchronous account-delete failure preserves the row and never removes its marker',()=>{
  const f=fixture(), failure=Error('account failed');f.ports.removeItem=()=>{throw failure;};assert.throws(()=>f.records.remove('kept'),error=>error===failure);assert.deepEqual(f.records.places,[originalPlace]);assert.deepEqual(f.events,['cancelFocus']);
});
test('legacy default aliases and trimming keep their exact multilingual display semantics',()=>{
  const f=fixture();for(const name of [undefined,null,0,{},'','  ','自分の場所','My place','Моё место','Мое место','__custom_default__'])assert.equal(f.records.displayName({name}),'My place');assert.equal(f.records.displayName({name:'  <img src=x>  '}),'<img src=x>');assert.equal(f.records.displayName({name:'My place in Kyoto'}),'My place in Kyoto');
});
