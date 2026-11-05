import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readStudyFixtureFile} from './study-budget-source.js';
import {browserFixtures,runBrowserScript} from './browser-fixtures.js';
import {completeRoute,tick} from './personal-route-fixture.js';
const read=file=>readStudyFixtureFile(new URL('../../'+file,import.meta.url),'utf8'),digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const semantic=node=>node.nodeType===3?node.textContent.trim()?node.textContent:null:node.nodeType!==1?null:[node.localName,[...node.attributes].map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en')),...[...node.childNodes].map(semantic).filter(value=>value!==null)];
export async function plannerEntryCases(){
 const html=await read('personal-route.html'),excluded=new Set(['theme-init.js','account-sync.js','site-ui.js','visitor-tools.js']),sources=await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match=>match[1]).filter(path=>!excluded.has(path.split('/').pop())).map(path=>read(path.startsWith('/react-assets/')?path.replace('/react-assets/','dist/client/'):path))),pages=browserFixtures(),frames=[];
 const profiles=[
  {id:'language',answers:{goal:'study',studyTarget:'language',japanese:'n3'}},
  {id:'college',answers:{goal:'study',studyTarget:'college',japanese:'n2',languagePath:'skip'}},
  {id:'university',answers:{goal:'study',studyTarget:'university',japanese:'n2',languagePath:'skip'}},
  {id:'english',answers:{goal:'study',studyTarget:'university',studyTeaching:'english',english:'advanced',japanese:'none'}},
  {id:'company',answers:{goal:'work',workTarget:'company',japanese:'n2',experience:'3plus'}},
  {id:'ssw',answers:{goal:'work',workTarget:'ssw',workSector:'care',japanese:'n4'}},
  {id:'work-preparation',answers:{goal:'work',workTarget:'ssw',workSector:'food',japanese:'n5',languagePath:'school'}},
  {id:'move',answers:{goal:'move',japanese:'n2'}},
  {id:'trip',answers:{goal:'travel',travelStyle:'classic',city:'kyoto',tripDays:7}},
  {id:'trip-unknown',answers:{goal:'travel',travelStyle:'nature',city:'fukuoka',tripDays:null,budget:null,targetDate:''}},
 ];
 try{for(const language of ['ru','en','jp'])for(const profile of profiles){
  const dom=pages.track(new JSDOM(html,{url:'https://guide.example/personal-route.html',runScripts:'outside-only',pretendToBeVisual:true})),w=dom.window,d=w.document,errors=[];
  try{
   w.localStorage.setItem('siteLanguage',language);w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};w.addEventListener('error',event=>errors.push(String(event.error)));
   w.eval('Date=class extends Date{constructor(...args){if(args.length)super(...args);else super("2026-11-06T12:00:00Z");}static now(){return 1793966400000;}}');
   for(const source of sources)runBrowserScript(source,dom.getInternalVMContext());await tick();
   const record=step=>frames.push({language,profile:profile.id,step,dom:digest(semantic(d.querySelector('.route-app'))),controls:[...d.querySelectorAll('#routeForm input,#routeForm select,#routeResult input,#routeResult select')].map(node=>({id:node.id,name:node.name,value:node.value,checked:node.checked,disabled:node.disabled,required:node.required})),storage:Object.fromEntries(['jsgPersonalRouteDraftV1','jsgPersonalRouteResultV1'].map(key=>[key,JSON.parse(w.localStorage.getItem(key)||'null')])),legacyCopyTargets:d.querySelectorAll('[data-route-copy]').length,focus:d.activeElement?.id||null,url:w.location.pathname+w.location.search+w.location.hash});
   record('startup');try{await completeRoute({window:w,document:d},profile.answers);}catch(error){throw new Error('Native profile '+language+'/'+profile.id+' stopped at '+d.getElementById('routeForm').dataset.quizQuestion+'; '+d.getElementById('routeFormError').textContent,{cause:error});}await tick();record('result');
   const button=d.querySelector('[data-restart-route]');if(button){button.click();await tick();record('reset-preview');d.querySelector('[data-cancel-reset]')?.click();await tick();record('reset-cancel');}
   assert.deepEqual(errors,[]);
  }finally{w.close();}
 }}finally{pages.closeAll();}
 return{profiles,frames,clock:'2026-11-06T12:00:00Z'};
}
