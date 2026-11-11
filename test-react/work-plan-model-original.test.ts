import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {assertSourceFingerprint} from '../test/helpers/source-fingerprint.js';
import {JSDOM} from 'jsdom';
import {createWorkPlanModel} from '../frontend/work/plan-model';
import type {WorkPlanModels,WorkPlanAnswers} from '../frontend/work/plan-model';
import {workPlanCopy} from '../frontend/work/plan-copy';
import type {Language} from '../frontend/route/languages';

const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const raw=await readFile(new URL('../test/helpers/work-plan-model-original.json',import.meta.url),'utf8');
assertSourceFingerprint(raw,'e61183b1c2179a19576afc52a0863233dd2eb9880175c689617d3f8c4f4c70c3');
const proof=JSON.parse(raw) as {copy:string;models:{language:Language;input:WorkPlanAnswers;result:string}[]};
const sources=await Promise.all(['work-explorer','work-guide'].map(name=>readFile(new URL('../assets/js/'+name+'.js',import.meta.url),'utf8')));
test('the complete public work-plan copy remains native and single-authored',()=>{assert.equal(hash(workPlanCopy),proof.copy);assert.equal(proof.models.length,528);});
for(const language of ['ru','en','jp'] as const)test('every original work-plan task key and complete saved task payload '+language,()=>{
  const dom=new JSDOM('',{runScripts:'outside-only'});
  try{
    sources.forEach(source=>dom.window.eval(source));const model=createWorkPlanModel(dom.window as unknown as WorkPlanModels);
    for(const frame of proof.models.filter(item=>item.language===language)){
      const before=JSON.stringify(frame.input),input=Object.freeze({...frame.input});
      assert.equal(hash(model.tasks(input,language)),frame.result,JSON.stringify(frame.input));assert.equal(JSON.stringify(frame.input),before);
    }
    assert.equal(model.tasks.length,2);
  }finally{dom.window.close();}
});
