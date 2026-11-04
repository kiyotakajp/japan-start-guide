import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {AdmissionsPanel} from './AdmissionsPanel';
import type {AdmissionCard,AdmissionDetails} from './admissions-model';
import type {AdmissionEditor,AdmissionMessage,AdmissionsActions,AdmissionsPorts,AccountAdmissions} from './admissions-contract';

type BrowserWindow=Window & typeof globalThis;
const controllers=new WeakMap<Document,AccountAdmissions>();
const language=(value:unknown)=>value==='en'||value==='jp'?value:'ru';
const errorCode=(error:unknown)=>error&&typeof error==='object'?Reflect.get(error,'code'):undefined;
const record=(value:unknown):Record<string,unknown>=>{if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid application response');return value as Record<string,unknown>;};

/** The single admissions record/draft owner replaces the native controller.
 * It borrows the account's existing authenticated/CSRF request boundary only. */
export function createAccountAdmissions(doc:Document,win:BrowserWindow,ports:AdmissionsPorts):AccountAdmissions {
  if(doc!==win.document)throw Error('Cannot bind admissions to another document');
  const previous=controllers.get(doc);if(previous)return previous;
  let owner:string|null=null,epoch=0,items:AdmissionCard[]=[],loaded=false,loading=false,loadError=false,busy=false;
  let editor:AdmissionEditor|null=null,message:AdmissionMessage='',filter='',search='',editorSerial=0;
  let host:HTMLElement|null=null,root:Root|null=null,retired=false,ownsSummary=false;
  const active=()=>!retired&&win.document===doc;
  const account=()=>{try{return ports.state();}catch{return null;}};
  const live=(user:string|null,generation:number)=>active()&&Boolean(host?.isConnected)&&Boolean(user)&&owner===user&&account()?.user?.id===user&&epoch===generation;
  const words=()=>ports.model.copy(ports.language());
  const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(ports.now());
  const confirm=(text:string)=>{try{return win.confirm(text)===true;}catch{return false;}};
  function paint(view:ReturnType<typeof createElement>|null){
    if(!active())return;const target=doc.getElementById('accountAdmissions');if(!target?.isConnected)return;
    if(host&&host!==target){retire();return;}
    if(!root){if(target.childNodes.length||target.hasAttribute('data-account-admissions-owned'))return;host=target;host.dataset.accountAdmissionsOwned='';ownsSummary=!host.hasAttribute('data-summary-root');host.dataset.summaryRoot='';root=createRoot(host);observer.observe(doc.body,{childList:true,subtree:true});}
    flushSync(()=>root!.render(view));
  }
  function reset(){epoch++;owner=null;items=[];loaded=false;loading=false;loadError=false;editor=null;busy=false;message='';filter='';search='';editorSerial++;if(root&&active())paint(null);}
  function focus(key:string){if(!active()||ports.view()!=='admissions'||!host?.isConnected||host.closest('[hidden],[inert]'))return;
    Array.from(host.querySelectorAll<HTMLElement>('[data-admission-focus]')).find(node=>node.dataset.admissionFocus===key)?.focus({preventScroll:true});}
  function confirmLeave(){if(!active()||!owner||account()?.user?.id!==owner)return true;return!editor?.dirty||confirm(words().discard);}
  async function load(discard=false){
    const user=owner,generation=epoch;
    if(loading||busy||!live(user,generation)||ports.view()!=='admissions')return;
    if(discard&&editor&&!confirm(words().reloadConfirm))return;
    if(!live(user,generation))return;
    loading=true;loadError=false;render();
    try{const response=await ports.api('/api/admissions');if(!live(user,generation))return;
      const confirmed=ports.model.readList(response);items=confirmed;loaded=true;
      if(discard){editor=null;message='';}
    }catch{if(live(user,generation))loadError=true;}
    finally{if(live(user,generation)){loading=false;render();}}
  }
  function open(value:AdmissionDetails,card:AdmissionCard|null=null){
    const user=owner,generation=epoch;if(busy||loading||!loaded||!live(user,generation)||!confirmLeave()||!live(user,generation))return;
    editor={id:card?.id??ports.uuid(),version:card?.version??null,value:{...value},dirty:false,conflict:false,picker:{type:'',city:'',query:''},schoolChanged:false,schoolRevision:0,serial:++editorSerial};
    message='';render();doc.getElementById('admissionEditorTitle')?.focus();
  }
  async function save(form:HTMLFormElement){
    const draft=editor,user=owner,generation=epoch;
    if(!draft||busy||loading||draft.conflict||!live(user,generation)||!form.reportValidity())return;
    const creating=draft.version===null,submitted={...draft.value};busy=true;message='';render();
    try{const response=record(await ports.api(creating?'/api/admissions':`/api/admissions/${encodeURIComponent(draft.id)}`,{method:creating?'POST':'PATCH',body:creating?{id:draft.id,details:submitted}:{details:submitted,version:draft.version}}));
      if(!live(user,generation))return;
      const reply=ports.model.readCard(response.admission),confirmed=items.find(item=>item.id===reply.id);
      if(reply.id!==draft.id||!ports.model.confirmed(submitted,reply.details)||!creating&&reply.version<=draft.version!)throw Error('Unconfirmed application save');
      if(confirmed&&confirmed.version>reply.version)throw Object.assign(Error('Stale application reply'),{code:'ADMISSION_CONFLICT'});
      if(creating&&!confirmed&&items.length>=100)throw Error('Invalid applications capacity');
      items=[reply,...items.filter(item=>item.id!==reply.id)];editor=null;message='saved';
    }catch(error){if(!live(user,generation))return;const code=errorCode(error);message=code==='ADMISSION_LIMIT'?'limit':code==='ADMISSION_CONFLICT'||code==='NOT_FOUND'?'conflict':'error';if(message==='conflict')draft.conflict=true;}
    finally{if(live(user,generation)){busy=false;render();if(!editor)focus('add');}}
  }
  async function remove(card:AdmissionCard){
    const user=owner,generation=epoch;if(busy||loading||!live(user,generation)||!confirm(words().deleteConfirm)||!live(user,generation))return;
    if(editor?.id===card.id&&!confirmLeave()||!live(user,generation))return;
    if(items.find(item=>item.id===card.id)?.version!==card.version)return;
    busy=true;message='';render();
    try{await ports.api(`/api/admissions/${encodeURIComponent(card.id)}`,{method:'DELETE',body:{version:card.version}});if(!live(user,generation))return;
      items=items.filter(item=>item.id!==card.id);if(editor?.id===card.id)editor=null;message='deleted';
    }catch(error){if(live(user,generation)){const code=errorCode(error);message=code==='ADMISSION_CONFLICT'||code==='NOT_FOUND'?'conflict':'error';if(message==='conflict'&&editor?.id===card.id)editor.conflict=true;}}
    finally{if(live(user,generation)){busy=false;render();focus('add');}}
  }
  function actions():AdmissionsActions {
    const user=owner,generation=epoch,renderedEditor=editor;
    const enabled=(source:HTMLElement,readonly=false)=>live(user,generation)&&ports.view()==='admissions'&&source.ownerDocument===doc&&source.isConnected&&Boolean(host?.contains(source))&&!source.matches(':disabled,[readonly]')&&!source.closest('[hidden],[inert],fieldset[disabled]')&&(readonly||!busy&&!loading);
    const run=(source:HTMLElement,action:()=>void,readonly=false)=>{if(enabled(source,readonly))action();};
    const editCurrent=(source:HTMLElement,action:(draft:AdmissionEditor)=>void)=>run(source,()=>{if(editor&&editor===renderedEditor){action(editor);render();}});
    return{
      add:source=>run(source,()=>open(ports.model.blank())),refresh:source=>run(source,()=>{void load(Boolean(editor));}),retry:source=>run(source,()=>{void load();}),reload:source=>run(source,()=>{void load(true);}),
      cancel:source=>run(source,()=>{if(confirmLeave()&&live(user,generation)){editor=null;message='';render();focus('add');}}),
      edit:(source,id)=>run(source,()=>{const card=items.find(item=>item.id===id);if(card)open(card.details,card);}),remove:(source,id)=>run(source,()=>{const card=items.find(item=>item.id===id);if(card)void remove(card);}),
      source:source=>run(source,()=>{if(source.value==='')return;const catalogue=ports.catalogue(),choices=ports.model.suggestions(account()!.savedItems,catalogue,ports.schools(catalogue)),value=choices[Number(source.value)];if(value&&Number.isInteger(Number(source.value)))open(value);}),
      field:(name,source)=>editCurrent(source,draft=>{if(name==='stage'){const stage=ports.model.stages.find(stage=>stage===source.value);if(!stage)return;draft.value.stage=stage;}
        else if(name==='deadlineDate'||name==='nextActionDate')draft.value[name]=source.value||null;else draft.value[name]=source.value;draft.dirty=true;}),
      picker:(name,source)=>editCurrent(source,draft=>{
        if(name==='type'){if(!['','language','college','university'].includes(source.value))return;draft.picker.type=source.value as AdmissionEditor['picker']['type'];}
        else if(name==='city')draft.picker.city=source.value;else if(name==='query')draft.picker.query=source.value;
        else{const catalogue=ports.catalogue(),choice=ports.model.catalogue(catalogue,ports.schools(catalogue)).find(choice=>choice.key===source.value);if(!choice)return;
          const replacing=Boolean(draft.value.schoolName)&&(['schoolName','city','schoolUrl'] as const).some(key=>draft.value[key]!==choice[key]);
          if(replacing&&!confirm(words().catalogueReplace))return;if(!live(user,generation)||editor!==draft)return;
          for(const key of ['schoolName','city','schoolUrl'] as const)draft.value[key]=choice[key];draft.schoolRevision++;draft.dirty=true;draft.schoolChanged=draft.schoolChanged||replacing;
        }
      }),
      search:source=>run(source,()=>{search=source.value;render();},true),filter:source=>run(source,()=>{if(source.value===''||ports.model.stages.some(stage=>stage===source.value)){filter=source.value;render();}},true),
      submit:(source,submitter)=>run(source,()=>{if(submitter&&(!(submitter instanceof win.HTMLElement)||!source.contains(submitter)||!enabled(submitter)))return;if(editor===renderedEditor)void save(source);})
    };
  }
  function render(){
    if(!active())return;const store=account(),user=store?.user?.id??null;if(owner!==user){reset();owner=user;}
    if(!owner||ports.view()!=='admissions')return;
    const focused=doc.activeElement,prior=focused instanceof win.HTMLElement&&host?.contains(focused)?focused.dataset.admissionFocus:undefined;
    const input=focused instanceof win.HTMLInputElement||focused instanceof win.HTMLTextAreaElement?focused:null;
    const selection=input?{start:input.selectionStart,end:input.selectionEnd,direction:input.selectionDirection}:null;
    const lang=language(ports.language()),catalogue=ports.catalogue(),schools=ports.schools(catalogue);
    paint(createElement(AdmissionsPanel,{key:`${epoch}:${owner}`,copy:words(),language:lang,loaded,loading,loadError,busy,message,editor,items,shown:items.filter(item=>ports.model.match(item,search,filter)),
      suggestions:loaded?ports.model.suggestions(store!.savedItems,catalogue,schools):[],choices:editor?ports.model.catalogue(catalogue,schools):[],catalogue,filter,search,today:today(),stages:ports.model.stages,safeUrl:ports.model.https,
      dateText:value=>new Intl.DateTimeFormat({ru:'ru-RU',en:'en-US',jp:'ja-JP'}[lang],{dateStyle:'medium',timeZone:'UTC'}).format(new win.Date(`${value.slice(0,10)}T12:00:00Z`)),
      text:value=>ports.readText(value,lang),plainText:value=>ports.plainText(value,lang),actions:actions()}));
    if(prior&&doc.activeElement!==focused){focus(prior);const target=doc.activeElement;if(selection?.start!==null&&selection?.start!==undefined&&(target instanceof win.HTMLTextAreaElement||target instanceof win.HTMLInputElement&&['text','search','url'].includes(target.type)))target.setSelectionRange(selection.start,selection.end??selection.start,selection.direction??'none');}
    if(!loaded&&!loading&&!loadError)void load();
  }
  function retire(){if(retired)return;reset();retired=true;observer.disconnect();win.removeEventListener('pagehide',hide);win.removeEventListener('beforeunload',leave);if(root){flushSync(()=>root!.unmount());root=null;host?.removeAttribute('data-account-admissions-owned');if(ownsSummary)host?.removeAttribute('data-summary-root');}host=null;}
  const observer=new win.MutationObserver(()=>{if(host&&!host.isConnected)retire();}),hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();};
  const leave=(event:BeforeUnloadEvent)=>{if(active()&&editor?.dirty&&owner===account()?.user?.id){event.preventDefault();event.returnValue='';}};
  win.addEventListener('pagehide',hide);win.addEventListener('beforeunload',leave);
  const api=Object.freeze({render,reset,confirmLeave,retire,active});controllers.set(doc,api);return api;
}
