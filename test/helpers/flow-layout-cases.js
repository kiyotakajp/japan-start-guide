import {readStudyFixtureFile} from './study-budget-source.js';
import {browserFixtures,runBrowserScript as run} from './browser-fixtures.js';
import {JSDOM} from 'jsdom';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const pages=browserFixtures(),read=file=>readStudyFixtureFile(new URL('../../'+file,import.meta.url),'utf8');
const first={confirmed:true,school:'language-5',city:'Kyoto',months:12,start:'2028-04',feeMode:'manual',tuition:800000,rent:41000,living:64000,flight:80000,setup:100000,reserve:15,funds:500000,continuation:{enabled:true,type:'college',city:'Kyoto',school:'college-0',months:24,start:'2029-04',fullTuition:2600000,rent:41000,living:64000,transition:100000}};
const base={goal:'study',studyTarget:'language',languagePath:'school',japanese:'n3',education:'bachelor',english:'intermediate',age:'20-29',budget:1500000,targetDate:'2028-04',city:'kyoto',companions:'solo',studyPlan:first,careerPlan:{enabled:true,workTarget:'company',city:'nagoya',regions:{field:'software',specialty:'embedded'}},journeyPlan:{second:{city:'',moving:20000,setup:80000},work:{city:'',start:'2031-07',months:6,rent:70000,living:60000,moving:40000,setup:200000}}};
const files=['script','guide-catalog','institution-data','college-data','@react','english-programs','work-explorer','work-guide','route-matcher','route-path','school-fees','school-fees-ui','study-plan','housing-data','housing-guide','school-profiles','tuition-estimate','route-budget','school-inquiry','study-continuation','study-career','journey-plan','route-overview','route-affordability','trip-rates','trip-budget','trip-plan','work-budget','work-readiness','work-plan','school-compare','route-flow','route-quiz','personal-route'];
const html=await read('personal-route.html'),scripts=await Promise.all(files.map(name=>read(name==='@react'?'dist/client/assets/route-languages.js':`assets/js/${name}.js`)));
const designs=await Promise.all(['journey-housing','journey-next','school-media','journey-dates','journey-summary','journey-school'].map(name=>read('assets/js/'+name+'.js')));
const tick=async()=>{for(let i=0;i<5;i++)await new Promise(setImmediate);},hash=value=>createHash('sha256').update(value).digest('hex');
function semantic(node){if(!node)return null;if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;return[node.localName,[...node.attributes].filter(a=>!(['data-overview-owned','data-affordability-owned'].some(key=>node.hasAttribute(key))&&['data-overview-owned','data-affordability-owned','data-summary-root'].includes(a.name))&&!(node.hasAttribute('data-journey-integration-owned')&&['data-journey-integration-owned','data-summary-root'].includes(a.name))&&a.name!=='data-journey-housing-owned'&&!(node.hasAttribute('data-flow-layout-owned')&&['data-flow-layout-owned','data-summary-root'].includes(a.name))&&!(node.hasAttribute('data-study-career-owned')&&['data-study-career-owned','data-summary-root'].includes(a.name))&&!(node.hasAttribute('data-flow-frame-owned')&&(a.name==='data-flow-frame-owned'||node.classList.contains('plan-heading-note')&&a.name==='data-summary-root'))).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en')),...[...node.childNodes].map(semantic).filter(v=>v!==null)];}
function path(node){const out=[];for(let el=node;el&&el.id!=='routeResult';el=el.parentElement)out.unshift(el.localName+(el.id?'#'+el.id:'.'+[...el.classList].join('.')));return out.join(' > ');}

export async function flowFixture(kind,language){
 const selected=structuredClone(base);
 if(kind==='undated')selected.studyPlan.start='';
 if(kind==='unconfirmed')selected.studyPlan.confirmed=false;
 if(kind==='no-continuation')selected.studyPlan.continuation.enabled=false;
 if(kind==='no-work')selected.careerPlan.enabled=false;
 if(kind==='unknown-costs')selected.studyPlan.tuition=null;
 if(kind==='overlap')selected.studyPlan.continuation.start='2028-10';
 if(kind==='college'){selected.studyTarget='college';selected.studyPlan={...selected.studyPlan,school:'college-0',months:24,continuation:{enabled:false}};}
 if(kind==='university'){selected.studyTarget='university';selected.japanese='n1';selected.studyPlan={...selected.studyPlan,school:'university-12',months:48,continuation:{enabled:false}};}
 const dom=pages.track(new JSDOM(html,{url:'https://guide.example/personal-route.html?saved=study#result',runScripts:'outside-only',pretendToBeVisual:true})),w=dom.window,d=w.document,errors=[],saves=[];
 // The captured source uses its original clock API, with an explicit fixture clock.
 const NativeDate=w.Date,fixed=Date.parse('2026-11-05T03:00:00Z');
 w.Date=class extends NativeDate {constructor(...args){super(...(args.length?args:[fixed]));}static now(){return fixed;}};
 w.localStorage.setItem('siteLanguage',language);w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
 w.addEventListener('error',event=>errors.push(event.error));w.JapanStartAccount={ready:Promise.resolve(true),loadPersonalRoute:async()=>selected,saveItem:async item=>{saves.push(item);return true;},saveChecklistItems:async()=>true};
 try{
  for(let i=0;i<scripts.length;i++){run(scripts[i],dom.getInternalVMContext());if(kind!=='legacy'&&files[i]==='journey-plan')for(const script of designs)run(script,dom.getInternalVMContext());}
  await tick();assert.deepEqual(errors,[]);

  const snapshot=(requestedPage)=>{
   const result=d.querySelector('#routeResult');
   const fields=[...result.querySelectorAll('input,select,textarea')].map((el,index)=>({index,tag:el.localName,name:el.name,id:el.id,type:el.type,value:el.localName==='textarea'?hash(el.value):el.value,checked:el.checked??null,disabled:el.disabled,required:el.required,readOnly:el.readOnly??null,valid:el.checkValidity()}));
   return {kind,language,requestedPage,actualPage:result.dataset.flowPage??null,stage:result.dataset.flowStage??null,resultHash:hash(JSON.stringify(semantic(result))),fields,details:[...result.querySelectorAll('details')].map(el=>({summary:el.querySelector(':scope > summary')?.textContent,open:el.open,stages:el.dataset.flowAt??null,off:el.classList.contains('flow-off')})),paths:Object.fromEntries(['.study-plan','.school-step-main','.school-step-side','.next-left','.next-sidebar','.flow-future','.next-study-main','.next-work-main','.flow-controls','.study-budget','.school-inquiry'].map(selector=>[selector,path(result.querySelector(selector))])),answersHash:hash(w.localStorage.getItem('jsgPersonalRouteResultV1')??''),total:w.JSGJourneyPlan.calculate(selected)?.total??null};
  };

  return {w,d,errors,saves,snapshot,semantic:()=>semantic(d.querySelector('#routeResult')),answers:()=>w.localStorage.getItem('jsgPersonalRouteResultV1')};
 }catch(error){pages.closeAll();throw error;}
}
export const flowTick=tick,closeFlowFixtures=()=>pages.closeAll();

