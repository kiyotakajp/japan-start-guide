import {tick} from './account-planner-fixture.js';
export function statusSemantic(node){if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;return[node.localName,[...node.attributes].filter(a=>!(node.hasAttribute('data-account-status-owned')&&['data-account-status-owned','data-summary-root'].includes(a.name))).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en')),...[...node.childNodes].map(statusSemantic).filter(value=>value!==null)];}
export function statusScenario(kind) {
 const hold={release:null,path:kind==='initial-auth-loading'?'/api/auth/me':kind==='plans-loading'?'/api/budget-plans':null};
 return {
  options:{signedIn:kind!=='guest',failLoad:kind.startsWith('retry-')||kind==='load-failed',fixedNow:'2026-11-05T03:00:00Z',plainReadings:true,beforeStart(w){const original=w.fetch;w.fetch=async(path,options)=>{if(path===hold.path)await new Promise(done=>{hold.release=done;});return original(path,options);};}},
  async configure(ctx,language){const{w,document:d}=ctx;w.testAccount.changeLanguage(language);if(kind.startsWith('retry-')){if(kind==='retry-loading')hold.path='/api/budget-plans';if(kind==='retry-succeeded')ctx.retry();d.getElementById('retryAccountBtn').click();await tick();}await tick();if(ctx.calls.some(row=>['POST','PATCH','DELETE'].includes(row.method??'')))throw Error('Control state must not write');},
  async release(){hold.path=null;hold.release?.();await tick();}
 };
}
