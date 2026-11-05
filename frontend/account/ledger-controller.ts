import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {GoalCard,BudgetCaption,BudgetChooser,BudgetStats,EntryPanel,SpendingPanel,HistoryPanel,PlanEditor} from './LedgerPanels';
import {emptyPlan,emptyEntry,planDraft,decodePlan,decodeEntry,lockedCurrency,spending,milestones,confirmsPlan,confirmsEntry} from './ledger-model';
import {ledgerDownloads} from './ledger-download';
import type {AccountLedger,LedgerState,LedgerPorts,LedgerUi,LedgerRead,LedgerPresentation,LedgerActions,PlanDraft} from './ledger-contract';
type BrowserWindow=Window & typeof globalThis;
const owners=new WeakMap<Document,AccountLedger>();
const emptyState=():LedgerState=>({user:null,plans:[],selectedPlanId:null,entries:[],savedItems:[],savedCursor:null,savedLoading:false,checklistItems:[],planFormMode:'edit'});
const object=(value:unknown):value is Record<string,unknown>=>Boolean(value)&&typeof value==='object'&&!Array.isArray(value);
const planKeys=['name','planType','currency','targetAmount','startDate','targetDate'] as const,entryKeys=['entryType','amount','category','occurredOn','note'] as const;
/** Real JSX owns each retained, non-overlapping ledger host. The surrounding
 * shell/other React panels and the one authoritative account state stay intact. */
export function createAccountLedger(doc:Document,win:BrowserWindow,ports:LedgerPorts):AccountLedger{
 if(doc!==win.document)throw Error('Cannot bind ledger to another document');const previous=owners.get(doc);if(previous)return previous;
 let retired=false,prepared=false,owner:string|null=null,epoch=0,revision=0,accountRead=0,entryRead=0,switchVersion=0;
 const pendingEntries=new Set<string>(),roots=new Map<string,{host:HTMLElement;root:Root}>(),downloads=ledgerDownloads(doc,win);
 const ui:LedgerUi={plan:emptyPlan(),entry:emptyEntry(''),editorId:null,editorVersion:0,planBusy:false,entryBusy:false,switching:false,pendingPlan:'',filter:'all',search:'',milestone:null,milestonePlan:null,deleting:new Set()};
 const state=()=>{try{return ports.state();}catch{return null;}},active=()=>!retired&&win.document===doc;
 const dialog=()=>doc.getElementById('planDialog') as HTMLDialogElement|null,selected=()=>state()?.plans.find(row=>row.id===state()?.selectedPlanId)??null;
 const token=():LedgerRead=>({owner,epoch,revision,read:accountRead});
 const live=(value:LedgerRead)=>active()&&prepared&&Boolean(value.owner)&&owner===value.owner&&state()?.user?.id===value.owner&&epoch===value.epoch&&[...roots.values()].every(row=>row.host.isConnected);
 const readActive=(value:LedgerRead)=>live(value)&&value.read===accountRead&&value.revision===revision;
 function field(form:HTMLFormElement|null,key:string){const node=form?.elements.namedItem(key);return node instanceof win.HTMLInputElement||node instanceof win.HTMLSelectElement?node:null;}
 const form=(kind:'plan'|'entry')=>doc.getElementById(kind==='plan'?'planForm':'entryForm') as HTMLFormElement|null;
 function captureEditors(){for(const kind of ['plan','entry'] as const)for(const key of kind==='plan'?planKeys:entryKeys){const node=field(form(kind),key);if(node)Object.assign(ui[kind],{[key]:node.value});}const search=doc.getElementById('entrySearch') as HTMLInputElement|null,filter=doc.getElementById('entryFilter') as HTMLSelectElement|null;if(search)ui.search=search.value;if(filter)ui.filter=filter.value;}
 function enabled(node:HTMLElement,value:LedgerRead){if(!live(value)||node.ownerDocument!==doc||!node.isConnected||![...roots.values()].some(row=>row.host.contains(node))||node.matches(':disabled,[readonly]')||node.closest('[inert],fieldset[disabled]'))return false;if(node.closest('#planDialog')&&!dialog()?.open)return false;for(let parent:HTMLElement|null=node;parent;parent=parent.parentElement)if(parent.hidden&&parent.id!=='view-budget')return false;return true;}
 function reset(){epoch++;revision++;accountRead++;entryRead++;switchVersion++;owner=null;ui.editorVersion++;Object.assign(ui,{plan:emptyPlan(),entry:emptyEntry(prepared?ports.today():''),editorId:null,planBusy:false,entryBusy:false,switching:false,pendingPlan:'',filter:'all',search:'',milestone:null,milestonePlan:null});ui.deleting.clear();pendingEntries.clear();if(dialog()?.open)dialog()!.close();if(prepared&&active())paint(false);}
 function sync(){const current=state()?.user?.id??null;if(owner!==current){reset();owner=current;}}
 function report(error:unknown,value:LedgerRead){if(live(value))ports.notice(ports.error(error),true);}
 function paint(capture=true,seed=true,only?:readonly string[]){
  if(!prepared)return;if(capture)captureEditors();const current=owner&&state()?.user?.id===owner?state()!:emptyState(),plan=current.plans.find(row=>row.id===current.selectedPlanId)??null;
  ui.entryBusy=Boolean(plan&&pendingEntries.has(plan.id));
  if(seed&&!dialog()?.open){const isNew=current.planFormMode==='new'||!plan;ui.editorId=isNew?null:plan!.id;ui.plan=planDraft(plan,isNew);}
  const p:LedgerPresentation={ports,ui,state:current,plan,goal:ports.model.goal(plan,ports.today()),milestone:milestones(plan,ui,ports),entries:ports.model.entries(current.entries,ui.filter,ui.search),spending:spending(current.entries),actions:actions(token())};
  const goal=roots.get('goal')?.host;if(goal)goal.dataset.hasTarget=String(p.goal.target>0);const chooser=roots.get('chooser')?.host as HTMLDetailsElement|undefined;if(chooser&&current.user&&!plan)chooser.open=true;
  const components={goal:GoalCard,caption:BudgetCaption,chooser:BudgetChooser,stats:BudgetStats,entry:EntryPanel,spending:SpendingPanel,history:HistoryPanel,editor:PlanEditor};
  for(const[key,{root}]of roots){if(only&&!only.includes(key))continue;flushSync(()=>root.render(createElement(components[key as keyof typeof components],{p})));}
 }
 function prepare(){
  if(!active()||prepared||!ports.ready())return;const budget=doc.getElementById('view-budget'),selectors={goal:budget?.querySelector<HTMLElement>('.planner-goal-card'),caption:budget?.querySelector<HTMLElement>(':scope > .planner-card-head'),chooser:doc.getElementById('budgetChooser'),stats:budget?.querySelector<HTMLElement>(':scope > .planner-stats'),entry:doc.getElementById('entryForm')?.closest('article'),spending:doc.getElementById('expenseBreakdown')?.closest('article'),history:budget?.querySelector<HTMLElement>('.planner-history'),editor:doc.getElementById('planDialog')};
  if(Object.values(selectors).some(node=>!node?.isConnected||node.hasAttribute('data-account-ledger-owned')))return;
  for(const[key,host]of Object.entries(selectors)){host!.dataset.accountLedgerOwned='';host!.dataset.summaryRoot='';roots.set(key,{host:host!,root:createRoot(host!)});}prepared=true;ui.entry=emptyEntry(ports.today());paint(false);dialog()?.addEventListener('close',closed);dialog()?.addEventListener('cancel',cancelled);observer.observe(doc.body,{childList:true,subtree:true});
 }
 function render(){if(!active())return;prepare();if(prepared){sync();paint();}}
 function fillPlanForm(){if(!active())return;prepare();sync();const plan=selected(),isNew=state()?.planFormMode==='new'||!plan;ui.editorId=isNew?null:plan!.id;ui.plan=planDraft(plan,isNew);paint(false,false);}
 function open(isNew=false){if(!active())return;prepare();sync();if(!owner)return;captureEditors();ui.editorVersion++;ui.planBusy=false;state()!.planFormMode=isNew||!selected()?'new':'edit';fillPlanForm();dialog()?.showModal();field(form('plan'),'name')?.focus();}
 function close(){if(!active())return;captureEditors();ui.editorVersion++;ui.planBusy=false;if(state())state()!.planFormMode='edit';dialog()?.close();}
 function prefill(value:Partial<PlanDraft>){if(!owner||!dialog()?.open)return;for(const key of planKeys)if(typeof value[key]==='string')ui.plan[key]=value[key];paint(false,false);}
 function closed(){if(!dialog()?.open){ui.editorVersion++;ui.planBusy=false;}}
 function cancelled(){ui.editorVersion++;ui.planBusy=false;}
 function beginRead(){sync();return{...token(),read:++accountRead};}
 function acceptPlans(value:unknown,read:LedgerRead){if(!readActive(read))return false;if(!Array.isArray(value))throw Error('Invalid budgets response');const plans=value.map(decodePlan);if(new Set(plans.map(row=>row.id)).size!==plans.length)throw Error('Duplicate budget response');const current=state()!;current.plans=plans;const remembered=ports.remember();if(!plans.some(row=>row.id===current.selectedPlanId))current.selectedPlanId=plans.some(row=>row.id===remembered)?remembered:plans[0]?.id??null;if(!plans.length)current.planFormMode='new';return true;}
 async function loadEntries(){sync();const read=token(),id=state()?.selectedPlanId,sequence=++entryRead;if(!live(read))return;if(!id){state()!.entries=[];return;}const payload=await ports.api(`/api/budget-plans/${encodeURIComponent(id)}/entries`);if(!live(read)||read.revision!==revision||sequence!==entryRead||state()?.selectedPlanId!==id)return;if(!object(payload)||!Array.isArray(payload.entries))throw Error('Invalid entries response');const entries=payload.entries.map(row=>decodeEntry(row,id));state()!.entries=entries;}
 async function selectPlan(id:string){
  sync();const read=token(),current=state();if(!live(read)||!current?.plans.some(row=>row.id===id)||ui.switching)return false;captureEditors();const sequence=++switchVersion;ui.switching=true;ui.pendingPlan=id;paint(false);
  try{const payload=await ports.api(`/api/budget-plans/${encodeURIComponent(id)}/entries`);if(!live(read)||sequence!==switchVersion||read.revision!==revision||!state()!.plans.some(row=>row.id===id))return false;if(!object(payload)||!Array.isArray(payload.entries))throw Error('Invalid entries response');const entries=payload.entries.map(row=>decodeEntry(row,id));state()!.selectedPlanId=id;state()!.entries=entries;state()!.planFormMode='edit';entryRead++;ui.entry=emptyEntry(ports.today());ports.rememberPlan(id);paint(false);ports.renderAccount();return true;}catch(error){report(error,read);return false;}finally{if(live(read)&&sequence===switchVersion){ui.switching=false;ui.pendingPlan='';paint(false);}}
 }
 function validForm(node:HTMLFormElement,kind:'plan'|'entry',read:LedgerRead){if(node!==form(kind)||!enabled(node,read)||!node.checkValidity()){if(live(read)&&node===form(kind))ports.notice(ports.t('validationError'),true);return false;}return true;}
 function savePlan(node:HTMLFormElement){
  const read=token();if(ui.planBusy||!validForm(node,'plan',read))return;captureEditors();const draft={...ui.plan},id=ui.editorId,existing=state()!.plans.find(row=>row.id===id)??null;if(id&&!existing)return;
  const body={...draft,currency:lockedCurrency(existing)?existing!.currency:draft.currency,targetAmount:Number(draft.targetAmount)};
  if(body.startDate&&body.targetDate&&body.targetDate<body.startDate){ports.notice(ports.t('dateOrderError'),true);return;}
  const editor=ui.editorVersion;ui.planBusy=true;paint(false,false);
  void(async()=>{try{const payload=await ports.api(id?`/api/budget-plans/${encodeURIComponent(id)}`:'/api/budget-plans',{method:id?'PATCH':'POST',body});if(!live(read))return;if(!object(payload))throw Error('Invalid budget acknowledgement');const plan=decodePlan(payload.plan);if(id&&plan.id!==id||!confirmsPlan(plan,body))throw Error('Mismatched budget acknowledgement');revision++;accountRead++;entryRead++;const current=state()!,index=current.plans.findIndex(row=>row.id===plan.id);if(index<0)current.plans.unshift(plan);else current.plans[index]=plan;
   if(ui.editorVersion===editor){current.selectedPlanId=plan.id;current.planFormMode='edit';ports.rememberPlan(plan.id);dialog()?.close();}await ports.refresh();if(live(read))ports.notice(ports.t('planSavedNotice'));
  }catch(error){report(error,read);}finally{if(live(read)&&ui.editorVersion===editor){ui.planBusy=false;paint(false,false);}else if(live(read))paint();}})();
 }
 function saveEntry(node:HTMLFormElement){
  const read=token(),plan=selected();if(!plan||pendingEntries.has(plan.id)||!validForm(node,'entry',read))return;captureEditors();const draft={...ui.entry},id=plan.id;pendingEntries.add(id);ui.entryBusy=true;paint(false);
  void(async()=>{try{const payload=await ports.api(`/api/budget-plans/${encodeURIComponent(id)}/entries`,{method:'POST',body:{...draft,amount:Number(draft.amount)}});if(!live(read))return;if(!object(payload))throw Error('Invalid entry acknowledgement');const entry=decodeEntry(payload.entry,id);if(!confirmsEntry(entry,draft))throw Error('Mismatched entry acknowledgement');revision++;accountRead++;entryRead++;if(state()?.selectedPlanId===id){ui.entry=emptyEntry(ports.today());paint(false);}await ports.refresh();if(live(read))ports.notice(ports.t('entryAddedNotice'));}catch(error){report(error,read);}finally{if(live(read)){pendingEntries.delete(id);ui.entryBusy=false;paint(false);}}})();
 }
 function deletePlan(){
  const read=token(),id=ui.editorId,plan=state()?.plans.find(row=>row.id===id),editor=ui.editorVersion;if(!plan||!live(read)||ui.planBusy||ui.entryBusy||!dialog()?.open||!win.confirm(ports.t('confirmDeletePlan'))||!live(read)||ui.editorVersion!==editor||!state()!.plans.some(row=>row.id===id))return;ui.planBusy=true;paint(false,false);
  void(async()=>{try{await ports.api(`/api/budget-plans/${encodeURIComponent(plan.id)}`,{method:'DELETE'});if(!live(read))return;revision++;accountRead++;entryRead++;state()!.plans=state()!.plans.filter(row=>row.id!==plan.id);if(state()!.selectedPlanId===plan.id){state()!.selectedPlanId=null;state()!.entries=[];}state()!.planFormMode='edit';if(ui.editorVersion===editor)dialog()?.close();await ports.refresh();if(live(read))ports.notice(ports.t('planDeletedNotice'));}catch(error){report(error,read);}finally{if(live(read)){ui.planBusy=false;paint();}}})();
 }
 function deleteEntry(id:string){const read=token(),plan=selected();if(!plan||!live(read)||ui.deleting.has(id)||!state()!.entries.some(row=>row.id===id)||!win.confirm(ports.t('confirmDeleteEntry'))||!live(read)||state()!.selectedPlanId!==plan.id)return;ui.deleting.add(id);paint();void(async()=>{try{await ports.api(`/api/budget-entries/${encodeURIComponent(id)}`,{method:'DELETE'});if(!live(read))return;revision++;accountRead++;entryRead++;if(state()!.selectedPlanId===plan.id)state()!.entries=state()!.entries.filter(row=>row.id!==id);await ports.refresh();}catch(error){report(error,read);}finally{if(live(read)){ui.deleting.delete(id);paint();}}})();}
 function filtered(){captureEditors();return ports.model.entries(state()?.entries??[],ui.filter,ui.search);}
 function exportEntries(){const plan=selected(),items=filtered();if(!owner||!plan||!items.length)return;const types={income:'entryTypeIncome',expense:'entryTypeExpense',saving:'entryTypeSaving'},rows=[['entryDateLabel','entryTypeLabel','entryCategoryLabel','entryAmountLabel','currencyLabel','entryNoteLabel'].map(key=>ports.t(key)),...items.map(entry=>[ports.model.day(entry.occurredOn),ports.t(types[entry.entryType]),entry.category,entry.amount,plan.currency,entry.note])];downloads.save(ports.model.csv(rows),`japan-budget-${ports.today()}.csv`);}
 function actions(read:LedgerRead):LedgerActions{return{
  open:(isNew,node)=>{if(enabled(node,read))open(isNew);},close:node=>{if(enabled(node,read))close();},
  field:(kind,key,node)=>{if(!enabled(node,read)||node!==field(form(kind),key))return;if(kind==='plan'&&(planKeys as readonly string[]).includes(key))Object.assign(ui.plan,{[key]:node.value});if(kind==='entry'&&(entryKeys as readonly string[]).includes(key))Object.assign(ui.entry,{[key]:node.value});paint(false,false,[kind==='plan'?'editor':'entry']);},
  savePlan,saveEntry,removePlan:node=>{if(enabled(node,read))deletePlan();},removeEntry:(entry,node)=>{if(enabled(node,read))deleteEntry(entry.id);},select:node=>{if(enabled(node,read)&&!ui.switching)void selectPlan(node.value);},
  filter:node=>{if(enabled(node,read)){ui.filter=node.value;paint(true,true,['history']);}},search:node=>{if(enabled(node,read)){ui.search=node.value;paint(true,true,['history']);}},milestone:(value,node)=>{if(enabled(node,read)&&[25,50,75,100].includes(value)){ui.milestone=value;paint(true,true,['goal']);}},
  quick:node=>{if(!enabled(node,read)||ui.entryBusy||ui.switching)return;if(!selected())return open(true);captureEditors();ui.entry={...ui.entry,entryType:'saving',category:ports.t('entryTypeSaving')};ports.setView('budget');paint(false);field(form('entry'),'amount')?.focus();},export:node=>{if(enabled(node,read))exportEntries();},convert:(node,text)=>{if(enabled(node,read)&&ports.price(text))ports.convert(node,text);}
 };}
 function retire(){if(retired)return;reset();retired=true;observer.disconnect();downloads.retire();win.removeEventListener('languageChanged',changed);win.removeEventListener('jsg:exchange-rates-updated',changed);win.removeEventListener('pagehide',hide);dialog()?.removeEventListener('close',closed);dialog()?.removeEventListener('cancel',cancelled);for(const{host,root}of roots.values()){flushSync(()=>root.unmount());host.removeAttribute('data-account-ledger-owned');host.removeAttribute('data-summary-root');}roots.clear();prepared=false;}
 const changed=()=>{if(prepared)render();},hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();},observer=new win.MutationObserver(()=>{if([...roots.values()].some(row=>!row.host.isConnected))retire();});win.addEventListener('languageChanged',changed);win.addEventListener('jsg:exchange-rates-updated',changed);win.addEventListener('pagehide',hide);
 const api=Object.freeze({prepare,render,reset,retire,active,open,close,fillPlanForm,prefill,selectPlan,loadEntries,beginRead,readActive,acceptPlans,filtered,export:exportEntries,savePlan,saveEntry,deletePlan,deleteEntry});owners.set(doc,api);return api;
}
