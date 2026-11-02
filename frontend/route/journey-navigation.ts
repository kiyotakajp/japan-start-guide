import { z } from 'zod';

const copyKeys = ['route','draft','study','work','other','choose','language','college','university','pending','city','unit','workStart','next','housing','housingHint','plan','planHint','continue','save','saving','saved','selected'] as const;
const copy = z.object(Object.fromEntries(copyKeys.map(key => [key, z.string()])) as Record<typeof copyKeys[number], z.ZodString>);
const pages = z.object({ study:z.string(), studyHint:z.string(), work:z.string(), skip:z.string(), studyEmpty:z.string() });
const stage = z.object({
  key:z.enum(['first','second','work']), type:z.enum(['language','college','university','work']),
  title:z.string().optional(), city:z.string(), cityLabel:z.string(), description:z.string().optional(),
  start:z.string().nullable().optional(), end:z.string().nullable().optional(), months:z.number().finite().nullable().optional(),
});
export const journeyNavigationSchema = z.object({
  language:z.enum(['ru','en','jp']), copy, pages, currentLabel:z.string(), next:z.string(),
  page:z.enum(['school','dates','study','work','housing','plan']), eligible:z.boolean(), studyEnabled:z.boolean(), careerEnabled:z.boolean(),
  stages:z.array(stage).max(3),
}).superRefine((data,ctx) => {
  if(new Set(data.stages.map(item=>item.key)).size!==data.stages.length)ctx.addIssue({code:'custom',message:'Duplicate journey stage'});
  for(const item of data.stages)if((item.key==='work')!==(item.type==='work'))ctx.addIssue({code:'custom',message:'Journey stage/type mismatch'});
});
export type JourneyNavigationData = z.infer<typeof journeyNavigationSchema>;
export type JourneyChoice = 'study' | 'work';
export interface JourneyNavigationSlots { heading:HTMLElement; hint:HTMLElement; choices:HTMLElement; workChoice:HTMLElement; empty:HTMLElement; panel:HTMLElement; guides:HTMLElement }
export interface JourneyNavigationActions { editable:()=>boolean; onChoose:(choice:JourneyChoice)=>void; onAdvance:()=>void }
export type JourneyIcon = 'study' | 'work' | 'book' | 'school' | 'home' | 'flag' | 'route';
interface Row { key:string; heading:string; description:string; detail:string; icon:JourneyIcon }
const emptyFirst = {ru:['Учебное заведение','Выбери город и школу'],en:['Institution','Choose a city and school'],jp:['留学先','都市と学校を選択']} as const;
/** A readonly presentation of the existing itinerary; no dates, prices or choices are inferred. */
export function journeyNavigationView(data:JourneyNavigationData) {
  const c=data.copy,rows:Row[]=[],date=(value:string|null|undefined)=>value&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(value)?new Intl.DateTimeFormat(data.language==='jp'?'ja-JP':data.language==='en'?'en-US':'ru-RU',{month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(`${value}-01T12:00:00Z`)):c.pending;
  for(const item of data.stages){
    const work=item.type==='work',city=item.cityLabel||c.city;
    rows.push({key:item.key,heading:work?c.work:c[item.type],description:work?item.description||c.pending:item.title||'',detail:work?`${city} · ${c.workStart}: ${date(item.start)}`:`${city} · ${date(item.start)} → ${date(item.end)} · ${item.months} ${c.unit}`,icon:work?'work':item.key==='first'?'school':'study'});
  }
  if(!rows.some(row=>row.key==='first'))rows.unshift({key:'first',heading:emptyFirst[data.language][0],description:emptyFirst[data.language][1],detail:'',icon:'school'});
  if(data.studyEnabled&&!rows.some(row=>row.key==='second'))rows.push({key:'second',heading:c.next,description:c.study,detail:c.pending,icon:'study'});
  if(!data.studyEnabled){const row:Row={key:'optional',heading:data.pages.study,description:data.pages.skip,detail:'',icon:'study'},work=rows.findIndex(row=>row.key==='work');if(work>=0)rows.splice(work,0,row);else rows.push(row);}
  if(!data.careerEnabled)rows.push({key:'work',heading:data.pages.work,description:data.pages.skip,detail:'',icon:'work'});
  rows.push({key:'housing',heading:c.housing,description:c.housingHint,detail:'',icon:'home'},{key:'plan',heading:c.plan,description:c.planHint,detail:'',icon:'flag'});
  const current=data.page==='school'||data.page==='dates'?'first':data.page==='housing'?'housing':data.page==='plan'?'plan':data.page==='work'?'work':rows.some(row=>row.key==='second')?'second':'optional';
  return {rows,current};
}
