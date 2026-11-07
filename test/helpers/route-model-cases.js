import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
export function createModelsFixture(root,rendererRoot=root){
 const {JSDOM,VirtualConsole}=createRequire(root+'/package.json')('jsdom'),errors=[];
 const virtualConsole=new VirtualConsole();virtualConsole.on('jsdomError',e=>errors.push(e.message));
 const dom=new JSDOM('<!doctype html><body></body>',{url:'https://example.test/personal-route.html',runScripts:'outside-only',virtualConsole});
 const win=dom.window;
 for(const file of ['guide-catalog','institution-data','college-data','school-fees','school-profiles','tuition-estimate'])win.eval(readFileSync(root+'/assets/js/'+file+'.js','utf8'));
 win.eval(readFileSync(rendererRoot+'/dist/client/assets/route-languages.js','utf8'));
 win.JSGWorkGuide={languageAdvice:(answers,lang)=>`live-work:${answers.workTarget}:${lang}`,sources:{tests:['tests','https://example.test/ssw-tests']}};
 return {win,dom,errors};
}
const json=value=>JSON.parse(JSON.stringify(value));
export function collectModelFrames(win){
 const m=win.JSGRouteMatcher,p=win.JSGRoutePath,frames=[];
 frames.push({kind:'api',matcher:{keys:Object.keys(m),frozen:Object.isFrozen(m),arity:Object.fromEntries(Object.entries(m).map(([key,value])=>[key,value.length]))},path:{keys:Object.keys(p),frozen:Object.isFrozen(p),arity:Object.fromEntries(Object.entries(p).filter(([,value])=>typeof value==='function').map(([key,value])=>[key,value.length])),copy:p.copy}});
 const profiles=[];let serial=0;
 for(const goal of ['study','work','move','travel','other'])for(const target of ['language','college','university','undecided'])for(const japanese of [undefined,'none','n5','n4','n3','n2','n1','unknown']){
  const index=serial++;profiles.push({goal,studyTarget:target,japanese,workTarget:index%2?'company':'ssw',education:index%3?'school':'bachelor',languagePath:[undefined,'school','skip'][index%3],studyTeaching:['japanese','english','both','any'][index%4],english:['beginner','intermediate','advanced','unknown'][index%4],city:['any','kyoto','fukuoka','missing'][index%4],budget:[null,0,500000,10000000][index%4],tripDays:index%2?7:0,tripDaysUnknown:index%3===0,travelStyle:index%2?'culture':'classic',targetDate:index%2?'2027-04':'bad'});
 }
 for(const answers of profiles){const before=JSON.stringify(answers);const decisions={needsLanguage:m.needsLanguage(answers),languagePath:m.languagePath(answers),studyType:m.studyType(answers),match:m.match(answers,win.JSGGuideCatalog)};
  frames.push(json({kind:'profile',answers,decisions,locales:['ru','en','jp','other'].map(lang=>({lang,work:p.workGate(answers,lang),study:p.studyGate(answers,lang),preparation:p.preparationGate(answers,lang),advice:p.adviceData(answers,lang),questionnaire:p.adviceData(answers,lang,true)})),unchanged:before===JSON.stringify(answers)}));
 }
 for(const year of [2026,2027,2028,2099])for(let month=1;month<=12;month++)for(const months of [6,12,15,18,21,24,0,'24',25]){
  const answers={goal:'study',studyTarget:'university'},state={school:'language-0',start:`${year}-${String(month).padStart(2,'0')}`,months},before=JSON.stringify(state);frames.push(json({kind:'calendar',state,result:p.calendar(answers,state),unchanged:before===JSON.stringify(state)}));
 }
 for(const text of ['',null,undefined,0,'¥ 1,000 – 2,000','1000 ¥','¥ 0 – 200','〜 12,345','¥ 500 — 400 — 600','invalid',{},['¥ 300']])frames.push(json({kind:'money',text,range:m.moneyRange(text)}));
 const calls=[],view=win.JSGRouteLanguages,oldAdvice=view.languageAdvice,oldCalendar=view.renderStudyCalendar;
 const callback=()=>{},host={},answers={goal:'study',studyTarget:'university',japanese:'n4'},state={school:'language-0',start:'2028-01',months:24};
 win.JSGRouteLanguages={...view,languageAdvice:(...args)=>{calls.push({method:'advice',host:args[0]===host,data:args[1],callback:args[2]===callback});return 'ignored';},renderStudyCalendar:(...args)=>{calls.push({method:'calendar',host:args[0]===host,data:args[1],language:args[2],copy:args[3],source:args[4],callback:args[5]===callback});return 'calendar-return';}};
 frames.push(json({kind:'forwarding',panel:p.panel(host,answers,'ru',callback,{questionnaire:true}),calendar:p.renderCalendar(host,answers,state,'jp',callback),calls}));
 win.JSGRouteLanguages={...view,languageAdvice:oldAdvice,renderStudyCalendar:oldCalendar};
 const old=p.copy.ru.ready;p.copy.ru.ready='live-copy';frames.push(json({kind:'mutable-copy',data:p.adviceData({goal:'study',studyTarget:'language',japanese:'n2'},'ru')}));p.copy.ru.ready=old;
 const oldLanguage=win.JSGRouteLanguages;win.JSGRouteLanguages=undefined;frames.push(json({kind:'absent-language',needsLanguage:m.needsLanguage({goal:'study',studyTarget:'college',japanese:'n4'}),studyType:m.studyType({goal:'study',studyTarget:'college',japanese:'n2'}),calendar:p.calendar({goal:'study',studyTarget:'university'},state)}));win.JSGRouteLanguages=oldLanguage;
 return json(frames);
}
