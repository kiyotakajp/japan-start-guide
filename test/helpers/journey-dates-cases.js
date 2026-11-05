import assert from 'node:assert/strict';
import {readStudyFixtureFile as readFile} from './study-budget-source.js';
import {browserFixtures,runBrowserScript as runInContext} from './browser-fixtures.js';
import {JSDOM} from 'jsdom';
import {createHash} from 'node:crypto';
const pages=browserFixtures(),read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
const first={confirmed:true,school:'language-5',city:'Kyoto',months:12,start:'2028-04',feeMode:'manual',tuition:800000,rent:41000,living:64000,flight:80000,setup:100000,reserve:15,funds:500000,continuation:{enabled:true,type:'college',city:'Kyoto',school:'college-0',months:24,start:'2029-04',fullTuition:2600000,rent:41000,living:64000,transition:100000}};
const plan={second:{city:'',moving:20000,setup:80000},work:{city:'',start:'2031-07',months:6,rent:70000,living:60000,moving:40000,setup:200000}};
const base={goal:'study',studyTarget:'language',languagePath:'school',japanese:'n3',education:'bachelor',english:'intermediate',age:'20-29',budget:1500000,targetDate:'2028-04',city:'kyoto',companions:'solo',studyPlan:first,careerPlan:{enabled:true,workTarget:'company',city:'nagoya',regions:{field:'software',specialty:'embedded'}},journeyPlan:plan};
const html=await read('personal-route.html');
const files=['script','guide-catalog','institution-data','college-data','@react','english-programs','work-explorer','work-guide','route-matcher','route-path','school-fees','school-fees-ui','study-plan','housing-data','housing-guide','school-profiles','tuition-estimate','route-budget','school-inquiry','study-continuation','study-career','journey-plan','route-overview','route-affordability','trip-rates','trip-budget','trip-plan','work-budget','work-readiness','work-plan','school-compare','route-flow','route-quiz','personal-route'];
const scripts=await Promise.all(files.map(name=>read(name==='@react'?'dist/client/assets/route-languages.js':`assets/js/${name}.js`)));
const tick=async()=>{for(let i=0;i<5;i++)await new Promise(setImmediate);};
const automaticScript=await read('assets/js/journey-housing.js');
const nextDesignScript=await read('assets/js/journey-next.js');
const datesDesignScript=await read('assets/js/journey-dates.js');
const schoolMediaScript=await read('assets/js/school-media.js');
const summaryDesignScript=await read('assets/js/journey-summary.js');
const schoolDesignScript=await read('assets/js/journey-school.js');
async function fixture(answers=base,lang='ru',saveItem,automatic=false){
  const dom=pages.track(new JSDOM(html,{url:'https://guide.example/personal-route.html?saved=study#result',runScripts:'outside-only',pretendToBeVisual:true})),w=dom.window,d=w.document,errors=[],saved=[];
  w.localStorage.setItem('siteLanguage',lang);w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.addEventListener('error',event=>errors.push(event.error));w.JapanStartAccount={ready:Promise.resolve(true),loadPersonalRoute:async()=>answers,saveItem:async item=>{saved.push(item);return saveItem?saveItem(item):true;},saveChecklistItems:async()=>true};
  for(let i=0;i<scripts.length;i++){runInContext(scripts[i],dom.getInternalVMContext());if(automatic&&files[i]==='journey-plan'){runInContext(automaticScript,dom.getInternalVMContext());runInContext(nextDesignScript,dom.getInternalVMContext());runInContext(schoolMediaScript,dom.getInternalVMContext());runInContext(datesDesignScript,dom.getInternalVMContext());runInContext(summaryDesignScript,dom.getInternalVMContext());runInContext(schoolDesignScript,dom.getInternalVMContext());}}await tick();assert.deepEqual(errors,[]);
  return {dom,w,d,saved,errors,answers:()=>JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1'))};
}
const set=(ctx,selector,value)=>{const input=ctx.d.querySelector(selector);assert.ok(input,selector);input.value=value;input.dispatchEvent(new ctx.w.Event('change',{bubbles:true}));};
const visible=el=>el&&!el.closest('.flow-off,[hidden]')&&!((el.closest('details:not([open])'))&&!el.matches('summary'));


export function datesSemantic(node){if(!node)return null;if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;const owned=node.hasAttribute('data-study-dates-owned')||node.hasAttribute('data-study-course-status-owned');return[node.localName,[...node.attributes].filter(a=>!(owned&&['data-study-dates-owned','data-study-course-status-owned','data-summary-root'].includes(a.name))).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en')),...[...node.childNodes].map(datesSemantic).filter(value=>value!==null)];}
export async function datesFixture(kind,language){
 const selected=structuredClone(base);
 if(kind==='undated')selected.studyPlan.start='';
 if(kind==='unconfirmed')selected.studyPlan.confirmed=false;
 if(kind==='college'){selected.studyTarget='college';selected.studyPlan={...selected.studyPlan,school:'college-0',city:'Kyoto',months:24,continuation:{enabled:false}};}
 if(kind==='university'){selected.studyTarget='university';selected.japanese='n1';selected.studyPlan={...selected.studyPlan,school:'university-12',city:'Kyoto',months:48,continuation:{enabled:false}};}
 const ctx=await fixture(selected,language,undefined,true);ctx.w.JSGRouteFlow.goPage('school');
 if(kind==='isi-nagano'){set(ctx,'#study-city','Nagano');const school=ctx.w.JSGStudyPlan.schools(ctx.w.JSGGuideCatalog).find(item=>item.name==='ISI Japanese Language School');set(ctx,'#study-school',school.id);}
 if(kind==='missing-quote'){set(ctx,'#study-city','Kyoto');const school=ctx.w.JSGStudyPlan.schools(ctx.w.JSGGuideCatalog).find(item=>item.name.includes('Genki'));set(ctx,'#study-school',school.id);set(ctx,'#study-months','24');}
 ctx.w.JSGRouteFlow.goPage(kind==='hidden-school'?'school':'dates');await tick();if(ctx.saved.length)throw Error('Control state must not save');return ctx;
}
export function datesSnapshot(ctx){const card=ctx.d.querySelector('.dates-cost-card');return{cardHash:createHash('sha256').update(JSON.stringify(datesSemantic(card))).digest('hex'),cardExists:Boolean(card),cardVisible:Boolean(visible(card)),page:ctx.d.querySelector('.route-journey')?.dataset.flowPage??null,fields:Object.fromEntries(['study-school','study-city','study-months','study-start'].map(id=>[id,ctx.d.getElementById(id)?.value??null])),hint:ctx.d.querySelector('.flow-hint')?.textContent??''};}
export const closeDatesFixtures=()=>pages.closeAll();
export {tick as datesTick,set as setDatesField};
