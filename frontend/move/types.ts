import type {Language} from '../route/languages';
import type {StudyContext} from '../route/study-context';
import type {workGuideCopy,workGuideSources} from '../work/guide-copy';

export type InstitutionType='language'|'university'|'college';
export type WorkPath='baito'|'ssw'|'career';
export type StudentTab='arrival'|'cityhall'|'workpermit'|'mynumber'|'pension'|'parttime'|'housing'|'useful';
export interface InstitutionText{city?:string;level?:string;cost?:string;direction?:string;audience?:string;review?:string;entrance?:string;tags?:readonly string[]}
export interface Institution extends Record<string,unknown>{name:string;displayName?:string;city:string;level:string;cost:string;direction:string;audience:string;review?:string;entrance?:string;tags:readonly string[];url:string;originalIndex?:number;i18n?:Partial<Record<Language,InstitutionText>>}
export interface ListedInstitution extends Institution{originalIndex:number;estimatedCost:number}
export interface RequirementItem{title:string;description:string;bullets:readonly string[]}
export interface Requirements{language:string;money:string;items:readonly string[]}
export interface LocalizedRequirements extends Omit<Requirements,'items'>{items:readonly (string|RequirementItem)[]}
export interface FilterOption{value:string;labelKey:string;keywords:readonly string[]}
export interface InstitutionFilters{search:string;teaching:'all'|'japanese'|'english'|'both';advancedOpen:boolean;englishHelpOpen:boolean;city:string;field:string[];level:string[];extra:string[];sort:string}
export interface EnglishProgramme{id:string;schoolId:string;name:string;cities:readonly string[];fields:readonly string[];summary:Record<Language,string>;admissions:string;source:string;checked:string}
export interface InstitutionFact{source:string;checked:string;text:Record<Language,string>;status?:string}
export type FactKey='summary'|'fees'|'requirements'|'deadline'|'housing';
export interface InstitutionRecord extends Partial<Record<FactKey,InstitutionFact>>{id:string;fees:InstitutionFact;additionalSources?:readonly string[]}
export type InstitutionFactLabels=Record<FactKey|'details'|'source'|'checked'|'pending'|'notice',string>;
export interface MoveModels{
 appI18n?:{t:(key:string)=>string;getLanguage:()=>Language};
 JSGGuideCatalog:{study:Record<InstitutionType,{institutions:readonly Institution[];requirements:Requirements}>;schoolCities:(school:Institution|undefined)=>string[];cityLabel:(city:string,language:Language)=>string};
 JSGInstitutionData?:{get:(name:string|undefined,city?:string)=>InstitutionRecord|null;estimate:(name:string,city:string|undefined,months:number)=>{status:'estimate';low:number;high:number}|{status:'unknown'};labels:Record<Language,InstitutionFactLabels>};
 JSGSchoolProfiles?:{get:(name:string,city?:string)=>Partial<Record<FactKey,InstitutionFact>>|null};
 JSGEnglishPrograms?:{programmes:readonly EnglishProgramme[];forSchool:(id:string)=>EnglishProgramme[]};
 JSGStudyContext:typeof import('../route/study-context');
 JSGWorkGuide?:{copy:typeof workGuideCopy;sources:typeof workGuideSources};
 moveDetailTranslations?:{entrance:Record<string,readonly [string,string]>;requirements:Record<string,Partial<Record<Language,readonly [string,...string[]]>>>};
}
export interface MoveModelPorts{language:()=>Language;context:()=>StudyContext;state:InstitutionFilters;initialLanguage:Language}
