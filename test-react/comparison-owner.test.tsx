import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {overviewOwnerFixture} from './helpers/overview-owner';
import {affordabilityServices} from '../test/helpers/affordability-owner-cases.js';
import {createSchoolComparisonController} from '../frontend/route/school-comparison-controller';
import type {ComparisonModels,ComparisonAmounts,ComparisonState} from '../frontend/route/school-comparison-controller';
import {bindSchoolComparison} from '../frontend/route/school-comparison-panel';
import type {ComparisonOwner} from '../frontend/route/school-comparison-owner';
import type {SchoolComparisonActions} from '../frontend/route/school-comparison';
import type {Language} from '../frontend/route/languages';

async function fixture(t:TestContext,language:Language='en'){
 const f=await overviewOwnerFixture(t,language,false);f.setState({...f.state(),city:'Kyoto',months:24,start:'2027-04'});
 const writes:{id:string;programme:string;amounts:ComparisonAmounts}[]=[],services=affordabilityServices() as unknown as ComparisonModels;
 let owner!:ComparisonOwner,catalogue:{available:string[];selected:string[]}|null=null,toggle!:(id:string,checked:boolean)=>void,rawActions!:SchoolComparisonActions;
 const models:ComparisonModels={...services,JSGRouteLanguages:{
  createSchoolComparisonHost(result){assert.equal(result,f.scope);owner=f.shell.attachComparisonHost();return owner.snapshot().section!;},
  mountSchoolComparison(host,actions){rawActions=actions;const panel=bindSchoolComparison(host,actions,{active:owner.active,paint:view=>{owner.update(view);}});owner.register(panel.retire);return panel;},
  resultCatalogueFor(){return{comparison(data,action){catalogue=data;toggle=action;}};},
 }};
 const api=createSchoolComparisonController(models);let controller!:ReturnType<typeof api.mount>;
 act(()=>{controller=api.mount(f.scope,()=>f.state() as unknown as ComparisonState,(id,programme,amounts)=>writes.push({id,programme,amounts}),language,f.config.busy,'language');});
 const host=owner.snapshot().section!,change=(key:string,value:string)=>act(()=>{const field=host.querySelector<HTMLInputElement|HTMLSelectElement>('[data-compare-focus="'+key+'"]');assert.ok(field,key);field.value=value;field.dispatchEvent(new f.w.Event('change',{bubbles:true}));});
 const select=()=>{for(const id of ['language-0','language-10','language-5'])change('add',id);f.click('[data-compare-focus="open"]');change('programme-language-0','isi-kyoto');change('programme-language-10','arc-kyoto');change('programme-language-5','minsai-reference-academic');};
 return{...f,models,api,controller,host,change,select,writes,comparison:owner,catalogue:()=>catalogue!,toggle:(id:string,value:boolean)=>act(()=>toggle(id,value)),raw:()=>rawActions};
}

for(const language of ['ru','en','jp'] as const)test('comparison section, controls and flow disclosure borrow one result root '+language,async t=>{
 const f=await fixture(t,language);assert.equal(f.roots.size,1);assert.equal(f.host.nextElementSibling,f.scope.querySelector('.study-plan'));f.select();
 const details=f.host.querySelector<HTMLDetailsElement>('details')!,field=f.host.querySelector<HTMLInputElement>('[data-compare-focus="expense-rent"]')!;details.open=true;field.focus();f.change('expense-rent','60000');assert.equal(f.d.activeElement,field);assert.equal(f.host.querySelector('details'),details);assert.equal(details.open,true);
 act(()=>{f.shell.flowLayout()!.fold(f.host,'Comparison');});const fold=f.host.closest<HTMLDetailsElement>('.flow-details')!;assert.ok(fold);fold.open=true;f.change('expense-flight','80000');assert.equal(f.host.closest('.flow-details'),fold);assert.equal(details.open,true);assert.equal(f.roots.size,1);assert.equal(f.scope.querySelectorAll('#schoolCompare').length,1);assert.equal(f.writes.length,0);
 f.retire();assert.equal(f.scope.querySelector('#schoolCompare'),null);assert.equal(f.roots.size,0);
});

test('explicit transfer rechecks current expenses, retains canonical state, and respects live locks',async t=>{
 const f=await fixture(t);f.select();const before=JSON.stringify(f.state());f.change('expense-rent','60000');assert.equal(JSON.stringify(f.state()),before);f.setState({...f.state(),flight:84000});f.click('[data-compare-choose="language-0"]');assert.equal(f.writes.length,1);assert.equal(f.writes[0]!.amounts.flight,84000);assert.equal(f.writes[0]!.amounts.rent,'60000');assert.equal(f.writes[0]!.programme,'isi-kyoto');
 f.setBusy(true);f.click('[data-compare-choose="language-0"]');assert.equal(f.writes.length,1);f.setBusy(false);
 for(const attribute of ['hidden','inert']){f.host.setAttribute(attribute,'');f.click('[data-compare-choose="language-0"]');f.change('expense-rent','77777');assert.equal(f.writes.length,1);assert.notEqual(f.comparison.snapshot().view!.data.expenses[0]!.value,'77777');f.host.removeAttribute(attribute);}
 const lock=f.d.createElement('fieldset');lock.disabled=true;f.host.before(lock);lock.append(f.host);f.change('expense-rent','88888');f.click('[data-compare-choose="language-0"]');assert.equal(f.writes.length,1);assert.notEqual(f.comparison.snapshot().view!.data.expenses[0]!.value,'88888');lock.before(f.host);lock.remove();
 f.host.querySelector<HTMLButtonElement>('[data-compare-choose="language-0"]')!.disabled=true;f.click('[data-compare-choose="language-0"]');assert.equal(f.writes.length,1);
});

test('three-school limit, city invalidation and historical programme transfer keep their original policy',async t=>{
 const f=await fixture(t);f.select();const fourth=f.catalogue().available.find(id=>!f.catalogue().selected.includes(id))!;assert.ok(fourth);f.toggle(fourth,true);assert.equal(f.catalogue().selected.length,3);assert.match(f.host.querySelector('.compare-status')!.textContent!,/up to three/);
 f.click('[data-compare-choose="language-5"]');assert.equal(f.writes.length,1);assert.equal(f.writes[0]!.programme,'');assert.equal(f.state().tuition,2000000);
 const old=f.host.querySelector<HTMLButtonElement>('[data-compare-choose="language-0"]')!;f.setState({...f.state(),city:'Osaka'});old.click();assert.equal(f.writes.length,1);act(()=>f.controller.update());assert.deepEqual(f.catalogue().selected,[]);assert.equal(f.host.querySelector('[data-compare-focus="expense-rent"]'),null);
 f.setState({...f.state(),city:'Kyoto'});act(()=>f.controller.update());f.select();f.api.reset();act(()=>f.controller.update());assert.deepEqual(f.catalogue().selected,[]);assert.equal(f.writes.length,1);
});

test('duplicate mounts are atomic and detached or retired comparison handles cannot revive a result',async t=>{
 const f=await fixture(t);f.select();const html=f.scope.innerHTML;assert.throws(()=>act(()=>f.api.mount(f.scope,()=>f.state() as unknown as ComparisonState,()=>{},'en')));assert.equal(f.scope.innerHTML,html);assert.equal(f.roots.size,1);assert.deepEqual(Object.keys(f.api),['mount','estimate','reset']);assert.equal(f.api.mount.length,4);assert.equal(f.api.estimate.length,3);
 const parent=f.host.parentElement!,button=f.host.querySelector<HTMLButtonElement>('[data-compare-choose]')!;f.host.remove();button.click();f.toggle('language-0',false);assert.equal(f.writes.length,0);parent.append(f.host);f.retire();button.click();f.toggle('language-0',false);act(()=>f.controller.update());assert.equal(f.writes.length,0);assert.equal(f.scope.querySelector('#schoolCompare'),null);assert.equal(f.roots.size,0);
});

test('estimates borrow the current calculator and do not mutate or persist either input',()=>{
 const models=affordabilityServices() as unknown as ComparisonModels,api=createSchoolComparisonController(models),original=models.JSGStudyPlan.calculate,calls:Record<string,unknown>[]=[];
 const state:ComparisonState={city:'Kyoto',school:'language-0',months:24,start:'2027-04',funds:1500000},amounts={rent:41000,living:64000,flight:100000,setup:150000,reserve:15},before=JSON.stringify({state,amounts});
 models.JSGStudyPlan={...models.JSGStudyPlan,calculate:input=>{calls.push(input);return original(input);}};const first=api.estimate(state,amounts,{status:'available',total:1890000});assert.equal(calls.length,1);assert.ok(first.budget);assert.equal(calls[0]!.funds,0);assert.equal(calls[0]!.tuition,1890000);assert.notEqual(calls[0],state);
 models.JSGStudyPlan={...models.JSGStudyPlan,calculate:()=>null};assert.equal(api.estimate(state,amounts,{status:'available',total:1890000}).budget,null);assert.equal(JSON.stringify({state,amounts}),before);assert.deepEqual(api.estimate(state,{...amounts,flight:''},{status:'available',total:1890000}).missing,['flight']);
});
