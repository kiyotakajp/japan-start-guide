import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {JSDOM,VirtualConsole} from 'jsdom';
const tree=n=>n.nodeType===3?{text:n.textContent}:n.nodeType===1?{tag:n.localName,attributes:[...n.attributes].map(a=>[a.name,a.value]).sort(([a],[b])=>a.localeCompare(b,'en')),children:[...n.childNodes].map(tree)}:{type:n.nodeType};
export async function resultLayoutCases(runtime){
 const source=runtime??await readFile(new URL('../../dist/client/assets/route-languages.js',import.meta.url),'utf8'),frames=[];
 for(const language of ['ru','en','jp']){
  const errors=[],console=new VirtualConsole();console.on('jsdomError',e=>errors.push(String(e)));console.on('error',e=>errors.push(String(e)));
  const dom=new JSDOM('<main><section id="result"><span>old</span></section></main>',{url:'https://guide.example/personal-route.html#result',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console}),w=dom.window,d=w.document,container=d.getElementById('result'),calls=[],ids=new WeakMap();let serial=0;
  const id=n=>n?(ids.has(n)?ids.get(n):(ids.set(n,++serial),serial)):null;
  let api,binding,feedback;
  const record=step=>frames.push({language,step,dom:tree(d.querySelector('main')),controls:[...d.querySelectorAll('input,select,button')].map(n=>({tag:n.localName,id:n.id,name:n.name,value:n.value,defaultValue:n.defaultValue,checked:n.checked,disabled:n.disabled,identity:id(n)})),focus:id(d.activeElement),calls:[...calls],feedback:feedback.snapshot()});
  try{
   w.eval(source);api=w.JSGRouteLanguages;feedback=api.createSaveFeedback();feedback.reset('study');
   const intro={language,copy:{resultKicker:'Route',scoreLabel:'Ready',scoreHint:'Estimate',why:'Why',nextActions:'Next',source:'Source'},recommendation:{title:language+' plan <img>',summary:'Dates',reasons:['Reason'],actions:[['Study','move.html#study']]},facts:Object.fromEntries(['date','city','budget','context'].map(k=>[k,{label:k,value:k==='budget'?'0 ¥':k}])),source:['Official','https://www.studyinjapan.go.jp/en/']};
   const save={language,copy:{saveAccount:'Save',restart:'Reset',login:'Login',localSaved:'Local',saving:'Saving',saveFailed:'Failed',accountSaved:'Saved'},success:{career:'Career',work:'Work',travel:'Trip'}};
   binding=api.mountResultShell(container,{introduction:intro,save},feedback,{onSave:()=>calls.push('save'),onRestart:()=>calls.push('reset')});record('mounted');
   const details=d.createElement('details');container.append(details);details.append(d.querySelector('.route-facts'));details.open=true;d.querySelector('[data-save-route]').focus();binding.updateFacts({city:'literal <script>',budget:'123 ¥'});record('moved-facts');
   const actions={editable:()=>true,onChoose:v=>calls.push(v),onJapanese:()=>calls.push('japanese'),onChange:()=>calls.push('field'),onPick:v=>calls.push(v.id)};
   binding.studyOptions({kind:'choice',language},actions);record('study-choice');d.querySelector('[data-result-study-options] button').click();record('study-action');
   binding.studyOptions({kind:'english',language,answers:{goal:'study',studyTeaching:'both',city:'any'},catalogue:[],schoolNames:{}},actions);record('english');d.querySelector('[data-result-study-options] button').click();record('japanese-action');
   const advice={kind:'optional',disabled:false,title:'Prepare',target:null,warning:null,explanation:null,lead:'Choose',details:['More'],detailsLabel:'Details',actions:[{value:'school',title:'School',primary:true,pressed:false}],status:null,links:[{title:'Official',url:'https://school.example/'}]};
   binding.preparationAdvice({language,advice},actions);const target=d.querySelector('[data-result-language-advice]');details.append(target);target.querySelector('details').open=true;target.querySelector('button').click();record('moved-advice');
   binding.workPreparation({kind:'work',language,city:'',value:{field:'software',specialty:'any'},profile:{japanese:'n5'},rents:[],disabled:false},actions);const work=d.querySelector('[data-result-work-preparation]');work.open=true;work.classList.remove('flow-off');record('work');
   feedback.begin();target.querySelector('button').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));record('busy');feedback.finish('failed');record('failed');
   binding.workPreparation({kind:'none'},actions);binding.studyOptions({kind:'none'},actions);record('removed-options');
   const packet={language,city:'kyoto',anyCity:'Any',workTitle:'Work',canChoose:true,navigation:{path:'language',teaching:'japanese',city:'kyoto'},copy:Object.fromEntries(['title','alternative','note','none','work','move','open','city','otherCity','interest','days','long','fitsBudget','overBudget','unknown','travelCost','schoolCost','language','university','college'].map(k=>[k,k])),selection:{mode:'study',alternatives:false,items:[{kind:'school',id:'language-10',title:'Kyoto',type:'language',schoolName:'School',campusCity:'Kyoto',cityText:'Kyoto',hasFees:false,city:true,budget:null,range:null,href:'move.html#study'}]}};
   binding.catalogue(packet,{busy:()=>false,onChoose:id=>calls.push(id)});record('catalogue');binding.catalogue({...packet,city:'osaka'},{busy:()=>false,onChoose:id=>calls.push(id)});record('catalogue-replacement');binding.catalogue(null);record('catalogue-clear');
   binding.preparationAdvice({language,advice:{...advice,kind:'hidden'}},actions);d.querySelector('[data-restart-route]').click();record('hidden-advice');
   api.unmountSummaries(container);api.unmountSummaries(container);assert.equal(binding.updateFacts(null),false);feedback.begin();container.replaceChildren();record('retired-reset');assert.deepEqual(errors,[]);
  }finally{api?.unmountSummaries(d.documentElement);w.close();}
 }
 return JSON.parse(JSON.stringify(frames));
}
