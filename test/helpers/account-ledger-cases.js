import {tick} from './account-planner-fixture.js';
export const accountLedgerKinds=['default','no-plan','zero-goal','goal-complete','over-goal','negative-balance','no-entries','expense-only','search-no-match','filter-income','filter-saving','other-currency','new-plan-editor','locked-plan-editor','unlocked-plan-editor','unsafe-category','mixed-categories','ledger-partial-sample'];
export function ledgerSemantic(node){
 if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;
 const attrs=Array.from(node.attributes).filter(a=>!['selected','checked','value','data-account-ledger-owned'].includes(a.name)&&!(a.name==='data-summary-root'&&node.hasAttribute('data-account-ledger-owned'))).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en'));
 const field=['INPUT','SELECT','TEXTAREA','PROGRESS'].includes(node.tagName)?[{value:node.value,disabled:node.disabled??false,required:node.required??false,readOnly:node.readOnly??false,checked:['checkbox','radio'].includes(node.type)?node.checked:undefined}]:[];
 return[node.localName,attrs,...field,...Array.from(node.childNodes,ledgerSemantic).filter(row=>row!==null)];
}
export async function configureAccountLedger(ctx,kind,language){
 const{w,document:d}=ctx,state=w.testAccount.state,plan=state.plans[0];
  if(kind==='no-plan'){state.plans=[];state.entries=[];state.selectedPlanId=null;}
  if(kind==='zero-goal')plan.targetAmount=0;
  if(kind==='goal-complete')plan.savedTotal=plan.targetAmount;
  if(kind==='over-goal')plan.savedTotal=plan.targetAmount+100000;
  if(kind==='negative-balance')plan.expenseTotal=150000;
  if(kind==='no-entries')state.entries=[];
  if(kind==='expense-only')state.entries=state.entries.filter(row=>row.entryType==='expense');
  if(kind==='other-currency')plan.currency='USD';
  if(kind==='unlocked-plan-editor')Object.assign(plan,{incomeTotal:0,expenseTotal:0,savedTotal:0});
  if(kind==='unsafe-category')state.entries[0].category='<img src=x onerror=alert(1)>';
  if(kind==='mixed-categories')state.entries.push({id:'ledger-expense-2',entryType:'expense',amount:10000,category:'Food',note:'Synthetic only',occurredOn:'2026-11-01'},{id:'ledger-expense-3',entryType:'expense',amount:20000,category:'Жильё',note:'',occurredOn:'2026-11-02'});
  if(kind==='ledger-partial-sample'){plan.expenseTotal=900000;plan.incomeTotal=1000000;state.entries=state.entries.slice(0,1);}
  w.testAccount.changeLanguage(language);w.testAccount.renderAccount();w.testAccount.setPlannerView('budget');
  if(kind==='search-no-match'){const field=d.getElementById('entrySearch');field.value='No matching synthetic entry';field.dispatchEvent(new w.Event('input'));}
  if(['filter-income','filter-saving'].includes(kind)){const field=d.getElementById('entryFilter');field.value=kind.slice(7);field.dispatchEvent(new w.Event('change'));}
  if(['new-plan-editor','locked-plan-editor','unlocked-plan-editor'].includes(kind)){
   if(kind==='new-plan-editor')d.getElementById('newPlanBtn').click();else d.querySelector('#view-budget [data-edit-plan]').click();
  }
 await tick();
}
