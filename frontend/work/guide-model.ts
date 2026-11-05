import {workGuideChecked,workGuideCopy,workGuideSources} from './guide-copy';
import type {Language} from '../route/languages';
import type {WorkChoiceData,WorkPathId} from '../route/WorkPathPicker';
import type {SectorChoiceData} from '../route/WorkSectorPicker';
export interface GuideExplorer {
 sectors:readonly {id:string}[];pathLabel:(id:string,language:Language)=>string;
 fieldOptions:(language:Language)=>[string,string][];workChoiceData:(language:Language)=>WorkChoiceData;
 sectorChoiceData:(language:Language)=>SectorChoiceData;label:(key:'overview'|'fieldHeading',language:Language)=>string;
}
export interface WorkGuideAnswers {goal?:unknown;workTarget?:unknown;workSector?:unknown;education?:unknown;japanese?:unknown;companions?:unknown;city?:unknown}
export interface WorkGuideSettings {excludeTargets?:WorkPathId[];externalSectorPicker?:unknown;container?:HTMLElement}
export const guideTargets=['undecided','company','ssw','transfer','hsp','baito'] as const;
export type GuideTarget=typeof guideTargets[number];
export const guideTarget=(value:unknown):GuideTarget=>guideTargets.find(target=>target===value)??'undecided';
export const guideText=(language:Language)=>workGuideCopy[language]||workGuideCopy.ru;
/** The live explorer remains the catalogue authority. Only its native sector
 * allowlist is captured at installation, exactly as the previous facade did. */
export function createWorkGuideModel(explorer:GuideExplorer){
 const sectors=['undecided',...explorer.sectors.map(field=>field.id),'other'];
 const normalize=(answers?:WorkGuideAnswers|null)=>({workTarget:guideTarget(answers?.workTarget),workSector:answers?.workTarget==='ssw'&&typeof answers.workSector==='string'&&sectors.includes(answers.workSector)?answers.workSector:'undecided'});
 const options=(language:Language)=>({workTarget:guideTargets.map(id=>[id,explorer.pathLabel(id,language)]),workSector:[['undecided',guideText(language).sectorLabels[0]],...explorer.fieldOptions(language),['other',guideText(language).sectorLabels.at(-1)]]});
 const questions=(language:Language)=>({workTarget:guideText(language).question,workSector:[guideText(language).sectorQuestion[0],{ru:'Сначала группа занятий. Подробности — внутри карточки.',en:'Start with a group of activities. Details are inside each card.',jp:'まず仕事のグループから。詳細は各カードで確認できます。'}[language]||guideText(language).sectorQuestion[1]]});
 const languageAdvice=(answers:WorkGuideAnswers,language:Language)=>normalize(answers).workTarget==='ssw'?guideText(language).sswLanguage:normalize(answers).workTarget==='baito'?guideText(language).paths.baito[2][0]:guideText(language).language;
 function recommendation(answers:WorkGuideAnswers,language:Language){
  const {workTarget}=normalize(answers),copy=guideText(language),path=workTarget==='undecided'?undefined:copy.paths[workTarget];
  if(answers.goal!=='work')return null;
  if(!path)return{actions:[[copy.compare,'#work-requirements'],[copy.search,'#work-search'],[copy.documents,'#work-documents']]};
  return{title:path[0],summary:path[1],reasons:[languageAdvice(answers,language)],actions:path[3].map((title,index)=>[title,['#work-requirements','#work-search','#work-documents'][index]])};
 }
 function viewData(answers:WorkGuideAnswers,language:Language,settings:WorkGuideSettings={}){
  return{language,checked:workGuideChecked,copy:guideText(language),sources:workGuideSources,value:normalize(answers),
   profile:Object.fromEntries((['education','japanese','companions','city'] as const).map(key=>[key,typeof answers[key]==='string'?answers[key]:''])),
   paths:explorer.workChoiceData(language),sectors:explorer.sectorChoiceData(language),overview:explorer.label('overview',language),fieldHeading:explorer.label('fieldHeading',language),
   sectorOptions:options(language).workSector,excludeTargets:settings.excludeTargets||[],externalSectorPicker:Boolean(settings.externalSectorPicker)};
 }
 return{copy:workGuideCopy,checked:workGuideChecked,sources:workGuideSources,normalize,options,questions,languageAdvice,recommendation,viewData};
}
