import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { act } from 'react';
import { flushSync } from 'react-dom';
import { bindResultShell } from '../frontend/route/result-shell-binding';
import { saveControlsSchema } from '../frontend/route/SaveControls';
import { createSaveFeedback } from '../frontend/route/save-feedback';
import { journeyNavigationSchema, journeyNavigationView } from '../frontend/route/journey-navigation';
import type { JourneyNavigationSlots } from '../frontend/route/journey-navigation';
import type { Language } from '../frontend/route/languages';

function packet(language:Language='en') {
  const keys=['route','draft','study','work','other','choose','language','college','university','pending','city','unit','workStart','next','housing','housingHint','plan','planHint','continue','save','saving','saved','selected'];
  return {language,copy:Object.fromEntries(keys.map(key=>[key,key])),pages:{study:'Study',studyHint:'Optional study',work:'Work',skip:'Optional',studyEmpty:'Choose a first school'},currentLabel:'Editing now',next:'Next',page:'study',eligible:true,studyEnabled:true,careerEnabled:true,stages:[
    {key:'first',type:'language',title:'Language School',city:'Kyoto',cityLabel:'Kyoto',start:'2028-04',end:'2029-04',months:12},
    {key:'second',type:'college',title:'College',city:'Kyoto',cityLabel:'Kyoto',start:'2029-04',end:'2031-04',months:24},
    {key:'work',type:'work',description:'Software',city:'Tokyo',cityLabel:'Tokyo',start:'2031-04',end:null,months:3},
  ]};
}
for(const language of ['ru','en','jp'] as const)test(`journey presenter preserves order, uncertain dates and current stage (${language})`,()=>{
  const source=packet(language),before=structuredClone(source),data=journeyNavigationSchema.parse(source);
  const view=journeyNavigationView(data);
  assert.deepEqual(view.rows.map(row=>row.key),['first','second','work','housing','plan']);
  assert.equal(view.current,'second');assert.match(view.rows[1]!.detail,/2029/);assert.deepEqual(source,before);
  for(const [page,current]of [['school','first'],['dates','first'],['study','second'],['work','work'],['housing','housing'],['plan','plan']] as const)assert.equal(journeyNavigationView({...data,page}).current,current);
  const optional=journeyNavigationView({...data,stages:[],studyEnabled:false,careerEnabled:false});
  assert.deepEqual(optional.rows.map(row=>row.key),['first','optional','work','housing','plan']);assert.equal(optional.current,'optional');
  const incomplete=journeyNavigationView({...data,stages:data.stages.map(row=>({...row,start:'bad',end:null})),studyEnabled:true});
  assert.match(incomplete.rows[1]!.detail,/pending → pending/);
  const awaiting=journeyNavigationView({...data,stages:[data.stages[0]!]});assert.equal(awaiting.rows.find(row=>row.key==='second')?.detail,'pending');
});
test('journey packet rejects duplicate/mismatched stages and markup remains text',()=>{
  const value=packet();assert.equal(journeyNavigationSchema.safeParse({...value,stages:[value.stages[0],value.stages[0]]}).success,false);
  assert.equal(journeyNavigationSchema.safeParse({...value,stages:[{...value.stages[0],type:'work'}]}).success,false);
  assert.equal(journeyNavigationSchema.safeParse({...value,page:'<img>'}).success,false);
});
async function fixture(t:TestContext,language:Language='en'){
  const dom=new JSDOM('<main><section id="result"></section></main>',{url:'https://guide.example',pretendToBeVisual:true}),w=dom.window;
  for(const key of ['window','document','HTMLElement','Node','Event','CustomEvent','MouseEvent','navigator'] as const)Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true});
  Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});
  const {createRoot}=await import('react-dom/client'),container=w.document.querySelector<HTMLElement>('#result')!;
  const roots=new Map<HTMLElement,ReturnType<typeof createRoot>>(),cleanup=new Map<HTMLElement,()=>void>(),calls:string[]=[];
  const feedback=createSaveFeedback();feedback.reset('study');let subscriptions=0;
  const tracked={...feedback,subscribe(listener:()=>void){subscriptions++;const unsubscribe=feedback.subscribe(listener);return()=>{subscriptions--;unsubscribe();};}};
  const ports={render(host:HTMLElement,content:React.ReactNode){let root=roots.get(host);if(!root){root=createRoot(host);roots.set(host,root);}flushSync(()=>root!.render(content));},cleanup(host:HTMLElement,retire:()=>void){cleanup.set(host,retire);}};
  let shell!:ReturnType<typeof bindResultShell>;act(()=>{shell=bindResultShell(container,null,ports);shell.attachSave(tracked,saveControlsSchema.parse({language,copy:{saveAccount:'Save',restart:'Reset',login:'Login',localSaved:'Local',saving:'Saving',saveFailed:'Failed',accountSaved:'Saved'},success:{career:'Career',work:'Work',travel:'Trip'}}),{onSave:()=>{calls.push('save');feedback.begin();},onRestart:()=>calls.push('reset')});});
  const targets=Object.fromEntries(['heading','hint','choices','workChoice','empty','panel','guides'].map(key=>{const host=w.document.createElement(key==='panel'?'section':'div');host.dataset.testSlot=key;container.append(host);return[key,host];})) as unknown as JourneyNavigationSlots;
  let busy=false,binding!:NonNullable<ReturnType<typeof shell.attachJourneyNavigation>>;
  const actions={editable:()=>!busy,onChoose:(kind:string)=>calls.push(kind),onAdvance:()=>calls.push('advance')};
  const attach=(value:unknown=packet(language))=>act(()=>{binding=shell.attachJourneyNavigation(targets,value,actions)!;});
  const retire=()=>act(()=>{for(const [host,root]of roots){cleanup.get(host)?.();root.unmount();}roots.clear();cleanup.clear();});
  t.after(()=>{retire();w.close();});
  return{w,container,roots,shell,targets,feedback,calls,attach,retire,subscriptions:()=>subscriptions,binding:()=>binding,setBusy:(value:boolean)=>{busy=value;}};
}
for(const language of ['ru','en','jp'] as const)test(`navigation shares the result root and one save subscription (${language})`,async t=>{
  const f=await fixture(t,language);f.attach();assert.equal(f.roots.size,1);assert.equal(f.subscriptions(),1);
  const first=f.targets.panel.querySelector('[data-next-route="first"]'),advance=f.targets.panel.querySelector<HTMLButtonElement>('[data-next-continue]')!;
  advance.focus();act(()=>{f.binding().update({...packet(language),page:'work',stages:packet(language).stages.map(item=>({...item,title:'<img src=x onerror=alert(1)>'}))});});
  assert.equal(f.targets.panel.querySelector('[data-next-route="first"]'),first);assert.equal(f.w.document.activeElement,advance);
  assert.equal(f.container.querySelector('img'),null);assert.equal(f.container.querySelectorAll('.next-current-label').length,1);assert.equal(f.targets.panel.querySelector('[aria-current="step"]')?.getAttribute('data-next-route'),'work');
  const links=f.targets.guides.querySelectorAll('a');assert.deepEqual(Array.from(links,link=>link.getAttribute('href')),['guide.html#visa-work','guide.html#after-school','guide.html#job-search']);
  for(const link of links)assert.equal(link.rel,'noopener noreferrer');
  act(()=>advance.click());assert.deepEqual(f.calls,['advance']);
  act(()=>f.targets.choices.querySelector<HTMLButtonElement>('button')!.click());assert.deepEqual(f.calls,['advance','study']);
  act(()=>f.targets.panel.querySelector<HTMLButtonElement>('[data-next-save]')!.click());assert.equal(f.calls.at(-1),'save');assert.equal(advance.disabled,true);assert.equal(f.targets.workChoice.querySelector<HTMLButtonElement>('button')!.disabled,true);
  act(()=>f.feedback.finish('saved','study'));assert.equal(advance.disabled,false);assert.equal(f.targets.panel.querySelector<HTMLButtonElement>('[data-next-save]')!.disabled,true);
  assert.equal(f.roots.size,1);assert.equal(f.subscriptions(),1);f.retire();assert.equal(f.subscriptions(),0);
});
test('invalid refreshes are atomic and detached, hidden, busy or retired controls cannot write',async t=>{
  const f=await fixture(t);f.attach();const view=f.binding(),before=f.container.innerHTML,button=f.targets.workChoice.querySelector<HTMLButtonElement>('button')!;
  assert.throws(()=>act(()=>view.update({})));assert.equal(f.container.innerHTML,before);
  assert.throws(()=>act(()=>view.update({...packet(),language:'jp'})));assert.equal(f.container.innerHTML,before);
  const save=f.shell.saving()!;
  assert.throws(()=>act(()=>f.shell.attachSave(save.feedback,{...save.data,language:'jp'},{onSave:()=>{},onRestart:()=>{}})));assert.equal(f.container.innerHTML,before);
  f.setBusy(true);act(()=>button.click());assert.deepEqual(f.calls,[]);f.setBusy(false);
  for(const attribute of ['hidden','inert']){f.targets.workChoice.setAttribute(attribute,'');act(()=>button.click());assert.deepEqual(f.calls,[]);f.targets.workChoice.removeAttribute(attribute);}
  const parent=f.targets.workChoice.parentElement!;f.targets.workChoice.remove();act(()=>button.click());assert.deepEqual(f.calls,[]);parent.append(f.targets.workChoice);
  act(()=>view.update({...packet(),eligible:false}));const study=f.targets.choices.querySelector<HTMLButtonElement>('button')!;assert.equal(study.hidden,true);act(()=>study.click());assert.deepEqual(f.calls,[]);
  act(()=>view.retire());assert.equal(view.update(packet()),false);act(()=>button.click());assert.deepEqual(f.calls,[]);assert.equal(f.roots.size,1);
});
test('foreign or occupied targets cannot replace the existing result',async t=>{
  const f=await fixture(t),before=f.container.innerHTML;
  assert.throws(()=>act(()=>f.shell.attachJourneyNavigation({...f.targets,panel:f.w.document.createElement('section')},packet(),{editable:()=>true,onChoose:()=>{},onAdvance:()=>{}})));assert.equal(f.container.innerHTML,before);
  f.targets.heading.textContent='Keep';assert.throws(()=>f.attach());assert.equal(f.targets.heading.textContent,'Keep');assert.equal(f.roots.size,1);
});
