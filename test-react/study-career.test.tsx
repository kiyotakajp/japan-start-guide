import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createContext,runInContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {act} from 'react';
import {flushSync} from 'react-dom';
import {bindResultShell} from '../frontend/route/result-shell-binding';
import {createStudyCareerModel} from '../frontend/route/study-career-model';
import type {CareerState,CareerAnswers,StudyCareerModels} from '../frontend/route/study-career-model';
import type {StudyCareerConfig,StudyCareerController} from '../frontend/route/study-career-controller';
import type {StudyRuntimeState} from '../frontend/route/study-runtime';
import type {Language} from '../frontend/route/languages';
import {careerCopy,careerNextCopy,careerContextTitles,careerSources} from '../frontend/route/study-career-copy';
import {workChoiceSchema} from '../frontend/route/WorkPathPicker';
import {workGuideSchema} from '../frontend/route/work-guide';
import type {WorkGuideData} from '../frontend/route/work-guide';
import {normalizePreferences} from '../frontend/work/regions';
import {housingData} from '../frontend/housing/model';

const services=createContext() as unknown as {JSGWorkExplorer:{workChoiceData:(language:Language,settings:unknown)=>unknown;pathLabel:(id:string,language:Language)=>string};JSGWorkGuide:{normalize:(value:unknown)=>WorkGuideData['value'];options:(language:Language)=>{workSector:[string,string][]};viewData:(value:unknown,language:Language,settings:unknown)=>unknown}};
for(const file of ['work-explorer','work-guide'])runInContext(await readFile(new URL('../assets/js/'+file+'.js',import.meta.url),'utf8'),services);
async function fixture(t:TestContext,language:Language='en',modern=false,malicious=false){
 const dom=new JSDOM('<main><section id="result"><div class="route-result-actions"></div></section></main>',{url:'https://guide.example',pretendToBeVisual:true}),w=dom.window;
 for(const key of ['window','document','HTMLElement','HTMLDetailsElement','HTMLInputElement','HTMLSelectElement','Element','Node','Event','CustomEvent','MouseEvent','navigator'] as const)Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true});
 Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});w.HTMLElement.prototype.scrollIntoView=function(){};
 const {createRoot}=await import('react-dom/client'),scope=w.document.querySelector<HTMLElement>('#result')!,roots=new Map<HTMLElement,ReturnType<typeof createRoot>>(),cleanup=new Map<HTMLElement,()=>void>();
 scope.dataset.flowStage='2';let shell!:ReturnType<typeof bindResultShell>;
 act(()=>{shell=bindResultShell(scope,null,{render(host,content){let root=roots.get(host);if(!root){root=createRoot(host);roots.set(host,root);}flushSync(()=>root!.render(content));},cleanup(host,retire){cleanup.set(host,retire);}});});
 const models:StudyCareerModels={JSGHousingData:housingData,JSGWorkGuide:{options:services.JSGWorkGuide.options,normalize(value){const normalized=services.JSGWorkGuide.normalize(value);assert.equal(normalized.workTarget,value.workTarget);return{workTarget:value.workTarget,workSector:normalized.workSector};}},JSGRouteLanguages:{normalizeWorkRegions:normalizePreferences,workLabel:()=> 'Software'},JSGWorkExplorer:services.JSGWorkExplorer,JSGGuideCatalog:{cityLabel:city=>city||''},JSGStudyPlan:{schools:()=>[{id:'language-0',name:'School',type:'language'}],calculate:()=>({end:'2029-04'})},JSGStudyContinuation:{eligible:()=>false,calculate:()=>null}};
 const model=createStudyCareerModel(models),first:StudyRuntimeState={school:'language-0',city:'Kyoto',confirmed:true,months:12,start:'2028-04',housing:'dorm',residenceCity:'',tuition:800000,rent:41000,living:64000,flight:80000,setup:100000,funds:500000,reserve:15};
 const answers:CareerAnswers={goal:'study',studyPlan:first,education:'bachelor',japanese:'n3',careerPlan:model.normalize({enabled:true,workTarget:'company',city:'kyoto',regions:{field:'software',specialty:'embedded'}})},changes:CareerState[]=[];let busy=false,chosen=true,binding!:StudyCareerController;
 const config:StudyCareerConfig={language,copy:{...careerCopy[language],...malicious?{enable:'<img src=x onerror=bad()>'}:{}},next:careerNextCopy[language],contextTitle:careerContextTitles[language],budgetNote:careerCopy[language].budget,modern,journey:false,choices:workChoiceSchema.parse(services.JSGWorkExplorer.workChoiceData(language,{excludeTargets:['baito']})),sectorOptions:services.JSGWorkGuide.options(language).workSector,sources:{...careerSources,baito:'https://www.studyinjapan.go.jp/',...malicious?{employment:'javascript:bad()'}:{}},rents:[],controller:{state:()=>first,selected:()=>chosen},getAnswers:()=>answers,notify:value=>{changes.push(value);answers.careerPlan=value;},busy:()=>busy,model,eligible:()=>false,guide:value=>workGuideSchema.parse(services.JSGWorkGuide.viewData(value,language,{excludeTargets:['baito'],externalSectorPicker:true})),layout:shell.flowLayout()!,prepareNext:()=>null};
 act(()=>{binding=shell.attachStudyCareer(config)!;});
 const retire=()=>act(()=>{for(const[host,root]of roots){cleanup.get(host)?.();root.unmount();}roots.clear();cleanup.clear();});
 t.after(()=>{retire();w.close();});
 return {w,scope,roots,shell,binding,config,answers,changes,model,retire,setBusy:(value:boolean)=>{busy=value;},setChosen:(value:boolean)=>{chosen=value;}};
}
for(const language of ['ru','en','jp'] as const)for(const modern of [false,true])test('actual career JSX retains native controls, focus and inspection in one result root '+language+'/'+modern,async t=>{
 const f=await fixture(t,language,modern),toggle=f.scope.querySelector<HTMLInputElement>('[data-career-enabled]')!,sector=f.scope.querySelector<HTMLSelectElement>('[data-work-sector]')!,compare=f.scope.querySelector<HTMLInputElement>('.wr-compare input')!;
 assert.equal(f.roots.size,1);assert.equal(toggle.checked,true);assert.equal(f.scope.querySelectorAll('#work-guide').length,modern?0:1);assert.equal(f.scope.querySelector('[data-quiz-value="baito"]'),null);
 act(()=>compare.click());assert.equal(compare.checked,true);
 f.answers.careerPlan=f.model.normalize({...f.answers.careerPlan as CareerState,workTarget:'ssw',workSector:'rail'});sector.focus();act(()=>f.binding.update());
 assert.equal(f.scope.querySelector('[data-work-sector]'),sector);assert.equal(sector.value,'rail');assert.equal(f.w.document.activeElement,sector);assert.equal(compare.checked,true);assert.equal(f.changes.length,0);
 act(()=>f.binding.stage(5));assert.ok(f.scope.querySelector('#study-career')!.classList.contains('flow-off'));act(()=>f.binding.stage(modern?3:2));assert.equal(f.scope.querySelector('#study-career')!.classList.contains('flow-off'),false);
 f.setBusy(true);act(()=>f.binding.update());assert.equal(toggle.disabled,true);assert.equal(sector.disabled,true);const field=f.scope.querySelector<HTMLButtonElement>('[data-work-field]')!;assert.equal(field.matches(':disabled'),true);act(()=>field.click());assert.equal(f.changes.length,0);assert.equal(f.roots.size,1);
});
test('native click and manual change each forward one canonical change, while hidden, locked, detached and retired controls cannot write',async t=>{
 const f=await fixture(t),input=f.scope.querySelector<HTMLInputElement>('[data-career-enabled]')!,before=JSON.stringify(f.answers.studyPlan);
 act(()=>input.click());assert.equal(f.changes.length,1);assert.equal(f.changes[0]!.enabled,false);
 act(()=>{input.checked=true;input.dispatchEvent(new f.w.Event('change',{bubbles:true}));});assert.equal(f.changes.length,2);assert.equal(f.changes[1]!.enabled,true);assert.equal(JSON.stringify(f.answers.studyPlan),before);
 for(const attribute of ['hidden','inert']){f.scope.setAttribute(attribute,'');act(()=>input.click());assert.equal(f.changes.length,2);f.scope.removeAttribute(attribute);act(()=>f.binding.update());}
 f.setBusy(true);act(()=>f.binding.update());act(()=>{input.checked=false;input.dispatchEvent(new f.w.Event('change',{bubbles:true}));});assert.equal(f.changes.length,2);f.setBusy(false);act(()=>f.binding.update());
 const host=f.scope.querySelector<HTMLElement>('#study-career')!,parent=host.parentElement!;host.remove();act(()=>input.click());assert.equal(f.changes.length,2);parent.append(host);
 act(()=>f.binding.retire());act(()=>input.click());assert.equal(f.changes.length,2);assert.equal(f.binding.update(),false);assert.equal(f.binding.stage(3),false);
});
test('choosing a path resets only its sector and sends no study/qualification changes; duplicate owners are rejected atomically',async t=>{
 const f=await fixture(t),before=JSON.stringify(f.answers.studyPlan),button=f.scope.querySelector<HTMLButtonElement>('[data-quiz-value="ssw"]')!;
 act(()=>button.click());assert.equal(f.changes.length,1);assert.equal(f.changes[0]!.workTarget,'ssw');assert.equal(f.changes[0]!.workSector,'undecided');assert.equal(JSON.stringify(f.answers.studyPlan),before);
 const html=f.scope.innerHTML;assert.throws(()=>act(()=>f.shell.attachStudyCareer(f.config)));assert.equal(f.scope.innerHTML,html);
 f.setChosen(false);act(()=>f.binding.update());assert.equal(f.scope.querySelector<HTMLElement>('#study-career')!.hidden,true);assert.equal(f.scope.querySelector<HTMLInputElement>('[data-career-enabled]')!.disabled,true);
});
test('career labels are text and unsafe source URLs never become links',async t=>{
 const f=await fixture(t,'en',false,true);
 assert.equal(f.scope.querySelector('img[src="x"],script,a[href^="javascript:"]'),null);assert.match(f.scope.textContent!,/<img src=x/);
 for(const link of f.scope.querySelectorAll<HTMLAnchorElement>('a[target="_blank"]'))assert.equal(link.rel,'noopener noreferrer');
});
