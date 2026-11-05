import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {overviewOwnerFixture} from './helpers/overview-owner';
import {workPlanCopy} from '../frontend/work/plan-copy';
import {readinessCopy} from '../frontend/work/readiness-copy';
import {createReadinessAssessment} from '../frontend/work/readiness-model';
import {housingData} from '../frontend/housing/model';
import {normalizeWorkBudget,calculateWorkBudget} from '../frontend/route/work-budget-model';
import type {WorkBudgetModels,WorkBudgetState} from '../frontend/route/work-budget-model';
import {normalizePreferences,regions} from '../frontend/work/regions';
import type {Language} from '../frontend/route/languages';
import type {WorkPlanConfig,WorkPlanRuntimeModels} from '../frontend/work/plan-owner';
import {createSaveFeedback} from '../frontend/route/save-feedback';
import {saveControlsSchema} from '../frontend/route/SaveControls';

async function fixture(t:TestContext,language:Language='en'){
  const f=await overviewOwnerFixture(t,language,false),changes:WorkBudgetState[]=[];let busy=false;
  const feedback=createSaveFeedback();feedback.reset('work');
  const save=saveControlsSchema.parse({language,copy:{saveAccount:'Save',restart:'Reset',login:'Login',localSaved:'Local',saving:'Saving',saveFailed:'Failed',accountSaved:'Saved'},success:{career:'Career',work:'Work',travel:'Trip'}});
  const budgetModels={JSGHousingData:housingData,JSGRouteLanguages:{normalizeWorkRegions:normalizePreferences}} as unknown as WorkBudgetModels;
  const normalize=(value:unknown,answers?:WorkPlanConfig['answers'])=>normalizeWorkBudget(value,answers,budgetModels) as ReturnType<WorkPlanRuntimeModels['JSGWorkBudget']['normalize']>;
  const assess=createReadinessAssessment({JSGWorkGuide:{normalize:()=>({workTarget:'company',workSector:'undecided'})},JSGWorkExplorer:{sectors:[]}});
  const config:WorkPlanConfig={language,copy:workPlanCopy[language],help:readinessCopy[language],answers:{goal:'work',workTarget:'company',education:'bachelor',japanese:'n2',city:'kyoto',budget:1500000,targetDate:'2027-12'},priorStep:0,busy:()=>busy,onChange:state=>changes.push(state),tasks:()=>[],models:{JSGWorkBudget:{normalize,calculate:state=>calculateWorkBudget(state,{},budgetModels),housingKeys:['rent','utilities','management','fees','deposit']},JSGHousingData:housingData,JSGGuideCatalog:{cityLabel:value=>String(value)},JSGWorkExplorer:{pathLabel:()=> 'Professional route'},JSGWorkReadiness:{assess},JSGWorkGuide:{copy:{ru:{city:'City {city}',anyCity:'Any city'},en:{city:'City {city}',anyCity:'Any city'},jp:{city:'City {city}',anyCity:'Any city'}}}}};
  let controller!:ReturnType<typeof f.shell.attachWorkPlan>;
  act(()=>{f.shell.attachSave(feedback,save,{onSave:()=>{},onRestart:()=>{}});controller=f.shell.attachWorkPlan(config);});
  const section=f.scope.querySelector<HTMLElement>('#work-plan')!;
  const change=(key:string,value:string)=>act(()=>{const field=section.querySelector<HTMLInputElement|HTMLSelectElement>('#work-plan-'+key)!;assert.ok(field,key);field.value=value;field.dispatchEvent(new f.w.Event('change',{bubbles:true}));});
  return{...f,section,controller,config,feedback,changes,change,setPlanBusy:(value:boolean)=>{busy=value;},owner:()=>f.shell.workPlan()!};
}

for(const language of ['ru','en','jp'] as const)test('whole work plan fields, guide outlets and readiness stay in one result root '+language,async t=>{
  const f=await fixture(t,language);assert.equal(f.roots.size,1);assert.equal(f.scope.firstElementChild,f.section);assert.equal(f.section.querySelectorAll('[data-work-check]').length,3);assert.equal(f.section.querySelectorAll('.work-plan-screen').length,3);
  act(()=>f.controller.go(1));f.change('flight','100000');assert.equal(f.changes.length,1);assert.equal(f.controller.state().flight,100000);assert.equal(f.section.querySelectorAll('.work-plan-summary').length,2);
  const input=f.section.querySelector<HTMLInputElement>('#work-plan-flight')!;input.focus();act(()=>f.controller.update());assert.equal(f.d.activeElement,input);assert.equal(f.section.querySelector('#work-plan-flight'),input);
  f.change('housingMode','manual');for(const key of ['rent','utilities','management','fees','deposit'])f.change(key,'70000');const before=JSON.stringify(f.controller.state());
  f.change('flight','-1');assert.equal(JSON.stringify(f.controller.state()),before);assert.equal(input.getAttribute('aria-invalid'),'true');act(()=>f.controller.go(2));assert.equal(f.section.dataset.workStep,'1');assert.equal(f.d.activeElement,input);assert.equal(f.section.querySelector<HTMLElement>('[role=alert]')!.hidden,false);
  f.change('flight','120000');act(()=>f.controller.go(2));assert.equal(f.section.dataset.workStep,'2');assert.equal(f.section.querySelector('[data-save-route]')!==null,true);assert.equal(f.roots.size,1);
  f.change('city','Tokyo');assert.equal(f.controller.state().rent,null);assert.equal(f.controller.state().flight,120000);
});

test('fresh saving/inert/disabled/hidden locks block direct, delegated and captured work-plan edits',async t=>{
  const f=await fixture(t);act(()=>f.controller.go(1));const frame=f.owner().snapshot(),before=JSON.stringify(f.controller.state()),count=f.changes.length;
  f.setPlanBusy(true);f.change('flight','99999');frame.picker.onChange({field:'software',specialty:'any'});frame.picker.onPick(regions[0]!,{field:'software',specialty:'any'});act(()=>f.controller.go(2));assert.equal(f.changes.length,count);assert.equal(JSON.stringify(f.controller.state()),before);assert.equal(f.section.dataset.workStep,'1');
  act(()=>f.controller.update());assert.ok([...f.section.querySelectorAll('button')].filter(button=>!button.closest('.route-result-actions')).every(button=>button.disabled));f.setPlanBusy(false);act(()=>f.controller.update());
  for(const attr of ['hidden','inert']){f.section.setAttribute(attr,'');f.change('flight','88888');frame.picker.onChange({field:'software',specialty:'any'});assert.equal(f.controller.valid(),false);assert.equal(f.changes.length,count);f.section.removeAttribute(attr);}
  const fieldset=f.section.querySelector<HTMLFieldSetElement>('form fieldset')!;fieldset.disabled=true;f.change('flight','77777');assert.equal(f.changes.length,count);fieldset.disabled=false;
  act(()=>f.feedback.begin());frame.picker.onChange({field:'software',specialty:'any'});f.change('flight','66666');assert.equal(f.changes.length,count);assert.equal(f.section.querySelector<HTMLFieldSetElement>('fieldset')!.disabled,true);
  act(()=>f.feedback.finish('failed'));f.change('flight','100000');assert.equal(f.changes.length,count+1);assert.equal(f.controller.state().flight,100000);
});

test('duplicate, wrong-goal and wrong-language work-plan mounts are atomic',async t=>{
  const f=await fixture(t),html=f.scope.innerHTML;assert.throws(()=>act(()=>f.shell.attachWorkPlan(f.config)));assert.equal(f.scope.innerHTML,html);assert.equal(f.roots.size,1);
  f.retire();const other=await overviewOwnerFixture(t,'en',false),config={...f.config,language:'jp' as const};act(()=>other.shell.attachSave(createSaveFeedback(),saveControlsSchema.parse({language:'en',copy:{saveAccount:'Save',restart:'Reset',login:'Login',localSaved:'Local',saving:'Saving',saveFailed:'Failed',accountSaved:'Saved'},success:{career:'Career',work:'Work',travel:'Trip'}}),{onSave:()=>{},onRestart:()=>{}}));
  const previous=other.scope.innerHTML;assert.throws(()=>act(()=>other.shell.attachWorkPlan(config)));assert.equal(other.scope.innerHTML,previous);assert.throws(()=>act(()=>other.shell.attachWorkPlan({...f.config,answers:{goal:'study'}})));assert.equal(other.scope.innerHTML,previous);
});

test('detached and retired work-plan controls cannot persist, navigate or revive a result',async t=>{
  const f=await fixture(t),frame=f.owner().snapshot(),input=f.section.querySelector<HTMLInputElement>('#work-plan-flight')!;f.section.remove();input.value='100000';input.dispatchEvent(new f.w.Event('change',{bubbles:true}));frame.picker.onChange({field:'software',specialty:'any'});frame.go(2);assert.equal(f.changes.length,0);assert.equal(f.controller.valid(),false);
  f.retire();input.dispatchEvent(new f.w.Event('change',{bubbles:true}));frame.picker.onChange({field:'software',specialty:'any'});frame.go(2);f.controller.update();assert.equal(f.changes.length,0);assert.equal(f.roots.size,0);assert.equal(f.section.isConnected,false);assert.equal(f.controller.valid(),false);assert.equal(f.scope.querySelector('#work-plan'),null);
});
