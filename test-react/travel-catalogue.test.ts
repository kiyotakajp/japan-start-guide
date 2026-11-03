import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {runInNewContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {travelCatalogueData} from '../frontend/travel/catalogue-data';
import {catalogueMaxCharacters,decodeTravelCatalogue,readTravelCatalogue} from '../frontend/travel/catalogue';
import {serializeTravelCatalogue,embedTravelCatalogue,composeTravelPage} from '../scripts/travel-page';
import type {TravelCatalogue} from '../frontend/travel/catalogue';
import type {Manifest} from 'vite';

const fingerprint='c26668e83868a695368194f7e3602d04f371f3b97e6048a997dd51d9341be3ae';
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const ids=Object.keys(travelCatalogueData.routeCovers),json=serializeTravelCatalogue();
const source=readFileSync('travel.html','utf8');
const clone=():TravelCatalogue=>structuredClone(travelCatalogueData);
const marker=(value=json)=>`<script type="application/json" id="travelCatalogueData">${value}</script>`;
const invalid=(mutate:(value:TravelCatalogue)=>void)=>{const value=clone();mutate(value);assert.throws(()=>decodeTravelCatalogue(JSON.stringify(value),ids),/Invalid travel catalogue/);};

test('all migrated catalogue values match the independently captured legacy fingerprint',()=>{
  assert.equal(hash(travelCatalogueData),fingerprint);
  assert.equal(Buffer.byteLength(JSON.stringify(travelCatalogueData)),69833);
});
test('canonical city order, every place count and existing local image remain unchanged',()=>{
  assert.deepEqual(travelCatalogueData.cities.map(city=>city.id),['tokyo','kyoto','osaka','nara','kanazawa','hakone','hiroshima','sapporo','okinawa','fukuoka']);
  assert.deepEqual(Object.values(travelCatalogueData.cityPlaces).map(places=>places.length),[11,10,8,6,6,6,6,6,6,6]);
  for(const city of travelCatalogueData.cities)assert.ok(existsSync(city.image),city.image);
  for(const cover of Object.values(travelCatalogueData.routeCovers))assert.ok(existsSync('assets/images/travel/'+cover),cover);
});
test('tips and covers reference the real shared route catalogue, not a copied route model',()=>{
  const context:{JSGGuideCatalog?:{routes:{id:string}[]}}={};
  runInNewContext(readFileSync('assets/js/guide-catalog.js','utf8'),context,{timeout:1000});
  assert.deepEqual(Array.from(context.JSGGuideCatalog!.routes,route=>route.id),ids);
  assert.deepEqual(Object.keys(travelCatalogueData.routePlaceGuides),ids);
});
test('the decoder preserves all literal types and localized values without normalizing content',()=>{
  const decoded=decodeTravelCatalogue(json,ids);
  assert.deepEqual(decoded,travelCatalogueData);assert.equal(hash(decoded),fingerprint);
  assert.equal(decoded.cityPlaces.tokyo!.length,11);assert.equal(decoded.routeCityNames.tokyo![2],'東京');
});
test('empty, oversized and malformed JSON are rejected before a catalogue exists',()=>{
  for(const value of ['', ' '.repeat(catalogueMaxCharacters+1),'{broken'])assert.throws(()=>decodeTravelCatalogue(value,ids),/Invalid travel catalogue/);
});
test('primitive, array and incomplete roots are not accepted as typed data',()=>{
  for(const value of ['null','false','0','"data"','[]','{}','{"cities":[]}'])assert.throws(()=>decodeTravelCatalogue(value,ids),/Invalid travel catalogue/);
});
test('extra fields and prototype-sensitive dictionary keys fail closed without pollution',()=>{
  const value=JSON.parse(json) as Record<string,unknown>;value.extra=true;
  assert.throws(()=>decodeTravelCatalogue(JSON.stringify(value),ids),/Invalid/);
  for(const key of ['__proto__','constructor','prototype']){
    const packet=JSON.parse(json) as Record<string,Record<string,unknown>>;
    Object.defineProperty(packet.cityPlaces!,key,{value:packet.cityPlaces!.tokyo,enumerable:true});
    assert.throws(()=>decodeTravelCatalogue(JSON.stringify(packet),ids),/Invalid/);
  }
  assert.equal(Object.hasOwn(Object.prototype,'polluted'),false);
});
test('duplicate and missing city identities cannot silently orphan a place or label',()=>{
  invalid(value=>{value.cities[1]!.id=value.cities[0]!.id;});
  invalid(value=>{value.cities.pop();});invalid(value=>{delete value.cityPlaces.tokyo;});
  invalid(value=>{delete value.routeCityNames.tokyo;});
});
test('invalid coordinates and ratings cannot reach the Leaflet controller',()=>{
  for(const [field,bad] of [['lat',91],['lng',181],['lat',NaN],['rating',6],['rating',1.5]] as const){
    invalid(value=>{value.cities[0]![field]=bad;});
    invalid(value=>{value.cityPlaces.tokyo![0]![field]=bad;});
  }
});
test('every city, place and tip requires complete bounded RU EN JP content',()=>{
  invalid(value=>{value.cities[0]!.description.jp='';});
  invalid(value=>{value.cityPlaces.tokyo![0]!.tags.ru=[];});
  invalid(value=>{value.cityPlaces.tokyo![0]!.description.en='x'.repeat(2049);});
  invalid(value=>{value.routePlaceGuides[ids[0]!]!.jp=[];});
  invalid(value=>{value.routeCityNames.tokyo!.pop();});
});
test('catalogue images and route covers cannot become arbitrary URLs or path traversal',()=>{
  for(const path of ['https://tracker.test/x.webp','//tracker.test/x.webp','assets/images/travel/../x-card.webp','javascript:alert(1)'])invalid(value=>{value.cities[0]!.image=path;});
  invalid(value=>{value.routeCovers[ids[0]!]='../secret';});
});
test('route identities are bounded, unique and cross-checked against every dictionary',()=>{
  for(const routeIds of [[],[...ids,ids[0]!],[...ids,'unknown'],['__proto__'],Array(51).fill('a')])assert.throws(()=>decodeTravelCatalogue(json,routeIds),/Invalid/);
  invalid(value=>{delete value.routeCovers[ids[0]!];});
});
test('invalid seasons, crowd values, names and nested extra fields cannot masquerade as valid cities',()=>{
  invalid(value=>{value.cities[0]!.seasons.push(value.cities[0]!.seasons[0]!);});
  invalid(value=>{value.cities[0]!.name=' ';});
  const value=JSON.parse(json) as {cities:Record<string,unknown>[]};
  for(const [field,bad] of [['seasons',['rain']],['seasons',[['spring']]],['crowd','urgent'],['crowd',['high']],['unknown',true]] as const){
    const packet=structuredClone(value);packet.cities[0]![field]=bad;
    assert.throws(()=>decodeTravelCatalogue(JSON.stringify(packet),ids),/Invalid/);
  }
});
test('the DOM reader requires exactly one inline application-json script data block',()=>{
  for(const html of ['',marker()+marker(),marker().replace('application/json','text/javascript'),marker().replace('<script','<div').replace('</script>','</div>'),marker().replace('<script','<script src="/bad"')]){
    const dom=new JSDOM(html);try{assert.throws(()=>readTravelCatalogue(dom.window.document,ids),/Missing or ambiguous/);}finally{dom.window.close();}
  }
});
test('one document retains its canonical catalogue and identity through repeated reads and bfcache',()=>{
  const dom=new JSDOM(marker());try{
    const d=dom.window.document,first=readTravelCatalogue(d,ids),element=d.getElementById('travelCatalogueData')!,text=element.textContent;
    dom.window.dispatchEvent(new dom.window.PageTransitionEvent('pagehide',{persisted:true}));
    assert.equal(readTravelCatalogue(d,[...ids]),first);assert.equal(element.textContent,text);
    assert.equal(readTravelCatalogue(d,ids).cities,first.cities);assert.equal(hash(first),fingerprint);
  }finally{dom.window.close();}
});
test('different documents have independent catalogues and a changed route namespace is rejected',()=>{
  const a=new JSDOM(marker()),b=new JSDOM(marker());try{
    const first=readTravelCatalogue(a.window.document,ids),second=readTravelCatalogue(b.window.document,ids);
    assert.notEqual(first,second);assert.deepEqual(first,second);
    assert.throws(()=>readTravelCatalogue(a.window.document,[...ids].reverse()),/Conflicting/);
    assert.equal(readTravelCatalogue(a.window.document,ids),first);
  }finally{a.window.close();b.window.close();}
});
test('a failed read neither caches invalid data nor touches existing saved records',()=>{
  const dom=new JSDOM(marker('{bad'),{url:'https://example.test/travel.html'});try{
    const w=dom.window,d=w.document;w.localStorage.setItem('customJapanPlaces','keep exactly');
    assert.throws(()=>readTravelCatalogue(d,ids),/Invalid/);assert.equal(w.localStorage.getItem('customJapanPlaces'),'keep exactly');
    d.getElementById('travelCatalogueData')!.textContent=json;
    assert.equal(hash(readTravelCatalogue(d,ids)),fingerprint);assert.equal(w.localStorage.getItem('customJapanPlaces'),'keep exactly');
  }finally{dom.window.close();}
});
test('serialization escapes raw-text script delimiters without changing the decoded copy',()=>{
  const value=clone();value.cities[0]!.description.ru='</script><script>alert("x")</script><!-- <script> & > \u2028 \u2029 $& $` $\'';
  const encoded=serializeTravelCatalogue(value);assert.doesNotMatch(encoded,/[<>&\u2028\u2029]/);
  const dom=new JSDOM(marker(encoded));try{
    assert.equal(dom.window.document.querySelectorAll('script').length,1);
    assert.equal(readTravelCatalogue(dom.window.document,ids).cities[0]!.description.ru,value.cities[0]!.description.ru);
  }finally{dom.window.close();}
});
test('composition requires an empty unique data marker and never accepts raw unsafe JSON',()=>{
  const dataMarker=marker('');
  for(const html of [source.replace(dataMarker,''),source.replace(dataMarker,dataMarker+dataMarker),source.replace(dataMarker,marker('{}'))])assert.throws(()=>embedTravelCatalogue(html,json),/marker/);
  const value=clone();value.cities[0]!.description.ru='</script>';
  assert.throws(()=>embedTravelCatalogue(source,JSON.stringify(value)),/Unsafe/);
  value.cities[0]!.description.ru='$& $` $\'';
  const special=new JSDOM(embedTravelCatalogue(source,serializeTravelCatalogue(value)));
  try{assert.equal(readTravelCatalogue(special.window.document,ids).cities[0]!.description.ru,value.cities[0]!.description.ru);}finally{special.window.close();}
  const html=composeTravelPage(source,{entry:'assets/test.js',styles:[],preloads:[]}),dom=new JSDOM(html);
  try{assert.equal(hash(readTravelCatalogue(dom.window.document,ids)),fingerprint);assert.equal(dom.window.document.querySelectorAll('#travelCatalogueData').length,1);}finally{dom.window.close();}
});
test('the actual production graph contains the decoder but not the executable catalogue or a second payload',()=>{
  const html=readFileSync('dist/pages/travel.html','utf8'),dom=new JSDOM(html);
  try{assert.equal(hash(readTravelCatalogue(dom.window.document,ids)),fingerprint);assert.equal(dom.window.document.querySelectorAll('#travelCatalogueData').length,1);
    assert.equal(dom.window.document.getElementById('travelCatalogueData')!.textContent,readFileSync('dist/data/travel-catalogue.json','utf8'));
  }finally{dom.window.close();}
  const manifest=JSON.parse(readFileSync('dist/client/.vite/manifest.json','utf8')) as Manifest,seen=new Set<string>();
  const collect=(key:string):string=>{if(seen.has(key))return '';seen.add(key);const chunk=manifest[key]!;return readFileSync('dist/client/'+chunk.file,'utf8')+(chunk.imports??[]).map(collect).join('');};
  const code=collect('frontend/travel-main.ts');assert.ok(code.includes('travelCatalogueData'));
  for(const city of travelCatalogueData.cities)for(const description of Object.values(city.description))assert.ok(!code.includes(description));
  assert.doesNotMatch(code,/Literal catalogue migrated/);
});
