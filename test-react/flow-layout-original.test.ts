import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {flowFixture,flowTick,closeFlowFixtures} from '../test/helpers/flow-layout-cases.js';

const raw=(await readFile(new URL('../test/helpers/flow-layout-original.json',import.meta.url),'utf8')).replaceAll('\r\n','\n');
assert.equal(createHash('sha256').update(raw).digest('hex'),'9fbd8e157e3f44cc4849c60a2bbdc7cf3a5a68cd645eefcd8bb8e1a944a2c874');
const proof=JSON.parse(raw) as {cases:Record<string,unknown>[]};
const deltaRaw=(await readFile(new URL('../test/helpers/flow-layout-owner-delta.json',import.meta.url),'utf8')).replaceAll('\r\n','\n');
assert.equal(createHash('sha256').update(deltaRaw).digest('hex'),'0b90682f17af51afa37aa45ff35a90ca2389692f8cff43adf65e515cf18cfaf4');
const originalDelta=JSON.parse(deltaRaw) as {inputHashes:Record<string,Record<string,string>>;cases:{kind:string;language:string;requestedPage:string;resultHash:string;answersHash:string}[]};
assert.equal(originalDelta.cases.length,24);assert.ok(originalDelta.cases.every(row=>row.kind==='college'));
const inputs=Object.fromEntries(await Promise.all(Object.keys(originalDelta.inputHashes.published!).map(async file=>[file,createHash('sha256').update((await readFile(new URL('../'+file,import.meta.url),'utf8')).replaceAll('\r\n','\n')).digest('hex')])));
const variant=Object.entries(originalDelta.inputHashes).find(([,hashes])=>Object.entries(hashes).every(([file,hash])=>inputs[file]===hash))?.[0];
assert.ok(variant,'The full-DOM original proof requires its independently captured input catalogue/state policy. Capture an original reference for changed inputs, never bless new output.');
function original(kind:string,language:string,page:string){
 const row=proof.cases.find(row=>row.kind===kind&&row.language===language&&row.requestedPage===page);assert.ok(row);
 const delta=variant==='retainedUserChanges'?originalDelta.cases.find(row=>row.kind===kind&&row.language===language&&row.requestedPage===page):null;
 return delta?{...row,resultHash:delta.resultHash,answersHash:delta.answersHash}:row;
}
function opened(value:unknown):unknown {
 if(!Array.isArray(value))return value;
 if(value[0]==='details')return [value[0],[...(value[1] as string[][]).filter(attr=>attr[0]!=='open'),['open','']].sort((a,b)=>a[0]!.localeCompare(b[0]!,'en')),...value.slice(2).map(opened)];
 return value.map(opened);
}
for(const language of ['ru','en','jp'] as const)for(const kind of ['language','undated','unconfirmed','college','university','legacy','no-continuation','no-work','unknown-costs','overlap'])test('original flow/layout frames '+language+'/'+kind,async()=>{
 try{
  const f=await flowFixture(kind,language);
  for(const page of ['school','dates','study','work','housing','plan']){
   f.w.JSGRouteFlow.goPage(page);await flowTick();
   assert.deepEqual(f.snapshot(page),original(kind,language,page),page);
  }
  const before=f.semantic(),saved=f.answers();f.w.dispatchEvent(new f.w.Event('beforeprint'));
  // Capture synchronously, as beforeprint is a synchronous browser contract.
  // The immutable original also captured after setImmediate; legacy work-card
  // toggle timers race there. Do not bless that nondeterminism or rewrite proof.
  assert.deepEqual(f.semantic(),opened(before));
  for(const details of f.d.querySelectorAll('#routeResult details'))assert.equal((details as HTMLDetailsElement).open,true);
  f.w.dispatchEvent(new f.w.Event('afterprint'));await flowTick();
  assert.deepEqual(f.semantic(),before);assert.equal(f.answers(),saved);
  assert.deepEqual(f.snapshot('afterprint'),original(kind,language,'afterprint'));
  assert.equal(f.saves.length,0);assert.deepEqual(f.errors,[]);
 }finally{closeFlowFixtures();}
});
test('real city refresh retains native field identity, focus, typed money and one copy of each layout',async()=>{
 try{const f=await flowFixture('language','en');f.w.JSGRouteFlow.goPage('housing');await flowTick();
  const money=f.d.querySelector<HTMLInputElement>('.study-config [name="tuition"]')!,city=f.d.querySelector<HTMLSelectElement>('#study-city')!;money.value='890001';money.dispatchEvent(new f.w.Event('change',{bubbles:true}));await flowTick();
  f.w.JSGRouteFlow.goPage('school');await flowTick();city.focus();city.value='Tokyo';city.dispatchEvent(new f.w.Event('change',{bubbles:true}));await flowTick();
  assert.equal(f.d.getElementById('study-city'),city);assert.equal(f.d.querySelector('.study-config [name="tuition"]'),money);assert.equal(f.d.activeElement,city);
  for(const selector of ['.next-study-main','.next-work-main','.school-step-main','.school-step-side','.school-step-help','.flow-controls'])assert.equal(f.d.querySelectorAll(selector).length,1,selector);
  const ids=Array.from(f.d.querySelectorAll('[id]'),node=>node.id);assert.equal(new Set(ids).size,ids.length);assert.equal(f.saves.length,0);assert.deepEqual(f.errors,[]);
 }finally{closeFlowFixtures();}
});
test('reset invalidates retained navigation callbacks without changing saved answers',async()=>{
 try{const f=await flowFixture('language','jp'),next=f.d.querySelector<HTMLButtonElement>('[data-flow-next]')!,result=f.d.querySelector<HTMLElement>('#routeResult')!,before=f.answers(),page=result.dataset.flowPage;
  f.w.JSGRouteFlow.reset();next.click();f.w.JSGRouteFlow.goPage('plan');await flowTick();assert.equal(result.dataset.flowPage,page);assert.equal(f.answers(),before);assert.equal(f.saves.length,0);assert.deepEqual(f.errors,[]);
 }finally{closeFlowFixtures();}
});
