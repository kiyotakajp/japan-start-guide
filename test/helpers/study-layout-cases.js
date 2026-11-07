import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {JSDOM,VirtualConsole} from 'jsdom';
const tree=n=>n.nodeType===3?{text:n.textContent}:n.nodeType===1?{tag:n.localName,attributes:[...n.attributes].map(a=>[a.name,a.value]).sort(([a],[b])=>a.localeCompare(b,'en')),children:[...n.childNodes].map(tree)}:{type:n.nodeType};
export async function studyLayoutCases(runtime){
 const source=runtime??await readFile(new URL('../../dist/client/assets/route-languages.js',import.meta.url),'utf8'),frames=[];
 for(const language of ['ru','en','jp'])for(const residence of [false,true]){
  const errors=[],console=new VirtualConsole();console.on('error',v=>errors.push(String(v)));console.on('jsdomError',v=>errors.push(String(v)));
  const dom=new JSDOM(`<html lang="${language==='jp'?'ja':language}"><body><main><div class="route-result-grid"></div><aside id="adoption">keep</aside></main></body></html>`,{url:'https://guide.example/personal-route.html?layout=1#result',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console}),w=dom.window,d=w.document,calls=[],identities=new WeakMap();let serial=0;
  const id=node=>node?(identities.has(node)?identities.get(node):(identities.set(node,++serial),serial)):null;
  const copy=Object.fromEntries(['selected','school','title','intro','basic','expenses','housing','courseNote','schoolLink','estimate','setupNote','source','feesSource','disclaimer','print','saveNote'].map(key=>[key,language+' '+key+' 留学 <img src=x>']));copy.housingOptions=['Dorm','Share','Apartment','Other'];
  const packet={language,housing:'dorm',copy,residence:residence?{label:language+' Residence',follow:'Follow campus',value:'Kyoto',options:[{value:'Kyoto',label:'Kyoto'},{value:'Tokyo',label:'Tokyo'}]}:null};
  let shell,api,raw;
  const record=(step,extra={})=>frames.push({language,residence,step,dom:tree(d.querySelector('main')),controls:[...d.querySelectorAll('input,select,button')].map(n=>({tag:n.localName,id:n.id,name:n.name,value:n.value,defaultValue:n.defaultValue,disabled:n.disabled,required:n.required,selectionStart:n.selectionStart,selectionEnd:n.selectionEnd,valid:n.validity.valid})),identity:Object.fromEntries(['.study-plan','.study-config','[name=housing]','[name=residenceCity]','.study-school-link','.study-tools','[name=nativeDraft]'].map(s=>[s,id(d.querySelector(s))])),focus:d.activeElement?.id||d.activeElement?.getAttribute('name')||d.activeElement?.tagName,calls:[...calls],url:w.location.href,...extra});
  try{
   w.eval(source);api=w.JSGRouteLanguages;w.print=()=>calls.push('print');shell=api.mountStudyPlanShell(d.querySelector('main'),packet);shell.onRetire(()=>calls.push('retired'));record('mounted',{keys:Object.keys(shell)});
   shell.update({chosen:true,confirmed:true});record('confirmed');
   raw=d.createElement('input');raw.name='nativeDraft';raw.value='private draft 日本';shell.form.append(raw);raw.focus();raw.setSelectionRange(2,6);shell.form.elements.housing.value='apartment';if(residence)shell.form.elements.residenceCity.value='Tokyo';record('draft');
   shell.form.querySelectorAll('fieldset')[1].append(shell.form.elements.housing.closest('label'));shell.basicTitle('<img src=x> live');shell.update({chosen:true,confirmed:true});record('moved-label');
   d.getElementById('adoption').append(d.querySelector('.study-school-link'));shell.schoolLink({href:'https://school.example/course?intake=2027',label:'<script>literal</script>',visible:true});record('safe-moved-link');
   for(const href of ['javascript:alert(1)','//other.example/course','https://school.example/\ncourse']){shell.schoolLink({href,label:'blocked',visible:true});record('blocked-link-'+frames.length);}
   const before=d.querySelector('main').innerHTML;assert.throws(()=>shell.update({chosen:true}));assert.equal(d.querySelector('main').innerHTML,before);record('invalid-snapshot');
   const tools=d.querySelector('.study-tools'),print=tools.querySelector('button');d.getElementById('adoption').append(tools);tools.setAttribute('inert','');print.click();record('inert-print');tools.removeAttribute('inert');print.click();record('print');
   const submit=new w.Event('submit',{cancelable:true});record('submit',{dispatchAllowed:shell.form.dispatchEvent(submit),prevented:submit.defaultPrevented});
   shell.update({chosen:true,confirmed:false});print.click();record('unconfirmed');
   api.unmountSummaries(d.querySelector('main'));api.unmountSummaries(d.querySelector('main'));d.querySelector('main').replaceChildren();record('retired-reset',{active:shell.active(),lateUpdate:shell.update(null),lateLink:shell.schoolLink(null),rawValue:raw.value});assert.deepEqual(errors,[]);
  }finally{api?.unmountSummaries(d.documentElement);w.close();}
 }
 return JSON.parse(JSON.stringify(frames));
}
