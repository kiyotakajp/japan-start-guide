import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import request from 'supertest';
import {JSDOM} from 'jsdom';
import {createApp} from '../server/app.js';
import {measureFrontend,staticChunks,pageEntries} from '../scripts/frontend-budget.js';
const make=(mode)=>{const calls=[];const database={query:async sql=>{calls.push(sql);throw Error('Unexpected database access');}};return {calls,app:createApp({database,config:{isProduction:false,trustProxy:0,appOrigin:'http://localhost',sessionDays:30,bcryptRounds:10,videoEditorEmails:[],siteAccess:{mode,ownerEmail:'owner@example.test'}}})};};

test('every recipe illustration is a unique bounded WebP with recorded generation provenance',async()=>{
 const manifest=JSON.parse(await readFile('assets/images/everyday/SOURCES.json','utf8'));
 assert.equal(manifest.mode,'built-in');assert.equal(manifest.assets.length,12);assert.equal(new Set(manifest.assets.map(row=>row.file)).size,12);
 for(const item of manifest.assets){
  assert.match(item.file,/^[a-z-]+-v1\.webp$/);assert.equal(item.width,1536);assert.equal(item.height,1024);assert.ok(item.prompt.length>100);
  const path='assets/images/everyday/'+item.file,bytes=await readFile(path),info=await stat(path);
  assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.ok(info.size>10000&&info.size<300000,item.file);if(item.bytes!==undefined)assert.equal(item.bytes,info.size,item.file);
 }
});
test('new life document is a real SSR React page with early language recovery and unique IDs',async()=>{
 const html=await readFile('dist/pages/life.html','utf8'),dom=new JSDOM(html),d=dom.window.document;
 try{assert.equal(d.querySelectorAll('#react-root[data-page=life]').length,1);assert.equal(d.querySelectorAll('[data-language-startup]').length,3);assert.equal(d.querySelectorAll('main').length,1);assert.equal(d.querySelectorAll('script[type=module]').length,1);assert.equal(d.querySelectorAll('.life-recipe-card').length,3);assert.match(d.title,/Япония на каждый день/);assert.match(d.querySelector('meta[name=description]').content,/рецепты/);const ids=[...d.querySelectorAll('[id]')].map(node=>node.id);assert.equal(ids.length,new Set(ids).size);assert.ok(d.querySelector('noscript')===null);assert.equal(d.querySelectorAll('script:not([src])').length,0);}finally{dom.window.close();}
});
test('life page and all twelve food illustrations obey the existing owner gate for GET, HEAD and cache probes',async()=>{
 const privateSite=make('owner-only'),publicSite=make('public');
 for(const path of ['/life.html',...['oyakodon','teriyaki','curry','yakisoba','udon','chahan','tofu-bowl','miso-rice','tuna-rice','egg-toast','vegetable-rice','cabbage-egg'].map(id=>`/assets/images/everyday/${id}-v1.webp`)]){
  const publicResult=await request(publicSite.app).get(path).expect(200);assert.ok(publicResult.headers['content-security-policy']);assert.equal(publicResult.headers['x-content-type-options'],'nosniff');
  for(const method of ['get','head']){const result=await request(privateSite.app)[method](path).set('If-None-Match',publicResult.headers.etag||'"cached"').expect(503);assert.match(result.headers['cache-control'],/no-store/);if(method==='get')assert.doesNotMatch(result.text,/life-root|life-main|jsg-everyday-food/);}
 }
 assert.equal(privateSite.calls.length,0);assert.equal(publicSite.calls.length,0);
});
test('new page does not make unrelated pages download the food catalogue or touch source fallback HTML',async()=>{
 const {manifest,pages}=await measureFrontend();assert.ok(pages.life.gzip<=125000);
 for(const page of ['home','guide','services','videos','map','travel'])assert.ok(!staticChunks(manifest,pageEntries[page]).has(pageEntries.life),page);
 assert.match(await readFile('frontend/life/use-life-state.ts','utf8'),/localStorage\.setItem\(lifeStorageKey/);
 assert.doesNotMatch(await readFile('frontend/life/use-life-state.ts','utf8'),/fetch\(|\/api\//);
});
