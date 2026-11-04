import {createElement} from 'react';
import {createRoot} from 'react-dom/client';
import type {Root} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {SavedPanel,RecentSaved} from './SavedPanel';
import {savedNoteCopy} from './saved-copy';
import {newNote,noteDirty,noteSnapshot,noteStatuses,object,savedCard,savedDestination,savedResponse} from './saved-model';
import type {AccountSaved,SavedPorts,SavedRecord,SavedState,SavedView,SavedActions,NoteDraft,NoteStatus} from './saved-contract';
type BrowserWindow=Window & typeof globalThis;
const owners=new WeakMap<Document,AccountSaved>();
export function createAccountSaved(doc:Document,win:BrowserWindow,ports:SavedPorts):AccountSaved{
 if(doc!==win.document)throw Error('Cannot bind saved items to another document');const previous=owners.get(doc);if(previous)return previous;
 const drafts=new Map<string,NoteDraft>(),pending=new Set<string>();let owner:string|null=null,epoch=0,retired=false,host:HTMLElement|null=null,root:Root|null=null,recentHost:HTMLElement|null=null,recentRoot:Root|null=null;
 let filter='all',search='',display:'list'|'cards'='list';
 const active=()=>!retired&&win.document===doc;
 const state=():SavedState|null=>{try{return ports.state();}catch{return null;}};
 const paint=(clear=false)=>{if(root)flushSync(()=>root!.render(createElement(SavedPanel,{p:projection(clear)})));if(recentRoot)flushSync(()=>recentRoot!.render(createElement(RecentSaved,{p:projection(clear)})));};
 function reset(){epoch++;owner=null;drafts.clear();pending.clear();filter='all';search='';display='list';if(active())paint(true);if(recentHost)recentHost.hidden=true;const empty=doc.getElementById('overviewSavedEmpty');if(empty)empty.hidden=false;}
 function sync(userId:string|null,items:SavedRecord[]=[]){if(owner!==userId){reset();owner=userId;}const ids=new Set(items.map(item=>item.id));for(const id of drafts.keys())if(!ids.has(id))drafts.delete(id);}
 const hasUnsaved=()=>[...drafts.values()].some(d=>noteDirty(d)||d.busy);
 const live=(user:string|null,generation:number)=>active()&&Boolean(user)&&owner===user&&state()?.user?.id===user&&epoch===generation&&Boolean(host?.isConnected);
 const words=()=>savedNoteCopy[ports.language()];
 function draft(item:SavedRecord){let d=drafts.get(item.id);if(!d){d=newNote(item);drafts.set(item.id,d);}else if(!noteDirty(d)&&!d.busy&&!d.conflict){d.base=noteSnapshot(item);d.note=d.base.note;d.status=d.base.status;}return d;}
 function focus(id:string,selector:string){const panel=Array.from(host?.querySelectorAll<HTMLElement>('[data-saved-note-id]')??[]).find(node=>node.dataset.savedNoteId===id);panel?.querySelector<HTMLElement>(selector)?.focus({preventScroll:true});}
 function controls(user:string|null,generation:number){
  const enabled=(node:HTMLElement)=>{
   const hidden=node.closest<HTMLElement>('[hidden]');
   // Retained integrations also edit a folded Saved page. A hidden page is not
   // a disabled trigger; actual hidden controls and inactive owners are refused.
   return live(user,generation)&&node.ownerDocument===doc&&node.isConnected&&Boolean(host?.contains(node))&&!node.matches(':disabled,[readonly]')&&!node.closest('[inert],fieldset[disabled]')&&(!hidden||hidden.id==='view-saved');
  };
  const item=(saved:SavedRecord,node:HTMLElement)=>enabled(node)?state()?.savedItems.find(row=>row.id===saved.id):undefined;
  const note=(saved:SavedRecord,node:HTMLElement)=>item(saved,node)?drafts.get(saved.id):undefined;
  function change(saved:SavedRecord,node:HTMLTextAreaElement|HTMLSelectElement){const d=note(saved,node);if(!d||d.busy)return;if(node instanceof win.HTMLTextAreaElement)d.note=node.value;else if(noteStatuses.includes(node.value as NoteStatus))d.status=node.value as NoteStatus;else return;d.done=false;if(d.error!=='missing')d.error=null;paint();}
  const run=async(key:string,work:()=>Promise<void>)=>{if(pending.has(key))return;pending.add(key);paint();try{await work();}catch(error){if(live(user,generation))ports.notice(ports.error(error),true);}finally{if(live(user,generation)){pending.delete(key);paint();}}};
  const actions:SavedActions={
   filter:node=>{if(enabled(node)){filter=node.value;paint();}},search:node=>{if(enabled(node)){search=node.value;paint();}},display:(value,node)=>{if(enabled(node)){display=value;paint();}},
   more:node=>{if(!enabled(node))return;const current=state();if(!current?.savedCursor||current.savedLoading)return;const cursor=current.savedCursor;current.savedLoading=true;paint();
    void(async()=>{try{const response=object(await ports.api(`/api/saved-items?cursor=${encodeURIComponent(cursor)}`));if(!live(user,generation)||state()!.savedCursor!==cursor)return;if(!Array.isArray(response.savedItems))throw Error('Invalid saved page');const known=new Set(current.savedItems.map(row=>row.id));current.savedItems.push(...response.savedItems.filter((value):value is SavedRecord=>{const row=object(value);return typeof row.id==='string'&&typeof row.title==='string'&&typeof row.itemType==='string'&&!known.has(row.id);}));current.savedCursor=typeof response.nextCursor==='string'?response.nextCursor:null;render();ports.notice(ports.t('savedMoreLoaded'));}catch(error){if(live(user,generation))ports.notice(ports.error(error),true);}finally{if(live(user,generation)){current.savedLoading=false;paint();}}})();
   },
   task:(saved,node)=>{const fresh=item(saved,node);if(!fresh)return;const current=state()!,key=`saved-${fresh.id}`;if(current.checklistItems.some(task=>task.category==='saved'&&task.itemKey===key)){ports.notice(ports.t('savedTaskExists'));return;}
    void run('task:'+fresh.id,async()=>{await ports.api('/api/checklist-items/import',{method:'POST',body:{items:[{category:'saved',itemKey:key,title:ports.t('savedTaskPrefix',{title:ports.displayTitle(fresh,ports.language())}).slice(0,200),completed:false}]}});if(!live(user,generation))return;const response=object(await ports.api('/api/checklist-items'));if(!live(user,generation))return;if(!Array.isArray(response.checklistItems))throw Error('Invalid checklist response');current.checklistItems=response.checklistItems;ports.checklist();ports.notice(ports.t('savedTaskAdded'));});
   },
   remove:(saved,node)=>{const fresh=item(saved,node);if(!fresh)return;let yes=false;try{yes=win.confirm(ports.t('confirmDeleteSaved'));}catch{/* Leave the record unchanged. */}if(!yes||!live(user,generation))return;
    void run('delete:'+fresh.id,async()=>{await ports.api(`/api/saved-items/${encodeURIComponent(fresh.id)}`,{method:'DELETE'});if(!live(user,generation))return;const current=state()!;current.savedItems=current.savedItems.filter(row=>row.id!==fresh.id);render();ports.route();});
   },
   edit:change,
   toggle:(saved,node)=>{const d=drafts.get(saved.id);if(active()&&host?.contains(node)&&d)d.open=node.open;},
   cancel:(saved,node)=>{const d=note(saved,node);if(!d||d.busy||d.conflict)return;d.note=d.base.note;d.status=d.base.status;d.error=null;paint();focus(saved.id,'textarea');},
   resolve:(saved,mine,node)=>{const d=note(saved,node),fresh=item(saved,node);if(!d||!fresh||d.busy||!d.conflict)return;const latest=noteSnapshot(d.conflict);d.base=latest;if(!mine){d.note=latest.note;d.status=latest.status;}Object.assign(fresh,d.conflict);d.conflict=null;d.error=null;paint();focus(saved.id,mine?'[type="submit"]':'textarea');},
   submit:(saved,form)=>{const d=note(saved,form),fresh=item(saved,form);if(!d||!fresh||d.busy||!noteDirty(d)||d.conflict||d.error==='missing'||d.note.length>2000||!form.reportValidity())return;const focused=doc.activeElement,restoreFocus=Boolean(focused&&form.contains(focused));d.open=true;d.busy=true;d.error=null;paint();
    void(async()=>{try{const response=object(await ports.api(`/api/saved-items/${encodeURIComponent(saved.id)}`,{method:'PATCH',body:{personalNote:d.note,progressStatus:d.status,noteVersion:d.base.version}}));if(!live(user,generation)||drafts.get(saved.id)!==d)return;const savedItem=savedResponse(response.savedItem,saved.id);if(!savedItem)throw Error('Invalid note response');const current=state()!.savedItems.find(row=>row.id===saved.id);if(!current)return;Object.assign(current,savedItem);d.base=noteSnapshot(savedItem);d.note=d.base.note;d.status=d.base.status;d.done=true;
    }catch(error){if(!live(user,generation)||drafts.get(saved.id)!==d)return;const e=object(error),conflict=savedResponse(e.savedItem,saved.id);if(e.code==='SAVED_ITEM_CONFLICT'&&conflict)d.conflict=conflict;else d.error=e.status===404?'missing':'failed';
    }finally{d.busy=false;if(live(user,generation)&&drafts.get(saved.id)===d){render();if(restoreFocus&&ports.view()==='saved'&&(doc.activeElement===focused||doc.activeElement===doc.body))focus(saved.id,d.done?'summary':'textarea');}}})();
   },
   convert:(node,text)=>{if(enabled(node)&&ports.price(text))ports.convert(node,text);}
  };return actions;
 }
 function projection(clear=false):SavedView{
  const current=clear?null:state(),items=current?.user?current.savedItems:[],language=ports.language(),all=items.map(item=>savedCard(item,language,ports,draft(item))),filtered=ports.filter(all.map(card=>({...card.item,title:card.title})),filter,search),ids=new Set(filtered.map(item=>item.id));
  return{language,ports,items:all.filter(card=>ids.has(card.item.id)),recent:all.filter(card=>!(card.item.itemType==='route'&&/^personal:(study|work|move|travel)$/.test(card.item.itemKey??''))).slice(0,3),total:items.length,cursor:Boolean(current?.savedCursor),loading:current?.savedLoading??false,filter,search,display,pending,actions:controls(owner,epoch)};
 }
 function prepare(){if(!active()||!ports.ready())return;const target=doc.querySelector<HTMLElement>('#view-saved > .planner-saved-panel');if(!target?.isConnected)return;if(host&&host!==target){retire();return;}if(!root){if(target.hasAttribute('data-account-saved-owned'))return;host=target;host.dataset.accountSavedOwned='';host.dataset.summaryRoot='';root=createRoot(host);paint(true);observer.observe(doc.body,{childList:true,subtree:true});}}
 function recent(){if(!active()||!ports.ready())return;ports.metrics();const target=doc.getElementById('overviewSaved');if(!target?.isConnected)return;if(recentHost&&recentHost!==target){retire();return;}if(!recentRoot){recentHost=target;recentHost.dataset.summaryRoot='';recentRoot=createRoot(target);}const p=projection();flushSync(()=>recentRoot!.render(createElement(RecentSaved,{p})));target.hidden=!p.recent.length;const empty=doc.getElementById('overviewSavedEmpty');if(empty)empty.hidden=p.recent.length>0;}
 function render(){if(!active())return;prepare();if(!root)return;const current=state();sync(current?.user?.id??null,current?.savedItems??[]);const select=doc.getElementById('savedFilter') as HTMLSelectElement|null,input=doc.getElementById('savedSearch') as HTMLInputElement|null;if(select)filter=select.value;if(input)search=input.value;paint();recent();}
 function retire(){if(retired)return;reset();retired=true;observer.disconnect();win.removeEventListener('languageChanged',changed);win.removeEventListener('jsg:exchange-rates-updated',changed);win.removeEventListener('pagehide',hide);win.removeEventListener('beforeunload',leaving);for(const r of[root,recentRoot])if(r)flushSync(()=>r.unmount());host?.removeAttribute('data-account-saved-owned');host?.removeAttribute('data-summary-root');recentHost?.removeAttribute('data-summary-root');root=recentRoot=null;}
 const changed=()=>{if(root)render();},hide=(event:PageTransitionEvent)=>{if(!event.persisted)retire();},leaving=(event:BeforeUnloadEvent)=>{if(hasUnsaved()){event.preventDefault();event.returnValue='';}},observer=new win.MutationObserver(()=>{if(host&&!host.isConnected||recentHost&&!recentHost.isConnected)retire();});
 win.addEventListener('languageChanged',changed);win.addEventListener('jsg:exchange-rates-updated',changed);win.addEventListener('pagehide',hide);win.addEventListener('beforeunload',leaving);
 const api=Object.freeze({prepare,render,recent,reset,retire,active,hasUnsaved,confirmLeave:()=>!hasUnsaved()||win.confirm(words().leave),destination:(item:SavedRecord)=>savedDestination(item,ports.safeLink),sync});owners.set(doc,api);return api;
}
