import {addPersonalRoute} from './account-planner-fixture.js';
import {configureAccountRouteFixture} from './account-route-cases.js';
export const dashboardKinds=['empty','personal','all-tasks','study-complete','study-missing','study-housing','study-docs','work-docs','travel-docs','move-docs','shared-guide-docs','docs-all','docs-general','docs-query-general','docs-switch-route','next-rent','next-tuition','next-budget','next-overdue','next-due','next-done','linked-budget','linking-choices','custom-task-editor'];
export const dashboardOptions=kind=>({empty:kind==='empty',fixedNow:'2026-11-04T12:00:00Z',plainReadings:true,url:'https://guide.example/account.html'+(kind==='docs-query-general'?'?documents=general':'')+'#overview'});
export function configureDashboard(ctx,kind,language){
 const{w,document:d}=ctx,s=w.testAccount.state;
 let route;
 if(!['empty','personal','shared-guide-docs','custom-task-editor'].includes(kind))route=addPersonalRoute(ctx);
 if(['work-docs','travel-docs','move-docs'].includes(kind)){
  configureAccountRouteFixture(ctx,{'work-docs':'work','travel-docs':'trip','move-docs':'move'}[kind],language);route=w.JSGAccountRoute.currentBudget().route;
 }
 if(route&&['study-docs','work-docs','travel-docs','move-docs','docs-all','docs-general','docs-query-general','docs-switch-route'].includes(kind)){
  const model=w.JSGAccountDashboard.documentModel(route);s.checklistItems.push(...model.steps.map((step,index)=>({id:'doc-'+index,category:'documents',itemKey:step.key,title:step.title,completed:index<2,dueDate:null})));
 }
 if(['shared-guide-docs','docs-all','docs-general','docs-query-general'].includes(kind))s.checklistItems.push({id:'shared-guide',category:'guide-tools',itemKey:'documents-admission:passport',title:'Shared guide passport',completed:true,dueDate:null});
 if(kind==='study-missing')s.checklistItems=s.checklistItems.filter(item=>item.itemKey?.endsWith(':1'));
 if(kind==='study-housing'){
  const step=w.JSGAccountHousing.model(route,'ru',s.checklistItems).steps[0];s.checklistItems.push({id:'housing-exact',category:'housing',itemKey:step.key,title:step.title,completed:true,dueDate:null});
 }
 if(['next-rent','next-tuition','next-budget'].includes(kind))route.metadata.answers.studyPlan[{'next-rent':'rent','next-tuition':'tuition','next-budget':'flight'}[kind]]=null;
 if(['next-overdue','next-due'].includes(kind)){const task=s.checklistItems.find(item=>item.id==='route-task-1');task.dueDate=kind==='next-due'?'2026-11-04':'2026-11-01';}
 if(kind==='next-done')s.checklistItems.forEach(task=>task.completed=true);
 if(kind==='linked-budget')s.plans[0].routeKey=route.itemKey;
 if(kind==='linking-choices')s.plans.push({id:'other-jpy',name:'Other JPY',currency:'JPY',savedTotal:1000,targetAmount:900000});
 w.testAccount.changeLanguage(language);w.testAccount.renderAccount();
 if(kind==='all-tasks')d.querySelector('[data-task-scope="all"]').click();
 if(['docs-all','docs-general'].includes(kind)){const select=d.getElementById('documentRouteSelect');select.value=kind==='docs-all'?'all':'general';select.dispatchEvent(new w.Event('change'));}
 if(kind==='docs-switch-route'){
  s.savedItems.push({id:'second-work',itemType:'route',itemKey:'personal:work',title:'Second work route',metadata:{goal:'work',answers:{goal:'work',workTarget:'company',workPlan:{city:'Kyoto',start:'2027-04',flight:100000,documents:50000,insurance:20000}}}});w.testAccount.renderAccount();const select=d.getElementById('documentRouteSelect');select.value='personal:work';select.dispatchEvent(new w.Event('change'));
 }
 if(kind==='linking-choices'){d.getElementById('dashboardBudgetSettings').open=true;const select=d.getElementById('dashboardBudgetSelect');select.value='other-jpy';select.dispatchEvent(new w.Event('change'));}
 if(kind==='custom-task-editor'){w.testAccount.setPlannerView('tasks');d.querySelector('#checklistList .planner-task-actions button').click();}
}
export function dashboardSemantic(node){
 if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;
 const attrs=Array.from(node.attributes).filter(a=>!['selected','checked','value','data-summary-root','data-account-dashboard-owned'].includes(a.name)&&!a.name.startsWith('data-i18n')).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en'));
 const field=['INPUT','TEXTAREA','SELECT','PROGRESS'].includes(node.tagName)?[{value:node.value,disabled:node.disabled??false,required:node.required??false,checked:node.type==='checkbox'?node.checked:undefined}]:[];
 return[node.localName,attrs,...field,...(node.tagName==='TEXTAREA'?[]:Array.from(node.childNodes,dashboardSemantic).filter(value=>value!==null))];
}
export const dashboardSnapshot=d=>['.dashboard-progress','.planner-next-card','.dashboard-budget','.dashboard-documents','#view-documents','#view-tasks','#taskDialog','#dashboardGreeting','.planner-nav'].map(selector=>dashboardSemantic(d.querySelector(selector)));
