import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {ProgressPanel,NextPanel,DashboardBudget,DocumentRail,DashboardIcon} from './DashboardPanels';
import {TaskPanel,TaskEditor,DocumentsPanel} from './TaskPanels';
import {dashboardIcons} from './dashboard-copy';
import {budgetProjection,createDocumentModel,createTaskContext,documentRoutes} from './dashboard-model';
import {createTaskCommands} from './task-controller';
import type {AccountGeneration} from './task-controller';
import type {AccountDashboard,DashboardPorts,DashboardState,DashboardPresentation,DashboardActions,MutableDashboardUi,DocumentView} from './dashboard-contract';
type BrowserWindow=Window & typeof globalThis;
const owners=new WeakMap<Document,AccountDashboard>();
const emptyState=():DashboardState=>({user:null,checklistItems:[],savedItems:[],savedCursor:null,savedLoading:false,plans:[],selectedPlanId:null});
const freshUi=():MutableDashboardUi=>({ringPercent:0,ringTotal:0,taskScope:'route',documentView:'route',filter:'open',starter:'study',budgetChoice:'',composer:{title:'',dueDate:''},editor:{id:'',title:'',dueDate:'',open:false},importing:false,linking:false,creating:false,editing:false,starterBusy:false,pending:new Map(),deleting:new Set()});
/** Owns the existing hosts, not the surrounding account shell or persistence.
 * Every request still crosses the original authenticated account API. */
export function createAccountDashboard(doc:Document,win:BrowserWindow,ports:DashboardPorts):AccountDashboard{
 if(doc!==win.document)throw Error('Cannot bind dashboard to another document');const prior=owners.get(doc);if(prior)return prior;
 let retired=false,owner:string|null=null,epoch=0,prepared=false,requested:DocumentView|null=new win.URLSearchParams(win.location.search).get('documents')==='general'?'general':null;
 const ui=freshUi(),roots=new Map<string,{host:HTMLElement;root:Root}>(),icons=new Map<HTMLElement,Root>();
 const active=()=>!retired&&win.document===doc,state=():DashboardState|null=>{try{return ports.state();}catch{return null;}},capture=()=>({owner,epoch}),dialog=()=>doc.getElementById('taskDialog') as HTMLDialogElement|null;
 const live=(token:AccountGeneration)=>active()&&Boolean(token.owner)&&owner===token.owner&&state()?.user?.id===owner&&epoch===token.epoch&&prepared&&[...roots.values()].every(row=>row.host.isConnected);
 function enabled(node:HTMLElement,token:AccountGeneration){
  if(!live(token)||node.ownerDocument!==doc||!node.isConnected||![...roots.values()].some(row=>row.host.contains(node))||node.matches(':disabled,[readonly]')||node.closest('[inert],fieldset[disabled]'))return false;
  if(node.closest('#taskDialog')&&!dialog()?.open)return false;
  for(let parent:HTMLElement|null=node;parent;parent=parent.parentElement)if(parent.hidden&&parent.id!=='overviewQuickTask'&&!['view-tasks','view-documents','view-overview'].includes(parent.id))return false;
  return true;
 }
 const commands=createTaskCommands({doc,win,ports,ui,state,capture,live,enabled,paint:()=>paint(),refresh:()=>ports.refresh(),dialog});
 function reset(){epoch++;owner=null;commands.reset();Object.assign(ui,freshUi());const modal=dialog();if(modal?.open)modal.close();if(active()&&prepared)paint(true);}
 function sync(){const id=state()?.user?.id??null;if(owner===id)return;reset();owner=id;if(id&&requested){ui.documentView=requested;requested=null;}}
 function focus(id:string){const input=doc.getElementById(id),details=input?.closest('details');if(details)details.open=true;input?.focus();}
 function actions(token:AccountGeneration):DashboardActions{
  const valid=(node:HTMLElement)=>enabled(node,token);
  const documents=(view:DocumentView,node:HTMLButtonElement)=>{if(!valid(node))return;ui.documentView=view;paint();ports.setView('documents',true);const add=doc.getElementById('addDocumentsBtn');(add&&!add.hidden?add:doc.getElementById('documentRouteSelect'))?.focus();};
  return{...commands.actions(token),
   scope:(value,node)=>{if(valid(node)&&(value==='all'||ports.context())){ui.taskScope=value;paint();}},
   nav:(view,node,options={})=>{if(!valid(node))return;if(options.taskFilter)ui.filter=options.taskFilter;paint();if(view==='saved')ports.savedView(options.filter??'all');else ports.setView(view,true);if(options.focus)focus(options.focus);},
   documents,
   documentSelect:node=>{if(!valid(node)||ui.importing)return;if(node.value==='general'||node.value==='all'){ui.documentView=node.value;paint();}else if(documentRoutes(state()!).some(row=>row.itemKey===node.value)){ui.documentView='route';ports.selectRoute(node.value);}},
   addDocuments:node=>{if(!valid(node)||ui.importing||ui.documentView==='all')return;const model=createDocumentModel(ui.documentView==='route'?ports.context()?.route:null,state()!,ports.language(),ports.t),items=model.missing.map(step=>({category:'documents',itemKey:step.key,title:step.title,completed:false,dueDate:null}));if(!items.length)return;ui.importing=true;paint();void(async()=>{try{if(await commands.importTasks(items)){if(live(token))ports.notice(ports.t('dashboardDocsAdded'));}}finally{if(live(token)){ui.importing=false;paint();}}})();},
   budgetSelect:node=>{if(valid(node)&&!ui.linking){ui.budgetChoice=node.value;paint();}},
   linkBudget:(unlink,node)=>{if(!valid(node)||ui.linking)return;const current=state()!,context=ports.context(),b=budgetProjection(current,context,(doc.getElementById('dashboardBudgetSelect') as HTMLSelectElement|null)?.value??ui.budgetChoice,ports),plan=unlink?b.plan:b.choices.find(row=>row.id===b.choice);if(!plan||!unlink&&!context)return;const routeKey=unlink?null:context!.route.itemKey;ui.linking=true;paint();void(async()=>{try{await ports.api(`/api/budget-plans/${encodeURIComponent(plan.id)}/route`,{method:'PATCH',body:{routeKey}});if(!live(token))return;const fresh=state()!.plans.find(row=>row.id===plan.id);if(fresh)fresh.routeKey=routeKey;ports.notice(ports.t(unlink?'dashboardUnlinkedSuccess':'dashboardLinkedSuccess'));}catch(error){if(live(token)){const code=error&&typeof error==='object'&&'code'in error?error.code:null;ports.notice(ports.t(code==='BUDGET_ALREADY_LINKED'?'dashboardLinkConflict':code==='ROUTE_CURRENCY_MISMATCH'?'dashboardLinkCurrency':'genericError'),true);}}finally{if(live(token)){ui.linking=false;paint();}}})();},
   openBudget:node=>{if(valid(node))ports.openBudget(budgetProjection(state()!,ports.context(),ui.budgetChoice,ports).plan?.id??null);},
   newBudget:node=>{if(!valid(node))return;const context=ports.context();ports.newBudget(context?{name:ports.title(context.route,ports.language()).slice(0,100),total:context.budget?.complete&&typeof context.budget.total==='number'&&Number.isFinite(context.budget.total)?context.budget.total:null}:null);},
   convert:(node,text)=>{if(valid(node)&&ports.price(text))ports.convert(node,text);}
  };
 }
 function projection(clear=false):DashboardPresentation{const current=clear?emptyState():state()??emptyState(),context=clear||!current.user?null:ports.context();return{state:current,language:ports.language(),ports,ui,scope:createTaskContext(current,context,ui.taskScope,ports),actions:actions(capture())};}
 function paint(clear=false,only?:readonly string[]){if(!prepared)return;const p=projection(clear);for(const[key,{root}]of roots){if(only&&!only.includes(key))continue;const element=key==='progress'?createElement(ProgressPanel,{p}):key==='next'?createElement(NextPanel,{p}):key==='budget'?createElement(DashboardBudget,{p}):key==='rail'?createElement(DocumentRail,{p}):key==='documents'?createElement(DocumentsPanel,{p}):key==='tasks'?createElement(TaskPanel,{p}):key==='editor'?createElement(TaskEditor,{p}):ports.t('dashboardGreeting',{name:p.state.user?.displayName??''});flushSync(()=>root.render(element));}}
 function prepare(){if(!active()||prepared||!ports.ready())return;const selectors={progress:'.dashboard-progress',next:'.planner-next-card',budget:'.dashboard-budget',rail:'.dashboard-documents',documents:'#view-documents',tasks:'#view-tasks',editor:'#taskDialog',greeting:'#dashboardGreeting'};const targets=Object.entries(selectors).map(([key,selector])=>({key,host:doc.querySelector<HTMLElement>(selector)}));if(targets.some(row=>!row.host?.isConnected||row.host.hasAttribute('data-account-dashboard-owned')))return;
  for(const{key,host}of targets){host!.dataset.accountDashboardOwned='';host!.dataset.summaryRoot='';roots.set(key,{host:host!,root:createRoot(host!)});}prepared=true;paint(true);
  doc.querySelectorAll<HTMLElement>('.planner-nav [data-view]').forEach(button=>{const name=button.dataset.view as keyof typeof dashboardIcons,host=button.firstElementChild;if(host instanceof win.HTMLElement&&Object.hasOwn(dashboardIcons,name)){host.dataset.accountDashboardOwned='';const root=createRoot(host);icons.set(host,root);flushSync(()=>root.render(createElement(DashboardIcon,{name})));}});
  dialog()?.addEventListener('close',closed);dialog()?.addEventListener('cancel',cancelled);observer.observe(doc.body,{childList:true,subtree:true});
 }
 function render(){if(!active())return;prepare();if(!prepared)return;sync();const select=doc.getElementById('taskFilter') as HTMLSelectElement|null;if(select)ui.filter=select.value;const scope=createTaskContext(state()??emptyState(),ports.context(),ui.taskScope,ports);ui.ringTotal=scope.total;ui.ringPercent=scope.total?Math.floor(scope.tasks.filter(task=>task.completed).length/scope.total*100):0;paint();}
 function renderTasks(){render();}
 function renderMetrics(){if(!active())return;prepare();if(prepared){sync();paint(false,['progress','greeting']);}}
 function renderBudget(){if(!active())return;prepare();if(prepared){sync();paint(false,['budget']);}}
 function closed(){if(!dialog()?.open){ui.editor.open=false;ui.editing=false;}}
 function cancelled(){ui.editor.open=false;}
 function retire(){if(retired)return;reset();retired=true;observer.disconnect();win.removeEventListener('languageChanged',changed);win.removeEventListener('jsg:exchange-rates-updated',changed);win.removeEventListener('pagehide',hide);dialog()?.removeEventListener('close',closed);dialog()?.removeEventListener('cancel',cancelled);for(const{host,root}of roots.values()){flushSync(()=>root.unmount());host.removeAttribute('data-account-dashboard-owned');host.removeAttribute('data-summary-root');}for(const[host,root]of icons){flushSync(()=>root.unmount());host.removeAttribute('data-account-dashboard-owned');}roots.clear();icons.clear();prepared=false;}
 const changed=()=>{if(prepared)render();},hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();},observer=new win.MutationObserver(()=>{if([...roots.values()].some(row=>!row.host.isConnected)||[...icons.keys()].some(host=>!host.isConnected))retire();});
 win.addEventListener('languageChanged',changed);win.addEventListener('jsg:exchange-rates-updated',changed);win.addEventListener('pagehide',hide);
 const api=Object.freeze({prepare,initialize:prepare,render,renderTasks,renderMetrics,renderBudget,reset,retire,active,taskContext:()=>createTaskContext(state()??emptyState(),ports.context(),ui.taskScope,ports),documentModel:(route:Parameters<AccountDashboard['documentModel']>[0])=>createDocumentModel(route,state()??emptyState(),ports.language(),ports.t),updateTask:commands.updateTask,importTasks:commands.importTasks});owners.set(doc,api);return api;
}
