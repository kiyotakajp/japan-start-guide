import type {StudyFieldSchool} from './study-fields-data';
import type {JourneyStudy,JourneyAnswers,JourneyResult} from './journey-plan-model';
import type {RouteBudgetResult} from './route-budget-model';
import type {calculateStudyContinuation} from './continuation-model';

export interface OverviewStudy extends JourneyStudy {months:number|null}
export interface OverviewAnswers extends JourneyAnswers {goal?:string;city?:string;targetDate?:string;tripDays?:number;budget?:number|null}
export type OverviewPath=ReturnType<typeof calculateStudyContinuation>;
export type OverviewJourney=Omit<JourneyResult,'budget'|'path'>&{budget:RouteBudgetResult;path:OverviewPath};
export interface OverviewModels {
 JSGStudyPlan:{schools:(catalogue:unknown)=>StudyFieldSchool[]};JSGGuideCatalog:unknown;
 JSGJourneyPlan?:{calculate:(answers:OverviewAnswers)=>OverviewJourney|null};
 JSGRouteBudget:{calculate:(state:OverviewStudy,school:StudyFieldSchool)=>RouteBudgetResult|null};
 JSGStudyContinuation?:{calculate:(state:OverviewStudy)=>OverviewPath};
}
export type OverviewAction='genericNext'|'request'|'school'|'dates'|'second'|'expenses'|'journey';
export interface OverviewIssue {stage?:1|2;key:string}
export interface OverviewData {
 goal:string|undefined;generic?:true;first?:StudyFieldSchool|undefined;budget?:RouteBudgetResult|null;
 path?:OverviewPath|undefined;issues:OverviewIssue[];action:OverviewAction;journey?:OverviewJourney|null|undefined;
 total:number|null|undefined;totalLow?:number|null|undefined;complete:boolean;
}
export interface OverviewGroup {key:'tuition'|'rent'|'arrival'|'living'|'gap'|'reserve';low:number;high:number;missing:boolean;known:boolean}
/** Read-only grouping of existing model outputs, never another budget owner. */
export function createOverviewModel(root:OverviewModels){
 function model(state:OverviewStudy|null|undefined,answers:OverviewAnswers={}):OverviewData{
  if(!state)return{goal:answers.goal,generic:true,total:null,complete:false,action:'genericNext',issues:[]};
  const first=root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(s=>s.id===state.school),journey=root.JSGJourneyPlan?.calculate({...answers,studyPlan:state});
  const budget=journey?.budget||(first&&state.confirmed?root.JSGRouteBudget.calculate(state,first):null),path=journey?.path||root.JSGStudyContinuation?.calculate(state);
  const issues:OverviewIssue[]=(budget?.missing||[]).map(key=>({stage:1,key}));
  if(path?.status==='ready')for(const key of path.missing)issues.push({stage:2,key});
  if(path?.status==='ready'&&path.gapCost===null)issues.push({key:'gap'});
  let action:OverviewAction='request';
  if(!first||!state.confirmed)action='school';else if(!budget||path?.status==='dates')action='dates';else if(path&&path.status!=='ready')action='second';else if(budget.missing.some(key=>['tuition','extras'].includes(key)))action='request';else if(budget.missing.length)action='expenses';else if(path?.status==='ready'&&path.missing.length)action='second';else if(!budget.dateKnown)action='dates';
  if(journey?.missing.length&&!['school','dates','second'].includes(action))action='journey';
  return{goal:answers.goal||'study',first,budget,path,issues,action,journey,total:journey?journey.total:path?path.total:budget?.total??null,totalLow:journey?journey.totalLow:path?'totalLow' in path?path.totalLow:undefined:budget?.totalLow??null,complete:journey?journey.complete:path?path.complete:budget?.complete||false};
 }
 function breakdown(data:OverviewData):OverviewGroup[]{
  if(!data.budget||data.path&&data.path.status!=='ready')return[];
  const groups=new Map<OverviewGroup['key'],OverviewGroup>();
  const add=(key:OverviewGroup['key'],low:number|null,high:number|null,missing=false)=>{const group=groups.get(key)||{key,low:0,high:0,missing:false,known:false};group.missing||=missing||low===null||high===null;if(Number.isFinite(low)&&Number.isFinite(high)){group.low+=low!;group.high+=high!;group.known=true;}groups.set(key,group);};
  for(const line of data.budget.lines){const key=['tuition','extras'].includes(line.key)?'tuition':line.key==='rent'?'rent':['flight','setup'].includes(line.key)?'arrival':'living';add(key,line.low,line.high);}
  const path=data.path;
  if(path){add('tuition',path.tuitionLow,path.tuitionHigh,path.missing.some(key=>['firstYear','later'].includes(key)));for(const key of ['rent','living'] as const){const value=path.state[key]===null?null:path.state[key]*path.state.months;add(key,value,value);}add('arrival',path.state.transition,path.state.transition);if(path.gapMonths)add('gap',path.gapCost,path.gapCost);}
  const secondReserve=path?path.second-path.tuitionHigh!-path.life-(path.state.transition??0):0,secondReserveLow=path?path.secondLow-path.tuitionLow!-path.life-(path.state.transition??0):0;
  add('reserve',data.budget.contingencyLow+secondReserveLow,data.budget.contingency+secondReserve,!data.complete);
  if(data.journey){for(const line of data.journey.lines)add(line.group,line.low,line.high);add('reserve',data.journey.reserve,data.journey.reserve,!data.journey.complete);}
  return[...groups.values()];
 }
 const cityImages=new Set(['tokyo','kyoto','osaka','fukuoka','sapporo','okinawa','nara','kanazawa','hiroshima','hakone']);
 const cityImage=(city:unknown)=>{const key=String(city||'').toLowerCase();return cityImages.has(key)?`assets/images/travel/${key}-card.webp`:null;};
 return{model,breakdown,cityImage};
}
export type OverviewModel=ReturnType<typeof createOverviewModel>;
