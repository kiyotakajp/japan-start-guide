import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import request from 'supertest';
import {createApp} from '../server/app.js';
const token='o'.repeat(43),guest='g'.repeat(43),hash=value=>createHash('sha256').update(value).digest('hex');
function fixture(mode){const calls=[];return{calls,app:createApp({database:{async query(sql,params){calls.push(sql);assert.match(sql,/^SELECT/);return{rows:[{id:'11111111-1111-4111-8111-111111111111',user_id:'11111111-1111-4111-8111-111111111111',session_id:'synthetic',email:params[0]===hash(token)?'owner@example.test':'guest@example.test',email_verified_at:new Date().toISOString(),last_seen_at:new Date().toISOString()}]};}},config:{isProduction:true,trustProxy:0,appOrigin:'https://guide.example',siteAccess:{mode,ownerEmail:'owner@example.test'}}})};}
test('all nine startup documents and both early/final scripts keep owner-only GET/HEAD/cache-probe boundaries',async()=>{
 const f=fixture('owner-only');
 for(const path of ['/index.html','/guide.html','/services.html','/videos.html','/map.html','/travel.html','/move.html','/account.html','/personal-route.html','/assets/js/theme-init.js','/assets/js/language-ready.js','/react-assets/assets/language-head-compat.js','/react-assets/assets/language-ready-compat.js']){
  const owner=await request(f.app).get(path).set('Cookie',`jsg_session=${token}`).expect(200);assert.equal(owner.headers['cache-control'],'private, no-store');
  if(path.endsWith('.html'))assert.equal((owner.text.match(/data-language-startup="/g)||[]).length,3,path);
  await request(f.app).head(path).set('Cookie',`jsg_session=${token}`).expect(200);
  for(const credential of [null,guest])for(const method of ['get','head']){const req=request(f.app)[method](path).set('If-None-Match',owner.headers.etag||'"synthetic-probe"');if(credential)req.set('Cookie',`jsg_session=${credential}`);const blocked=await req.expect(503);assert.equal(blocked.headers['cache-control'],'private, no-store');}
 }
});
test('public startup uses revalidated stable scripts and composed documents without any account lookup or source exposure',async()=>{
 const f=fixture('public');for(const page of ['index','guide','services','videos','map','travel','move','account','personal-route']){
  const result=await request(f.app).get('/'+page+'.html').expect(200);assert.equal(result.text,await readFile('dist/pages/'+page+'.html','utf8'));
 }
 for(const path of ['/assets/js/theme-init.js','/assets/js/language-ready.js','/react-assets/assets/language-head-compat.js','/react-assets/assets/language-ready-compat.js'])assert.equal((await request(f.app).get(path).expect(200)).headers['cache-control'],'no-cache');
 for(const path of ['/frontend/bootstrap/head.ts','/frontend/bootstrap/LanguageStartup.tsx','/dist/data/language-startup.html','/test/helpers/language-head-native-source.txt'])await request(f.app).get(path).expect(404);
 assert.equal(f.calls.length,0);
});
