import type {Answers} from './languages';
export type StudyType='language'|'college'|'university';
export type MoneyRange=[number,number];
export interface MatchAnswers extends Answers {workTarget?:string;education?:string;targetDate?:string;tripDays?:number;tripDaysUnknown?:boolean;travelStyle?:string;budget?:number|null}
interface School {name:string;cost:string;url:string}
export interface MatchCatalogue {
 routes:{id:string;title:unknown;budget:{en:string};cityIds:string[];days:number;category:string;preferredMonths?:number[]}[];
 study:Partial<Record<StudyType,{institutions:School[]}>>;
 schoolCities:(school:School)=>string[];campusName:(school:School,city:string)=>string;
}
export interface MatcherHost {
 JSGRouteLanguages?:{considersEnglish:(answers:MatchAnswers)=>unknown;needsStudyChoice:(answers:MatchAnswers,school:boolean)=>unknown};
 JSGTuitionEstimate?:{get:(name:string,city:string,months:number)=>{status:string;low:number;high:number}|null|undefined};
 JSGInstitutionData?:{get:(name:string)=>unknown};JSGRouteMatcher?:unknown;
}
/** Ordering only: the live catalogue and tuition service remain authoritative.
 * Scores are never admission, visa or job eligibility probabilities. */
export function installRouteMatcher(root:MatcherHost){
 function moneyRange(text:unknown):MoneyRange|null {
  const matches=String(text||'').match(/(?:¥|–|〜|—)\s*([\d,]+)/g)||[];
  const values=matches.map(value=>Number(value.replace(/[^\d]/g,''))).filter(value=>value>0);
  return values.length?[Math.min(...values),Math.max(...values)]:null;
 }
 const needsLanguage=(a:MatchAnswers)=>a.goal!=='travel'&&!root.JSGRouteLanguages?.considersEnglish(a)&&
  (a.goal==='study'&&a.studyTarget==='college'?['none','n5','n4']:a.goal==='study'&&a.studyTarget==='university'?['none','n5','n4','n3']:a.goal==='work'&&a.workTarget==='ssw'?['none','n5']:['none','n5','n4','n3']).includes(a.japanese!);
 const languagePath=(a:MatchAnswers)=>a.goal!=='travel'&&a.languagePath!=='skip'&&(a.languagePath==='school'||a.goal==='study'&&(a.studyTarget==='language'||needsLanguage(a)));
 const studyType=(a:MatchAnswers):StudyType|null=>languagePath(a)?'language':a.goal!=='study'?null:root.JSGRouteLanguages?.needsStudyChoice(a,false)?null:['language','college','university'].includes(a.studyTarget!)?a.studyTarget as StudyType:['bachelor','master'].includes(a.education!)?'university':'college';
 function match(answers:MatchAnswers,catalog:MatchCatalogue){
  if(answers.goal==='travel'){
   const month=/^\d{4}-(0[1-9]|1[0-2])$/.test(answers.targetDate||'')?Number(answers.targetDate!.slice(5)):null;
   const ranked=catalog.routes.map(route=>{
    const range=moneyRange(route.budget.en),city=answers.city==='any'||route.cityIds.includes(answers.city!);
    const knownDays=Number.isInteger(answers.tripDays)&&answers.tripDays!>0&&!answers.tripDaysUnknown;
    const days=knownDays?route.days<=answers.tripDays!:null,budget=range&&Number.isFinite(answers.budget)?answers.budget!>=range[1]:null,interest=route.category===answers.travelStyle;
    const seasonal=Boolean(route.preferredMonths?.length),season=seasonal&&month!==null?route.preferredMonths!.includes(month):null;
    return {kind:'route',id:route.id,title:route.title,days:route.days,cityIds:route.cityIds,range,city,duration:days,budget,interest,season,seasonal,fits:city&&days!==false&&budget!==false&&season!==false,
     score:(city?60:0)+(days===true?40:days===false?-40:0)+(interest?30:0)+(budget===true?20:budget===false?-20:0)+(season===false?-80:0)-(knownDays?Math.abs(route.days-answers.tripDays!):0),href:`travel.html?route=${encodeURIComponent(route.id)}#readyRoutes`};
   }).sort((a,b)=>Number(b.fits)-Number(a.fits)||b.score-a.score||a.id.localeCompare(b.id));
   const fitting=ranked.filter(item=>item.fits);return {mode:'travel',alternatives:!fitting.length,items:(fitting.length?fitting:ranked).slice(0,3)};
  }
  const type=studyType(answers);if(!type)return {mode:['work','move'].includes(answers.goal!)?answers.goal:'unknown',items:[]};
  const ranked=(catalog.study[type]?.institutions||[]).map((school,index)=>{
   const locations=catalog.schoolCities(school),campusCity=locations.find(city=>city.toLowerCase()===answers.city)||'',city=answers.city==='any'||Boolean(campusCity);
   const reference=root.JSGTuitionEstimate?.get(school.name,campusCity,12),enriched=root.JSGInstitutionData?.get(school.name);
   const range:MoneyRange|null=enriched?type==='language'&&reference?.status==='estimate'?[reference.low,reference.high]:null:/первый год/.test(school.cost)&&!/недел|месяц/.test(school.cost)?moneyRange(school.cost):null;
   const budget=range&&Number.isFinite(answers.budget)?answers.budget!>=range[1]:null;
   return {kind:'school',id:`${type}-${index}`,title:catalog.campusName(school,campusCity),schoolName:school.name,campusCity,cityText:campusCity||locations.join(' / '),type,range,city,budget,fits:city&&budget!==false,score:(city?60:0)+(budget===true?10:budget===false?-20:0),href:`move.html?school=${type}-${index}#study`,official:school.url};
  }).sort((a,b)=>Number(b.fits)-Number(a.fits)||b.score-a.score||a.title.localeCompare(b.title));
  const fitting=ranked.filter(item=>item.fits);return {mode:'study',alternatives:!fitting.length,items:(fitting.length?fitting:ranked.filter(item=>item.city)).slice(0,3)};
 }
 const api=Object.freeze({match,moneyRange,needsLanguage,languagePath,studyType});root.JSGRouteMatcher=api;return api;
}
