import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {ArrivalPanel} from './ArrivalPanel';
import type {ArrivalState,ArrivalRoute,ArrivalModel,ArrivalTask} from './arrival-model';
import type {ArrivalPorts,ArrivalField,ArrivalNotice,AccountArrival,ArrivalActions} from './arrival-contract';

type BrowserWindow=Window & typeof globalThis;
const record=(value:unknown):Record<string,unknown>=>{if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid arrival response');return value as Record<string,unknown>;};
const version=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
const noop=()=>{};
const inactiveActions:ArrivalActions=Object.freeze({mode:noop,reload:noop,edit:noop,submit:noop,complete:noop,add:noop,tasks:noop,select:noop,neighborhood:noop,download:noop});
const controllers=new WeakMap<Document,AccountArrival>();
/** Same account state, optimistic versions and task keys; React is the only
 * writer inside #accountArrival. Native planner heading/visibility stay ports. */
export function createAccountArrival(doc:Document,win:BrowserWindow,ports:ArrivalPorts):AccountArrival {
  if(doc!==win.document)throw Error('Cannot bind arrival to another document');
  const previous=controllers.get(doc);if(previous)return previous;
  const drafts=new Map<string,{value:ArrivalState;version:number}>(),messages=new Map<string,ArrivalNotice>(),pending=new Set<string>(),formResets=new Map<string,number>();
  let owner:string|null=null,epoch=0,retired=false,host:HTMLElement|null=null,root:Root|null=null,offlineKey=0,ownsSummary=false;
  const urls=new Map<string,number>();
  const account=()=>{try{return ports.state();}catch{return null;}};
  const active=()=>!retired&&win.document===doc;
  const live=(user:string|null,generation:number)=>active()&&generation===epoch&&Boolean(user)&&account()?.user?.id===user;
  const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(ports.now());
  const words=()=>ports.model.copy(ports.language());
  function displayRoute(route:ArrivalRoute){
    const lang=ports.language();
    const title=ports.routeTitle?.(route,lang==='jp'||lang==='en'?lang:'ru')??route.title;
    return title===route.title?route:{...route,title};
  }
  function currentModel():ArrivalModel|null {
    const store=account();if(!active()||!store?.user)return null;
    const context=ports.context();if(!context||!store.savedItems.some(item=>item.id===context.route.id))return null;
    const {route,study,state,work,trip,a}=context,city=work?work.state.city:trip?trip.state.city:study?state?.city:a.city;
    const school=study?ports.schools().find(item=>item.id===state?.school):undefined;
    const label=ports.cityLabel(city,ports.language()),name=school?ports.campusName(school,city):'';
    return{route:displayRoute(route),lang:ports.language(),city:typeof label==='string'&&label?label:words().unknown,schoolName:typeof name==='string'?name:'',
      schoolUrl:school?ports.model.https(ports.campusUrl(school,city)):null,steps:ports.model.tasks(route,ports.language(),store.checklistItems)};
  }
  function paint(view:ReturnType<typeof createElement>|null){
    if(!active())return;
    const target=doc.getElementById('accountArrival');if(!target?.isConnected)return;
    if(host&&host!==target){retire();return;}
    if(!root){if(target.childNodes.length||target.hasAttribute('data-account-arrival-owned'))return;host=target;host.dataset.accountArrivalOwned='';ownsSummary=!host.hasAttribute('data-summary-root');host.dataset.summaryRoot='';root=createRoot(host);observer.observe(doc.body,{childList:true,subtree:true});}
    flushSync(()=>root!.render(view));
  }
  function clearDownloads(){for(const[url,timer]of urls){win.clearTimeout(timer);win.URL.revokeObjectURL?.(url);}urls.clear();}
  function reset(){epoch++;owner=null;drafts.clear();messages.clear();pending.clear();formResets.clear();offlineKey++;clearDownloads();if(active()){if(root)paint(null);ports.arrived(null);}}
  function heading(){if(active()&&account()?.user&&ports.view()==='overview'){const model=currentModel();ports.heading(ports.model.normalize(model?.route.arrivalState).enabled,words());}}
  const enabled=(source:HTMLElement,model:ArrivalModel)=>active()&&account()?.user?.id===owner&&Boolean(host?.isConnected&&host.contains(source))&&source.ownerDocument===doc&&source.isConnected
    &&!source.matches(':disabled,[readonly]')&&!source.closest('[hidden],[inert],fieldset[disabled]')&&ports.context()?.route.id===model.route.id&&!pending.has(model.route.id);
  function readStateReply(value:unknown,allowInitial=false){
    const raw=record(value),state=record(raw.arrivalState);
    // The existing GET contract returns {} for a route never switched to arrival.
    // PATCH acknowledgements must still contain a complete validated state.
    if(allowInitial&&version(raw.arrivalVersion)&&Object.keys(state).length===0)return{arrivalState:ports.model.normalize(state),arrivalVersion:raw.arrivalVersion};
    if(!version(raw.arrivalVersion)||typeof state.enabled!=='boolean'||state.arrivalDate!==null&&!ports.model.validDate(state.arrivalDate)
      ||!['accommodationAddress','schoolAddress','contactNote'].every(key=>typeof state[key]==='string'))throw Error('Invalid arrival response');
    if((state.accommodationAddress as string).length>400||(state.schoolAddress as string).length>400||(state.contactNote as string).length>600)throw Error('Oversized arrival response');
    return{arrivalState:ports.model.normalize(state),arrivalVersion:raw.arrivalVersion};
  }
  function readTasks(value:unknown):ArrivalTask[]{
    const rows=record(value).checklistItems;if(!Array.isArray(rows)||rows.length>500)throw Error('Invalid checklist response');
    const ids=new Set<string>();return rows.map(value=>{const item=record(value);
      if(typeof item.id!=='string'||!item.id||ids.has(item.id)||typeof item.category!=='string'||typeof item.title!=='string'||typeof item.completed!=='boolean'
        ||item.itemKey!==undefined&&typeof item.itemKey!=='string'||item.dueDate!==undefined&&item.dueDate!==null&&!ports.model.validDate(item.dueDate))throw Error('Invalid checklist item');
      ids.add(item.id);return item as unknown as ArrivalTask;});
  }
  async function save(route:ArrivalRoute,value:ArrivalState,base:number,clearDraft=true){
    if(pending.has(route.id))return;
    const user=owner,generation=epoch;pending.add(route.id);messages.delete(route.id);render();
    try{
      const response=record(await ports.api(`/api/saved-items/${encodeURIComponent(route.id)}/arrival`,{method:'PATCH',body:{arrivalState:value,arrivalVersion:base}}));
      if(!live(user,generation))return;
      const reply=readStateReply(response.savedItem),item=account()!.savedItems.find(item=>item.id===route.id);
      if(!item)return;
      if(version(item.arrivalVersion)&&reply.arrivalVersion<item.arrivalVersion){messages.set(route.id,{key:'conflict',error:true});return;}
      Object.assign(item,reply);
      if(clearDraft){drafts.delete(route.id);formResets.set(route.id,(formResets.get(route.id)??0)+1);}else{const draft=drafts.get(route.id);if(draft?.version===base)draft.version=reply.arrivalVersion;}
      messages.set(route.id,{key:'saved'});
    }catch(error){if(live(user,generation))messages.set(route.id,{key:error&&typeof error==='object'&&Reflect.get(error,'code')==='ARRIVAL_CONFLICT'?'conflict':'error',error:true});}
    finally{if(live(user,generation)){pending.delete(route.id);render();}}
  }
  async function reload(model:ArrivalModel){
    if(!win.confirm(words().reloadConfirm))return;
    const user=owner,generation=epoch;pending.add(model.route.id);render();
    try{const response=await ports.api(`/api/saved-items/${encodeURIComponent(model.route.id)}/arrival`);if(!live(user,generation))return;
      const reply=readStateReply(response,true),item=account()!.savedItems.find(item=>item.id===model.route.id);
      if(!item)throw Error('Arrival route was removed');Object.assign(item,reply);drafts.delete(item.id);messages.delete(item.id);formResets.set(item.id,(formResets.get(item.id)??0)+1);
    }catch{if(live(user,generation))messages.set(model.route.id,{key:'error',error:true});}
    finally{if(live(user,generation)){pending.delete(model.route.id);render();}}
  }
  async function addTasks(model:ArrivalModel){
    const {route}=model,store=account();if(!store||pending.has(route.id))return;
    const items=model.steps.filter(step=>!step.task).map(step=>({category:'arrival',itemKey:step.itemKey,title:step.title,completed:false,dueDate:null}));
    if(!items.length)return;
    if(store.checklistItems.length+items.length>500){messages.set(route.id,{key:'taskLimit',error:true});render();return;}
    const user=owner,generation=epoch;pending.add(route.id);messages.delete(route.id);render();
    try{await ports.api('/api/checklist-items/import',{method:'POST',body:{items}});if(!live(user,generation))return;
      const response=await ports.api('/api/checklist-items');if(!live(user,generation))return;
      account()!.checklistItems=readTasks(response);messages.set(route.id,{key:'tasksAdded'});ports.renderChecklist();
    }catch{if(live(user,generation))messages.set(route.id,{key:'tasksError',error:true});}
    finally{if(live(user,generation)){pending.delete(route.id);render();}}
  }
  async function complete(model:ArrivalModel,key:string,completed:boolean){
    const step=model.steps.find(step=>step.key===key);if(!step?.task)return;
    const user=owner,generation=epoch;pending.add(model.route.id);messages.delete(model.route.id);render();
    try{if(await ports.updateTask(step.task.id,{completed})===false&&live(user,generation))messages.set(model.route.id,{key:'tasksError',error:true});}
    catch{if(live(user,generation))messages.set(model.route.id,{key:'tasksError',error:true});}
    finally{if(live(user,generation)){pending.delete(model.route.id);render();}}
  }
  function download(model:ArrivalModel,includePrivate:boolean){
    try{const blob=new win.Blob([ports.model.offlineDocument(model,includePrivate,ports.now())],{type:'text/html;charset=utf-8'}),url=win.URL.createObjectURL(blob),anchor=doc.createElement('a');
      const timer=win.setTimeout(()=>{urls.delete(url);win.URL.revokeObjectURL(url);},1000);urls.set(url,timer);
      anchor.href=url;anchor.download='japan-start-arrival.html';doc.body.append(anchor);anchor.click();anchor.remove();messages.set(model.route.id,{key:'offlineSaved'});
    }catch{messages.set(model.route.id,{key:'offlineError'});}
    offlineKey++;render();
  }
  function edit(model:ArrivalModel,state:ArrivalState,field:ArrivalField,source:HTMLInputElement|HTMLTextAreaElement){
    if(!enabled(source,model))return;
    const draft=drafts.get(model.route.id)??{value:{...state},version:model.route.arrivalVersion??0};
    if(field==='arrivalDate')draft.value.arrivalDate=source.value||null;else draft.value[field]=source.value;
    drafts.set(model.route.id,draft);
  }
  function actions(model:ArrivalModel,state:ArrivalState):ArrivalActions {
    const run=(source:HTMLElement,action:()=>void)=>{if(enabled(source,model))action();};
    return{
      mode:source=>run(source,()=>{void save(model.route,{...state,enabled:!state.enabled},model.route.arrivalVersion??0,false);}),
      reload:source=>run(source,()=>{void reload(model);}),edit:(field,source)=>edit(model,state,field,source),
      submit:source=>run(source,()=>{const draft=drafts.get(model.route.id)??{value:state,version:model.route.arrivalVersion??0};
        if(draft.value.arrivalDate&&(!ports.model.validDate(draft.value.arrivalDate)||draft.value.arrivalDate>today())){messages.set(model.route.id,{key:'dateError',error:true});render();return;}
        void save(model.route,{...draft.value,enabled:true},draft.version);}),
      complete:(key,source)=>run(source,()=>{void complete(model,key,source.checked);}),add:source=>run(source,()=>{void addTasks(model);}),
      tasks:source=>run(source,()=>ports.setView('tasks')),select:source=>run(source,()=>{if(account()?.savedItems.some(route=>route.itemKey===source.value))ports.selectRoute(source.value);}),
      neighborhood:source=>run(source,()=>ports.neighborhood()?.open()),download:(source,privateDetails)=>run(source,()=>download(model,privateDetails))
    };
  }
  function render(){
    if(!active())return;
    const store=account();if(!store?.user){if(owner!==null)reset();return;}
    if(owner!==store.user.id){reset();owner=store.user.id;}
    const model=currentModel(),state=ports.model.normalize(model?.route.arrivalState),copy=words(),scope=doc.getElementById('accountArrival'),focused=doc.activeElement;
    const focus=focused instanceof win.HTMLElement&&scope?.contains(focused)?focused.dataset.arrivalFocus:undefined;
    ports.arrived(state.enabled);if(ports.view()==='overview')ports.heading(state.enabled,copy);
    const route=model?.route,viewActions=model?actions(model,state):inactiveActions,language=ports.language();
    paint(createElement(ArrivalPanel,{key:`${epoch}:${owner}:${route?.id??''}`,copy,language:language==='en'||language==='jp'?language:'ru',model,state,values:route?(drafts.get(route.id)?.value??state):state,
      routes:store.savedItems.filter(item=>item.itemType==='route'&&['study','work','move','travel'].includes(String(item.metadata?.goal))&&item.itemKey===`personal:${item.metadata?.goal}`).map(displayRoute),
      notice:route?messages.get(route.id):undefined,pending:Boolean(route&&pending.has(route.id)),formKey:`${route?.id}:${route?.arrivalVersion??0}:${formResets.get(route?.id??'')??0}`,offlineKey,today:today(),
      contacts:ports.model.contacts(ports.language()),guides:ports.model.guides(ports.language()),sources:ports.model.sources,neighborhood:ports.neighborhood()?.label??null,formatDate:ports.formatDate,actions:viewActions}));
    if(focus&&doc.activeElement!==focused)Array.from(scope?.querySelectorAll<HTMLElement>('[data-arrival-focus]')??[]).find(node=>node.dataset.arrivalFocus===focus)?.focus({preventScroll:true});
  }
  function retire(){if(retired)return;reset();retired=true;observer.disconnect();win.removeEventListener('pagehide',hide);if(root){flushSync(()=>root!.unmount());root=null;host?.removeAttribute('data-account-arrival-owned');if(ownsSummary)host?.removeAttribute('data-summary-root');}host=null;}
  const observer=new win.MutationObserver(()=>{if(host&&!host.isConnected)retire();});
  const hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();};win.addEventListener('pagehide',hide);
  const api=Object.freeze({render,heading,reset,currentModel,active,retire});controllers.set(doc,api);return api;
}
