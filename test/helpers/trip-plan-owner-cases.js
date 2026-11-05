import {createHash} from 'node:crypto';
import {fixture,setValue,tick,closeFixtures} from './personal-route-fixture.js';
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function tripPlanSemantic(node,standalone=false){
 if(node.nodeType===3)return node.textContent.trim()?node.textContent:null;if(node.nodeType!==1)return null;
 // Only technical metadata introduced on the new plan section or compatibility
 // summary host. No content, field reflection or original marker is removed.
 const technical=node.hasAttribute('data-trip-plan-owned')?['data-trip-plan-owned','data-summary-root']:standalone?['data-summary-root']:[];
 return[node.localName,[...node.attributes].filter(a=>!technical.includes(a.name)).map(a=>[a.name,a.value]).sort((a,b)=>a[0].localeCompare(b[0],'en')),...[...node.childNodes].map(child=>tripPlanSemantic(child)).filter(value=>value!==null)];
}
export async function tripPlanFrames(language,profiles,verify){
 const frames=[];
 for(const profile of profiles){
  const {id,...fields}=profile,answers={goal:'travel',city:'kyoto',japanese:'n5',education:'school',experience:'none',age:'20-29',companions:'solo',budget:500000,targetDate:'2027-04',travelStyle:'culture',tripDays:7,...fields};let ctx;
  try{
   ctx=await fixture(language,{url:'https://guide.example/personal-route.html?saved=travel#result',account:{loadPersonalRoute:async()=>structuredClone(answers)}});
   const {document:d,window:w}=ctx,plan=d.querySelector('.trip-plan'),record=frame=>{frames.push(frame);verify(frame);};
   if(!plan){record({language,id,step:'no-trip-plan',input:answers,html:digest(tripPlanSemantic(d.querySelector('#routeResult'))),formHidden:d.querySelector('#routeForm').hidden});await tick();if(ctx.errors.length)throw ctx.errors[0];continue;}
   const inspect=step=>record({language,id,step,input:answers,html:digest(tripPlanSemantic(plan)),fields:[...plan.querySelectorAll('input,select,textarea,button')].map(el=>({tag:el.localName,id:el.id,name:el.name,value:el.value,disabled:el.disabled,checked:el.checked??null,valid:typeof el.checkValidity==='function'?el.checkValidity():null})),details:[...plan.querySelectorAll('details')].map(el=>({id:el.id,...el.querySelector('summary')?{summary:el.querySelector('summary').textContent}:{},open:el.open})),actualStep:plan.dataset.tripStep,focus:d.activeElement?.id??'',answers:digest(w.localStorage.getItem('jsgPersonalRouteResultV1'))});
   const tab=index=>plan.querySelectorAll('.trip-tabs button')[index].click(),set=(key,value)=>setValue(w,d.getElementById('journey-'+key),String(value));
   inspect('restored');tab(0);inspect('settings');set('travelers',2);set('days',7);set('start','2027-04-05');set('end','2027-04-11');inspect('dates-and-travelers');
   set('country','russia');set('origin','moscow');set('extra',0);inspect('estimated-flight');set('housing','hostel');set('style','economy');set('reserve',35000);inspect('edited-costs');
   set('flightMode','manual');set('flight',123456);inspect('manual-flight');set('flight',-1);tab(1);inspect('invalid-flight');set('flight',123456);tab(1);inspect('plan');
   plan.querySelector('.trip-options').open=true;tab(0);set('city','osaka');inspect('city-change');const route=d.getElementById('journey-routeId').options[1];if(route)set('routeId',route.value);inspect('route-choice');
   set('country','china');inspect('country-origin-reset');set('flightMode','none');inspect('flight-not-needed');set('end','2027-04-01');tab(1);inspect('invalid-date-order');set('end','2027-04-11');tab(1);inspect('recovered-plan');await tick();if(ctx.errors.length)throw ctx.errors[0];
  }finally{if(ctx){await tick();ctx.dom.window.close();}closeFixtures();}
 }
 return frames;
}
export async function tripPlanSummaryFrames(language,cases,verify){
 const ctx=await fixture(language),frames=[];
 try{
  const {document:d,window:w}=ctx;
  for(const record of cases.filter(row=>row.language===language)){
   const before=JSON.stringify(record.input),data=w.JSGTripBudget.calculate(record.input,record.answers),host=d.createElement('div');w.JSGTripPlan.summary(host,data,language);
   const frame={...record,model:digest(data),html:digest(tripPlanSemantic(host,true))};frames.push(frame);verify(frame);
   if(JSON.stringify(record.input)!==before)throw Error('Summary mutated input');w.JSGRouteLanguages.unmount(host);
  }
  await tick();if(ctx.errors.length)throw ctx.errors[0];
 }finally{await tick();ctx.dom.window.close();closeFixtures();}
 return frames;
}
