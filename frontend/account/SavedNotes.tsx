import {useRef,useLayoutEffect} from 'react';
import {NativeSelect} from './NativeSelect';
import {savedNoteCopy} from './saved-copy';
import {noteDirty,noteSnapshot,noteStatuses} from './saved-model';
import type {SavedCard,SavedView} from './saved-contract';
const noop=()=>{};
export function SavedNotes({card,p}:{card:SavedCard;p:SavedView}){
 const{item,draft:d}=card,c=savedNoteCopy[p.language],dirty=noteDirty(d),feedback=d.error?c[d.error]:d.busy?c.saving:dirty?c.draft:d.done?c.done:'',latest=d.conflict?noteSnapshot(d.conflict):null;
 const ref=useRef<HTMLTextAreaElement>(null),formRef=useRef<HTMLFormElement>(null);
 useLayoutEffect(()=>{const node=ref.current;if(!node)return;const change=()=>p.actions.edit(item,node);node.addEventListener('input',change);return()=>node.removeEventListener('input',change);},[item,p.actions]);
 useLayoutEffect(()=>{const form=formRef.current;if(!form)return;const submit=(event:Event)=>{event.preventDefault();p.actions.submit(item,form);};form.addEventListener('submit',submit);return()=>form.removeEventListener('submit',submit);},[item,p.actions]);
 return <details className="saved-notes" data-saved-note-id={item.id} open={d.open} onToggle={event=>{if(event.target===event.currentTarget)p.actions.toggle(item,event.currentTarget);}}><summary className="saved-notes-summary"><span>{c.edit}</span><span className="saved-notes-badge" data-status={d.base.status} hidden={d.base.status==='saved'}>{c[d.base.status]}</span></summary>
  <form ref={formRef} className="saved-notes-form" aria-label={`${c.edit}: ${card.title}`} aria-busy={String(d.busy) as 'true'|'false'} onSubmit={event=>{event.preventDefault();p.actions.submit(item,event.currentTarget);}}>
   <p className="saved-notes-hint" id={`saved-note-hint-${item.id}`}>{c.hint}</p>
   <label className="account-field"><span>{c.status}</span><NativeSelect surface="saved" focus="" name="progressStatus" value={d.status} disabled={d.busy} onValue={node=>p.actions.edit(item,node)}>{noteStatuses.filter(status=>item.itemType!=='video'||!['contacted','replied'].includes(status)||status===d.status).map(status=><option key={status} value={status}>{c[status]}</option>)}</NativeSelect></label>
   <label className="account-field"><span>{c.note}</span><textarea ref={ref} name="personalNote" rows={4} maxLength={2000} placeholder={c.placeholder} value={d.note} disabled={d.busy} aria-describedby={`saved-note-hint-${item.id}`} onChange={noop}/></label>
   <span className="saved-notes-counter">{`${d.note.length} / 2000`}</span><p className="saved-notes-feedback" hidden={!feedback} role={d.error?'alert':'status'}>{feedback}</p>
   <div className="saved-notes-conflict" hidden={!latest}>{latest&&[<p key="message" role="alert">{c.conflict}</p>,<strong key="title">{`${c.latest} · ${c[latest.status]}`}</strong>,<p key="note" className="saved-notes-latest">{latest.note||c.empty}</p>,<div key="choices" className="saved-notes-actions"><button type="button" className="btn btn-outline" onClick={event=>p.actions.resolve(item,false,event.currentTarget)}>{c.useLatest}</button><button type="button" className="btn btn-outline" onClick={event=>p.actions.resolve(item,true,event.currentTarget)}>{c.useMine}</button></div>]}</div>
   <div className="saved-notes-actions"><button type="submit" className="btn btn-primary" disabled={d.busy||!dirty||Boolean(d.conflict)||d.error==='missing'}>{d.busy?c.saving:c.save}</button><button type="button" className="btn btn-outline" disabled={d.busy} hidden={!dirty||Boolean(d.conflict)} onClick={event=>p.actions.cancel(item,event.currentTarget)}>{c.cancel}</button></div>
  </form>
 </details>;
}
