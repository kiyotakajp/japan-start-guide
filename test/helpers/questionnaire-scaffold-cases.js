import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {JSDOM,VirtualConsole} from 'jsdom';
const node=n=>n.nodeType===3?{text:n.textContent}:n.nodeType===1?{tag:n.localName,attributes:[...n.attributes].map(a=>[a.name,a.value]).sort(([a],[b])=>a.localeCompare(b,'en')),children:[...n.childNodes].map(node)}:{type:n.nodeType};
const labels={ru:['Вопрос','из','Назад','Далее','Построить','Ответы на этом устройстве'],en:['Question','of','Back','Continue','Build','Answers stay on this device'],jp:['質問','/','戻る','次へ','作成','回答はこの端末に保存されます']};
export async function questionnaireScaffoldCases(runtime){
 const source=runtime??await readFile(new URL('../../dist/client/assets/route-languages.js',import.meta.url),'utf8'),layout=await readFile(new URL('../../assets/js/work-quiz-design.js',import.meta.url),'utf8'),frames=[];
 for(const language of ['ru','en','jp']){
  const errors=[],console=new VirtualConsole();console.on('error',v=>errors.push(String(v)));console.on('jsdomError',v=>errors.push(String(v)));
  const dom=new JSDOM('<main class="route-app" aria-busy="true"><section class="route-intro"></section><div class="route-progress-wrap" hidden></div><div id="routeStartup"></div><form hidden inert><div id="routeFormError" hidden></div><header class="route-step-heading" id="first"></header><header class="route-step-heading" id="second"></header><input name="draft" value="retain"><footer class="route-form-actions"><button>fallback</button></footer></form><section id="routeResult" hidden></section><aside id="sibling">keep</aside></main>',{url:'https://guide.example/personal-route.html?fixture=1#quiz',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console});
  const w=dom.window,d=w.document,calls=[],ids=new WeakMap();let serial=0;
  const identity=n=>n?(ids.has(n)?ids.get(n):(ids.set(n,++serial),serial)):null;
  const api=()=>w.JSGRouteLanguages,form=d.querySelector('form'),first=d.getElementById('first'),second=d.getElementById('second'),result=d.getElementById('routeResult');
  const copy=lang=>{const [question,of,back,next,build,resume]=labels[lang];return{question,of,back,next,build,resume};};
  const data=(lang=language)=>({language:lang,intro:{eyebrow:lang,title:'Japan <img src=x> 学費',text:'留学 827,500 ¥',privacy:'Explicit account save only'},validation:'required',login:'Sign in',failed:'failed'});
  const value=(question='workTarget',position=2,lang=language)=>({question,position,total:3,title:lang+' 学費 <img src=x>',hint:'留学・アルバイト',goal:lang+' Work',disabled:false,copy:copy(lang)});
  const record=step=>frames.push({language,step,dom:node(d.querySelector('main')),controls:[...d.querySelectorAll('input,button,select')].map(n=>({tag:n.localName,name:n.name,id:n.id,value:n.value,defaultValue:n.defaultValue,checked:n.checked,defaultChecked:n.defaultChecked,disabled:n.disabled,required:n.required,selectionStart:n.selectionStart,selectionEnd:n.selectionEnd,valid:n.validity.valid})),focus:d.activeElement?.id||d.activeElement?.getAttribute('name')||d.activeElement?.tagName,identity:Object.fromEntries(['#routeNext','#routeBack','.quiz-frame-controls','.quiz-resume','#routeStorageWarning','input[name=draft]'].map(s=>[s,identity(d.querySelector(s))])),calls:[...calls],storage:Object.fromEntries(Object.keys(w.localStorage).sort().map(k=>[k,w.localStorage.getItem(k)])),url:w.location.href});
  try{
   w.localStorage.setItem('unrelated','keep');w.eval(source);w.eval(layout);
   const shell=api().mountPlannerShell(form,result,data(),{onContinue:()=>calls.push('continue'),onReady:()=>calls.push('ready'),onRetire:()=>calls.push('shell-retired')});
   const frame=api().mountQuizFrame(form,{onNext:()=>calls.push('next'),onBack:()=>calls.push('back')});record('mounted');
   shell.loading(true);d.querySelector('[data-route-start-local]').focus();shell.storageWarning();record('warning-loading');
   const other=language==='jp'?'en':'jp';shell.localize(data(other));record('localized-warning');d.querySelector('[data-route-start-local]').click();shell.ready();record('ready');
   frame.update(first,value('goal',1));w.JSGWorkQuizDesign.update(form,'goal');record('goal');
   frame.update(second,value());w.JSGWorkQuizDesign.update(form,'workTarget');d.getElementById('routeNext').focus();record('work');
   frame.update(second,value('workTarget',2,other));record('localized-moved-note');
   d.getElementById('routeNext').click();d.getElementById('routeBack').click();record('actions');
   const draft=form.elements.draft;draft.value='private draft 日本';draft.focus();draft.setSelectionRange(2,6);frame.update(first,value('age',3));w.JSGWorkQuizDesign.update(form,'age');record('draft-and-placement');
   frame.hideResume();record('hidden-note');frame.update(first,{...value('age',3),disabled:true});d.getElementById('routeNext').click();record('disabled');
   frame.update(first,value('age',3));form.setAttribute('inert','');d.getElementById('routeNext').click();record('inert');form.removeAttribute('inert');form.hidden=true;d.getElementById('routeNext').click();frame.update(first,value('age',3));record('hidden-form');form.hidden=false;
   shell.notice('login');shell.storageWarning();record('login-notice');shell.error('<script>literal</script>');record('literal-error');shell.localize(data(language));record('localized-error');
   api().unmount(first);assert.equal(frame.update(first,value()),false);d.getElementById('routeNext').click();record('header-retired');
   frame.destroy();frame.destroy();record('frame-destroyed');shell.destroy();shell.destroy();record('all-destroyed');assert.deepEqual(errors,[]);
  }finally{api()?.unmountSummaries(d);w.close();}
 }
 return JSON.parse(JSON.stringify(frames));
}
