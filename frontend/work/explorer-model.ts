import {explorerPaths,explorerSectors,explorerWords} from './explorer-copy';
import type {Language} from '../route/languages';
import type {WorkChoiceData,WorkPathId} from '../route/WorkPathPicker';
import type {SectorChoiceData} from '../route/WorkSectorPicker';
export interface ExplorerGuide {
 sources:Record<string,readonly[string,string]>;
 copy:Record<Language,{sectorLabels:readonly string[];careLanguage:string;foodWarning:string;paths:Record<WorkPathId,readonly[string,string,string[],readonly string[]]>}>;
}
export interface ExplorerModels {JSGWorkGuide:ExplorerGuide}
export interface ExplorerSettings {excludeTargets?:string[]}
type Field=typeof explorerSectors[number];
type Word=keyof typeof explorerWords;
const tr=<T>(value:readonly T[],language:Language):T=>value[({ru:0,en:1,jp:2}[language]??0)]!;
export type ExplorerFieldFrame={kind:'field';paragraphs:{text:string;caution:boolean}[];source:{title:string;url:string}};
export type ExplorerResultFrame={kind:'result';overview:string;blocks:WorkChoiceData['items'][number]['blocks']|null;terms:string;glossary:string[];sources:{title:string;url:string}[]};
export type ExplorerAppendFrame=ExplorerFieldFrame|ExplorerResultFrame;
const sourceKeys:Record<WorkPathId,string[]>={company:['company'],ssw:['ssw','tests'],transfer:['company','statuses'],hsp:['hsp','hspQa'],baito:['baito']};
const blockKeys=['audience','example','start','caution'] as const;
const compact={
 ru:{lead:'Прочитай описание, раскрой подходящую ситуацию и выбери путь для своего плана.',unknownHint:'Можно пока оставить выбор открытым, изучить варианты ниже и вернуться к нему позже.'},
 en:{lead:'Read the descriptions, expand a relevant situation and choose a route for your plan.',unknownHint:'You can leave this open, explore the options below and decide later.'},
 jp:{lead:'説明を読み、気になる状況を開いてからプランのルートを選びましょう。',unknownHint:'今は未定のまま、下の選択肢を調べてから後で決めることもできます。'},
};
/** A live projection of the original catalogue. The guide remains the authority
 * for shared cautions/requirements/sources; no rules, state or persistence fork. */
export function createWorkExplorerModel(models:ExplorerModels){
 function label<K extends Word>(key:K,language:Language):typeof explorerWords[K][number]{return tr(explorerWords[key] as readonly (typeof explorerWords[K][number])[],language);}
 const guide=()=>models.JSGWorkGuide;
 const source=(field:Field)=>'page' in field?`https://www.ssw.go.jp/en/about/visa/${field.page}/`:guide().sources.ssw![1];
 const links=(keys:string[])=>keys.map(key=>({title:guide().sources[key]![0],url:guide().sources[key]![1]}));
 const glossarySources=()=>[{title:'MOFA',url:guide().sources.statuses![1]},{title:'ISA',url:guide().sources.tests![1]},{title:'JLPT',url:'https://www.jlpt.jp/e/about/levelsummary.html'}];
 function paragraphs(field:Field,language:Language){
  const lines:{text:string;caution:boolean}[]=[{text:tr(field.example,language),caution:false}];
  if('pending' in field&&field.pending)lines.push({text:label('pendingNote',language),caution:true});
  else{lines.push({text:label(field.id==='driving'?'driving':field.id==='rail'?'rail':'standard',language),caution:false});if(field.id==='care')lines.push({text:guide().copy[language].careLanguage,caution:false});if(field.id==='food')lines.push({text:guide().copy[language].foodWarning,caution:true});}
  return lines;
 }
 const blocks=(id:WorkPathId,language:Language)=>blockKeys.map(key=>({key,title:label(key,language),text:tr(explorerPaths[id][key],language)}));
 function sectorChoiceData(language:Language):SectorChoiceData{
  return{intro:label('fieldIntro',language),unknown:guide().copy[language].sectorLabels[0]!,selected:label('selected',language),reviewed:label('reviewed',language),choose:label('chooseField',language),official:label('official',language),groups:explorerWords.groups.map((title,index)=>({id:`group-${index}` as SectorChoiceData['groups'][number]['id'],title:tr(title,language),items:explorerSectors.filter(field=>field.group===index).map(field=>({id:field.id,title:tr(field.title,language),example:tr(field.example,language),flag:'pending' in field&&field.pending?label('pending',language):field.id==='food'?label('limited',language):null,paragraphs:paragraphs(field,language),url:source(field)}))}))};
 }
 function workChoiceData(language:Language,settings:ExplorerSettings={}):WorkChoiceData{
  return{intro:label('intro',language),lead:label('lead',language),unknown:label('unknown',language),unknownHint:label('unknownHint',language),selected:label('selected',language),choose:label('choose',language),requirements:label('requirements',language),terms:label('terms',language),...(settings.excludeTargets?.length?compact[language]:{}),glossary:explorerWords.termsList.map(value=>tr(value,language)),glossarySources:glossarySources(),items:(Object.keys(explorerPaths) as WorkPathId[]).filter(id=>!settings.excludeTargets?.includes(id)).map(id=>({id,title:tr(explorerPaths[id].title,language),short:tr(explorerPaths[id].short,language),blocks:blocks(id,language),requirements:guide().copy[language].paths[id][2],sources:links(sourceKeys[id])}))};
 }
 function fieldFrame(id:string,language:Language):ExplorerFieldFrame|null{const field=explorerSectors.find(field=>field.id===id);return field?{kind:'field',paragraphs:paragraphs(field,language),source:{title:label('official',language),url:source(field)}}:null;}
 function resultFrame(id:string,language:Language):ExplorerResultFrame{const found=(Object.keys(explorerPaths) as WorkPathId[]).find(key=>key===id);return{kind:'result',overview:label('overview',language),blocks:found?blocks(found,language):null,terms:label('terms',language),glossary:explorerWords.termsList.map(value=>tr(value,language)),sources:glossarySources()};}
 return{sectors:explorerSectors,paths:explorerPaths,label,workChoiceData,sectorChoiceData,fieldOptions:(language:Language):[string,string][]=>explorerSectors.map(field=>[field.id,tr(field.title,language)]),pathLabel:(id:string,language:Language)=>{const found=(Object.keys(explorerPaths) as WorkPathId[]).find(key=>key===id);return found?tr(explorerPaths[found].title,language):label('unknown',language);},fieldFrame,resultFrame};
}
