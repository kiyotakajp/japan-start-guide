import type {Language} from '../lib/preferences';
import {savedSmallCopy} from './saved-copy';
import type {SavedRecord,SavedPorts,SavedDestination,NoteSnapshot,NoteDraft,NoteStatus} from './saved-contract';
export const noteStatuses:readonly NoteStatus[]=['saved','exploring','contacted','replied','chosen'];
export const noteSnapshot=(item:SavedRecord):NoteSnapshot=>({note:typeof item.personalNote==='string'?item.personalNote:'',status:noteStatuses.includes(item.progressStatus as NoteStatus)?item.progressStatus as NoteStatus:'saved',version:Number.isSafeInteger(item.noteVersion)&&item.noteVersion!>=0?item.noteVersion!:0});
export const noteDirty=(draft:NoteDraft)=>draft.note!==draft.base.note||draft.status!==draft.base.status;
export const newNote=(item:SavedRecord):NoteDraft=>{const base=noteSnapshot(item);return{base,note:base.note,status:base.status,open:false,busy:false,done:false,error:null,conflict:null};};
export const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const guides=/^guide:(admission|coe|jlpt|eju|arrival|daily-life|job-search|resume|job-offer|money-from-russia|visa-basics|visa-study-travel|visa-work|visa-family|visa-talent-business|visa-permanent|visa-documents|visa-renewal|visa-resident-rules|salary|tax-calendar|insurance-pension|attendance|changing-jobs|leaving-japan|commuter-passes|student-discounts|loyalty-points|bank-accounts-cards)$/;
export function savedDestination(saved:Pick<SavedRecord,'itemType'|'itemKey'|'metadata'>,safeLink:SavedPorts['safeLink']):SavedDestination{
 const key=saved.itemKey??'';
 if(saved.itemType==='study'&&key==='tool:hsp')return{href:'guide.html?restore=hsp#hsp-calculator',key:'openGuide'};
 if(saved.itemType==='study'&&/^tool:(salary|attendance)$/.test(key))return{href:`guide.html#${key.slice(5)}`,key:'openGuide'};
 if(saved.itemType==='study'&&guides.test(key))return{href:`guide.html#${key.slice(6)}`,key:'openGuide'};
 if(saved.itemType==='route'&&/^personal:(study|work|move|travel)$/.test(key))return{href:`personal-route.html?saved=${encodeURIComponent(key.slice(9))}#result`,key:'openSavedRoute'};
 if(saved.itemType==='video')return{href:`videos.html#${encodeURIComponent(String(saved.itemKey))}`,key:'openVideo'};
 const external=safeLink(saved.metadata?.url);return{href:external||(['study','school'].includes(saved.itemType)?'move.html#study':saved.itemType==='service'?'services.html#servicesList':'travel.html#travelPlanner'),key:external?'openSaved':'openGuide',external:Boolean(external)};
}
export function savedCard(item:SavedRecord,language:Language,ports:SavedPorts,draft:NoteDraft){
 const metadata=object(item.metadata),a=object(metadata.answers),goal=metadata.goal,study=goal==='study'||['work','move'].includes(String(goal))&&a.languagePath==='school';
 const city=item.itemType==='route'?goal==='work'&&!study&&a.workPlan?ports.workCity(a.workPlan,a):goal==='travel'&&a.tripPlan?ports.tripCity(a.tripPlan,a):study?object(a.studyPlan).city:a.city:metadata.city;
 const c=savedSmallCopy[language],type=item.itemType==='study'&&guides.test(item.itemKey??'')?c.guide:ports.t(`savedType${item.itemType[0]?.toUpperCase()??''}${item.itemType.slice(1)}`);
 const isHsp=item.itemType==='study'&&item.itemKey==='tool:hsp',stamp=isHsp&&typeof metadata.savedAt==='string'?new Date(metadata.savedAt):null;
 return{item,title:ports.displayTitle(item,language),city:typeof city==='string'?city:'',meta:isHsp?c.hsp:[type,typeof city==='string'?ports.cityLabel(city,language)||city:''].filter(Boolean).join(' · '),stamp:stamp&&Number.isFinite(stamp.getTime())?`${c.updated}: ${stamp.toLocaleString({ru:'ru-RU',en:'en-US',jp:'ja-JP'}[language])}`:'',destination:savedDestination(item,ports.safeLink),photo:ports.photo(city),draft};
}
export function savedResponse(value:unknown,id:string):SavedRecord|null{
 const item=object(value);return item.id===id&&typeof item.title==='string'&&typeof item.itemType==='string'&&typeof item.personalNote==='string'&&noteStatuses.includes(item.progressStatus as NoteStatus)&&Number.isSafeInteger(item.noteVersion)&&Number(item.noteVersion)>=0?item as unknown as SavedRecord:null;
}
