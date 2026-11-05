import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act} from 'react';
import {flushSync} from 'react-dom';
import {bindResultShell} from '../frontend/route/result-shell-binding';
import {createJourneyIntegrationModel} from '../frontend/route/journey-integration-model';
import type {JourneyIntegrationModels} from '../frontend/route/journey-integration-model';
import type {JourneyIntegrationConfig,JourneyIntegrationController} from '../frontend/route/journey-integration-controller';
import {journeyCopy,journeyAnswerCopy} from '../frontend/route/journey-integration-copy';
import * as core from '../frontend/route/journey-model-entry';
import type {StudyRuntimeState} from '../frontend/route/study-runtime';
import type {JourneyAnswers,JourneySettings} from '../frontend/route/journey-plan-model';
import type {Language} from '../frontend/route/languages';

async function fixture(t:TestContext,language:Language='en',modern=false){
 const dom=new JSDOM('<main id="result"><details class="answers"><div class="route-facts"></div></details><section class="flow-future"><section id="study-career"><div class="career-content"></div></section></section><section class="study-continuation"><div class="continuation-costs"><input name="continuation-rent" value="41000"></div></section></main>',{url:'https://guide.example',pretendToBeVisual:true}),w=dom.window;
 for(const key of ['window','document','HTMLElement','HTMLInputElement','HTMLSelectElement','HTMLDetailsElement','Element','Node','Event','CustomEvent','MouseEvent','navigator'] as const)Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true});
 Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});const{createRoot}=await import('react-dom/client'),roots=new Map<HTMLElement,ReturnType<typeof createRoot>>(),cleanups=new Map<HTMLElement,()=>void>(),scope=w.document.querySelector<HTMLElement>('#result')!;
 const first={school:'language-0',city:'Kyoto',confirmed:true,months:12,start:'2028-04',housing:'dorm',residenceCity:'',tuition:800000,rent:41000,living:64000,flight:80000,setup:100000,funds:500000,reserve:15,continuation:{type:'college',enabled:true,school:'college-0',city:'Kyoto',start:'2029-04',months:24}} satisfies StudyRuntimeState;
 const models:JourneyIntegrationModels={JSGJourneyPlanModel:core,JSGHousingData:{cities:['Kyoto','Osaka','Tokyo']},JSGGuideCatalog:{campusName:school=>school.name,cityLabel:city=>city||''},JSGStudyPlan:{schools:()=>[{id:'language-0',name:'School',type:'language'},{id:'college-0',name:'College',type:'college'}],cities:()=>['Kyoto']},JSGRouteBudget:{calculate:()=>({complete:true,total:1000,totalLow:900,monthly:100,end:'2029-04',dateKnown:true,monthsLeft:12})},JSGStudyContinuation:{normalize:()=>first.continuation,calculate:()=>({status:'ready',complete:true,total:5000,totalLow:4500,monthly:100,end:'2031-04'})},JSGStudyCareer:{normalize:()=>({enabled:true,city:'Kyoto',regions:{field:'software'}})}};
 const model=createJourneyIntegrationModel(models),answers:JourneyAnswers={goal:'study',studyPlan:first,careerPlan:{enabled:true,regions:{field:'software'}},journeyPlan:model.normalize({second:{city:'Kyoto'},work:{city:'Kyoto',months:3,rent:70000,living:60000}})},changes:JourneySettings[]=[],order:string[]=[];let busy=false,automatic=0,next=0,shell!:ReturnType<typeof bindResultShell>,binding!:JourneyIntegrationController;
 const config:JourneyIntegrationConfig={language,copy:journeyCopy[language],answersCopy:journeyAnswerCopy[language],modern,model,catalogue:models.JSGGuideCatalog,study:models.JSGStudyPlan,controller:{state:()=>first,selected:()=>true},getAnswers:()=>answers,workLabel:()=> 'Software',notify:value=>{order.push('notify');changes.push(value);answers.journeyPlan=value;},busy:()=>busy,future:scope.querySelector('.flow-future')!,legalParent:scope.querySelector('.career-content')!,pathParent:modern?scope.querySelector('.answers')!:scope,secondParent:scope.querySelector('.continuation-costs')!,automatic:()=>{automatic++;return modern?{update:()=>order.push('automatic'),element:config.future}:null;},next:()=>{next++;}};
 act(()=>{shell=bindResultShell(scope,null,{render(host,content){let root=roots.get(host);if(!root){root=createRoot(host);roots.set(host,root);}flushSync(()=>root!.render(content));},cleanup:(host,retire)=>cleanups.set(host,retire)});binding=shell.attachJourneyIntegration(config)!;});
 const retire=()=>act(()=>{for(const[host,root]of roots){cleanups.get(host)?.();root.unmount();}roots.clear();cleanups.clear();});t.after(()=>{retire();w.close();});
 const field=(key:string)=>scope.querySelector<HTMLInputElement|HTMLSelectElement>(`[data-journey-field="${key}"]`)!;
 const change=(key:string,value:string)=>act(()=>{const input=field(key);input.value=value;input.dispatchEvent(new w.Event('change',{bubbles:true}));});
 return{w,scope,roots,shell,binding,config,answers,changes,order,model,first,field,change,retire,automatic:()=>automatic,next:()=>next,setBusy:(value:boolean)=>{busy=value;}};
}
for(const language of ['ru','en','jp'] as const)for(const modern of [false,true])test('one existing result root owns itinerary, profession and only necessary fields '+language+'/'+modern,async t=>{
 const f=await fixture(t,language,modern),path=f.scope.querySelector<HTMLElement>('.journey-path')!,legal=f.scope.querySelector<HTMLElement>('.journey-profession')!,details=legal.querySelector('details')!;
 assert.equal(f.roots.size,1);assert.equal(f.automatic(),1);assert.equal(f.binding.prepare(),false);assert.equal(f.automatic(),1);assert.equal(f.scope.querySelectorAll('[data-journey-field]').length,modern?0:12);assert.equal(f.binding.snapshot().fields.length,modern?0:12);assert.equal(legal.parentElement,f.config.legalParent);assert.equal(legal.parentElement!.firstElementChild,legal);assert.equal(path.parentElement,f.config.pathParent);
 if(modern){assert.equal(f.scope.querySelector('.journey-home'),null);assert.equal(path.querySelectorAll('[data-answer-stage]').length,3);assert.equal(f.binding.element(),f.config.future);}else{assert.equal(path.nextElementSibling,f.config.future);assert.equal(f.config.future.nextElementSibling,f.scope.querySelector('.journey-work-home'));assert.equal(f.binding.element(),f.scope.querySelector('.journey-work-home'));}
 details.open=true;const focus=modern?details.querySelector('summary')!:f.field('work.rent');focus.focus();act(()=>f.binding.update());assert.equal(f.scope.querySelector('.journey-path'),path);assert.equal(f.w.document.activeElement,focus);assert.equal(details.open,true);assert.equal(f.changes.length,0);assert.equal(f.next(),1);assert.equal(f.roots.size,1);
 if(!modern){act(()=>f.binding.stage(2));assert.equal(path.classList.contains('flow-off'),false);assert.ok(f.scope.querySelector('.journey-work-home')!.classList.contains('flow-off'));act(()=>f.binding.stage(3));assert.ok(path.classList.contains('flow-off'));assert.equal(f.scope.querySelector('.journey-work-home')!.classList.contains('flow-off'),false);}
});
test('native changes forward one canonical setting without editing study, and focused invalid buffers survive refresh',async t=>{
 const f=await fixture(t),before=JSON.stringify(f.answers.studyPlan);f.change('work.rent','0');assert.equal(f.changes.length,1);assert.equal(f.changes[0]!.work.rent,0);assert.equal(JSON.stringify(f.answers.studyPlan),before);
 const input=f.field('work.rent');input.focus();input.value='-1';act(()=>f.binding.update());assert.equal(input.value,'-1');assert.equal(input.getAttribute('aria-invalid'),'true');input.blur();act(()=>f.binding.update());assert.equal(input.value,'-1');assert.equal(f.changes.length,1);
 f.change('work.city','Tokyo');assert.equal(f.changes.length,2);assert.equal(f.changes[1]!.work.city,'Tokyo');assert.equal(f.changes[1]!.work.rent,null);assert.equal(f.changes[1]!.work.setup,null);assert.equal(f.changes[1]!.work.moving,null);
});
test('second-city change preserves the original synchronous rent-reset callback before rereading canonical settings',async t=>{
 const f=await fixture(t),rent=f.scope.querySelector<HTMLInputElement>('[name="continuation-rent"]')!;rent.addEventListener('change',()=>{f.order.push('rent');f.answers.journeyPlan=f.model.normalize({work:{moving:123}});f.binding.update();});
 f.change('second.city','Osaka');assert.equal(rent.value,'');assert.deepEqual(f.order,['rent','notify']);assert.equal(f.changes.length,1);assert.equal(f.changes[0]!.work.moving,123);assert.equal(f.changes[0]!.second.city,'');
});
test('busy, disabled, hidden, inert, forged, detached and retired fields cannot write',async t=>{
 const f=await fixture(t),input=f.field('work.rent'),frame=f.binding.snapshot(),item=frame.fields.find(item=>item.element===input)!;
 for(const attribute of ['hidden','inert']){f.scope.setAttribute(attribute,'');f.change('work.rent','123');assert.equal(f.changes.length,0);f.scope.removeAttribute(attribute);}
 f.setBusy(true);act(()=>f.binding.update());f.change('work.rent','123');assert.equal(f.changes.length,0);assert.equal(input.disabled,true);f.setBusy(false);act(()=>f.binding.update());input.disabled=true;act(()=>frame.edit(item));assert.equal(f.changes.length,0);input.disabled=false;
 const fieldset=f.w.document.createElement('fieldset');input.before(fieldset);fieldset.disabled=true;fieldset.append(input);act(()=>frame.edit(item));assert.equal(f.changes.length,0);fieldset.before(input);fieldset.remove();act(()=>frame.edit({...item}));assert.equal(f.changes.length,0);
 const path=frame.elements.path!,parent=path.parentElement!;path.remove();act(()=>frame.edit(item));assert.equal(f.binding.update(),false);assert.equal(f.changes.length,0);parent.append(path);act(()=>f.binding.retire());f.change('work.rent','123');assert.equal(f.changes.length,0);assert.equal(f.binding.stage(2),false);assert.equal(f.binding.update(),false);
});
test('duplicate mounts are rejected without replacing the existing presentation',async t=>{
 const f=await fixture(t),before=f.scope.innerHTML;assert.throws(()=>act(()=>f.shell.attachJourneyIntegration(f.config)));assert.equal(f.scope.innerHTML,before);assert.equal(f.roots.size,1);
});
test('modern public updates keep refresh/automatic/next order without rebuilding an editor',async t=>{
 const f=await fixture(t,'en',true);act(()=>f.binding.update());assert.deepEqual(f.order,['automatic']);assert.equal(f.next(),1);assert.equal(f.automatic(),1);assert.equal(f.scope.querySelector('input[data-journey-field]'),null);
});
test('itinerary and profession text are escaped, links retain safe destinations, and root teardown removes moved JSX',async t=>{
 const f=await fixture(t,'en',true);f.config.copy={...f.config.copy,path:'<img src=x onerror=bad()>'};f.config.workLabel=()=>'<script>bad()</script>';act(()=>f.binding.update());assert.equal(f.scope.querySelector('img,script,a[href^="javascript:"]'),null);assert.match(f.scope.textContent!,/<img src=x/);assert.match(f.scope.textContent!,/<script>bad/);for(const a of f.scope.querySelectorAll('a')){assert.equal(a.target,'_blank');assert.equal(a.rel,'noopener noreferrer');}
 f.retire();assert.equal(f.scope.querySelector('.journey-path,.journey-profession,[data-journey-integration-owned]'),null);assert.equal(f.roots.size,0);assert.equal(f.binding.active(),false);
});
