import type { ReactNode } from 'react';
import {createPortal} from 'react-dom';
import { z } from 'zod';
import { StudyContinuation, StudyContinuationFrame, continuationCopyKeys } from './StudyContinuation';
import type { ContinuationCopy, ContinuationView } from './StudyContinuation';
import { educationState } from './education';
import type { EducationAnswers } from './education';
import type { Language } from './languages';
import { tuitionReceiptSchema } from './tuition-receipt';
import { continuationMoneyKeys } from './continuation-model';
import type { ContinuationFirst, ContinuationState, ContinuationSchool, calculateStudyContinuation } from './continuation-model';

export interface ContinuationViewModels {
  JSGJourneyNext?: unknown;
  JSGJourneyHousing?: { copy: Record<Language,{fixed:string;legacy:string}> };
  JSGStudyPlan: { cities:(school:ContinuationSchool)=>string[]; savedCity?:unknown; missingSchoolCopy?:Record<Language,string> };
  JSGGuideCatalog: { campusName:(school:ContinuationSchool,city:string)=>string };
  JSGInstitutionData: { get:(name:string,city:string)=>{source:{url:string;checked:string;edition:string}}|null };
  JSGTuitionEstimate: { receiptData:(school:ContinuationSchool,city:string,months:number,language:Language)=>unknown };
}
export interface ContinuationControllerConfig {
  copy: unknown; contact:{site:string;note:string}; sources:Record<'college'|'university',string>;
  normalize:(value:unknown,first:ContinuationFirst)=>ContinuationState; eligible:(first:ContinuationFirst)=>boolean;
  suggestedStart:(first:ContinuationFirst)=>string; number:(value:unknown)=>number|null;
  schools:(type:string)=>ContinuationSchool[]; calculate:(first:ContinuationFirst)=>ReturnType<typeof calculateStudyContinuation>;
}
interface ViewPorts { render:(host:HTMLElement,content:ReactNode)=>void; unmount:(host:HTMLElement)=>void; cleanup:(host:HTMLElement,retire:()=>void)=>void }
const copySchema=z.object({...Object.fromEntries(continuationCopyKeys.map(key=>[key,z.string()])) as Record<typeof continuationCopyKeys[number],z.ZodString>,actions:z.array(z.string())});
const bindings=new WeakMap<HTMLElement,ReturnType<typeof bindStudyContinuation>>();
export const continuationFor=(section:HTMLElement)=>{const host=section.matches('[data-continuation-root]')?section:section.querySelector<HTMLElement>('[data-continuation-root]');return host?bindings.get(host):undefined;};
export function bindStudyContinuation(section:HTMLElement,first:ContinuationFirst,language:Language,notify:(first:ContinuationFirst,saved:string,storage:string)=>void,profile:ContinuationFirst & EducationAnswers,config:ContinuationControllerConfig,models:ContinuationViewModels,ports:ViewPorts){
  const c:ContinuationCopy=copySchema.parse(config.copy),doc=section.ownerDocument,compact=Boolean(models.JSGJourneyNext&&models.JSGJourneyHousing);
  const restored=profile.studyPlan as {continuation?:{school?:unknown}}|undefined,oldSchool=restored?.continuation?.school??first.continuation?.school;
  const state=first.continuation=config.normalize(first.continuation,first),owner=doc.createElement('span');
  const anchor=section.querySelector('.school-inquiry')||section.querySelector('.study-budget');if(!anchor)throw Error('Continuation needs study output');
  let retired=false,closing=false,host!:HTMLElement,returnParent:Node|null=null,returnNext:Node|null=null;
  const release=()=>{if(closing&&returnParent)returnParent.insertBefore(host,returnNext?.parentNode===returnParent?returnNext:null);};
  const layout=<StudyContinuationFrame section={section} target={node=>{if(node)host=node;}} release={release}/>;
  ports.render(owner,<>{layout}{null}</>);if(!host)throw Error('Missing committed continuation layout target');anchor.after(host);
  let missingSchool=Boolean(oldSchool&&!state.school),confirm=false,busy=()=>false,view:ContinuationView;
  const active=()=>!retired&&host.isConnected;
  const field=(key:string)=>host.querySelector<HTMLInputElement|HTMLSelectElement>(`[name="continuation-${key}"]`)!;
  const admission=():EducationAnswers=>{const basis=state.admissionBasis||profile.educationBasis;return {...profile,goal:'study',studyTarget:state.type,...(basis?{educationBasis:basis}:{})};};
  const blocked=()=>educationState(admission()).blocked;
  const saved=()=>notify({...first},c.saved,c.storage);
  const actions={review(){if(!active()||busy())return;state.admissionBasis=educationState(admission()).token;update();saved();},suggest(){if(!active()||busy())return;field('start').value=config.suggestedStart(first);changed(field('start'));if(models.JSGJourneyHousing){state.startMode='auto';saved();}},confirm(){if(!active()||busy())return;field('transition').dispatchEvent(new (doc.defaultView!.Event)('change',{bubbles:true}));}};
  function update(){
    if(!active())return;
    if(models.JSGJourneyHousing){state.months=state.type==='university'?48:24;if(state.startMode==='auto')state.start=config.suggestedStart(first);}
    host.hidden=!config.eligible(first);
    const education=profile.education==='school9'?admission():null,isBlocked=Boolean(education&&blocked());if(isBlocked)state.enabled=false;
    const list=config.schools(state.type),cities=[...new Set(list.flatMap(models.JSGStudyPlan.cities))].sort();if(models.JSGStudyPlan.savedCity&&state.city&&!cities.includes(state.city))cities.push(state.city);
    const local=list.filter(s=>models.JSGStudyPlan.cities(s).includes(state.city)),school=list.find(s=>s.id===state.school);
    const invalid=Array.from(host.querySelectorAll<HTMLInputElement>('input')).filter(input=>!input.disabled&&input.value!==''&&!input.validity.valid).map(input=>input.name.replace('continuation-',''));
    const budget=!host.hidden&&state.enabled?config.calculate(first):null;
    let message:string|null=null;
    if(!host.hidden&&state.enabled&&(invalid.length||!budget||budget.status!=='ready'))message=invalid.length?c.invalid:budget?.status==='overlap'?c.overlap:budget?.status==='invalid'?c.invalid:budget?.status==='dates'?{ru:'Предварительный бюджет первого этапа доступен. Выбери месяц начала языковой школы, чтобы рассчитать паузу и общий путь.',en:'The first-stage preliminary budget is available. Choose the language-school start month to calculate the gap and combined path.',jp:'第1段階の概算は確認できます。日本語学校の開始月を選ぶと、進学までの期間と全体予算を計算できます。'}[language]:c.incomplete;
    let href:string|null=null;if(school)try{const url=new URL(String(school.url));if(url.protocol==='https:')href=url.href;}catch{}
    const record=school&&budget?.status==='ready'?models.JSGInstitutionData.get(school.name,state.city):null;
    const facts=!compact&&school?tuitionReceiptSchema.parse(models.JSGTuitionEstimate.receiptData(school,state.city,state.months,language)).facts:null;
    view={language,copy:c,state,compact,automatic:Boolean(models.JSGJourneyHousing),cities,schools:local.map(s=>({id:s.id,title:models.JSGGuideCatalog.campusName(s,state.city)})),empty:models.JSGStudyPlan.savedCity&&missingSchool&&!state.school?models.JSGStudyPlan.missingSchoolCopy?.[language]||c.empty:state.city&&!local.length?c.empty:'',blocked:isBlocked,education,invalid,message,budget,contact:school?{title:`${config.contact.site}: ${models.JSGGuideCatalog.campusName(school,state.city)} ↗`,href,note:config.contact.note}:null,official:config.sources[state.type],facts,record:record?{url:record.source.url,checked:record.source.checked,edition:record.source.edition}:null,firstStart:String(first.start||''),firstEnd:budget?.status==='ready'?budget.firstBudget.end:null,housingNote:models.JSGJourneyHousing?.copy[language].fixed||'',housingIntro:models.JSGJourneyHousing?.copy[language].legacy||'',transitionLabel:{ru:'Дополнительно: экзамены и документы, ¥ (без жилья и переезда)',en:'Extra exams and documents, ¥ (excluding housing and moving)',jp:'追加の試験・書類費（円、住居・引越しを除く）'}[language],confirm,confirmHidden:state.transitionScope==='exams',confirmDisabled:busy(),confirmLabel:{ru:'Подтвердить дополнительные расходы без переезда',en:'Confirm extras exclude moving',jp:'引越しを除く追加費用を確認'}[language]};
    ports.render(owner,<>{layout}{createPortal(<StudyContinuation data={view} actions={actions}/>,host,'continuation-content')}</>);
    field('type').value=state.type;field('city').value=state.city;field('school').value=state.school;field('months').value=String(state.months);
    (field('enabled') as HTMLInputElement).checked=state.enabled;
    if(models.JSGJourneyHousing&&state.startMode==='auto')field('start').value=state.start;
  }
  function changed(input:HTMLInputElement|HTMLSelectElement){
    if(!active()||busy()||input.disabled||input.closest('fieldset[disabled],[inert]'))return;
    const key=input.name.replace(/^continuation-/,'');if(!['enabled','type','city','school','months','start',...continuationMoneyKeys].includes(key))return;
    if(['type','city','school'].includes(key))missingSchool=false;
    if(key==='enabled'&&(input as HTMLInputElement).checked&&blocked()){(input as HTMLInputElement).checked=false;update();return;}
    if(key==='enabled'){state.enabled=(input as HTMLInputElement).checked;if(state.enabled&&!state.start){state.start=config.suggestedStart(first);field('start').value=state.start;}}
    else state[key]=(continuationMoneyKeys as readonly string[]).includes(key)||key==='months'?config.number(input.value):input.value;
    if(models.JSGJourneyHousing&&key==='start')state.startMode=input.value?'manual':'auto';
    if(models.JSGJourneyHousing&&key==='transition')state.transitionScope='exams';
    if(['type','city','school','months','start'].includes(key)){state.fullTuition=null;state.laterAnnual=null;field('fullTuition').value='';field('laterAnnual').value='';}
    if(['type','city'].includes(key)){state.school='';state.transition=null;field('transition').value='';}
    if(key==='school'){state.transition=null;field('transition').value='';}
    if(key==='type'){state.months=state.type==='university'?48:24;field('months').value=String(state.months);if(!config.schools(state.type).some(s=>models.JSGStudyPlan.cities(s).includes(state.city)))state.city='';}
    if(key==='city'){state.rent=state.city==='Tokyo'?57000:41000;field('rent').value=String(state.rent);}
    update();saved();
  }
  const edit=(event:Event)=>{const target=event.target;if(!(target instanceof doc.defaultView!.HTMLElement)||!['INPUT','SELECT'].includes(target.tagName))return;const input=target as HTMLInputElement|HTMLSelectElement;if(event.type==='change'||input.type==='number'||input.type==='month')changed(input);};
  const binding={update,element:host,active,housing(nextBusy:()=>boolean){confirm=true;busy=nextBusy;update();},retire(){if(retired)return;retired=true;host.removeEventListener('change',edit);host.removeEventListener('input',edit);bindings.delete(host);}};
  bindings.set(host,binding);host.addEventListener('change',edit);host.addEventListener('input',edit);ports.cleanup(owner,binding.retire);
  ports.cleanup(host,()=>{returnParent=host.parentNode;returnNext=host.nextSibling;closing=true;binding.retire();ports.render(owner,<>{layout}{null}</>);if(host.parentNode!==section)section.appendChild(host);ports.unmount(owner);});update();return binding;
}
