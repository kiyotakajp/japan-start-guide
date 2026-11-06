import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import request from 'supertest';
import {createApp} from '../server/app.js';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const compiled=await read('dist/client/assets/move-page-react.js'),html=await read('dist/pages/move.html');
const ownerToken='o'.repeat(43),guestToken='g'.repeat(43),digest=value=>createHash('sha256').update(value).digest('hex');
function fixture(mode){
 const calls=[],database={async query(sql,params){calls.push(sql);assert.match(sql,/^SELECT/);assert.match(sql,/FROM sessions s/);const email=params[0]===digest(ownerToken)?'owner@example.test':'guest@example.test';return{rows:[{id:'11111111-1111-4111-8111-111111111111',user_id:'11111111-1111-4111-8111-111111111111',session_id:'synthetic-session',email,email_verified_at:new Date().toISOString(),last_seen_at:new Date().toISOString()}]};}};
 const app=createApp({database,config:{isProduction:true,trustProxy:0,appOrigin:'https://guide.example',siteAccess:{mode,ownerEmail:'owner@example.test'}}});
 return{app,calls};
}
test('the stable move script URL returns the compiled React owner and keeps the unchanged GET/HEAD owner gate',async()=>{
 const f=fixture('owner-only');
 for(const path of ['/move.html','/assets/js/move.js?v=react-move-v1','/assets//js/move.js','/assets/%6as/m%6fve.js','/assets/js%5cmove.js','/ASSETS/JS/MOVE.JS','/react-assets/assets/move-page-react.js']){
  const expected=path==='/move.html'?html:compiled;
  const owner=await request(f.app).get(path).set('Cookie',`jsg_session=${ownerToken}`).expect(200);assert.equal(owner.text,expected);assert.match(owner.headers['cache-control'],/private, no-store/);
  await request(f.app).head(path).set('Cookie',`jsg_session=${ownerToken}`).expect(200);
  for(const token of [null,guestToken])for(const method of ['get','head']){
   const query=request(f.app)[method](path).set('If-None-Match',owner.headers.etag||'"synthetic-cache"');if(token)query.set('Cookie',`jsg_session=${token}`);
   const blocked=await query.expect(503);assert.match(blocked.headers['cache-control'],/private, no-store/);if(method==='get')assert.notEqual(blocked.text,expected);
  }
 }
 assert.ok(f.calls.length>0);assert.notEqual(compiled,await read('assets/js/move.js'));
});
test('explicitly public move transport has no account lookup and never serves the test-only serializer or source tree',async()=>{
 const f=fixture('public');
 assert.equal((await request(f.app).get('/move.html').expect(200)).text,html);
 const js=await request(f.app).get('/assets/js/move.js').expect(200);assert.equal(js.text,compiled);assert.equal(js.headers['cache-control'],'no-cache');
 const raw=await request(f.app).get('/react-assets/assets/move-page-react.js').expect(200);assert.equal(raw.text,compiled);assert.equal(raw.headers['cache-control'],'no-cache');
 for(const path of ['/dist/test/move-inspection.js','/react-assets/assets/move-inspection.js','/frontend/move/owner.tsx','/test-react/helpers/move-inspection-entry.tsx'])await request(f.app).get(path).expect(404);
 assert.equal(f.calls.length,0);assert.match(html,/id="moveReactEntry"/);assert.doesNotMatch(html,/<script[^>]+src="[^"]*(?:work-guide|work-explorer|move-landing|inspection)/);
});
