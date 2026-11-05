import type {Language} from './languages';
import type {OverviewData,OverviewModel,OverviewModels,OverviewStudy,OverviewAnswers} from './overview-model';
import type {ResultSummaryProps} from './result-summary';
import type {StudyCareerModel} from './study-career-model';
import type {ContinuationState} from './continuation-model';
import type {copy,visual,dateCopy,clarity,insuranceNote} from './overview-copy';

export type OverviewCopy={readonly [Key in Exclude<keyof typeof copy.en,'items'>]:string}&{readonly items:Readonly<Record<string,string>>};
export type OverviewVisual={readonly [Key in Exclude<keyof typeof visual.en,'categories'>]:string}&{readonly categories:Readonly<Record<string,string>>};
export interface OverviewServices extends Omit<OverviewModels,'JSGGuideCatalog'|'JSGStudyContinuation'>{
 JSGGuideCatalog:{campusName:(school:ReturnType<OverviewModels['JSGStudyPlan']['schools']>[number],city:string)=>string;campusUrl:(school:ReturnType<OverviewModels['JSGStudyPlan']['schools']>[number],city:string)=>string;cityLabel:(city:string|undefined,language:Language)=>string};
 JSGStudyContinuation?:NonNullable<OverviewModels['JSGStudyContinuation']>&{normalize:(value:unknown,first:OverviewStudy)=>ContinuationState};
 JSGStudyCareer?:{summary:(first:OverviewStudy|undefined,answers:OverviewAnswers,language:Language)=>ReturnType<StudyCareerModel['summary']>;copy:Record<Language,{after:string;unknownDate:string;timing:string;studyMoney:string}>};
 JSGSchoolMedia?:{get:(name:string,city:string|undefined)=>NonNullable<ResultSummaryProps['paths'][number]['media']>|null};
}
export interface OverviewPresentationConfig {
 language:Language;copy:OverviewCopy;visual:OverviewVisual;dateCopy:typeof dateCopy[Language];clarity:typeof clarity[Language];insuranceNote:typeof insuranceNote[Language];
 journeyCopy:Readonly<Record<string,unknown>>|undefined;compact:{details:string;incomplete:string;explore:string};journeyNext:boolean;
 model:OverviewModel;services:OverviewServices;workLabel:(value:unknown,language:Language)=>string;profileNotes:(answers:OverviewAnswers,language:Language)=>string[];
}
export interface OverviewTime {text:string;dateTime:string|undefined}
export interface OverviewLeg {name:string|undefined;city:string;typeLabel:string;image:string|null;duration:string|null;start:OverviewTime;end:OverviewTime|null;edit:'first'|'second'|'career'|null;url:string|null;career:{sector:string|null|undefined;dates:string;timing:string}|null}
export interface OverviewPresentation {
 data:OverviewData;purpose:string;tripDays:string|null;legs:OverviewLeg[];costs:ResultSummaryProps['costs'];preliminary:{title:string;note:string}|null;missingTuition:string|null;
 clarity:string|null;note:string|null;moves:{title:string;rows:({title:string;note:string}|string)[]}|null;
 groups:{key:string;high:number;label:string|undefined;value:string;known:string|null;incomplete:boolean}[];insurance:string|null;startup:string|null;gap:string|null;
 issues:string[];clarifyOpen:boolean;actionText:string;summary:ResultSummaryProps;
}
const from=(object:Readonly<Record<string,unknown>>|undefined,key:string|undefined):string|undefined=>{const value=key===undefined?undefined:object?.[key];return typeof value==='string'?value:undefined;};
/** Format canonical outputs once for both the original detailed overview and
 * its existing compact React summary. No saved state or new totals live here. */
export function presentOverview(config:OverviewPresentationConfig,state:OverviewStudy|undefined,answers:OverviewAnswers,context:{heading:string|undefined;hasChoices:boolean;nextLabel:string|undefined;busy:boolean;next:()=>void}):OverviewPresentation{
 const {language,copy:c,visual:v,services:s,journeyCopy:j}=config,data=config.model.model(state,answers),dc=config.dateCopy;
 const word=(key:string|undefined)=>from(c,key),journey=(key:string)=>from(j,key),visual=(key:string|undefined)=>from(v,key);
 const money=(value:unknown)=>typeof value!=='number'||!Number.isFinite(value)?c.unknown:new Intl.NumberFormat(language==='jp'?'ja-JP':language==='en'?'en-US':'ru-RU',{style:'currency',currency:'JPY',maximumFractionDigits:0}).format(value);
 const amount=(low:number|null|undefined,high:number|null|undefined)=>high===null||high===undefined?c.unknown:low===null||low===undefined||low===high?money(high):`${money(low)} – ${money(high)}`;
 const month=(value:unknown)=>/^20\d{2}-(0[1-9]|1[0-2])$/.test(String(value));
 const date=(value:unknown)=>month(value)?new Intl.DateTimeFormat(language==='jp'?'ja-JP':language==='en'?'en-US':'ru-RU',{month:'short',year:'numeric'}).format(new Date(`${value}-01T12:00:00`)):c.pending;
 const time=(value:unknown):OverviewTime=>({text:date(value),dateTime:month(value)?String(value):undefined});
 const city=(value:string|undefined)=>s.JSGGuideCatalog.cityLabel(value,language)||value||c.any;
 const paths:ResultSummaryProps['paths']=[],legs:OverviewLeg[]=[],costs:ResultSummaryProps['costs']=[];
 type School=ReturnType<OverviewModels['JSGStudyPlan']['schools']>[number];
 type Career=NonNullable<ReturnType<StudyCareerModel['summary']>>;
 const leg=(item:{name:string|undefined;city:string|undefined;start?:unknown;end?:unknown;months?:number|null;url?:string|null;type:string|undefined;edit?:'first'|'second'|'career';career?:Career;school?:School})=>{
  const careerCopy=s.JSGStudyCareer?.copy[language],image=config.model.cityImage(item.city),duration=item.months?`${item.months} ${c.month}`:null;
  const start=time(item.start),end=item.end?time(item.end):null,careerDates=item.career?(data.journey?.work?`${journey('budgetPeriod')}: ${date(data.journey.work.start)} → ${date(data.journey.work.end)} · ${data.journey.work.months} ${c.month}`:`${careerCopy!.after}: ${item.career.end?date(item.career.end):careerCopy!.unknownDate}`):null;
  const dates=careerDates??`${start.text}${end?` → ${end.text}`:''}`,media=item.school&&s.JSGSchoolMedia?.get(item.school.name,item.city);
  legs.push({name:item.name,city:city(item.city),typeLabel:`${v.stage} ${legs.length+1} · ${visual(item.type)||word(item.type)||c.study}`,image,duration,start,end,edit:item.edit??null,url:item.url&&/^https:\/\//.test(item.url)?item.url:null,career:item.career?{sector:item.career.sector,dates:careerDates!,timing:careerCopy!.timing}:null});
  paths.push({title:item.name??'',context:[city(item.city),dates,duration||''].filter(Boolean).join(' · '),city:city(item.city),dates,duration:duration||'',...item.type?{type:item.type}:{},...media?{media:{...media,alt:language==='ru'?media.alt:`${item.school!.name} · ${item.city}`}}:image?{media:{src:image,alt:''}}:{}});
 };
 if(data.first&&state){leg({name:s.JSGGuideCatalog.campusName(data.first,state.city),city:state.city,start:state.start,end:data.budget?.end,months:state.months,url:s.JSGGuideCatalog.campusUrl(data.first,state.city),type:data.first.type,edit:'first',school:data.first});
  if(data.path){const second=s.JSGStudyContinuation!.normalize(state.continuation,state),school=s.JSGStudyPlan.schools(s.JSGGuideCatalog).find(item=>item.id===second.school);leg({name:school?s.JSGGuideCatalog.campusName(school,second.city):c.chooseSecond,city:second.city,start:second.start,end:data.path.end,months:second.months,url:school?s.JSGGuideCatalog.campusUrl(school,second.city):null,type:second.type,edit:'second',...school?{school}:{}});}
 }else leg({name:context.heading||word(data.goal),city:answers.city==='any'?c.any:answers.city,start:answers.targetDate,type:data.goal});
 const career=s.JSGStudyCareer?.summary(state,answers,language);
 if(career){const profession=config.workLabel(career.career.regions,language);leg({name:profession?`${career.path} · ${profession}`:career.path,city:career.career.city==='any'?career.city:career.career.city,type:'work',edit:'career',career});}
 const preliminary=data.budget&&!data.budget.dateKnown,actionText=(data.action==='journey'?journey('review'):preliminary&&data.action==='dates'?dc.later:data.generic?(context.hasChoices?config.compact.explore:context.nextLabel)||c.genericNext:word(data.action))??'';
 const cost=(label:string|undefined,value:string)=>costs.push({label:label??'',value});
 if(data.generic){cost(c.total,c.unknown);if(answers.budget!==null&&Number.isFinite(answers.budget))cost(c.available,money(answers.budget));}
 else{cost(data.budget&&!data.budget.complete?config.clarity.start:c.start,amount(data.budget?.startupLow,data.budget?.startup));cost(data.complete?data.journey?journey('total'):career?s.JSGStudyCareer!.copy[language].studyMoney:c.total:c.partial,amount(data.totalLow,data.total));}
 if(data.journey?.fundingGap!==null&&data.journey?.fundingGap!==undefined)cost({ru:'Осталось накопить на весь путь',en:'Still to save for the whole path',jp:'全ルートの追加貯蓄額'}[language],money(data.journey.fundingGap));
 const missingTuition=data.budget?.tuition.status==='unknown'?{ru:'Стоимость обучения пока неизвестна и в эти суммы не включена.',en:'Tuition is still unknown and is not included in these amounts.',jp:'学費は未確認のため、この金額には含まれていません。'}[language]:null;
 const pathNote=data.path&&data.path.status!=='ready'?data.path.status==='overlap'?c.overlap:data.path.status==='invalid'?c.invalid:data.path.status==='dates'?dc.path:c.chooseSecond:null;
 const issues=data.issues.map(item=>`${item.stage?`${word(`stage${item.stage}`)}: `:''}${c.items[item.key]||word(item.key)||c.unknown}`);
 for(const item of data.journey?.missing||[])issues.push(`${item.stage?`${journey(item.stage)}: `:''}${journey(item.key)||c.unknown}`);
 if(pathNote)issues.push(pathNote);if(data.first&&!data.budget)issues.push(c.invalid);if(!data.generic&&(data.budget?.tuition.status!=='official'||data.path))issues.push(c.estimates);issues.push(data.generic?c.generic:c.source);
 const moves:OverviewPresentation['moves']=data.journey?.transitions.length?{title:journey('additional')??'',rows:data.journey.transitions.map(move=>({title:`${move.from||'—'} → ${move.to||'—'} · ${date(move.start)}`,note:`${journey('moving')}: ${move.moving===null?journey('unknown'):money(move.moving)} · ${journey('setup')}: ${move.setup===null?journey('unknown'):money(move.setup)}`}))}:null;
 if(moves&&data.journey!.work?.gapMonths!>0)moves.rows.push(`${journey('gap')}: ${data.journey!.work!.gapMonths} ${c.month} · ${money(data.journey!.work!.gap)}`);
 const groups=config.model.breakdown(data).map(group=>({key:group.key,high:group.high,label:v.categories[group.key],value:!group.known||group.missing&&group.high===0?v.unknown:amount(group.low,group.high),known:group.missing&&group.high>0?v.known:null,incomplete:group.missing}));
 const knownNote=config.clarity[data.complete?'estimate':'partial'];
 return{data,purpose:word(data.goal)||c.study,tripDays:!data.first&&answers.goal==='travel'&&Number.isInteger(answers.tripDays)?`${answers.tripDays} ${c.days}`:null,legs,costs,preliminary:preliminary?{title:dc.preliminary,note:dc.note}:null,missingTuition,clarity:!data.generic?knownNote:null,note:data.journey?journey('budgetNote')??'':career?career.note:null,moves,groups,insurance:groups.length&&data.budget?.tuition.insurance?config.insuranceNote:null,startup:data.budget?c.startupNote.replace('{n}',String(data.budget.startupMonths)):null,gap:data.path?.gapMonths!>0?`${c.gap}: ${data.path!.gapMonths} ${c.month}. ${c.gapNote}`:null,issues,clarifyOpen:Boolean(data.path&&data.path.status!=='ready'||data.first&&!data.budget),actionText,
  summary:{language,paths,costs,journey:Boolean(data.journey&&config.journeyNext),note:data.generic?c.generic:[knownNote,data.journey?journey('budgetNote'):career?.note].filter(Boolean).join(' '),pending:[pathNote,missingTuition,...issues,preliminary?dc.preliminary:'',...!state?config.profileNotes(answers,language):[]].filter((item):item is string=>Boolean(item)),next:{label:actionText,...data.complete?{}:{description:config.compact.incomplete},run:context.next},busy:context.busy}};
}
