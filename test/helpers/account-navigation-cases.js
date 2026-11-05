import {tick,addPersonalRoute} from './account-planner-fixture.js';
export function navigationSemantic(node) {
 if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;
 if(node.nodeType!==1)return null;
 const attrs=[...node.attributes].filter(a=>!['selected','checked','value'].includes(a.name)&&!(node.hasAttribute('data-account-navigation-owned')&&['data-account-navigation-owned','data-summary-root'].includes(a.name))).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en'));
 const field=['INPUT','SELECT'].includes(node.tagName)?[{value:node.value,disabled:node.disabled??false,required:node.required??false}]:[];
 return[node.localName,attrs,...field,...[...node.childNodes].map(navigationSemantic).filter(value=>value!==null)];
}
export function navigationOptions(kind){return{signedIn:kind!=='guest',failLoad:kind==='failed-load',fixedNow:'2026-11-05T03:00:00Z',plainReadings:true};}
export async function configureNavigation(ctx,kind,language) {
 const{w,document:d}=ctx;w.testAccount.changeLanguage(language);
 if(['long-name','Japanese-name','unsafe-name'].includes(kind)){w.testAccount.state.user.displayName=kind==='long-name'?'Synthetic long display name for navigation':kind==='Japanese-name'?'在留カード':'<img src=x onerror=alert(1)>';w.testAccount.renderAccount();}
 if(kind==='arrived-overview'){const route=addPersonalRoute(ctx);route.arrivalState={enabled:true,arrivalDate:'2026-11-04',accommodationAddress:'',schoolAddress:'',contactNote:''};w.testAccount.renderAccount();}
 const views=['overview','budget','tasks','documents','housing','neighborhood','admissions','saved','profile'];
 if(!['guest','failed-load'].includes(kind))w.testAccount.setPlannerView(kind==='preparation-alias'?'preparation':kind==='invalid-view'?'unrecognized':kind.startsWith('notice-')?'budget':views.includes(kind)?kind:'overview');
 if(kind==='notice-plan')d.getElementById('newPlanBtn').click();
 if(kind==='notice-task'){w.testAccount.setPlannerView('tasks');d.querySelector('#checklistList .planner-task-actions button').click();}
 if(kind.startsWith('notice-'))w.showAccountNotice(w.accountT(kind==='notice-success'?'logoutSuccessNotice':'validationError'),kind!=='notice-success');
 await tick();if(ctx.calls.some(row=>['POST','PATCH','DELETE'].includes(row.method??'')))throw Error('Control state must not write: '+kind);
}
