import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {createWorkGuideModel} from '../frontend/work/guide-model';
import type {GuideExplorer,WorkGuideAnswers,WorkGuideSettings} from '../frontend/work/guide-model';
import type {Language} from '../frontend/route/languages';
import {workGuideOwnerSemantic} from '../test/helpers/work-guide-cases.js';
const read=(file:string)=>readFile(new URL('../'+file,import.meta.url),'utf8');
const [raw,explorer,facade,renderer]=await Promise.all([read('test/helpers/work-guide-native.json'),read('assets/js/work-explorer.js'),read('assets/js/work-guide.js'),read('dist/client/assets/route-languages.js')]);
assert.equal(createHash('sha256').update(raw.replaceAll('\r\n','\n')).digest('hex'),'9e4042ea092f2ac6df179fd43b48a03047c33a838e768b269db2fa19e2ac9600');
const original=JSON.parse(raw) as {copy:unknown;sources:unknown;checked:string;api:unknown;targets:string[];sectors:string[];profiles:WorkGuideAnswers[];settings:WorkGuideSettings[];cases:unknown[];frames:unknown[]};
const digest=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
type Model=ReturnType<typeof createWorkGuideModel>;
for(const mode of ['typed','facade'] as const)test(`work guide ${mode} preserves every complete native model, copy and source packet (1386)`,()=>{
 const dom=new JSDOM('<!doctype html><body></body>',{runScripts:'outside-only'}),w=dom.window;
 try{
  w.eval(explorer);const host=w as unknown as {JSGWorkExplorer:GuideExplorer;JSGWorkGuide:Model};
  if(mode==='typed')host.JSGWorkGuide=createWorkGuideModel(host.JSGWorkExplorer);else w.eval(facade);
  const guide=host.JSGWorkGuide,cases=[];assert.deepEqual(JSON.parse(JSON.stringify(guide.copy)),original.copy);assert.deepEqual(JSON.parse(JSON.stringify(guide.sources)),original.sources);assert.equal(guide.checked,original.checked);
  for(const language of ['ru','en','jp'] as const)for(const workTarget of original.targets)for(const workSector of original.sectors)for(let i=0;i<original.profiles.length;i++){
   const answers={goal:'work',workTarget,workSector,...original.profiles[i]},before=JSON.stringify(answers),value={normalize:guide.normalize(answers),options:guide.options(language),questions:guide.questions(language),languageAdvice:guide.languageAdvice(answers,language),recommendation:guide.recommendation(answers,language),notWork:guide.recommendation({...answers,goal:'study'},language),viewData:guide.viewData(answers,language,original.settings[i])};
   assert.equal(JSON.stringify(answers),before);cases.push({language,workTarget,workSector,profile:i,sha256:digest(value)});
  }
  assert.equal(cases.length,1386);assert.deepEqual(cases,original.cases);
 }finally{dom.window.close();}
});
test('work landing entry preserves all 42 exact native empty/replaced DOM frames and public API order/arities',()=>{
 const dom=new JSDOM('<!doctype html><body></body>',{url:'https://guide.example/',runScripts:'outside-only'}),w=dom.window,d=w.document;
 try{
  w.eval(renderer);w.eval(explorer);w.eval(facade);const guide=(w as unknown as {JSGWorkGuide:Model&{entry:(host:HTMLElement,target:string,language:Language)=>void}}).JSGWorkGuide;
  const api={keys:Object.keys(guide),frozen:Object.isFrozen(guide),arities:Object.fromEntries(Object.entries(guide).filter(([,value])=>typeof value==='function').map(([key,value])=>[key,(value as (...args:never[])=>unknown).length]))};assert.deepEqual(api,original.api);
  const frames=[];
  for(const language of ['ru','en','jp'] as const)for(const target of original.targets)for(const populated of [false,true]){
   const host=d.createElement('section');host.id='entry';if(populated)host.innerHTML='<p>Prior content</p>';d.body.append(host);const result=guide.entry(host,target,language);frames.push({language,target,populated,html:digest(workGuideOwnerSemantic(host)),returnType:typeof result});host.remove();
  }
  assert.deepEqual(frames,original.frames);
 }finally{dom.window.close();}
});
