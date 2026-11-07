import {createRouteBudgetCopy} from './route-budget-copy';
import type {RouteBudgetModels} from './route-budget-model';
type Models=Pick<typeof import('./study-budget-entry'),'routeBudgetSource'|'routeBudgetLivingDefaults'|'studyNumeric'|'normalizeRouteBudget'|'calculateRouteBudget'>;
type Views=Pick<typeof import('./language-entry'),'renderBudgetReport'|'mountBudgetControls'>;
export interface RouteBudgetBridgeHost extends RouteBudgetModels {JSGStudyBudgetModel:Models;JSGRouteLanguages:Views;JSGRouteBudget?:unknown}

/** Live compatibility ports only. Calculations and visible views remain owned
 * by their existing strict model and React controller, not copied into a facade. */
export function installRouteBudget(root:RouteBudgetBridgeHost){
 const {routeBudgetSource:source,routeBudgetLivingDefaults:defaults,studyNumeric:amount}=root.JSGStudyBudgetModel,copy=createRouteBudgetCopy();
 const local=(language:string)=>copy[language as keyof typeof copy]||copy.ru;
 function normalize(value:unknown){return root.JSGStudyBudgetModel.normalizeRouteBudget(value);}
 function calculate(state:Parameters<Models['calculateRouteBudget']>[0],school:Parameters<Models['calculateRouteBudget']>[1],now?:Parameters<Models['calculateRouteBudget']>[2]){
  return root.JSGStudyBudgetModel.calculateRouteBudget(state, school, now, root);
 }
 function render(target:HTMLElement,budget:unknown,language:string,context=''){return root.JSGRouteLanguages.renderBudgetReport(target,budget,language,local(language),context);}
 function controls(form:HTMLFormElement,state:Parameters<Views['mountBudgetControls']>[1],language:string){return root.JSGRouteLanguages.mountBudgetControls(form,state,local(language),source);}
 const api=Object.freeze({normalize,calculate,controls,render,defaults,amount});root.JSGRouteBudget = api;return api;
}
