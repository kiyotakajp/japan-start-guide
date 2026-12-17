import {readStudyFixtureFile as read} from './study-budget-source.js';
import {browserFixtures,runBrowserScript as run} from './browser-fixtures.js';
import {JSDOM,VirtualConsole} from 'jsdom';
import {createContext} from 'node:vm';
import {createHash} from 'node:crypto';
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex'),pages=browserFixtures(),html=await read(new URL('../../personal-route.html',import.meta.url),'utf8');
const excluded=new Set(['theme-init.js','account-sync.js','site-ui.js','visitor-tools.js']),scripts=await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match=>match[1]).filter(path=>!excluded.has(path.split('/').pop())).map(path=>read(new URL('../../'+(path.startsWith('/react-assets/')?path.replace('/react-assets/','dist/client/'):path),import.meta.url),'utf8')));
const names=['guide-catalog','institution-data','college-data','school-fees','school-profiles','study-plan','tuition-estimate','school-compare'],modelScripts=await Promise.all(names.map(name=>read(new URL('../../assets/js/'+name+'.js',import.meta.url),'utf8')));
export const comparisonTick=async()=>{for(let i=0;i<4;i++)await new Promise(setImmediate);};
const state={city:'Kyoto',school:'language-0',start:'2027-04',months:24,rent:41000,living:64000,flight:100000,setup:150000,reserve:15,funds:1500000};
// Both snapshots include savings calculated from the month of the original capture.
const capturedAt = Date.parse('2026-11-05T03:00:00Z');
function comparisonDate(NativeDate) {
 return class extends NativeDate {
  constructor(...args) { super(...(args.length ? args : [capturedAt])); }
  static now() { return capturedAt; }
 };
}
export async function comparisonModels(){
 const dom=new JSDOM('<main><section class="study-plan"></section></main>'),d=dom.window.document,root=createContext({document:d,Date:comparisonDate(Date)}),records=[];
 try{await comparisonTick();modelScripts.forEach(source=>run(source,root));let actions,packet;root.JSGRouteLanguages={createSchoolComparisonHost(result){const host=d.createElement('section');host.className='school-compare';result.querySelector('.study-plan').before(host);return host;},mountSchoolComparison(_host,value){actions=value;return{active:()=>true,update(value){packet=value;}};},resultCatalogueFor:()=>null};
  const amounts={rent:41000,living:64000,flight:100000,setup:150000,reserve:15},quote={status:'available',total:1890000};
  for(const key of Object.keys(amounts))for(const value of [null,'',false,-1,0,'0',' 41000 ',1.5,100000001,'wrong']){const input={...amounts,[key]:value},before=JSON.stringify(input),output=root.JSGSchoolCompare.estimate(state,input,quote);if(before!==JSON.stringify(input))throw Error('Estimate changed input');records.push({kind:'estimate',key,value,result:hash(output)});}
  for(const status of ['available','reference','unsupported','date','schedule'])for(const total of [null,0,1890000])records.push({kind:'quote',status,total,result:hash(root.JSGSchoolCompare.estimate(state,amounts,{status,total}))});
  const all=root.JSGStudyPlan.schools(root.JSGGuideCatalog);
  for(const language of ['ru','en','jp'])for(const city of ['Kyoto','Tokyo','Osaka','Fukuoka','Hiroshima','Sendai'])for(const months of [12,24])for(const start of ['2027-04','']){
   root.JSGSchoolCompare.reset();for(const host of d.querySelectorAll('.school-compare'))host.remove();const current={...state,city,months,start},before=JSON.stringify(current);root.JSGSchoolCompare.mount(d.querySelector('main'),()=>current,()=>{throw Error('Model inspection must not choose');},language);
   const local=all.filter(school=>root.JSGGuideCatalog.schoolCities(school).includes(city)).slice(0,3);for(const school of local)actions.toggle(school.id,true);actions.expand();
   records.push({kind:'packet',language,city,months,start,step:'initial',result:hash(packet)});
   for(const school of local)for(const option of packet.cards.find(card=>card.id===school.id)?.options??[]){actions.programme(school.id,option.id);records.push({kind:'packet',language,city,months,start,step:school.id+'/'+option.id,result:hash(packet)});}
   if(before!==JSON.stringify(current))throw Error('Inspection changed canonical state');
  }
  return records;
 }finally{dom.window.close();}
}
function semantic(node){if(!node)return null;if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;return[node.localName,[...node.attributes].map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en')),...[...node.childNodes].map(semantic).filter(value=>value!==null)];}
export async function comparisonFixture(language){
 const errors=[],console=new VirtualConsole();console.on('jsdomError',error=>errors.push(error));const dom=pages.track(new JSDOM(html,{url:'https://guide.example/personal-route.html#result',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console})),w=dom.window,d=w.document;
 const answers={goal:'study',city:'kyoto',age:'20-29',education:'bachelor',japanese:'n3',experience:'none',companions:'solo',budget:1500000,targetDate:'2027-04',studyTarget:'language',languagePath:'school',careerPlan:{enabled:false},studyPlan:{version:2,school:'',confirmed:false,city:'Kyoto',months:24,start:'2027-04',tuition:null,rent:41000,living:64000,flight:100000,setup:150000,funds:1500000,reserve:15,housing:'dorm',continuation:{enabled:false}}};
 w.Date=comparisonDate(w.Date);
 w.localStorage.setItem('siteLanguage',language);w.localStorage.setItem('jsgPersonalRouteResultV1',JSON.stringify(answers));w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=()=>{};w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};w.addEventListener('error',event=>errors.push(event.error));scripts.forEach(source=>run(source,dom.getInternalVMContext()));await comparisonTick();w.JSGRouteFlow.goPage('school');
 const change=(key,value)=>{const field=d.querySelector('[data-compare-focus="'+key+'"]');if(!field)throw Error('Missing comparison control '+key);field.value=value;field.dispatchEvent(new w.Event('change',{bubbles:true}));};
 const snapshot=step=>{const host=d.querySelector('#schoolCompare');return{language,step,html:hash(semantic(host)),fields:[...host.querySelectorAll('input,select,button')].map(el=>({tag:el.localName,key:el.dataset.compareFocus??el.dataset.compareChoose??null,value:el.value,disabled:el.disabled,invalid:el.getAttribute('aria-invalid')})),details:[...host.querySelectorAll('details')].map(el=>({text:el.querySelector('summary')?.textContent,open:el.open})),focus:d.activeElement?.dataset.compareFocus??d.activeElement?.id??null,answers:hash(w.localStorage.getItem('jsgPersonalRouteResultV1')),page:d.querySelector('#routeResult')?.dataset.flowPage,actualLanguage:d.documentElement.lang};};
 return{w,d,errors,change,snapshot};
}
export function comparisonSteps(f,check){
 check('initial');for(const[index,id]of ['language-0','language-10','language-5'].entries()){f.change('add',id);check('add-'+index);}f.d.querySelector('[data-compare-focus="open"]').click();check('open');
 for(const[id,option]of [['language-0','isi-kyoto'],['language-10','arc-kyoto'],['language-5','minsai-reference-academic']])f.change('programme-'+id,option);check('programmes');
 f.d.querySelector('.compare-school-details').open=true;f.d.querySelector('[data-compare-focus="expense-rent"]').focus();f.change('expense-rent','60000');check('expense');f.change('expense-flight','');check('invalid');f.change('expense-flight','0');check('zero');f.change('expense-reserve','101');check('invalid-reserve');f.change('expense-reserve','15');f.change('expense-flight','80000');check('restored');
 f.d.querySelector('[data-compare-choose="language-0"]').click();check('official-choice');f.w.JSGRouteFlow.goPage('school');f.d.querySelector('[data-compare-choose="language-5"]').click();check('reference-choice');
}
export const closeComparisonFixtures=()=>pages.closeAll();
