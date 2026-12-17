import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {accountPlanLabels} from '../frontend/account/plan-labels';
import {createTaskTitle} from '../frontend/account/task-labels';
import {documentCopy,starterSteps} from '../frontend/account/dashboard-copy';
import {arrivalTaskRows} from '../frontend/account/arrival-copy';
import {arrivalTaskTitle} from '../frontend/account/arrival-model';
import {careerCopy} from '../frontend/route/study-career-copy';
import {tripPlanTasks} from '../frontend/travel/trip-plan-model';
import {addPersonalRoute,fixture} from '../test/helpers/account-planner-fixture.js';

const langs=['ru','en','jp'] as const;
const labels=accountPlanLabels();
const title=createTaskTitle(labels,{
 JSGStudyPlan:{schools:()=>[{id:'language-0'},{id:'language-1'}]},
 JSGGuideCatalog:{schoolCities:()=>['Osaka','Kyoto'],campusName:(s,c)=>(s.id==='language-0'?'ISI Japanese Language School':'GenkiJACS')+' · '+c},
 JSGStudyCareer:{copy:careerCopy},JSGTripPlan:{tasks:tripPlanTasks},JSGArrival:{arrivalTaskTitle}
});
test('the production account document carries the same task wording as the planner',async()=>{
 const html=await readFile('dist/pages/account.html','utf8');
 const data=html.match(/<script type="application\/json" id="account-plan-labels">([^<]+)<\/script>/);
 assert.ok(data?.[1]);assert.deepEqual(JSON.parse(data[1]),labels);
});
test('old campus tasks, career steps and planner actions follow all language pairs',()=>{
 for(const from of langs)for(const to of langs){
  for(const [id,name] of [['language-0','ISI Japanese Language School · Osaka'],['language-1','GenkiJACS · Kyoto']]){
   labels[from].stages.forEach((stage,i)=>{
    const row=Object.freeze({category:'personal-route',itemKey:`personal-route:study:${id}:stage:${i+1}`,title:stage+' — '+name});
    assert.equal(title(row,to),labels[to].stages[i]+' — '+name);
   });
  }
  careerCopy[from].tasks.forEach((text,i)=>assert.equal(title({category:'personal-route',itemKey:'personal-route:study:career:stage:'+(i+1),title:text},to),careerCopy[to].tasks[i]));
  for(const [plan,steps] of Object.entries(labels[from].actions)){
   const goal=plan.match(/^(move|work|travel|study)/)?.[1];if(!goal)continue;
   steps.forEach((text,i)=>assert.equal(title({category:'personal-route',itemKey:`personal-route:${goal}:${plan}:${i+1}`,title:text},to),labels[to].actions[plan]![i]));
  }
  tripPlanTasks(from).forEach((task,i)=>assert.equal(title(task,to),tripPlanTasks(to)[i]!.title));
  for(const [itemKey,text] of Object.entries(labels[from].guide))
   assert.equal(title({category:'guide-tools',itemKey,title:text},to),labels[to].guide[itemKey]);
  for(const [key,,words] of arrivalTaskRows)assert.equal(title({category:'arrival',itemKey:'arrival-v1:id:'+key,title:words[from]},to),words[to]);
  assert.equal(title({category:'starter',itemKey:'move-v1-0',title:starterSteps[from].move[0]!},to),starterSteps[to].move[0]);
 }
});
test('saved documents use the matching profile, including study before work',()=>{
 for(const from of langs)for(const to of langs)for(const type of ['study','work','travel','move'] as const){
  const profile=type==='study'?'study-language-0-osaka':type==='work'?'work-company-x':type;
  for(const [id,,text] of documentCopy[from][type]){
   const row={category:'documents',itemKey:`personal:${type==='study'?'work':type}:documents-v1:${profile}:${id}`,title:documentCopy[from].types[type]+': '+text};
   const step=documentCopy[to][type].find(([key])=>key===id)!;
   assert.equal(title(row,to),documentCopy[to].types[type]+': '+step[2]);
   assert.equal(title({...row,title:'Изменил: '+row.title},to),'Изменил: '+row.title);
  }
 }
});
test('never translate personal text, renamed tasks or unknown identifiers',()=>{
 const sample={category:'personal-route',itemKey:'personal-route:study:language-0:stage:1',title:'Выбор школы и курса — ISI Japanese Language School · Osaka'};
 for(const task of [{...sample,category:'personal'},{...sample,title:sample.title+' завтра'},{...sample,itemKey:'personal-route:study:language-1:stage:1'},{...sample,itemKey:'unknown'},{...sample,title:'自分のメモ'}]){
  for(const lang of langs)assert.equal(title(task,lang),task.title);
 }
});

test('switching locale is read-only and editing a date keeps the original title',async t=>{
 const ctx=await fixture(t,{empty:true,plainReadings:true,beforeStart(win){
  const data=win.document.createElement('script');
  data.type='application/json';data.id='account-plan-labels';data.textContent=JSON.stringify(labels);
  win.document.head.append(data);
 }});
 const {w,document:doc}=ctx,account=w.testAccount;
 const route=addPersonalRoute(ctx),school='ISI Japanese Language School · Osaka';
 Object.assign(route.metadata.answers!.studyPlan!,{school:'language-0',city:'Osaka'});
 route.title=school+' · 12 мес.';
 const item={id:'saved-stage',category:'personal-route',itemKey:'personal-route:study:language-0:stage:1',title:'Выбор школы и курса — '+school,completed:false,dueDate:null};
 account.state.checklistItems=[{...item}];
 ctx.data.checklistItems=[{...item}];
 const calls=()=>ctx.calls.filter(c=>c.path.startsWith('/api/checklist-items')&&c.method!=='GET');
 for(const language of ['jp','en','ru','jp'] as const){
  account.changeLanguage(language);account.renderAccount();
  const expected=labels[language].stages[0]+' — '+school;
  for(const selector of ['#checklistList','#accountRoute','#overviewTasks']){
   const row=doc.querySelector(selector+' [data-task-id="saved-stage"]');
   assert.ok(row,selector);
   assert.equal(row.querySelector('strong')?.textContent,expected);
   assert.equal(row.querySelector('input')?.getAttribute('aria-label'),expected);
  }
  assert.equal(doc.querySelector('#documentRouteSelect option:checked')?.textContent,school+{jp:' · 12か月',ru:' · 12 мес.',en:' · 12 months'}[language]);
  assert.deepEqual(account.state.checklistItems,[item]);
 }
 assert.equal(calls().length,0);
 account.setPlannerView('tasks');
 const edit=()=>doc.querySelector<HTMLButtonElement>('#checklistList .planner-task-actions button')!.click();
 edit();
 const input=doc.querySelector<HTMLInputElement>('#taskEditForm [name=title]')!;
 assert.equal(input.value,'学校・コースを選ぶ — '+school);
 doc.querySelector<HTMLInputElement>('#taskEditForm [name=dueDate]')!.value='2028-03-12';
 await ctx.submit('taskEditForm');
 assert.deepEqual(calls().map(c=>c.body),[{dueDate:'2028-03-12'}]);
 assert.equal(account.state.checklistItems[0]!.title,item.title);
 edit();
 doc.querySelector<HTMLInputElement>('#taskEditForm [name=title]')!.value='Моя встреча';
 await ctx.submit('taskEditForm');
 account.changeLanguage('en');
 assert.equal(doc.querySelector('#checklistList strong')?.textContent,'Моя встреча');
 assert.equal(calls().length,2);
});
