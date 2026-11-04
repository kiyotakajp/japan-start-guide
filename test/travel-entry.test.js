import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import request from 'supertest';
import { JSDOM } from 'jsdom';
import { createApp } from '../server/app.js';
import { measureFrontend, staticChunks, islandBudgets, rawBudgets, gzipBudgets } from '../scripts/frontend-budget.js';
const read = path => readFile(new URL('../'+path,import.meta.url),'utf8');
const config = mode => ({isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode,ownerEmail:'owner@example.test'}});
function fixture(mode) { const calls=[];const database={query:async(sql)=>{calls.push(sql);throw Error('Static travel must not access accounts');}};return {app:createApp({database,config:config(mode)}),calls}; }

test('the production travel URL serves the built hybrid HTML with restrictive CSP and no account work',async()=>{
  const f=fixture('public'), expected=await read('dist/pages/travel.html');
  const response=await request(f.app).get('/travel.html?route=golden-10').expect(200);
  assert.equal(response.text,expected); assert.match(response.headers['cache-control'],/no-cache/);
  const scriptPolicy=response.headers['content-security-policy'].match(/(?:^|;)script-src [^;]+/)?.[0] || '';
  assert.match(scriptPolicy,/script-src 'self'/); assert.doesNotMatch(scriptPolicy,/unsafe-eval|unsafe-inline/);
  assert.equal(response.headers['x-powered-by'],undefined); assert.equal(response.headers['x-content-type-options'],'nosniff');
  await request(f.app).head('/travel.html').expect(200); assert.deepEqual(f.calls,[]);
});

test('hybrid HTML and every initial travel chunk stay behind owner-only access for GET and HEAD',async()=>{
  const f=fixture('owner-only'),{pages}=await measureFrontend();
  for(const path of ['/travel.html',...pages.travel.files.map(file=>'/react-assets/'+file)]) for(const method of ['get','head']) {
    const response=await request(f.app)[method](path).set('If-None-Match','"cached-public"').expect(503);
    assert.match(response.headers['cache-control'],/private, no-store/); if(method==='get') assert.doesNotMatch(response.text,/id="travelReactEntry"/);
  }
  assert.deepEqual(f.calls,[]);
});

test('case and slash aliases keep canonical travel paths and route queries with the shared entry',async()=>{
  const f=fixture('public');for(const path of ['/TRAVEL.HTML','/travel.html/']) {
    const response=await request(f.app).get(path+'?route=golden-10').expect(308); assert.equal(response.headers.location,'/travel.html?route=golden-10');
  } assert.deepEqual(f.calls,[]);
});

test('travel loads one React renderer and remains smaller than the replaced boot chain without relaxing compatibility limits',async()=>{
  const {manifest,pages}=await measureFrontend(), result=pages.travel, graph=staticChunks(manifest,'frontend/travel-main.ts');
  assert.ok(result.gzip<=gzipBudgets.travel);assert.ok(result.bytes<=rawBudgets.travel);
  assert.equal(gzipBudgets.travel,145000);assert.equal(rawBudgets.travel,478000);
  assert.equal(islandBudgets.travelCurrency.bytes,260000);assert.equal(islandBudgets.travelCurrency.gzip,85000);
  const code=(await Promise.all(result.files.map(file=>read('dist/client/'+file)))).join('\n');
  // Inspect the actual renderer registration, not licence comments removed by minification.
  assert.equal((code.match(/rendererPackageName/g)||[]).length,1);
  for(const text of ['customJapanPlaces','japanPlaceStatuses','jsg-travel-budget-draft-v1','jsg:language-ready']) assert.ok(code.includes(text),text);
  for(const name of ['frontend/guide-main.tsx','frontend/map-main.tsx','frontend/videos-main.tsx']) assert.equal(graph.has(name),false,name);
  for(const [name,page] of Object.entries(pages)) if(name!=='travel') {
    const other=(await Promise.all(page.files.map(file=>read('dist/client/'+file)))).join('\n');
    assert.doesNotMatch(other,/customJapanPlaces|jsg-travel-budget-draft-v1/,name+' must not load travel controllers');
  }
});

test('the checked-in compatibility page and every original controller remain; production declares its extra Docker inputs',async()=>{
  const [source,built,docker,server,legacy]=await Promise.all(['travel.html','dist/pages/travel.html','Dockerfile','server/app.js','assets/js/travel.js'].map(read));
  assert.match(source,/src="\/react-assets\/assets\/travel-view\.js/); assert.doesNotMatch(source,/travelReactEntry/);
  const dom=new JSDOM(built);try{
    const scripts=[...dom.window.document.querySelectorAll('script[src]')].map(node=>node.getAttribute('src'));
    for(const path of ['travel-map.js','travel-view.js','travel.js','site-ui.js','visitor-tools.js','travel-landing.js','travel-budget-ui.js','travel-account.js','language-ready.js']) assert.equal(scripts.some(src=>src.split('?')[0].endsWith('/'+path)),false,path);
    assert.equal(dom.window.document.querySelectorAll('script[type="module"]').length,1);
  }finally{dom.window.close();}
  assert.match(docker,/COPY scripts\/travel-page\.ts \.\/scripts\/travel-page\.ts/);assert.match(docker,/COPY travel\.html \.\/travel\.html/);
  assert.match(server,/const reactPages = new Set\(\[[^\]]*"travel.html"/);assert.match(legacy,/window\.JSGTravelPage\.mount\(document\)/);
  assert.doesNotMatch(legacy,/function |addEventListener|localStorage|setTimeout|initJapanMap/);
});

test('the production entry finishes through typed controllers without importing native compatibility UI or readiness scripts',async()=>{
  const entry=await read('frontend/travel-main.ts'),finalizer=await read('frontend/travel/finalize-entry.ts');
  assert.doesNotMatch(entry,/assets\/js\//);
  assert.ok(entry.indexOf("'./visitor/travel-entry'")<entry.indexOf("'./travel/finalize-entry'"));
  for(const path of ['./page-entry','./landing-entry','./budget-currency-binding','./trip-account-entry'])assert.ok(finalizer.includes(`from '${path}'`));
  const controller=await read('frontend/travel/finalize.ts');
  assert.doesNotMatch(controller,/createRoot|hydrateRoot|createPortal|innerHTML|replaceChildren|createElement|fetch\(|setItem\(/);
  for(const file of ['assets/js/travel-map.js','assets/js/site-ui.js','assets/js/travel-landing.js','assets/js/travel-budget-ui.js','assets/js/travel-account.js','assets/js/language-ready.js'])assert.ok((await read(file)).length>0,file);
});
