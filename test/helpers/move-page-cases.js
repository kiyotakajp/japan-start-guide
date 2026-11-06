import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {JSDOM,VirtualConsole} from 'jsdom';
import {runBrowserScript} from './browser-fixtures.js';
import {moveContentTree} from './move-content-cases.js';
const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
const html=await read('move.html'),native=await read('test/helpers/move-native-source.txt');
const dependencies=await Promise.all(['move-detail-copy','guide-catalog','institution-data','college-data','school-profiles','english-programs'].map(name=>read('assets/js/'+name+'.js')));
const study=await read('dist/client/assets/study-context.js'),originalPreferences=await read('assets/js/script.js'),preferences=await read('dist/client/assets/preferences-compat.js');
const oldGuide=await Promise.all(['dist/client/assets/route-languages.js','assets/js/work-explorer.js','assets/js/work-guide.js'].map(read)),landing=await read('assets/js/move-landing.js');
const visitorSource=await read('assets/js/visitor-tools.js');
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const tick=async()=>{for(let index=0;index<4;index++)await new Promise(setImmediate);};

/** Whole-page event replay. All storage/account calls are synthetic, and any
 * accidental network access is an error. No GitHub or external browser use. */
export async function movePageCases({script,nativePage=false,onTree,visitor=false}={}){
 const frames=[];
 // Native reading decoration uses a MutationObserver followed by a zero-delay
 // timer. Capture its settled DOM, not an arbitrary intermediate event turn.
 const settle=async()=>{await tick();if(visitor)for(let pass=0;pass<2;pass++){await new Promise(resolve=>setTimeout(resolve,0));await tick();}};
 async function fixture(language,suffix=''){
  const errors=[],calls=[],console=new VirtualConsole();console.on('jsdomError',error=>errors.push(String(error)));
  const dom=new JSDOM(html,{url:'https://guide.example/move.html'+suffix,runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console}),w=dom.window,d=w.document;
  w.localStorage.setItem('siteLanguage',language);w.HTMLElement.prototype.scrollIntoView=function(){};
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){if(this.open){this.open=false;this.dispatchEvent(new w.Event('close'));}};
  w.fetch=()=>{throw Error('Move replay must not call a remote service');};w.JapanStartAccount={saveItem:item=>calls.push({save:JSON.parse(JSON.stringify(item))}),removeItem:(type,key)=>calls.push({remove:{type,key}})};
  w.addEventListener('error',event=>errors.push(String(event.error)));
  runBrowserScript('Date=class extends Date{constructor(...args){if(args.length)super(...args);else super("2026-11-06T12:00:00Z");}static now(){return 1793966400000;}}',dom.getInternalVMContext());
  for(const source of [nativePage?originalPreferences:preferences,...dependencies,study,...(nativePage?oldGuide:[]),nativePage?native:script,...(nativePage?[landing]:[]),...(visitor?[visitorSource]:[])])runBrowserScript(source,dom.getInternalVMContext());
  await settle();
  const click=async selector=>{const target=d.querySelector(selector);if(!target)throw Error('Missing move replay control '+selector);target.click();await settle();};
  function record(step){
   const main=moveContentTree(d.querySelector('main').innerHTML),dialog=moveContentTree(d.getElementById('institutionDialog').innerHTML);
   onTree?.({language,suffix,step,main,dialog});
   frames.push({language,suffix,step,main:digest(main),dialog:digest(dialog),open:d.getElementById('institutionDialog').open,
    sections:Object.fromEntries(['goalOptions','studyOptions','workEmptyBox','moveResult','institutionFilters','institutionGrid','requirementsBox','workPathResult','arrivalChecklistBox','studentLifeContent'].map(id=>[id,digest(moveContentTree(d.getElementById(id).innerHTML))])),
    controls:[...d.querySelectorAll('main input,main select,#institutionDialog button')].map(node=>({tag:node.localName,id:node.id,type:node.type,value:node.value,checked:node.checked,disabled:node.disabled,selection:node.localName==='input'?[node.selectionStart,node.selectionEnd]:null})),
    focus:{tag:d.activeElement?.localName,id:d.activeElement?.id,key:d.activeElement?.getAttribute('data-institution-focus'),check:d.activeElement?.getAttribute('data-arrival-check')},
    url:w.location.pathname+w.location.search+w.location.hash,
    storage:Object.fromEntries(['jsgSelectedStudyOption','japanFavoriteInstitutions','jsgArrivalChecklistV1'].map(key=>[key,JSON.parse(w.localStorage.getItem(key)||'null')])),calls:JSON.parse(JSON.stringify(calls))});
  }
  const input=async(value,composing=false)=>{const node=d.getElementById('institutionSearchInput');node.focus();node.value=value;node.setSelectionRange(value.length,value.length);node.dispatchEvent(new w.InputEvent('input',{bubbles:true,isComposing:composing}));await settle();};
  const change=async(id,value)=>{const node=d.getElementById(id);node.focus();node.value=value;node.dispatchEvent(new w.Event('change',{bubbles:true}));await settle();};
  return{w,d,click,record,input,change,async close(){w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));w.close();await tick();if(errors.length)throw Error(errors.join('\n'));}};
 }
 for(const language of ['ru','en','jp']){
  const f=await fixture(language);
  try{
   f.record('initial');await f.click('#startGoalBtn');f.record('choose-path');await f.click('[data-goal="study"]');f.record('study');
   await f.click('[data-study="language"]');f.record('language');
   await f.click('#requirementsToggleBtn');await f.click('[data-requirement-index="2"]');f.record('requirement-selected');
   await f.input('Ky');f.record('search');await f.input('京都',true);f.record('composing');f.d.getElementById('institutionSearchInput').dispatchEvent(new f.w.CompositionEvent('compositionend',{bubbles:true}));await settle();f.record('composition-end');
   await f.click('#institutionResetFilters');await f.change('institutionCitySelect','kyoto');await f.change('institutionSortSelect','name');f.record('city-sort');
   const details=f.d.querySelector('[data-institution-toggle]');await f.click(`[data-institution-id="${details.dataset.institutionId}"]`);f.record('dialog');
   await f.click('#institutionDialog [data-select-study-index]');f.record('selected');await f.click('#institutionDialog [data-favorite-index]');f.record('favorite');await f.click('#institutionDialog [data-favorite-index]');f.record('favorite-removed');
   await f.click('#institutionDialog [data-institution-close]');f.record('dialog-closed');
   const advanced=f.d.getElementById('institutionAdvanced');advanced.open=true;await settle();await f.click('[data-filter-group="level"][data-filter-value="n2"]');f.record('advanced-filter');
   await f.click('#institutionResetFilters');await f.click('[data-study="university"]');await f.click('#institutionTeachingEnglish');f.record('english');
   await f.change('institutionCitySelect','kyoto');f.record('english-kyoto');await f.click('#institutionTeaching-both');f.record('both');
   await f.click('#backToStudyBtn');f.record('back');f.w.appI18n.changeLanguage(language==='jp'?'en':'jp');await settle();f.record('hidden-locale');
   await f.click('[data-goal="work"]');f.record('work');
   for(const path of ['baito','ssw','career']){await f.click(`[data-work-path="${path}"]`);f.record(path);await f.click('.work-expand-card-button');await f.click('.work-checklist-button');f.record(path+'-open-check');}
   f.w.appI18n.changeLanguage(language);await settle();f.record('work-locale');
   await f.click('[data-move-arrival="zairyu-card"]');await f.click('[data-move-arrival="address-registration"]');f.record('preview-checks');await f.click('#studentLifeToggle');f.record('student-open');
   await f.click('[data-arrival-check="health-insurance"]');f.record('full-check');
   for(const tab of ['arrival','cityhall','workpermit','mynumber','pension','parttime','housing','useful']){await f.click(`[data-student-tab="${tab}"]`);f.record('student-'+tab);}
   await f.click('[data-arrival-reset]');f.record('arrival-reset');await f.click('#studentLifeToggle');f.record('student-close');
   f.w.appI18n.changeLanguage(language==='en'?'ru':'en');await settle();f.record('closed-student-locale');await f.click('#studentLifeToggle');f.record('student-reopen');
   f.w.history.replaceState(null,'','#study');f.w.dispatchEvent(new f.w.HashChangeEvent('hashchange'));await settle();f.record('hash-study');
  }finally{await f.close();}
  for(const suffix of ['?path=university&teaching=english&city=kyoto&school=university-11#study','?path=language-university&teaching=english&city=kyoto&school=language-5#study','?path=college&teaching=japanese&city=beppu#study']){
   const direct=await fixture(language,suffix);try{direct.record('direct');}finally{await direct.close();}
  }
 }
 return frames;
}
