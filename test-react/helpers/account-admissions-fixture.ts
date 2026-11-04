import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Script} from 'node:vm';
import {JSDOM} from 'jsdom';
import {readStudyFixtureFile} from '../../test/helpers/study-budget-source.js';
import type {AdmissionCard,AdmissionDetails,AdmissionSource,AdmissionsModel} from '../../frontend/account/admissions-model';
import type {AccountAdmissions,AdmissionsPorts} from '../../frontend/account/admissions-contract';
import type {AccountReactRuntime} from '../../frontend/account/runtime';
import type {NeighborhoodModel} from '../../frontend/account/neighborhood-model';
import type {Language} from '../../frontend/lib/preferences';

const catalogue=(await Promise.all(['guide-catalog','institution-data','college-data','school-profiles','study-plan','campus-access','school-neighborhood-model'].map(name=>readStudyFixtureFile(new URL(`../../assets/js/${name}.js`,import.meta.url),'utf8')))).join('\n;\n');
const bootstrap=['arrival-model','account-arrival','admissions-model','account-admissions'].map(name=>readFileSync(`assets/js/${name}.js`,'utf8')).join('\n;\n');
const catalogueScript=new Script(catalogue),bootstrapScript=new Script(bootstrap);
export const entry=readFileSync('assets/js/account-admissions.js','utf8');
export type Kind='loading'|'error'|'empty'|'cards'|'new'|'edit'|'catalogue'|'filtered'|'conflict'|'busy'|'source'|'noMatches';
export const original=JSON.parse(readFileSync('test/helpers/account-admissions-original.json','utf8')) as {base:string;cases:{lang:Language;kind:Kind;hash:string}[]};
export const details=():AdmissionDetails=>({schoolName:'Sample School A',city:'Kyoto',program:'Design',schoolUrl:'https://school.example/',stage:'conditions',deadlineDate:'2026-11-04',deadlineSource:'School email',nextAction:'Send documents',nextActionDate:'2026-10-01',notes:'Sample saved notes'});
export const first=():AdmissionCard=>({id:'11111111-1111-4111-8111-111111111111',version:2,details:details()});
export const cards=():AdmissionCard[]=>[first(),{id:'22222222-2222-4222-8222-222222222222',version:0,details:{...details(),schoolName:'Sample School B',stage:'response',deadlineDate:'2026-10-01',nextAction:'',nextActionDate:null,notes:'',schoolUrl:''}}];
export const tick=async()=>{for(let i=0;i<5;i++)await new Promise(setImmediate);};
export type Browser=Window & typeof globalThis & {fixture:{state:{user:{id:string}|null;savedItems:AdmissionSource[]};view:{view:string};lang:(value:Language)=>void};JSGAdmissions:AdmissionsModel;JSGAccountAdmissions:AccountAdmissions;JSGAccountReact:AccountReactRuntime;JSGAccountArrival:{retire:()=>void};JSGSchoolNeighborhood?:NeighborhoodModel;accountApi:AdmissionsPorts['api']};
// A separate closure owns only the releasable resource slot. Registering an
// after hook inside fixture() would retain every closed VM/window in its large
// lexical context until the 36-variant test finished.
function registerCleanup(t:TestContext,resource:Browser,errors:unknown[]){
  let current:Browser|null=resource;
  const close=()=>{const window=current;current=null;if(!window)return;try{window.JSGAccountAdmissions.retire();window.JSGAccountArrival.retire();}finally{window.close();}};
  t.after(()=>{close();assert.deepEqual(errors,[]);});return close;
}
export function semantic(node:Node):unknown {
  if(node.nodeType===3)return node.textContent;if(node.nodeType!==1)return null;const element=node as HTMLElement,field=['INPUT','TEXTAREA','SELECT'].includes(element.tagName),control=element as HTMLInputElement;
  const attrs=Array.from(element.attributes).filter(a=>!['selected','checked','value'].includes(a.name)).map(a=>[a.name,a.value]).sort((a,b)=>a[0]!.localeCompare(b[0]!));
  return[element.localName,attrs,...(field?[{value:control.value,disabled:control.disabled,required:control.required}]:[]),...(element.tagName==='TEXTAREA'?[]:Array.from(element.childNodes,semantic))];
}
export async function fixture(t:TestContext,kind:Kind='empty',lang:Language='ru',open=true,defaultCollation?:'ru-RU'|'en-US'){
  const dom=new JSDOM('<div id="accountAdmissions"></div>',{url:'https://example.test/account.html#admissions',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window as unknown as Browser,d=w.document,errors:unknown[]=[],calls:{path:string;method?:string;body?:unknown}[]=[],confirmations:string[]=[];
  // Fingerprints include option order. Pin only the VM's unspecified collation
  // to the OS used for that original capture; explicit application locales keep
  // the real Intl implementation. Never reorder/normalize the captured DOM.
  if(defaultCollation)w.eval(`{const compare=String.prototype.localeCompare;String.prototype.localeCompare=function(other,locales,options){return compare.call(this,other,locales??${JSON.stringify(defaultCollation)},options);};}`);
  w.Date=class extends Date{constructor(value?:string|number){super(value??'2026-11-04T12:00:00.000Z');}} as DateConstructor;
  Object.defineProperty(w.crypto,'randomUUID',{value:()=> '33333333-3333-4333-8333-333333333333'});w.addEventListener('error',event=>errors.push(event.error));
  w.eval(`var translations={ru:{},en:{},jp:{}},currentLanguage=${JSON.stringify(lang)},accountState={user:{id:'synthetic-owner'},savedItems:[]},plannerUi={view:'overview'};window.fixture={state:accountState,view:plannerUi,lang:value=>{currentLanguage=value;JSGAccountAdmissions.render();}};`);
  if(kind!=='new')catalogueScript.runInContext(dom.getInternalVMContext());let consent=true;w.confirm=value=>{confirmations.push(String(value));return consent;};
  const stored={items:['cards','edit','conflict','busy','noMatches'].includes(kind)?cards():[]};
  let respond:AdmissionsPorts['api']=async(path,options)=>{
    if(!options?.method){if(kind==='loading')return new Promise(()=>{});if(kind==='error')throw Error('Synthetic offline');return{admissions:structuredClone(stored.items)};}
    if(kind==='busy')return new Promise(()=>{});if(kind==='conflict')throw Object.assign(Error('Conflict'),{code:'ADMISSION_CONFLICT'});
    const body=options.body as {id?:string;details:AdmissionDetails;version?:number};
    if(options.method==='DELETE'){stored.items=stored.items.filter(item=>!path.endsWith(item.id));return null;}
    const value={...body.details};for(const key of ['schoolName','city','program','deadlineSource','nextAction','notes'] as const)value[key]=value[key].replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,'').trim();
    const card={id:body.id??path.split('/').at(-1)!,version:(body.version??-1)+1,details:value};stored.items=[card,...stored.items.filter(item=>item.id!==card.id)];return{admission:structuredClone(card)};
  };
  w.accountApi=(path,options)=>{calls.push({path,...structuredClone(options)});return respond(path,options);};bootstrapScript.runInContext(dom.getInternalVMContext());
  const close=registerCleanup(t,w,errors);
  const host=d.getElementById('accountAdmissions')!,field=(key:string)=>host.querySelector<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>(`[data-admission-focus="${key}"]`)!,button=(key:string)=>host.querySelector<HTMLButtonElement>(`[data-admission-focus="${key}"]`)!;
  const change=(key:string,value:string,bubbles=false)=>{const control=field(key);control.value=value;control.dispatchEvent(new w.Event(control.tagName==='SELECT'?'change':'input',{bubbles}));return control;};
  const submit=async()=>{host.querySelector('form')!.dispatchEvent(new w.Event('submit',{cancelable:true}));await tick();};
  if(open){w.fixture.view.view='admissions';w.JSGAccountAdmissions.render();await tick();
    if(['new','catalogue','filtered'].includes(kind))button('add').click();if(['edit','conflict','busy'].includes(kind))button('edit:'+first().id).click();
    if(kind==='filtered'){change('catalogue-school',JSON.stringify(['language-0','Osaka']));change('program','Draft programme');change('notes','Draft notes');change('catalogue-city','Kyoto');change('catalogue-type','college');change('catalogue-search','not-in-catalogue');}
    if(kind==='conflict'||kind==='busy'){change('notes',kind==='conflict'?'Unsaved conflict draft':'Pending draft');await submit();}
    if(kind==='source'){w.fixture.state.savedItems=[{id:'route',itemType:'route',itemKey:'personal:study',title:'Synthetic route',metadata:{goal:'study',answers:{studyPlan:{school:'language-0',city:'Osaka',continuation:{enabled:true,type:'college',school:'college-0',city:'Kyoto'}}}},personalNote:'Do not import'},{id:'saved',itemType:'school',title:'Other saved school',metadata:{city:'Tokyo',url:'https://other.example/'},personalNote:'Private saved note'}];w.JSGAccountAdmissions.render();}
    if(kind==='noMatches')change('search','not-in-cards');
  }
  return{w,d,host,field,button,change,submit,calls,confirmations,stored,close,consent:(value:boolean)=>{consent=value;},respond:(handler:AdmissionsPorts['api'])=>{respond=handler;}};
}
