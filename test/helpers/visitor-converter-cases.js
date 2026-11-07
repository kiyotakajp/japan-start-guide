import {readFile} from 'node:fs/promises';
import {runInContext} from 'node:vm';
import {JSDOM,VirtualConsole} from 'jsdom';
const read=path=>readFile(new URL('../../'+path,import.meta.url),'utf8');
const tick=async()=>{for(let i=0;i<3;i++)await new Promise(setImmediate);};
const tree=node=>node.nodeType===3?node.textContent.trim()?node.textContent:null:node.nodeType!==1?null:[node.localName,[...node.attributes].map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en')),...[...node.childNodes].map(tree).filter(value=>value!==null)];
/** Frozen classic source is executed independently of the replacement. Only
 * renderer module loading and request/clock/browser platform effects are ports;
 * every original visible node, attribute, control property and signal is kept. */
export async function visitorConverterCases({native=false}={}){
 const [source,runtime]=await Promise.all([read(native?'test/helpers/visitor-converter-native-source.txt':'assets/js/visitor-tools.js'),read('dist/client/assets/route-languages.js')]);
 const frames=[];
 for(const page of ['account','personal-route'])for(const language of ['ru','en','jp'])for(const outcome of ['success','stale','failure'])for(const denied of [false,true]){
  const errors=[],console=new VirtualConsole();for(const kind of ['error','warn','jsdomError'])console.on(kind,error=>errors.push(String(error)));
  const dom=new JSDOM('<!doctype html><html lang="'+(language==='jp'?'ja':language)+'"><body class="'+page+'-page"><main data-summary-root><button type="button" id="quote">Quote</button></main></body></html>',{url:'https://guide.example/'+page+'.html',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console}),w=dom.window,d=w.document;
  let currentLanguage=language,signals=0,complete;const calls=[],storage=w.localStorage;storage.setItem('unrelated-draft','keep');storage.setItem('siteLanguage',language);storage.setItem('jsg-currency-v1','RUB');
  if(denied)Object.defineProperty(w,'localStorage',{get(){throw new w.DOMException('Denied','SecurityError');}});
  w.appI18n={getLanguage:()=>currentLanguage};w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){if(this.open){this.open=false;this.dispatchEvent(new w.Event('close'));}};
  w.fetch=(url,options)=>{calls.push({url,credentials:options.credentials,method:options.method??null,body:options.body??null,signal:options.signal});return new Promise(resolve=>{complete=resolve;});};
  const open=(text='50,000–100,000 JPY')=>w.dispatchEvent(new w.CustomEvent('jsg:convert-yen',{detail:{text,trigger:d.getElementById('quote')}}));
  const emit=(node,event,bubbles=false)=>node.dispatchEvent(new w.Event(event,{bubbles}));
  const reply=async(result=outcome)=>{complete({ok:result!=='failure',json:async()=>({base:'JPY',rates:{USD:{rate:0.006,date:'2026-11-06'},RUB:{rate:0.5,date:'2026-11-06'}},stale:result==='stale'})});await tick();};
  const save=step=>{const dialog=d.getElementById('currencyConverter'),active=d.activeElement;frames.push({page,language,outcome,denied,step,dialog:dialog?tree(dialog):null,parent:dialog?.parentElement?.localName??null,controls:dialog?[...dialog.querySelectorAll('input,select,button')].map(node=>({tag:node.localName,name:node.name,type:node.type,value:node.value,defaultValue:node.defaultValue,checked:node.checked,defaultChecked:node.defaultChecked,disabled:node.disabled,readOnly:node.readOnly,valid:node.validity.valid,options:node.localName==='select'?[...node.options].map(option=>({value:option.value,selected:option.selected,defaultSelected:option.defaultSelected})):undefined})):[],focus:active?{tag:active.localName,id:active.id,name:active.getAttribute('name')}:null,storage:Object.fromEntries(Object.keys(storage).sort().map(key=>[key,storage.getItem(key)])),calls:calls.map(({signal,...call})=>({...call,aborted:signal.aborted})),signals,cache:w.JSGVisitorTools?.getRateState(),url:w.location.href});};
  try{
   runInContext('Date=class extends Date{constructor(...args){if(args.length)super(...args);else super("2026-11-06T12:00:00Z");}static now(){return 1793966400000;}}',dom.getInternalVMContext());
   runInContext(runtime,dom.getInternalVMContext());if(page==='account')w.JSGAccountReact=w.JSGRouteLanguages.housingReactRuntime;
   w.addEventListener('jsg:exchange-rates-updated',()=>signals++);runInContext(source,dom.getInternalVMContext());save('initial');
   const quote=d.getElementById('quote');quote.disabled=true;open();quote.disabled=false;open('100 USD');save('blocked');
   open();save('loading');open();save('coalesced');await reply();save('settled');
   const yen=d.querySelector('[name=yen]'),currency=d.querySelector('[name=currency]'),manual=d.querySelector('[type=checkbox]'),rate=d.querySelector('[name=rate]');
   yen.value='123456';emit(yen,'input');save('raw-yen');currency.value='USD';emit(currency,'change');save('currency');manual.checked=true;emit(manual,'change');save('manual');
   for(const value of ['', '0', '0.01234']){rate.value=value;emit(rate,'input');save('manual-rate-'+(value||'empty'));}
   rate.focus();currentLanguage=language==='jp'?'en':'jp';w.dispatchEvent(new w.Event('languageChanged'));save('locale-editing');currentLanguage=language;w.dispatchEvent(new w.Event('languageChanged'));save('locale-return');
   currency.value='RUB';emit(currency,'change');save('currency-resets-manual');
   d.querySelector('.visitor-close').click();save('close-focus');open('987654 JPY');save('reopen');w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:true}));save('bfcache');
   w.dispatchEvent(new w.Event('jsg:account-cleared'));save('account-clear');
   w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));save('retired');w.dispatchEvent(new w.Event('languageChanged'));open();w.JSGVisitorTools.requestRates(true);await tick();save('late-events');
   if(errors.length)throw Error(errors.join('\n'));
  }finally{w.close();}
 }
 return JSON.parse(JSON.stringify(frames));
}
