import assert from 'node:assert/strict';
import type {PlannerFixture} from '../../test/helpers/account-planner-fixture';
import type {Language} from '../../frontend/lib/preferences';
import type {PersonalRoute} from '../../frontend/account/route-contract';
import {tripPlanTasks} from '../../frontend/travel/trip-plan-model';
import {installPlannerCopy} from '../../frontend/account/planner-copy';

const words:Record<Language,Record<string,string>>={ru:{},en:{},jp:{}};
installPlannerCopy(words);

/** Old captures contain the original saved task titles, including Russian
 * defaults on EN/JP screens. Keep their complete hashes and require an exact
 * round trip with only the label substitutions from the original producers. */
export function originalTaskSnapshot(ctx:PlannerFixture,lang:Language,snapshot:unknown) {
 const rendered=JSON.stringify(snapshot);
 if(lang==='ru')return rendered;
 const {state}=ctx.w.testAccount;
 const expected=new Map<string,string>();
 for(const item of state.savedItems){
  if(item.itemType!=='route')continue;
  const route=item as PersonalRoute;
  for(const step of ctx.w.JSGAccountDashboard.documentModel(route).steps)expected.set(step.key,step.title);
  if(route.metadata.goal==='travel')for(const task of tripPlanTasks(lang))expected.set(task.itemKey,task.title);
  if(route.metadata.goal==='work'&&route.metadata.answers?.workPlan){
   const work=ctx.w as PlannerFixture['w'] & {JSGWorkPlan:{tasks:(answers:unknown,lang:Language)=>{itemKey:string;title:string}[]}};
   for(const task of work.JSGWorkPlan.tasks(route.metadata.answers,lang))expected.set(task.itemKey,task.title);
  }
 }
 const translations=new Map<string,string>(),originals=new Map<string,string>();
 for(const task of state.checklistItems){
  const label=expected.get(task.itemKey);
  if(!label||label===task.title)continue;
  for(const pattern of ['{title}',words[lang].editNamed!,words[lang].deleteNamed!]){
   const stored=pattern.replace('{title}',()=>task.title),localized=pattern.replace('{title}',()=>label);
   originals.set(localized,stored);
   translations.set(stored,localized);
  }
 }
 const replace=(labels:Map<string,string>)=>(_key:string,value:unknown)=>typeof value==='string'?labels.get(value)??value:value;
 const historical=JSON.stringify(snapshot,replace(originals));
 const translated=JSON.stringify(JSON.parse(historical),replace(translations));
 assert.equal(rendered,translated,'every occurrence of the generated title must follow the current language');
 return historical;
}
