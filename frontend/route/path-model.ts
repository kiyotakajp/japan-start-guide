import {createPathCopy,gateCopy,studyCopy,sources} from './path-copy';
import type {MatchAnswers} from './matcher-model';
import type {Language} from './languages';
import type {LanguageAdviceData,PreparationAction} from './LanguageAdvice';
import type {StudyCalendarData} from './StudyCalendar';
type PathCopy=ReturnType<typeof createPathCopy>;
type LanguagePorts=Pick<typeof import('./language-entry'),'considersEnglish'|'needsStudyChoice'|'normalize'|'languageAdvice'|'renderStudyCalendar'> & {copy:Record<Language,Record<string,string>>};
export interface PathHost {
 JSGRouteLanguages:LanguagePorts;
 JSGRouteMatcher:{needsLanguage:(answers:MatchAnswers)=>unknown;languagePath:(answers:MatchAnswers)=>boolean};
 JSGWorkGuide?:{languageAdvice:(answers:MatchAnswers,language:string)=>string;sources:{tests:[string,string]}};
 JSGRoutePath?:unknown;
}
export interface CalendarPeriod {school?:string;start:string;months?:number|string}
/** Gates and period boundaries retain the planner's existing rules. Views,
 * canonical saved answers and calculators remain owned by their current ports. */
export function installRoutePath(root:PathHost){
 const copy=createPathCopy(),local=(lang:string)=>(copy[lang as keyof PathCopy]||copy.ru);
 function workGate(answers:MatchAnswers,lang='ru'){
  if(answers.goal!=='work'||!['company','ssw'].includes(answers.workTarget!)||!answers.japanese)return null;
  const c=gateCopy[lang as Language]||gateCopy.ru,ssw=answers.workTarget==='ssw',level=ssw?'N4+':'N2–N1';
  return {...c,level,requiresSchool:!(ssw?['n4','n3','n2']:['n2']).includes(answers.japanese),required:c.required.replace('{level}',level),schoolError:c.schoolError.replace('{level}',level),explanation:ssw?c.ssw:c.company,url:ssw?'https://www.ssw.go.jp/en/about/sswv/exam/':'https://www.jetro.go.jp/en/invest/setting_up/section2/page4.html'};
 }
 function studyGate(answers:MatchAnswers,lang='ru'){
  if(answers.goal!=='study'||!['college','university'].includes(answers.studyTarget!)||!answers.japanese||root.JSGRouteLanguages?.considersEnglish(answers))return null;
  const c=studyCopy[lang as Language]||studyCopy.ru,target=answers.studyTarget as 'college'|'university';
  return {...c,kind:'study',title:local(lang).recommend,level:target==='college'?'N3+':'N2–N1',requiresSchool:!(target==='college'?['n3','n2']:['n2']).includes(answers.japanese),required:c[target],explanation:local(lang)[target],source:local(lang).source,url:sources[target]};
 }
 const preparationGate=(answers:MatchAnswers,lang='ru')=>workGate(answers,lang)||studyGate(answers,lang);
 function adviceData(answers:MatchAnswers,lang:string,questionnaire?:boolean):LanguageAdviceData {
  const c=local(lang),sc=studyCopy[lang as Language]||studyCopy.ru,english=root.JSGRouteLanguages.considersEnglish(answers),university=answers.goal==='study'&&answers.studyTarget==='university'&&!english;
  const data:LanguageAdviceData={kind:'hidden',disabled:false,title:null,target:university?{title:sc.universityTarget,note:sc.universityNote}:null,warning:null,explanation:null,lead:null,details:[],detailsLabel:({ru:'Подробнее об уровнях и требованиях',en:'More about levels and requirements',jp:'日本語レベルと条件の詳細'} as Record<string,string>)[lang]||'Подробнее',actions:[],status:null,links:[]};
  if(answers.goal==='travel'||!answers.japanese&&!university)return data;
  if(!answers.japanese)return {...data,kind:'target'};
  const gate=questionnaire&&preparationGate(answers,lang);
  if(gate&&gate.requiresSchool)return {...data,kind:'required',title:gate.title,warning:gate.required,explanation:gate.explanation,status:gate.next,actions:[{value:'school',title:c.questionnaireSchool,primary:true,pressed:null},...('kind'in gate?[{value:'english' as const,title:gate.english,primary:false,pressed:null}]:[])],links:[{title:gate.source,url:gate.url}]};
  const m=root.JSGRouteMatcher,lc=root.JSGRouteLanguages.copy[lang as Language]||root.JSGRouteLanguages.copy.ru;
  const targets=answers.goal==='study'?(['college','university','language'].includes(answers.studyTarget!)?[answers.studyTarget!]:['university','college']):[answers.goal!],paragraphs:string[]=[];
  if(english){paragraphs.push(lc.explanation!,lc.assessment!);if(['unknown','beginner'].includes(root.JSGRouteLanguages.normalize(answers).english))paragraphs.push(lc.preparation!);if(root.JSGRouteLanguages.normalize(answers).studyTeaching==='both')paragraphs.push(lc.both!);if(answers.languagePath==='school')paragraphs.push(lc.schoolOnly!);}
  for(const target of english?[]:[...new Set([...targets,'language'])])paragraphs.push(target==='work'&&root.JSGWorkGuide?root.JSGWorkGuide.languageAdvice(answers,lang):(c as unknown as Record<string,string>)[target]||'');
  paragraphs.push(c.optional);
  return {...data,kind:'optional',title:english?lc.title!:answers.japanese==='unknown'?lc.unknownJapanese||c.ready:m.needsLanguage(answers)?c.recommend:c.ready,lead:paragraphs[0]||'',details:paragraphs.slice(1),actions:[{value:'school',title:questionnaire?c.questionnaireSchool:c.school,primary:!english,pressed:m.languagePath(answers)},{value:'skip',title:questionnaire?c.questionnaireSkip:c.skip,primary:english,pressed:answers.languagePath==='skip'}],status:questionnaire&&answers.languagePath!=='skip'?c.questionnaire:answers.languagePath==='skip'?c.skipped:m.languagePath(answers)?c.chosen:english?lc.scope!:c.cost,links:[...new Set([...targets.filter(target=>sources[target as keyof typeof sources]),'language'])].map(key=>({title:`${c.source} · ${key==='language'?'ISI':key==='work'||key==='move'?'ISA':'Study in Japan'} ↗`,url:key==='work'&&answers.workTarget==='ssw'&&root.JSGWorkGuide?root.JSGWorkGuide.sources.tests[1]:sources[key as keyof typeof sources]}))};
 }
 function panel(host:HTMLElement,answers:MatchAnswers,lang:string,onChoose:(value:PreparationAction)=>void,{questionnaire=false}={}){root.JSGRouteLanguages.languageAdvice(host,adviceData(answers,lang,questionnaire),onChoose);}
 function calendar(answers:MatchAnswers,state:CalendarPeriod|null|undefined):StudyCalendarData['model']{
  if(root.JSGRouteLanguages?.considersEnglish(answers))return null;
  if(answers.goal!=='study'||answers.studyTarget==='language'||!String(state?.school).startsWith('language-'))return null;
  if(!/^20\d{2}-(0[1-9]|1[0-2])$/.test(state!.start)||![6,12,15,18,21,24].includes(Number(state!.months)))return null;
  const [year,month]=state!.start.split('-').map(Number),start=year!*12+month!-1,end=start+Number(state!.months),stamp=(n:number)=>`${Math.floor(n/12)}-${String(n%12+1).padStart(2,'0')}`;
  const april=Math.floor(end/12)*12+3+(end%12>3?12:0),shorter=[24,21,18,15,12].find(n=>n<Number(state!.months)&&(start+n)%12===3)||null;
  return {end:stamp(end),april:stamp(april),gap:april-end,shorter:shorter as NonNullable<StudyCalendarData['model']>['shorter']};
 }
 function renderCalendar(host:HTMLElement,answers:MatchAnswers,state:CalendarPeriod|null|undefined,lang:string,onDuration:(months:number)=>void){return root.JSGRouteLanguages.renderStudyCalendar(host,calendar(answers,state),lang as Language,local(lang),sources.calendar,onDuration);}
 const api=Object.freeze({ copy, adviceData, panel, workGate, studyGate, preparationGate, calendar, renderCalendar });root.JSGRoutePath=api;return api;
}
