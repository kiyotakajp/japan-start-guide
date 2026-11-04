import {addPersonalRoute} from './account-planner-fixture.js';
import {configureAccountRouteFixture} from './account-route-cases.js';
export const accountHousingKinds=['general','study-apartment','study-share','study-dorm-other','study-dorm-isi','study-unknown-costs','study-zero-costs','study-completed','study-partial','all-open','general-completed','work','travel','move','unsupported-city','route-to-general','guide-estimated','guide-confirmation'];
export function configureAccountHousing(ctx,kind,language){
 const{w,document:d}=ctx,state=w.testAccount.state;let route;
 if(['work','travel','move'].includes(kind)){route=configureAccountRouteFixture(ctx,kind==='travel'?'trip':kind,language);route=w.JSGAccountRoute.currentBudget().route;}
 else if(!kind.startsWith('general'))route=addPersonalRoute(ctx);
 if(route?.metadata.goal==='study'){
  const study=route.metadata.answers.studyPlan;
  study.housing=kind==='study-share'?'share':kind.startsWith('study-dorm')?'dorm':'apartment';
  if(kind==='study-dorm-isi')study.school='language-1';
  if(kind==='study-unknown-costs'){study.rent=null;study.setup=null;}
  if(kind==='study-zero-costs'){study.rent=0;study.setup=0;}
  if(kind==='unsupported-city')study.city='Tsukuba';
 }
 if(['study-completed','study-partial','general-completed'].includes(kind)){
  const model=w.JSGAccountHousing.model(route,language,state.checklistItems);
  state.checklistItems.push(...model.steps.map((step,index)=>({id:'housing-task-'+index,category:'housing',itemKey:step.key,title:(route?.title??'General')+': '+step.title,completed:kind!=='study-partial'||index<2,dueDate:null})));
 }
 w.testAccount.changeLanguage(language);w.testAccount.renderAccount();
 if(route){const select=d.querySelector('[data-housing-focus="route"]');select.value=route.itemKey;select.dispatchEvent(new w.Event('change'));}
 if(kind==='all-open')d.querySelector('[data-housing-all]').open=true;
 if(kind==='route-to-general'){const select=d.querySelector('[data-housing-focus="route"]');select.value='general';select.dispatchEvent(new w.Event('change'));}
 if(kind==='guide-estimated')d.querySelector('#housingPreparation [data-housing-fill]').click();
 // The account guide has no onApply callback: it must link back to the route.
 if(kind==='guide-confirmation')d.querySelector('#housingPreparation .housing-calculator').open=true;
}
export function accountHousingSemantic(node){
 if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;
 const attrs=Array.from(node.attributes).filter(a=>!['selected','checked','value','data-summary-root','data-housing-guide-owned','data-account-housing-owned'].includes(a.name)).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en'));
 const field=['INPUT','SELECT','PROGRESS'].includes(node.tagName)?[{value:node.value,disabled:node.disabled??false,required:node.required??false,readOnly:node.readOnly??false,checked:node.type==='checkbox'?node.checked:undefined}]:[];
 return[node.localName,attrs,...field,...Array.from(node.childNodes,accountHousingSemantic).filter(value=>value!==null)];
}
