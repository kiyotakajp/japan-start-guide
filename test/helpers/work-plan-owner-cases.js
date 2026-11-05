import {createHash} from 'node:crypto';
import {fixture,setValue,tick,closeFixtures} from './personal-route-fixture.js';
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function workPlanSemantic(node){
 if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;
 if(node.nodeType!==1)return null;
 // Only the newly introduced, non-visual work-plan/readiness ownership markers.
 const technical=node.hasAttribute('data-work-plan-owned')?['data-work-plan-owned','data-summary-root']:node.hasAttribute('data-work-readiness-root')?['data-work-readiness-root','data-summary-root']:[];
 return[node.localName,[...node.attributes].filter(a=>!technical.includes(a.name)).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en')),...[...node.childNodes].map(workPlanSemantic).filter(value=>value!==null)];
}
export async function workPlanFrames(language,profiles,verify){
 const frames=[];
 for(const profile of profiles){
  const {id,...fields}=profile,answers={goal:'work',city:'kyoto',age:'20-29',companions:'solo',budget:1500000,targetDate:'2027-12',languagePath:'skip',...fields};let ctx;
  try{
   ctx=await fixture(language,{url:'https://guide.example/personal-route.html?saved=work#result',account:{loadPersonalRoute:async()=>structuredClone(answers)}});
   const {document:d,window:w}=ctx,plan=d.querySelector('.work-plan');
   const record=frame=>{frames.push(frame);verify(frame);};
   if(!plan){record({language,id,step:'no-work-plan',input:answers,html:digest(workPlanSemantic(d.querySelector('#routeResult'))),formHidden:d.querySelector('#routeForm').hidden});await tick();if(ctx.errors.length)throw ctx.errors[0];continue;}
   const inspect=step=>record({language,id,step,input:answers,html:digest(workPlanSemantic(plan)),fields:[...plan.querySelectorAll('input,select,textarea,button')].map(el=>({tag:el.localName,id:el.id,name:el.name,value:el.value,disabled:el.disabled,checked:el.checked??null,valid:typeof el.checkValidity==='function'?el.checkValidity():null})),details:[...plan.querySelectorAll('details')].map(el=>{const summary=el.querySelector('summary');return{id:el.id,...summary?{summary:summary.textContent}:{},open:el.open};}),actualStep:plan.dataset.workStep,focus:d.activeElement?.id??'',answers:digest(w.localStorage.getItem('jsgPersonalRouteResultV1'))});
   const tab=index=>plan.querySelectorAll('.trip-tabs button')[index].click(),set=(key,value)=>setValue(w,d.getElementById('work-plan-'+key),value);
   inspect('restored');tab(0);inspect('direction');plan.querySelector('[data-work-open="language"]').click();inspect('language-help');plan.querySelector('[data-work-check="qualifications"] button').click();inspect('qualification-help');
   tab(0);plan.querySelector('[data-work-check="employer"] button').click();inspect('employer-help');tab(1);inspect('costs');set('flight','100000');set('documents','30000');set('insurance','20000');inspect('edited-costs');
   set('housingMode','manual');for(const key of w.JSGWorkBudget.housingKeys)set(key,String(({rent:70000,utilities:10000,fees:100000,deposit:70000})[key]??10000));inspect('manual-housing');set('flight','-1');tab(2);inspect('invalid-flight');set('flight','100000');tab(2);inspect('plan');plan.querySelector('[data-work-first]').click();inspect('first-help');
   await tick();if(ctx.errors.length)throw ctx.errors[0];
  }finally{if(ctx){await tick();ctx.dom.window.close();}closeFixtures();}
 }
 return frames;
}
