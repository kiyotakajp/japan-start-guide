import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {measureIslands,islandBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8'),hash=value=>createHash('sha256').update(value.replaceAll('\r\n','\n')).digest('hex');
test('full guide structure and landing content are JSX with strict controllers, not native tag builders',async()=>{
 const[view,owner,model,entry,landing,bridge]=await Promise.all(['frontend/route/WorkGuide.tsx','frontend/route/work-guide-binding.ts','frontend/work/guide-model.ts','frontend/work/guide-entry.ts','frontend/work/WorkGuideEntry.tsx','frontend/route/language-entry.tsx'].map(read));
 assert.match(view,/ref=\{props.attach\[key\]\}/);assert.match(view,/createPortal/);assert.match(landing,/<h3>/);assert.match(landing,/<a className="btn btn-primary"/);assert.match(bridge,/<WorkGuideEntry data=/);assert.match(owner,/parentNode!==host\)host.append\(target\)/);assert.match(owner,/prepare\(\)/);
 assert.doesNotMatch(view+owner+model+entry+landing,/createRoot|createElement\(|innerHTML|replaceChildren|dangerouslySetInnerHTML|cloneNode|@ts-ignore|@ts-nocheck|:\s*any\b|as any\b|localStorage|sessionStorage|fetch\(/);assert.doesNotMatch(owner,/createSlots|\.hidden\s*=/);
});
test('guide keeps the classic URL, single editorial owner and the exact original bundle ceiling',async()=>{
 const[built,mirror,shared]=await Promise.all(['dist/client/assets/work-guide-compat.js','assets/js/work-guide.js','dist/client/assets/route-languages.js'].map(read));assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/work/guide-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');assert.doesNotMatch(built,/rendererPackageName|react-dom.production|ZodError|createRoot/);assert.doesNotMatch(shared,/Do not pay for a/);assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);
 const size=(await measureIslands()).workGuide;assert.deepEqual(islandBudgets.workGuide,{file:'assets/work-guide-compat.js',bytes:39272,gzip:14430});assert.ok(size.bytes<=39272);assert.ok(size.gzip<=14430);assert.equal(islandBudgets.accountSync.bytes,5317);assert.equal(islandBudgets.workPlan.bytes,31327);
});
test('all independent native evidence and complete original guide/work-plan tests are retained',async()=>{
 const model=await read('test/helpers/work-guide-native.json'),ui=await read('test/helpers/work-guide-owner-original.json');assert.equal(hash(model),'9e4042ea092f2ac6df179fd43b48a03047c33a838e768b269db2fa19e2ac9600');assert.equal(hash(ui),'86d8f3780ee2cbd811d777b5fe78fbfc7f039783cf57b960ef1431c06e2d8175');assert.equal(JSON.parse(model).cases.length,1386);assert.equal(JSON.parse(ui).frames.length,432);assert.equal(hash(await read('test/helpers/work-guide-native-source.txt')),JSON.parse(model).sourceSha256);
 assert.equal(hash(await read('test-react/work-guide.test.tsx')),'43e509ccc576bf897293be08cc5589a078c8d76038023142b590cee2018c9f8d');assert.equal(hash(await read('test/personal-route-work.test.js')),'3a387733f1cee983b08d25e508e2288575ce5f959dcffd773e4c7a44a20a6f46');assert.equal(hash(await read('test/helpers/work-plan-original.json')),'769134f99430935ceda4c4d3cacd786e3ee9cd01d056b718c98c925377aac12d');
 const site=(await read('test/site-ui.test.js')).replaceAll('\r\n','\n'),body=site.slice(site.lastIndexOf('test(',site.indexOf('existing work cards')),site.lastIndexOf('test(',site.indexOf('school details link')));assert.equal(hash(body),'f59a1ffbb4e4229f261460518d530d752cdd26928472d3c6d365542824b9b2d5');
});
test('outside-only VM fixtures supply the complete real shared renderer once without changing the guide URL or assertions',async()=>{
 const[{readStudyFixtureFile},{JSDOM}]=await Promise.all([import('./helpers/study-budget-source.js'),import('jsdom')]),dom=new JSDOM('<!doctype html><body><section></section></body>',{url:'https://guide.example/move.html',runScripts:'outside-only'});
 try{
  const source=await readStudyFixtureFile(new URL('../assets/js/work-guide.js',import.meta.url),'utf8'),renderer=await read('dist/client/assets/route-languages.js');assert.ok(source.includes(renderer));assert.ok(source.endsWith(await read('assets/js/work-guide.js')));
  dom.window.eval(await read('assets/js/work-explorer.js'));dom.window.eval(source);const runtime=dom.window.JSGRouteLanguages;
  for(const key of ['mountWorkGuide','mountWorkGuideEntry','mountWorkPlan','mountTripPlan'])assert.equal(typeof runtime[key],'function');
  const host=dom.window.document.querySelector('section');dom.window.JSGWorkGuide.entry(host,'ssw','en');assert.equal(host.children.length,6);assert.match(host.textContent,/COE/);
  dom.window.eval(source);assert.equal(dom.window.JSGRouteLanguages,runtime);dom.window.dispatchEvent(new dom.window.PageTransitionEvent('pagehide'));assert.equal(host.children.length,0);
 }finally{dom.window.close();}
});
test('new guide and old routes remain owner-only on GET/HEAD without record reads',async()=>{
 const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]),calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('No private reads');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
 for(const path of ['/assets/js/work-guide.js','/react-assets/assets/work-guide-compat.js','/move.html','/personal-route.html'])for(const method of ['get','head']){const response=await request(app)[method](path);assert.equal(response.status,503);for(const value of ['no-store','private'])assert.ok(response.headers['cache-control'].split(',').map(value=>value.trim()).includes(value));}assert.deepEqual(calls,[]);
});
