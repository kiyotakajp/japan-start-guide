import type {Language} from '../lib/preferences';
import {arrivalWords,arrivalTaskRows} from './arrival-copy';
import {validDate} from '../lib/iso-date';
export {validDate};

export interface ArrivalState {enabled:boolean;arrivalDate:string|null;accommodationAddress:string;schoolAddress:string;contactNote:string}
export interface ArrivalTask {id:string;category:string;itemKey?:string;title:string;completed?:boolean;dueDate?:string|null}
export interface ArrivalRoute {
  id:string;title:string;itemType?:string;itemKey?:string;
  metadata?:{goal?:unknown;answers?:Record<string,unknown>};arrivalState?:unknown;arrivalVersion?:number;
}
export interface ArrivalStep {key:string;group:'first'|'next';itemKey:string;title:string;task:ArrivalTask|undefined}
export interface ArrivalModel {route:ArrivalRoute;lang:unknown;city:string;schoolName:string;schoolUrl:string|null;steps:ArrivalStep[]}
export type ArrivalCopy=Record<keyof typeof arrivalWords,string>;
const language=(value:unknown):Language=>value==='en'||value==='jp'?value:'ru';
export const copy=(value:unknown):ArrivalCopy=>Object.fromEntries(Object.entries(arrivalWords).map(([key,words])=>[key,words[language(value)]])) as ArrivalCopy;
export function normalize(value:unknown):ArrivalState {
  const raw=value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
  const text=(key:string,max:number)=>typeof raw[key]==='string'?raw[key].slice(0,max):'';
  return{enabled:raw.enabled===true,arrivalDate:validDate(raw.arrivalDate)?raw.arrivalDate:null,
    accommodationAddress:text('accommodationAddress',400),schoolAddress:text('schoolAddress',400),contactNote:text('contactNote',600)};
}
export function arrivalTaskTitle(key:string,saved:string|undefined,lang:unknown){
  const words=arrivalTaskRows.find(([id])=>id===key)?.[2];
  return words&&(!saved||Object.values(words).includes(saved))?words[language(lang)]:saved;
}
export function tasks(route:ArrivalRoute,lang:unknown,existing:readonly ArrivalTask[]=[]):ArrivalStep[] {
  const goal=route.metadata?.goal,school=goal==='study'||(goal==='move'||goal==='work')&&route.metadata?.answers?.languagePath==='school';
  return arrivalTaskRows.filter(([, , ,when])=>!when||when==='school'&&school||when==='work'&&goal==='work'&&!school||when==='resident'&&goal!=='travel')
    .map(([key,group,title])=>{const itemKey=`arrival-v1:${route.id}:${key}`,task=existing.find(item=>item.category==='arrival'&&item.itemKey===itemKey);
      return{key,group,itemKey,title:arrivalTaskTitle(key,task?.title,lang)??title[language(lang)],task};});
}
export function https(value:unknown):string|null {
  try{if(typeof value!=='string')return null;const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:null;}catch{return null;}
}
export const sources=Object.freeze({isa:'https://www.moj.go.jp/isa/support/guidance/index.html?hl=en',jnto:'https://faq.japan-travel.jnto.go.jp/en/plan/hotline/'});
export const guides=(lang:unknown)=>{const c=copy(lang);return[{title:c.arrivalGuide,href:'guide.html#arrival'},{title:c.apps,href:'guide.html#arrival-apps'},{title:c.phrases,href:'guide.html#everyday-japanese'},{title:c.urgent,href:'guide.html#urgent-help'}];};
export const contacts=(lang:unknown)=>{const c=copy(lang);return[{title:c.ambulance,number:'119'},{title:c.police,number:'110'},{title:c.hotline,number:'050-3816-2787'}];};
const escapes:Record<string,string>={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const escape=(value:unknown)=>String(value??'').replace(/[&<>"']/g,char=>escapes[char]!);
export function offlineDocument(model:ArrivalModel, includePrivate = false, date = new Date()) {
    const c = copy(model.lang), state = normalize(model.route.arrivalState);
    const row = (label:unknown,value:unknown) => `<p><strong>${escape(label)}</strong><br>${escape(value || c.unknown)}</p>`;
    const link = (label:unknown,url:unknown) => `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}</a>`;
    return `<!doctype html><html lang="${language(model.lang) === "jp" ? "ja" : language(model.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${escape(c.title)} · Japan Start Guide</title><style>body{margin:0;background:#111b30;color:#eef1ff;font:16px/1.65 system-ui,sans-serif}main{max-width:760px;margin:auto;padding:26px 20px}section{background:#1c2840;border:1px solid #63718d;border-radius:18px;margin:18px 0;padding:20px}h1{color:#edade0}h2{font-size:1.2rem}a{color:#b5e9df}p,li{overflow-wrap:anywhere;white-space:pre-line}li{margin:12px 0}small{color:#c2cce0}@media print{body{background:white;color:#17213a}section{background:white;break-inside:avoid}a,h1{color:#35416d}}</style></head><body><main><small>Japan Start Guide · ${escape(c.snapshot)} ${escape(date.toISOString().slice(0,10))}</small><h1>${escape(c.title)}</h1><p>${escape(c.offlinePrivacy)}</p><section><h2>${escape(model.route.title)}</h2>${row(c.city,model.city)}${model.schoolName ? row(c.school,model.schoolName) : ""}${https(model.schoolUrl) ? link(c.official,https(model.schoolUrl)) : ""}</section><section><h2>${escape(c.tasks)}</h2><ul>${model.steps.map(step=>`<li>${step.task?.completed ? "✓" : "□"} ${escape(step.title)}${step.task?.dueDate && validDate(step.task.dueDate) ? ` · ${escape(step.task.dueDate)}` : ""}</li>`).join("")}</ul><p>${escape(c.taskHint)}</p>${model.route.metadata?.goal !== "travel" ? `<p>${escape(c.legal)}</p>${link(c.guidance,sources.isa)}` : ""}</section>${includePrivate ? `<section><h2>${escape(c.privateDetails)}</h2>${row(c.arrivalDate,state.arrivalDate)}${row(c.accommodationAddress,state.accommodationAddress)}${row(c.schoolAddress,state.schoolAddress)}${row(c.contactNote,state.contactNote)}</section>` : ""}<section><h2>${escape(c.help)}</h2>${contacts(model.lang).map(item=>row(item.title,item.number)).join("")}<p>${escape(c.hotlineHint)}</p>${link(c.checked,sources.jnto)}</section><section><h2>${escape(c.guides)}</h2><p>${escape(c.offlineTip)}</p><ul>${guides(model.lang).map(item=>`<li>${link(item.title,`https://japan-start-guide-ru.onrender.com/${item.href}`)}</li>`).join("")}</ul><p>${escape(c.offlineHint)}</p></section></main></body></html>`;
}
export const arrivalModel=Object.freeze({copy,normalize,validDate,tasks,arrivalTaskTitle,https,sources,guides,contacts,offlineDocument});
