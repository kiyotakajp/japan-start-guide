import {readFile} from 'node:fs/promises';
import {JSDOM,VirtualConsole} from 'jsdom';
import assert from 'node:assert/strict';
const tick=async()=>{for(let i=0;i<4;i++)await new Promise(setImmediate);await new Promise(resolve=>setTimeout(resolve,0));};
const tree=n=>n.nodeType===3?{text:n.textContent}:n.nodeType===1?{tag:n.localName,attributes:[...n.attributes].map(a=>[a.name,a.value]).sort(([a],[b])=>a.localeCompare(b,'en')),children:[...n.childNodes].map(tree)}:{type:n.nodeType};
export async function visitorEnhancementCases({source:override}={}){
 const read=p=>readFile(new URL('../../'+p,import.meta.url),'utf8'),[source,runtime]=await Promise.all([override??read('assets/js/visitor-tools.js'),read('dist/client/assets/route-languages.js')]),frames=[];
 for(const page of ['account','personal-route'])for(const initial of ['ru','en','jp']){
  const errors=[],console=new VirtualConsole();for(const type of ['error','warn','jsdomError'])console.on(type,e=>errors.push(String(e)));
  const dom=new JSDOM(`<html lang="${initial==='jp'?'ja':initial}"><body class="${page}-page"><main><strong id="price">50,000–100,000 JPY</strong><p id="terms">日本語 and 特定技能 / 専門学校.</p><select id="native-choice"><option value="ssw">特定技能</option><option value="school">専門学校</option></select><p class="saved-note">日本語 <b>10000 ¥</b></p><textarea>日本語</textarea><span contenteditable="true">日本語</span><section data-summary-root><strong>10000 ¥</strong><p>専門学校</p></section><p id="later">ordinary source</p></main></body></html>`,{url:'https://guide.example/'+page+'.html',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console}),w=dom.window,d=w.document;
  let language=initial,requests=0,complete;const identities=new WeakMap();let serial=0;const id=n=>n?(identities.has(n)?identities.get(n):(identities.set(n,++serial),serial)):null;
  w.appI18n={getLanguage:()=>language};w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};w.fetch=()=>{requests++;return new Promise(resolve=>{complete=resolve;});};
  const save=step=>{const dialog=d.querySelector('dialog');frames.push({page,initial,language,step,dom:tree(d.querySelector('main')),dialog:dialog?tree(dialog):null,controls:[...d.querySelectorAll('main input,main select,main button,main textarea')].map(n=>({tag:n.localName,id:n.id,name:n.name,value:n.value,defaultValue:n.defaultValue,disabled:n.disabled,identity:id(n),selectionStart:n.selectionStart,selectionEnd:n.selectionEnd,options:n.localName==='select'?[...n.options].map(o=>({text:o.textContent,value:o.value,selected:o.selected,defaultSelected:o.defaultSelected})):undefined})),focus:d.activeElement?.id||d.activeElement?.getAttribute('name')||d.activeElement?.localName,requests,url:w.location.href});};
  try{
   w.eval(runtime);if(page==='account')w.JSGAccountReact=w.JSGRouteLanguages.housingReactRuntime;w.eval(source);await tick();save('mounted');
   const draft=d.querySelector('textarea');draft.value='private raw 日本語';draft.focus();draft.setSelectionRange(2,8);const choice=d.getElementById('native-choice');choice.value='school';save('draft');
   for(const next of ['jp','en','ru']){language=next;w.dispatchEvent(new w.Event('languageChanged'));await tick();save('locale-'+next);}
   const button=d.querySelector('#price .visitor-price');button.click();save('opened-range');complete({ok:true,json:async()=>({base:'JPY',rates:{RUB:{rate:0.5,date:'2026-11-07'},USD:{rate:0.006,date:'2026-11-07'}}})});await tick();save('settled-rate');d.querySelector('.visitor-close').click();save('closed-focus');
   const price=d.getElementById('price');price.firstChild.textContent='900 JPY';await tick();save('updated-price');
   const holder=d.createElement('aside');d.querySelector('main').append(holder);holder.append(price);language='en';w.dispatchEvent(new w.Event('languageChanged'));await tick();save('adopted-price-parent');price.querySelector('button').click();save('adopted-quote');d.querySelector('.visitor-close').click();
   d.getElementById('later').textContent='在留カード and 国民健康保険';await tick();save('new-source-text');
   const term=d.querySelector('#later .visitor-term');term.textContent='user changed this node';await tick();save('external-source-edit');
   price.remove();await tick();save('removed-price');
   w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:true}));save('bfcache');w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));save('retired');assert.deepEqual(errors,[]);
  }finally{w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));w.close();}
 }
 return JSON.parse(JSON.stringify(frames));
}
