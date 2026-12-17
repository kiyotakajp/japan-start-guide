import {createPlannerCopy} from '../route/planner-copy';
import {studyPlanText} from '../route/study-plan-copy';
import {copy as languageCopy} from '../route/languages';
import {profileCopy} from '../route/optional-answers';
import {documentCases,documentList,fundingLabels} from '../guide/document-checklist';
import type {DocumentCase,Funding} from '../guide/document-checklist';
import type {Language} from '../lib/preferences';

export type PlanLabels = Record<Language,{
 stages:readonly string[];
 actions:Record<string,readonly string[]>;
 guide:Record<string,string>;
}>;

/** Build once with the account document. Only the planner's label lists are
 * needed here, not its questionnaire, renderer or the user's saved answers. */
export function accountPlanLabels(): PlanLabels {
 const {localeData} = createPlannerCopy();
 function labels(lang:Language) {
  const plans = localeData[lang].plans, choice = profileCopy[lang], english = languageCopy[lang];
  const actions = {
   ...Object.fromEntries(Object.entries(plans).map(([key,plan])=>[key,plan[3].map(([label])=>label)])),
   studyExplore:[choice.map,choice.documents,choice.costs],
   studyEnglish:[english.map,english.admissions,english.feesAction]
  };
  const guide:Record<string,string>={};
  for(const kind of Object.keys(documentCases) as DocumentCase[]){
   for(const funding of Object.keys(fundingLabels) as Funding[]){
    for(const row of documentList(kind,funding)){
     guide[`documents-${kind}:${row.key}`]=`${documentCases[kind][lang]}: ${row.title[lang]}`;
    }
   }
  }
  return {actions,guide,stages:studyPlanText(lang).c.stages};
 }
 return {ru:labels('ru'),en:labels('en'),jp:labels('jp')};
}
