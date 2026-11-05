import {comparisonCanChoose,comparisonExpenses,schoolComparisonSchema} from './school-comparison';
import type {SchoolComparisonActions,SchoolComparisonData} from './school-comparison';
export interface SchoolComparisonView {data:SchoolComparisonData;actions:Pick<SchoolComparisonActions,'toggle'|'expand'|'choose'|'terms'>}
/** Native fields commit once; JSX owns their controls and values. This shared
 * boundary is used by both the result tree and retained standalone callers. */
export function bindSchoolComparison(host:HTMLElement,actions:SchoolComparisonActions,ports:{active:()=>boolean;paint:(view:SchoolComparisonView)=>void}){
 let data:SchoolComparisonData|null=null,retired=false;
 const active=()=>!retired&&ports.active()&&host.isConnected,live=()=>active()&&data!==null&&!host.closest('[hidden],[inert],fieldset[disabled]');
 const callbacks={
  toggle(id:string,checked:boolean){if(live()&&data!.available.some(school=>school.id===id)&&(!checked||data!.selected.includes(id)||data!.selected.length<3))actions.toggle(id,checked);},
  expand(){if(live()&&data!.selected.length>=2)actions.expand();},
  choose(id:string){const card=data?.cards.find(item=>item.id===id);if(live()&&card&&!data!.busy&&!actions.busy()&&comparisonCanChoose(card))actions.choose(id);},
  terms(){if(live()&&!actions.busy())actions.terms();},
 };
 function changed(event:Event){
  if(!live())return;const target=event.target;
  if(!(target instanceof HTMLInputElement||target instanceof HTMLSelectElement)||target.disabled||target.closest('[hidden],[inert],fieldset[disabled]'))return;
  const key=target.dataset.compareFocus;
  if(key==='add'&&target.value)callbacks.toggle(target.value,true);
  else if(key?.startsWith('expense-')){const expense=comparisonExpenses.find(item=>`expense-${item}`===key);if(expense)actions.expense(expense,target.value);}
  else if(key?.startsWith('programme-')){const card=data!.cards.find(item=>`programme-${item.id}`===key);if(card&&(!target.value||card.options.some(option=>option.id===target.value)))actions.programme(card.id,target.value);}
 }
 host.addEventListener('change',changed);
 return{active,update(value:unknown){
  if(retired||!ports.active())return false;
  const focused=host.contains(host.ownerDocument.activeElement)?host.ownerDocument.activeElement as HTMLElement:null;
  data=schoolComparisonSchema.parse(value);ports.paint({data,actions:callbacks});
  if(focused&&!focused.isConnected){const key=focused.dataset.compareFocus,fallback=[...host.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLButtonElement>('[data-compare-focus]')].find(field=>field.dataset.compareFocus===key&&!field.disabled)??host.querySelector<HTMLSelectElement>('[data-compare-focus="add"]');fallback?.focus({preventScroll:true});}
  return true;
 },retire(){retired=true;data=null;host.removeEventListener('change',changed);}};
}
export type SchoolComparisonBinding=ReturnType<typeof bindSchoolComparison>;
