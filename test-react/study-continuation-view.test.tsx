import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { act } from 'react';
import { flushSync } from 'react-dom';
import { createContext, runInContext } from 'node:vm';
import { readStudyFixtureFile as readFile } from '../test/helpers/study-budget-source.js';
import { bindStudyContinuation, continuationFor } from '../frontend/route/study-continuation-binding';
import type { ContinuationControllerConfig, ContinuationViewModels } from '../frontend/route/study-continuation-binding';
import type { ContinuationFirst } from '../frontend/route/continuation-model';
import type { Language } from '../frontend/route/languages';
import { studyNumeric } from '../frontend/route/study-rules';
const read=(file:string)=>readFile(new URL('../'+file,import.meta.url),'utf8');
interface HostModels extends ContinuationViewModels {JSGStudyContinuation:Omit<ContinuationControllerConfig,'contact'|'sources'|'copy'|'number'|'schools'> & {copy:Record<Language,unknown>};JSGStudyPlan:ContinuationViewModels['JSGStudyPlan']&{schools:(catalog:unknown)=>{id:string;name:string;type:string}[]}}
async function fixture(t:TestContext,language:Language='en',compact=false,education='bachelor'){
 const dom=new JSDOM('<main><div class="study-budget"></div></main>',{url:'https://guide.example',pretendToBeVisual:true}),w=dom.window;
 for(const key of ['window','document','HTMLElement','Node','Event','CustomEvent','MouseEvent','navigator'] as const)Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true});Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});
 const {createRoot}=await import('react-dom/client');
 const root=createContext({});for(const name of ['guide-catalog','institution-data','college-data','school-fees','school-profiles','tuition-estimate','study-plan','route-budget','study-continuation'])runInContext(await read(`assets/js/${name}.js`),root);
 const models=root as unknown as HostModels,api=models.JSGStudyContinuation;
 if(compact){models.JSGJourneyNext={};models.JSGJourneyHousing={copy:{ru:{fixed:'Fixed',legacy:'Review'},en:{fixed:'Fixed',legacy:'Review'},jp:{fixed:'Fixed',legacy:'Review'}}};runInContext("JSGJourneyHousing.duration=school=>String(school?.id||school).startsWith('college-')?24:String(school?.id||school).startsWith('university-')?48:null",root);}
 const first:ContinuationFirst={confirmed:true,school:'language-5',city:'Kyoto',months:12,start:'2028-04',feeMode:'manual',tuition:800000,rent:41000,living:64000,flight:80000,setup:100000,reserve:15,funds:500000,continuation:{enabled:true,type:'college',city:'Kyoto',school:'college-0',months:24,start:'2029-04',startMode:'manual',fullTuition:2600000,laterAnnual:null,rent:41000,living:64000,transition:0}};
 const section=w.document.querySelector('main')!,roots=new Map<HTMLElement,ReturnType<typeof createRoot>>(),cleanup=new Map<HTMLElement,()=>void>();let notifications=0,binding!:ReturnType<typeof bindStudyContinuation>;
 const config:ContinuationControllerConfig={...api,copy:api.copy[language],contact:{site:'Official school',note:'Confirm the amount'},sources:{college:'https://example.com/college',university:'https://example.com/university'},number:studyNumeric,schools:type=>models.JSGStudyPlan.schools(models.JSGGuideCatalog).filter(s=>s.type===type)};
 act(()=>{binding=bindStudyContinuation(section,first,language,()=>{notifications++;},{education},config,models,{render(host,content){let reactRoot=roots.get(host);if(!reactRoot){reactRoot=createRoot(host);roots.set(host,reactRoot);}flushSync(()=>reactRoot!.render(content));},unmount(host){cleanup.get(host)?.();cleanup.delete(host);roots.get(host)?.unmount();roots.delete(host);},cleanup(host,retire){cleanup.set(host,retire);}});});
 t.after(()=>{act(()=>{for(const retire of cleanup.values())retire();for(const reactRoot of roots.values())reactRoot.unmount();});dom.window.close();});
 const field=(name:string)=>section.querySelector<HTMLInputElement|HTMLSelectElement>(`[name="continuation-${name}"]`)!;
 const edit=(name:string,value:string,event='change')=>act(()=>{const input=field(name);input.value=value;input.dispatchEvent(new w.Event(event,{bubbles:true}));});
 return{w,section,models,first,binding,field,edit,config,notifications:()=>notifications,roots};
}
for(const language of ['ru','en','jp'] as const)test(`React continuation owns its fields, selected campus, report and source links (${language})`,async t=>{
 const f=await fixture(t,language);assert.equal(f.roots.size,1);assert.equal(continuationFor(f.section),f.binding);assert.equal(f.field('school').value,'college-0');assert.equal(f.field('fullTuition').value,'2600000');
 assert.ok(f.section.querySelector('.continuation-timeline'));assert.ok(f.section.querySelector('.institution-facts'));assert.equal(f.section.querySelector('.continuation-requirements a')?.getAttribute('href'),'https://example.com/college');assert.equal(f.notifications(),0);
 const input=f.field('fullTuition');input.focus();f.edit('fullTuition','-1','input');assert.equal(input.value,'-1');assert.equal(input.getAttribute('aria-invalid'),'true');assert.equal(f.w.document.activeElement,input);assert.equal(f.section.querySelector('.continuation-timeline'),null);
 f.edit('fullTuition','2700000','input');assert.equal(f.field('fullTuition'),input);assert.equal(input.value,'2700000');assert.equal(input.getAttribute('aria-invalid'),'false');
 f.edit('city','Tokyo');assert.equal(f.field('school').value,'');assert.equal(f.field('fullTuition').value,'');assert.equal(f.first.continuation!.fullTuition,null);
});
test('React continuation keeps compact costs disabled, uses direct school contact and blocks stale/busy actions',async t=>{
 const f=await fixture(t,'en',true);let busy=false;act(()=>f.binding.housing(()=>busy));
 assert.equal(f.section.querySelector('.continuation-costs')?.tagName,'SECTION');assert.ok(f.section.querySelector<HTMLElement>('.continuation-costs')!.hidden);assert.equal((f.field('fullTuition') as HTMLInputElement).disabled,true);assert.equal(f.section.querySelector('.continuation-contact')?.textContent?.includes('Confirm the amount'),true);
 const old=f.field('school').value;busy=true;const before=f.notifications();f.edit('school','');assert.equal(f.first.continuation!.school,old);assert.equal(f.notifications(),before);
 busy=false;act(()=>f.binding.update());assert.equal(f.field('school').value,old);act(()=>f.binding.retire());f.edit('city','Tokyo');assert.equal(f.first.continuation!.city,'Kyoto');assert.equal(f.binding.active(),false);
});
test('React education review remains explicit and cannot unlock the other institution type with a stale token',async t=>{
 const f=await fixture(t,'en',false,'school9');assert.equal((f.field('enabled') as HTMLInputElement).disabled,true);assert.equal((f.field('enabled') as HTMLInputElement).checked,false);
 act(()=>f.section.querySelector<HTMLButtonElement>('[data-education-action="review"]')!.click());assert.equal((f.field('enabled') as HTMLInputElement).disabled,false);assert.equal(f.first.continuation!.admissionBasis,'admission:school9:college');
 f.edit('type','university');assert.equal((f.field('enabled') as HTMLInputElement).disabled,true);assert.equal(f.first.continuation!.enabled,false);
});
