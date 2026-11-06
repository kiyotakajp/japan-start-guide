import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import request from 'supertest';
import {createApp} from '../server/app.js';
const compiled=await readFile('assets/js/site-ui.js','utf8'),artifact=await readFile('dist/client/assets/site-ui-compat.js','utf8'),ownerToken='o'.repeat(43),guestToken='g'.repeat(43),hash=value=>createHash('sha256').update(value).digest('hex');
function fixture(mode){const calls=[];return{calls,app:createApp({database:{async query(sql,params){calls.push(sql);assert.match(sql,/^SELECT/);return{rows:[{id:'11111111-1111-4111-8111-111111111111',user_id:'11111111-1111-4111-8111-111111111111',session_id:'synthetic-session',email:params[0]===hash(ownerToken)?'owner@example.test':'guest@example.test',email_verified_at:new Date().toISOString(),last_seen_at:new Date().toISOString()}]};}},config:{isProduction:true,trustProxy:0,appOrigin:'https://guide.example',siteAccess:{mode,ownerEmail:'owner@example.test'}}})};}
test('the preserved chrome URL keeps the owner-only GET/HEAD and cache-probe boundary',async()=>{
 const f=fixture('owner-only');for(const path of ['/assets/js/site-ui.js?v=sakura-header-v1','/assets/%6as/site-ui.js','/react-assets/assets/site-ui-compat.js']){
  const owner=await request(f.app).get(path).set('Cookie',`jsg_session=${ownerToken}`).expect(200);assert.equal(owner.text,path.startsWith('/react-assets/')?artifact:compiled);assert.equal(owner.headers['cache-control'],'private, no-store');
  await request(f.app).head(path).set('Cookie',`jsg_session=${ownerToken}`).expect(200);
  for(const token of [null,guestToken])for(const method of ['get','head']){const query=request(f.app)[method](path).set('If-None-Match',owner.headers.etag);if(token)query.set('Cookie',`jsg_session=${token}`);const blocked=await query.expect(503);assert.equal(blocked.headers['cache-control'],'private, no-store');}
 }
});
test('public stable chrome is revalidated without account lookup, and test factories are never served',async()=>{
 const f=fixture('public'),result=await request(f.app).get('/assets/js/site-ui.js').expect(200);assert.equal(result.text,compiled);assert.equal(result.headers['cache-control'],'no-cache');
 const raw=await request(f.app).get('/react-assets/assets/site-ui-compat.js').expect(200);assert.equal(raw.text,artifact);assert.equal(raw.headers['cache-control'],'no-cache');
 for(const path of ['/dist/test/document-chrome-runtime.js','/react-assets/assets/document-chrome-runtime.js','/test-react/helpers/document-chrome-runtime.ts','/frontend/components/document-chrome-entry.ts'])await request(f.app).get(path).expect(404);
 assert.equal(f.calls.length,0);
});
