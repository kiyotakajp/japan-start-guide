import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createApp} from '../server/app.js';
import request from 'supertest';
import {JSDOM} from 'jsdom';
import {privateAccessPage} from '../server/site-access-page.js';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8').then(source=>source.replaceAll('\r\n','\n')),hash=value=>createHash('sha256').update(value.replaceAll('\r\n','\n')).digest('hex');
test('before JavaScript or hydration, every credential form uses a fixed same-origin POST rather than putting secrets into a GET URL',()=>{
 const dom=new JSDOM(privateAccessPage,{url:'https://guide.example/account.html?reset=1'});try{const forms=[...dom.window.document.querySelectorAll('form')];assert.equal(forms.length,3);assert.deepEqual(forms.map(form=>[form.id,form.method,form.getAttribute('action')]),[['accessLogin','post','/api/auth/login'],['accessRecovery','post','/api/auth/password-reset/request'],['accessReset','post','/api/auth/password-reset/complete']]);assert.ok(forms.every(form=>new URL(form.action).origin==='https://guide.example'));}finally{dom.window.close();}
});
test('the whole public access page and forms are authored in strict React rather than native markup builders',async()=>{
 const[view,controller,entry,producer,runtime]=await Promise.all(['frontend/access/AccessPage.tsx','frontend/access/controller.ts','frontend/access/entry.tsx','scripts/site-access-page.ts','frontend/access/runtime.tsx'].map(read));assert.match(view,/export function AccessPage/);assert.match(view,/export function AccessFields/);assert.match(view,/useSyncExternalStore/);assert.match(runtime,/hydrateRoot\(host/);assert.match(entry,/installAccessPage\(window\)/);assert.match(producer,/renderToStaticMarkup\(createElement\(AccessPage\)\)/);assert.doesNotMatch(view+controller+entry+runtime,/innerHTML|dangerouslySetInnerHTML|createElement\(|@ts-ignore|@ts-nocheck|:\s*any\b|as any\b|localStorage|sessionStorage/);assert.doesNotMatch(controller,/document\.|\.textContent|\.innerHTML/);assert.doesNotMatch(view+entry+runtime,/frontend\/(account|route|travel)|JSGRouteLanguages|JSGAccountReact/);
});
test('the independent native evidence and whole original access-security integration remain frozen',async()=>{
 const raw=await read('test/helpers/site-access-native.json');assert.equal(hash(raw),'981fbeec98b8a41db16ce329fbde91afa9dccdb81f917bb33f73153d935efdae');const proof=JSON.parse(raw);assert.equal(proof.frames.length,66);assert.equal(proof.productionChanges,false);assert.equal(hash(await read('test/helpers/site-access-native-source.txt')),proof.sourceSha256);assert.equal(hash(await read('test/helpers/site-access-native-page.txt')),proof.pageSourceSha256);assert.equal(hash(await read('test/helpers/site-access-cases.js')),'9a0e9e69f77dfd424c1b73223cd11454bf2dcf77123b04d5b9616de03d4bed49');
 // Reverse only the real framework prerequisite and browser-lifetime fixture
 // additions. The original whole-file hash and every security assertion stay.
 const original=(await read('test/site-access.test.js')).replace("    w.eval(await readFile(new URL('../dist/client/assets/route-languages.js', import.meta.url), 'utf8'));\n",'').replace("    t.after(() => { dom.window.dispatchEvent(new dom.window.PageTransitionEvent('pagehide', {persisted:false})); dom.window.close(); });","    t.after(() => dom.window.close());");
 assert.equal(hash(original),'5d2448d16ea54be9899a9f9805c857408b7a5fffe755dcb7ed6be98ad8ea6d3f');
});
test('the stable access script contains one isolated renderer and no private application bundle',async()=>{
 const[built,mirror,page]=await Promise.all(['dist/client/assets/site-access-react.js','assets/js/site-access.js','server/site-access-page.js'].map(read));assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/access/entry.tsx. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');assert.equal((built.match(/rendererPackageName/g)||[]).length,1);assert.doesNotMatch(built,/JSGRouteLanguages|JSGAccountReact|jsgPersonalRoute|jsgSelectedStudyOption|jsg_session|csrfToken|school-neighborhood/);assert.match(page,/GENERATED from frontend\/access\/AccessPage.tsx/);const size=(await measureIslands()).siteAccess;assert.ok(size.bytes<=islandBudgets.siteAccess.bytes);assert.ok(size.gzip<=islandBudgets.siteAccess.gzip);
});
test('only the original public gate script is available during maintenance, not application chunks or private records',async()=>{
 const calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('No private records needed');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});for(const method of ['get','head']){const response=await request(app)[method]('/assets/js/site-access.js');assert.equal(response.status,200);assert.match(response.headers['cache-control'],/private, no-store/);for(const path of ['/react-assets/assets/site-access-react.js','/react-assets/assets/route-languages.js','/frontend/access/entry.tsx','/account.html','/personal-route.html']){const denied=await request(app)[method](path);assert.equal(denied.status,503);assert.match(denied.headers['cache-control'],/private, no-store/);}}assert.deepEqual(calls,[]);
});
