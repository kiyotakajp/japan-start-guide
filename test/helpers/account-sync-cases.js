import {JSDOM} from 'jsdom';
import {createHash} from 'node:crypto';
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const accountNoticeSemantic=node=>!node?null:node.nodeType===3?node.textContent.trim()?node.textContent:null:node.nodeType!==1?null:[node.localName,[...node.attributes].map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en')),...[...node.childNodes].map(accountNoticeSemantic).filter(value=>value!==null)];
/** Same native matrix captured before replacement. No ownership metadata or
 * response, node, request, or result fields are discarded for comparison. */
export async function accountSyncCases(initialize){
 function fixture(language,auth,respond,notice){
  const dom=new JSDOM('<!doctype html><body></body>',{url:'https://guide.example/',runScripts:'outside-only'}),w=dom.window,calls=[];let lang=language;
  w.appI18n={getLanguage:()=>lang};w.fetch=async(path,options={})=>{calls.push({path,options:JSON.parse(JSON.stringify(options))});if(path==='/api/auth/me'){if(auth==='network')throw Error('Synthetic auth offline');return{ok:auth!=='denied',json:async()=>({csrfToken:auth==='empty'?'':'synthetic-only'})};}return respond(path,options,calls);};
  initialize(w,notice);return{dom,w,calls,language:value=>{lang=value;w.dispatchEvent(new w.Event('languageChanged'));},close:()=>{w.dispatchEvent(new w.PageTransitionEvent('pagehide'));dom.window.close();}};
 }
 const cases=[],frames=[];let api;
 const item={itemType:'route',itemKey:'personal:travel',title:'Synthetic trip',metadata:{answers:{goal:'travel'}}},prior={id:'synthetic-route',...item},checklist=[{title:'Synthetic preparation',completed:false}];
 for(const language of ['ru','en','jp'])for(const auth of ['ok','denied','empty','network'])for(const outcome of ['success','limit','conflict','bad-json','network'])for(const method of ['saveItem','saveChecklistItems','removeItem','saveConfirmedTrip']){
  const f=fixture(language,auth,async()=>{if(outcome==='network')throw Error('Synthetic write offline');return{ok:outcome==='success',json:async()=>{if(outcome==='bad-json')throw Error('Synthetic malformed JSON');return{error:{code:outcome==='limit'?'SAVED_LIMIT_REACHED':outcome==='conflict'?'SAVED_ROUTE_CONFLICT':'OTHER'}};}};},auth==='ok'&&outcome==='limit'&&method!=='saveConfirmedTrip');
  try{
   const ready=await f.w.JapanStartAccount.ready;api??={keys:Object.keys(f.w.JapanStartAccount),frozen:Object.isFrozen(f.w.JapanStartAccount),arities:Object.fromEntries(Object.entries(f.w.JapanStartAccount).filter(([,value])=>typeof value==='function').map(([key,value])=>[key,value.length]))};
   const before=JSON.stringify([item,prior,checklist]);let result;
   try{result=await (method==='saveItem'?f.w.JapanStartAccount.saveItem(item):method==='saveChecklistItems'?f.w.JapanStartAccount.saveChecklistItems(checklist):method==='removeItem'?f.w.JapanStartAccount.removeItem('route','personal:travel / ?'):f.w.JapanStartAccount.saveConfirmedTrip(item,prior));}catch(error){result={throws:error.message};}
   if(JSON.stringify([item,prior,checklist])!==before)throw Error('Writer mutated input');
   cases.push({language,auth,outcome,method,ready,result,calls:f.calls,notice:digest(accountNoticeSemantic(f.w.document.querySelector('.account-sync-notice')))});
  }finally{f.close();}
 }
 for(const language of ['ru','en','jp'])for(const kind of ['found-first','found-later','repeat-cursor','missing','read-failed','bad-json','network']){
  let reads=0;const f=fixture(language,'ok',async()=>{reads++;if(kind==='network')throw Error('Synthetic read offline');return{ok:kind!=='read-failed',json:async()=>{if(kind==='bad-json')throw Error('Synthetic malformed JSON');return{savedItems:kind==='found-first'||kind==='found-later'&&reads===2?[prior]:[],nextCursor:kind==='found-later'&&reads===1?'older / ?':kind==='repeat-cursor'?'same':null};}};},false);
  try{let result;try{result=await f.w.JapanStartAccount.findPersonalRoute('travel');}catch(error){result={throws:error.message};}cases.push({language,method:'findPersonalRoute',kind,result,calls:f.calls});}finally{f.close();}
 }
 for(const language of ['ru','en','jp']){
  const f=fixture(language,'ok',async()=>({ok:false,json:async()=>({error:{code:'SAVED_LIMIT_REACHED'}})}),true);
  try{
   const d=f.w.document,record=step=>{const notice=d.querySelector('.account-sync-notice');frames.push({language,step,html:digest(accountNoticeSemantic(notice)),count:d.querySelectorAll('.account-sync-notice').length,parent:notice?.parentElement?.id||notice?.parentElement?.localName||null});};
   await f.w.JapanStartAccount.saveItem(item);record('body-limit');for(const lang of ['en','jp','ru']){f.language(lang);record('language-'+lang);}
   const dialog=d.createElement('dialog');dialog.id='native-dialog';dialog.setAttribute('open','');d.body.append(dialog);record('modal-open-before-refresh');f.language(language);record('modal-refresh');
   await f.w.JapanStartAccount.saveItem(item);record('repeated-limit');dialog.removeAttribute('open');dialog.dispatchEvent(new f.w.Event('close'));record('modal-closed');
   d.querySelector('.account-sync-notice button').click();record('dismissed');f.language(language);record('dismissed-language');await f.w.JapanStartAccount.saveItem(item);record('shown-again');
  }finally{f.close();}
 }
 return JSON.parse(JSON.stringify({api,cases,frames}));
}
