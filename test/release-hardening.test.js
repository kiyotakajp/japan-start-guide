import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import request from 'supertest';
import {JSDOM} from 'jsdom';
import {createApp} from '../server/app.js';

const config={isProduction:true,trustProxy:0,appOrigin:'https://jsg.example',sessionDays:30,bcryptRounds:10,siteAccess:{mode:'public'}};
function fixture(){
  const calls=[];
  const database={async query(sql){calls.push(sql);throw new Error('Unexpected database access');}};
  return {app:createApp({database,config}),calls};
}

test('public HTML aliases redirect canonically so relative assets keep working',async()=>{
  const {app,calls}=fixture();
  for(const [path,target] of [['/ACCOUNT.HTML','/account.html'],['/account.html/','/account.html'],['/GUIDE.HTML/','/guide.html'],['/PERSONAL-ROUTE.HTML?from=guide','/personal-route.html?from=guide'],['/INDEX.HTML/','/index.html']]){
    const redirect=await request(app).get(path).expect(308);
    assert.equal(redirect.headers.location,target);
    const response=await request(app).get(path).redirects(1).expect(200);
    assert.match(response.headers['content-type'],/text\/html/);
    assert.match(response.text,/<!doctype html>/i);
    assert.equal((await request(app).head(path).expect(308)).headers.location,target);
  }
  assert.deepEqual(calls,[]);
});

test('static errors do not disclose the server filesystem',async()=>{
  const {app,calls}=fixture();
  for(const path of ['/assets/missing-audit-file.js','/react-assets/assets/missing-audit-file.js']){
    const response=await request(app).get(path).expect(404);
    assert.equal(response.body.error.code,'NOT_FOUND');
    assert.equal(response.body.error.message,'Not found');
    assert.doesNotMatch(response.text,/ENOENT|stat |[A-Z]:\\|\/app\/|missing-audit-file/);
  }
  const denied=await request(app).get('/assets/.env').expect(403);
  assert.equal(denied.body.error.message,'Access denied');
  assert.deepEqual(calls,[]);
});

test('invalid JSON does not echo submitted private content',async()=>{
  const {app,calls}=fixture();
  const response=await request(app).post('/api/auth/login').set('Origin',config.appOrigin)
    .set('Content-Type','application/json').send('{"private-audit-marker":oops}').expect(400);
  assert.equal(response.body.error.code,'INVALID_JSON');
  assert.doesNotMatch(response.text,/private-audit-marker|oops/);
  assert.match(response.headers['cache-control'],/no-store/);
  assert.deepEqual(calls,[]);
});

test('encoded request bodies are rejected before decoding or database access',async()=>{
  const {app,calls}=fixture();
  const response=await request(app).post('/api/auth/login').set('Origin',config.appOrigin)
    .set('Content-Type','application/json').set('Content-Encoding','gzip')
    .send(gzipSync(Buffer.from('{"email":"audit@example.test","password":"not-a-real-password"}'))).expect(415);
  assert.equal(response.body.error.code,'UNSUPPORTED_MEDIA_TYPE');
  assert.match(response.headers['cache-control'],/no-store/);
  assert.deepEqual(calls,[]);
});

test('stable-name React islands revalidate while fingerprinted bundles stay immutable',async()=>{
  const {app,calls}=fixture();
  for(const name of ['route-languages','study-context','study-budget-model','journey-housing-model','journey-plan-model','planning-models','saved-journey-budget']){
    const response=await request(app).get(`/react-assets/assets/${name}.js?v=current`).expect(200);
    assert.equal(response.headers['cache-control'],'no-cache');
  }
  const manifest=JSON.parse(await readFile(new URL('../dist/client/.vite/manifest.json',import.meta.url),'utf8'));
  const response=await request(app).get(`/react-assets/${manifest['frontend/main.tsx'].file}`).expect(200);
  assert.match(response.headers['cache-control'],/max-age=31536000/);
  assert.match(response.headers['cache-control'],/immutable/);
  assert.deepEqual(calls,[]);
});

test('Docker builder includes every local build composer before running the build',async()=>{
  const [docker,build]=await Promise.all(['Dockerfile','scripts/build-frontend.ts'].map(file=>readFile(new URL('../'+file,import.meta.url),'utf8')));
  const builder=docker.split('FROM node:22-alpine AS builder')[1]?.split('FROM node:22-alpine AS runtime')[0];
  assert.ok(builder);
  const copies=builder.slice(0,builder.indexOf('RUN pnpm build'));
  for(const match of build.matchAll(/from ['"]\.\/([^'"]+)['"]/g))assert.ok(copies.includes(`scripts/${match[1]}.ts`),`Missing Docker build helper: ${match[1]}`);
});

test('built and legacy pages serve all declared local assets and CSS images',async t=>{
  const {app,calls}=fixture(),pending=new Set(),seen=new Set(),missing=[];
  const enqueue=(value,base)=>{
    if(!value || value.startsWith('#') || value.startsWith('data:'))return;
    const url=new URL(value,new URL(base,config.appOrigin));
    if(url.origin===config.appOrigin)pending.add(url.pathname+url.search);
  };
  for(const page of ['index','guide','services','map','move','travel','videos','account','personal-route']){
    const path=`/${page}.html`,response=await request(app).get(path).expect(200);
    const dom=new JSDOM(response.text);
    try{
      for(const el of dom.window.document.querySelectorAll('script[src],link[rel="stylesheet"],link[rel="icon"],img[src]')){
        enqueue(el.getAttribute('src')||el.getAttribute('href'),path);
      }
    }finally{dom.window.close();}
  }
  const manifest=JSON.parse(await readFile(new URL('../dist/client/.vite/manifest.json',import.meta.url),'utf8'));
  for(const entry of Object.values(manifest))for(const file of [entry.file,...(entry.css||[]),...(entry.assets||[])])enqueue(`/react-assets/${file}`,'/');
  for(const path of pending){
    if(seen.has(path))continue;seen.add(path);
    const response=await request(app).get(path);
    if(response.status!==200)missing.push(`${response.status}: ${path}`);
    if(response.headers['content-type']?.includes('text/css')){
      for(const match of response.text.matchAll(/url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/g))enqueue(match[1],path);
    }
  }
  assert.deepEqual(missing,[],'All declared local assets must be served');
  assert.ok(seen.size>40,'Check complete pages rather than a small asset sample');
  assert.deepEqual(calls,[]);
  t.diagnostic(`Checked ${seen.size} unique local asset URLs across 9 pages`);
});
