import type {TestContext} from 'node:test';
import {JSDOM} from 'jsdom';
import {act} from 'react';
import {flushSync} from 'react-dom';
import {bindResultShell} from '../../frontend/route/result-shell-binding';
import {createOverviewModel} from '../../frontend/route/overview-model';
import type {OverviewAnswers} from '../../frontend/route/overview-model';
import type {OverviewConfig,OverviewController} from '../../frontend/route/overview-controller';
import type {OverviewServices} from '../../frontend/route/overview-presentation';
import {createAffordabilityModel,cloneAffordabilityState,affordabilityMoney} from '../../frontend/route/affordability-model';
import type {AffordabilityModels,AffordabilityState} from '../../frontend/route/affordability-model';
import type {AffordabilityConfig} from '../../frontend/route/affordability-controller';
import {copy,dateCopy,clarity,insuranceNote,visual} from '../../frontend/route/overview-copy';
import {copy as affordabilityCopy} from '../../frontend/route/affordability-copy';
import {resultCopy} from '../../frontend/route/result-summary';
import type {Language} from '../../frontend/route/languages';
import type {RouteVisitorApi} from '../../frontend/route/RouteVisitorText';
import {affordabilityServices} from '../../test/helpers/affordability-owner-cases.js';

export async function overviewOwnerFixture(t:TestContext,language:Language='en',withAffordability=true){
 const dom=new JSDOM('<main id="result"><section class="study-plan"><input id="study-school"><input id="study-start"><fieldset data-flow-expenses><input name="flight"></fieldset><section class="school-inquiry"><button>Ask</button></section></section></main>',{url:'https://guide.example',pretendToBeVisual:true}),w=dom.window,d=w.document;
 for(const key of ['window','document','HTMLElement','HTMLButtonElement','HTMLInputElement','HTMLSelectElement','HTMLDetailsElement','Element','Node','Event','CustomEvent','MouseEvent','navigator'] as const)Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true});
 w.HTMLElement.prototype.scrollIntoView=()=>{};Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});
 const{createRoot}=await import('react-dom/client'),roots=new Map<HTMLElement,ReturnType<typeof createRoot>>(),cleanups=new Map<HTMLElement,()=>void>(),scope=d.querySelector<HTMLElement>('#result')!;
 const services=affordabilityServices() as OverviewServices&AffordabilityModels,first:AffordabilityState={school:'language-0',confirmed:true,city:'Tokyo',months:12,start:'2028-04',housing:'apartment',tuition:2000000,feeMode:'manual',rent:100000,living:64000,flight:100000,setup:200000,funds:1000000,reserve:15,budgetOptions:{extras:0,startupMonths:3}};
 let current=first,busy=false,selected=true,prints=0,throwPrint=false,visitor:RouteVisitorApi|undefined,shell!:ReturnType<typeof bindResultShell>,owner!:OverviewController;
 const answers:OverviewAnswers={goal:'study',studyPlan:first},changes:AffordabilityState[]=[],navigation:unknown[]=[],model=createOverviewModel(services),affordModel=createAffordabilityModel(services);
 const affordConfig:AffordabilityConfig={language,copy:affordabilityCopy[language],model:affordModel,getState:()=>current,clone:cloneAffordabilityState,moneyValue:affordabilityMoney,apply:value=>{changes.push(value);current=value;answers.studyPlan=value;},busy:()=>busy,city:city=>services.JSGGuideCatalog.cityLabel(city,language)||city,schoolName:state=>{const school=services.JSGStudyPlan.schools(services.JSGGuideCatalog).find(s=>s.id===state.school)!;return services.JSGGuideCatalog.campusName(school,state.city);},firstYear:()=>false};
 const config:OverviewConfig={parent:scope.querySelector('.study-plan')!,controller:{selected:()=>selected,state:()=>{const{continuation,...state}=current;return{...state,housing:current.housing as 'apartment',residenceCity:'',...continuation?{continuation:{...continuation,school:typeof continuation.school==='string'?continuation.school:''}}:{}};}},answers,busy:()=>busy,summary:true,language,copy:copy[language],dateCopy:dateCopy[language],clarity:clarity[language],insuranceNote:insuranceNote[language],visual:visual[language],journeyCopy:undefined,compact:resultCopy[language],journeyNext:false,model,services,workLabel:()=>'',profileNotes:()=>[],prepareAffordability:()=>{if(!withAffordability)return null;const a=shell.overview()!.attachAffordability(affordConfig)!;return{section:a.snapshot().elements.section!,update:()=>{a.update();}};},navigation:{go:value=>navigation.push(value),goPage:value=>navigation.push(value)},print:()=>{prints++;if(throwPrint)throw Error('Print unavailable');},visitor:()=>undefined};
 act(()=>{shell=bindResultShell(scope,null,{render(host,content){let root=roots.get(host);if(!root){root=createRoot(host);roots.set(host,root);}flushSync(()=>root!.render(content));},cleanup:(host,retire)=>cleanups.set(host,retire)});owner=shell.attachOverview(config)!;});
 const retire=()=>act(()=>{for(const[host,root]of roots){cleanups.get(host)?.();root.unmount();}roots.clear();cleanups.clear();});t.after(()=>{retire();w.close();});
 const click=(selector:string)=>act(()=>{const button=scope.querySelector<HTMLButtonElement>(selector);if(!button)throw Error('Missing button '+selector);button.click();});
 config.visitor=()=>visitor;affordConfig.visitor=()=>visitor;
 return{w,d,scope,roots,shell,owner,config,affordConfig,changes,navigation,click,retire,state:()=>current,setState:(value:AffordabilityState)=>{current=value;answers.studyPlan=value;},setBusy:(value:boolean)=>{busy=value;},setSelected:(value:boolean)=>{selected=value;},prints:()=>prints,setPrintFailure:(value:boolean)=>{throwPrint=value;},setVisitor:(value:RouteVisitorApi)=>{visitor=value;}};
}
