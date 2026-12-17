import {starterSteps} from './dashboard-copy';
import type {AccountTask,DashboardPorts,DashboardState,MutableDashboardUi,TaskChanges,TaskImport,DashboardActions,TaskDraft,StarterType} from './dashboard-contract';
export interface AccountGeneration {owner:string|null;epoch:number}
export interface TaskOwnerContext {
 doc:Document;win:Window & typeof globalThis;ports:DashboardPorts;ui:MutableDashboardUi;
 state:()=>DashboardState|null;capture:()=>AccountGeneration;live:(generation:AccountGeneration)=>boolean;enabled:(source:HTMLElement,generation:AccountGeneration)=>boolean;
 paint:()=>void;refresh:()=>void;dialog:()=>HTMLDialogElement|null;
}
const object=(value:unknown):Record<string,unknown>=>value&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
export function createTaskCommands(ctx:TaskOwnerContext){
 const{ports,ui,doc,win}=ctx;
 let revision=0,readSerial=0,activeReads=0;
 let projectedTitle:string|undefined;
 // Only acknowledgements overlapping a GET are retained. They are not a second
 // task cache: one account array remains authoritative, and these maps clear
 // when the last read settles or the account generation retires.
 const patches=new Map<string,{revision:number;changes:TaskChanges}>(),removed=new Map<string,number>();
 const report=(error:unknown,token:AccountGeneration)=>{if(ctx.live(token))ports.notice(ports.error(error),true);};
 function reset(){projectedTitle=undefined;revision++;readSerial++;activeReads=0;patches.clear();removed.clear();}
 async function reload(token:AccountGeneration){
  const serial=++readSerial,start=revision;activeReads++;
  try{const payload=object(await ports.api('/api/checklist-items'));if(!ctx.live(token)||serial!==readSerial)return;
   if(!Array.isArray(payload.checklistItems)||!payload.checklistItems.every(row=>{const task=object(row);return typeof task.id==='string'&&typeof task.title==='string';}))throw Error('Invalid checklist response');
   const tasks=(payload.checklistItems as AccountTask[]).filter(task=>(removed.get(task.id)??0)<=start);
   for(const task of tasks){const patch=patches.get(task.id);if(patch&&patch.revision>start)Object.assign(task,patch.changes);}
   ctx.state()!.checklistItems=tasks;ctx.refresh();
  }finally{if(ctx.live(token)){activeReads--;if(!activeReads){patches.clear();removed.clear();}}}
 }
 async function updateTask(id:string,changes:TaskChanges):Promise<boolean>{
  const token=ctx.capture(),task=ctx.state()?.checklistItems.find(item=>item.id===id);
  if(!ctx.live(token)||!task||ui.pending.has(id)||ui.deleting.has(id)||!Object.keys(changes).length||Object.keys(changes).some(key=>!['completed','title','dueDate'].includes(key))||
   changes.completed!==undefined&&typeof changes.completed!=='boolean'||changes.title!==undefined&&(typeof changes.title!=='string'||!changes.title.trim()||changes.title.length>200)||changes.dueDate!==undefined&&changes.dueDate!==null&&typeof changes.dueDate!=='string')return false;
  ui.pending.set(id,changes.completed??Boolean(task.completed));ctx.paint();
  try{await ports.api(`/api/checklist-items/${encodeURIComponent(id)}`,{method:'PATCH',body:changes});if(!ctx.live(token))return false;
   revision++;if(activeReads)patches.set(id,{revision,changes:{...changes}});const current=ctx.state()!.checklistItems.find(row=>row.id===id);if(current)Object.assign(current,changes);
   ctx.state()!.checklistItems.sort((left,right)=>Number(left.completed)-Number(right.completed));return true;
  }catch(error){report(error,token);return false;}
  finally{if(ctx.live(token)){ui.pending.delete(id);ctx.refresh();}}
 }
 async function importTasks(items:TaskImport[]):Promise<boolean>{
  const token=ctx.capture();if(!ctx.live(token)||!items.length||items.length>500||items.some(row=>typeof row.title!=='string'||!row.title.trim()||row.title.length>200||typeof row.category!=='string'||typeof row.itemKey!=='string'))return false;
  try{await ports.api('/api/checklist-items/import',{method:'POST',body:{items}});if(!ctx.live(token))return false;revision++;await reload(token);return ctx.live(token);}catch(error){report(error,token);return false;}
 }
 function closeEditor(){ui.editor.open=false;ctx.dialog()?.close();ctx.paint();}
 function formDraft(form:HTMLFormElement):TaskDraft|null{
  const title=form.elements.namedItem('title'),due=form.elements.namedItem('dueDate');
  if(!(title instanceof win.HTMLInputElement)||!(due instanceof win.HTMLInputElement))return null;
  return typeof title.value==='string'&&title.value.trim()&&title.value.length<=200&&form.reportValidity()?{title:title.value,dueDate:due.value}:null;
 }
 function actions(token:AccountGeneration):Pick<DashboardActions,'editField'|'addTask'|'editTask'|'saveTask'|'closeEditor'|'toggle'|'remove'|'filter'|'starter'|'addStarter'|'openTask'>{
  const enabled=(node:HTMLElement)=>ctx.enabled(node,token),current=(task:AccountTask,node:HTMLElement)=>enabled(node)?ctx.state()?.checklistItems.find(row=>row.id===task.id):undefined;
  return{
   editField:(kind,key,node)=>{if(!enabled(node)||node.readOnly||kind==='composer'&&ui.creating||kind==='editor'&&ui.editing)return;ui[kind][key]=node.value;ctx.paint();},
   filter:node=>{if(enabled(node)){ui.filter=node.value;ctx.paint();}},
   starter:node=>{if(enabled(node)&&Object.hasOwn(starterSteps.ru,node.value)){ui.starter=node.value as StarterType;ctx.paint();}},
   addTask:form=>{if(!enabled(form)||ui.creating)return;const values=formDraft(form);if(!values)return;ui.composer={...values};ui.creating=true;ctx.paint();
    void(async()=>{try{await ports.api('/api/checklist-items',{method:'POST',body:{title:values.title,dueDate:values.dueDate||null,category:'personal',completed:false}});if(!ctx.live(token))return;revision++;ui.composer={title:'',dueDate:''};ui.filter='open';ctx.paint();await reload(token);}catch(error){report(error,token);}finally{if(ctx.live(token)){ui.creating=false;ctx.paint();}}})();
   },
   editTask:(task,node)=>{const fresh=current(task,node);if(!fresh||ui.pending.has(task.id)||ui.deleting.has(task.id))return;projectedTitle=task.title===fresh.title?undefined:task.title;ui.editor={id:fresh.id,title:task.title,dueDate:ports.day(fresh.dueDate),open:true};ui.editing=false;ctx.paint();const dialog=ctx.dialog();if(dialog&&!dialog.open)dialog.showModal();},
   saveTask:form=>{if(!enabled(form)||!ui.editor.open||ui.editing)return;const values=formDraft(form),editor=ui.editor;if(!values)return;Object.assign(editor,values);ui.editing=true;ctx.paint();
    void(async()=>{const success=await updateTask(editor.id,{...(values.title===projectedTitle?{}:{title:values.title}),dueDate:values.dueDate||null});if(!ctx.live(token)||ui.editor!==editor)return;ui.editing=false;if(success){closeEditor();ports.notice(ports.t('taskSaved'));}else ctx.paint();})();
   },
   closeEditor:node=>{if(enabled(node))closeEditor();},
   toggle:(task,node)=>{if(current(task,node))void updateTask(task.id,{completed:node.checked});},
   remove:(task,node)=>{const fresh=current(task,node);if(!fresh||ui.pending.has(task.id)||ui.deleting.has(task.id))return;let yes=false;try{yes=win.confirm(ports.t('confirmDeleteTask'));}catch{/* Leave data unchanged. */}if(!yes||!ctx.live(token))return;ui.deleting.add(task.id);ctx.paint();
    void(async()=>{try{await ports.api(`/api/checklist-items/${encodeURIComponent(task.id)}`,{method:'DELETE'});if(!ctx.live(token))return;revision++;if(activeReads)removed.set(task.id,revision);ctx.state()!.checklistItems=ctx.state()!.checklistItems.filter(row=>row.id!==task.id);ctx.refresh();}catch(error){report(error,token);}finally{if(ctx.live(token)){ui.deleting.delete(task.id);ctx.paint();}}})();
   },
   addStarter:node=>{if(!enabled(node)||ui.starterBusy)return;const select=doc.getElementById('starterType') as HTMLSelectElement|null;if(select&&Object.hasOwn(starterSteps.ru,select.value))ui.starter=select.value as StarterType;
    const type=ui.starter,items=starterSteps[ports.language()][type].map((title,index)=>({category:'starter',itemKey:`${type}-v1-${index}`,title,completed:false,dueDate:null})).filter(row=>!ctx.state()!.checklistItems.some(task=>task.category===row.category&&task.itemKey===row.itemKey));
    if(!items.length){ports.notice(ports.t('starterExists'));return;}ui.starterBusy=true;ctx.paint();void(async()=>{try{if(await importTasks(items)){if(!ctx.live(token))return;ui.filter='open';ctx.paint();ctx.refresh();ports.notice(ports.t('starterAdded'));}}finally{if(ctx.live(token)){ui.starterBusy=false;ctx.paint();}}})();
   },
   openTask:(id,node)=>{if(!enabled(node)||!ctx.state()?.checklistItems.some(row=>row.id===id))return;ui.filter='all';ctx.paint();ctx.refresh();ports.setView('tasks',true);const row=Array.from(doc.querySelectorAll<HTMLElement>('#checklistList [data-task-id]')).find(row=>row.dataset.taskId===id);row?.focus();}
  };
 }
 return Object.freeze({updateTask,importTasks,actions,reset});
}
