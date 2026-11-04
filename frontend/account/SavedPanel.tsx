import {useLayoutEffect,useRef} from 'react';
import {NativeSelect} from './NativeSelect';
import {SavedNotes} from './SavedNotes';
import {savedSmallCopy} from './saved-copy';
import {PriceShortcut} from './QuoteButton';
import type {SavedView,SavedCard} from './saved-contract';
export function SavedPanel({p}:{p:SavedView}){
 const t=p.ports.t,ref=useRef<HTMLInputElement>(null);
 useLayoutEffect(()=>{const node=ref.current;if(!node)return;const change=()=>p.actions.search(node);node.addEventListener('input',change);return()=>node.removeEventListener('input',change);},[p.actions]);
 return[
  <div key="toolbar" className="planner-toolbar" id="savedToolbar" hidden={!p.total}><label className="account-field planner-search"><span>{t('searchSaved')}</span><input ref={ref} id="savedSearch" type="search" maxLength={100} placeholder={t('searchPlaceholder')} value={p.search} onChange={()=>{}}/></label><label className="account-field"><span>{t('savedFilterLabel')}</span><NativeSelect id="savedFilter" surface="saved" focus="" value={p.filter} onValue={p.actions.filter}>{['all','schools','places','services','videos','guides'].map((value,index)=><option key={value} value={value}>{value==='guides'?savedSmallCopy[p.language].guides:t(['filterAll','savedSchools','savedPlaces','savedServices','savedVideos'][index]!)}</option>)}</NativeSelect></label></div>,
  <div key="collection" className="planner-collection-tools"><span className="account-counter" id="savedCount">{`${p.items.length} / ${p.total}`}</span><details className="planner-display-options" id="savedDisplayOptions" hidden={!p.total}><summary>{t('savedDisplay')}</summary><div className="planner-display-switch" role="group" aria-label={t('savedDisplay')} hidden={!p.total}>{(['list','cards'] as const).map(value=><button key={value} type="button" data-saved-display={value} aria-pressed={p.display===value} onClick={event=>p.actions.display(value,event.currentTarget)}><span aria-hidden="true">{value==='list'?'☷':'▦'}</span><span>{t(value==='list'?'displayList':'displayCards')}</span></button>)}</div></details></div>,
  <div key="empty" className="account-empty" id="savedEmpty" hidden={p.items.length>0}>{t(p.total?'noMatches':'savedEmpty')}</div>,
  <div key="list" className="account-list" id="savedList" data-display={p.display}>{p.items.map(card=><SavedItem key={card.item.id} card={card} p={p}/>)}</div>,
  <div key="discover" className="planner-quick-actions planner-saved-discover">{[['move.html#study','findSchool'],['travel.html#travelPlanner','findPlaces'],['videos.html','findVideos']].map(([href,key])=><a key={key} href={href} className="btn btn-secondary">{t(key!)}</a>)}</div>,
  <button key="more" type="button" className="btn btn-secondary" id="savedLoadMore" hidden={!p.cursor} disabled={p.loading} onClick={event=>p.actions.more(event.currentTarget)}>{t('savedLoadMore')}</button>,
  <p key="scope" className="planner-scope">{t('savedScope')}</p>
 ];
}
function SavedPhoto({photo,className}:{photo:NonNullable<SavedCard['photo']>;className:string}){
 const ref=useRef<HTMLImageElement>(null);useLayoutEffect(()=>{if(ref.current){ref.current.loading='lazy';ref.current.decoding='async';}},[]);
 return <img ref={ref} className={className} src={photo.src} alt="" width={photo.width} height={photo.height}/>;
}
function SavedItem({card,p}:{card:SavedCard;p:SavedView}){
 const{item,title,destination:d,draft}=card,t=p.ports.t,note=typeof item.metadata?.note==='string'?item.metadata.note.slice(0,1000):'';
 return <article className="account-list-item"><a className="planner-saved-media" href={d.href} {...(d.external?{target:'_blank'}:{})} rel="noopener noreferrer" aria-label={t('openSavedItem',{title})}>{card.photo?<SavedPhoto photo={card.photo} className="planner-saved-cover"/>:<span className="account-list-icon" aria-hidden="true">{item.itemType==='video'?'▶':['school','study'].includes(item.itemType)?'学':'★'}</span>}</a><div className="account-list-copy"><strong>{p.ports.text(title,p.language)}<PriceShortcut text={title} quote={p.ports.price(title)} convert={p.actions.convert}/></strong><small>{p.ports.text(card.meta,p.language)}</small>{card.stamp&&<small>{card.stamp}</small>}{note&&<details className="planner-saved-details"><summary>{t('savedNoteDetails')}</summary><p className="planner-saved-note">{note}</p></details>}<div className="planner-saved-actions"><a className="planner-saved-action" href={d.href} {...(d.external?{target:'_blank',rel:'noopener noreferrer'}:{})}>{t(d.key)}</a><button type="button" className="planner-saved-action" disabled={p.pending.has('task:'+item.id)} onClick={event=>p.actions.task(item,event.currentTarget)}>{t('savedToTask')}</button></div><SavedNotes card={{...card,draft}} p={p}/></div><button type="button" className="account-icon-button" aria-label={t('deleteNamed',{title})} title={t('deleteNamed',{title})} disabled={p.pending.has('delete:'+item.id)} onClick={event=>p.actions.remove(item,event.currentTarget)}>×</button></article>;
}
export function RecentSaved({p}:{p:SavedView}){
 return p.recent.map(({item,title,destination:d})=>{const photo=p.ports.photo(item.metadata?.city);return <a key={item.id} className="planner-recent-item" href={d.href} aria-label={p.ports.t('openSavedItem',{title})} {...(d.external?{target:'_blank',rel:'noopener noreferrer'}:{})}>{photo?<SavedPhoto photo={photo} className="planner-recent-image"/>:<span className="planner-recent-icon" aria-hidden="true">{item.itemType==='video'?'▶':['study','school'].includes(item.itemType)?'学':'☆'}</span>}<div><span>{p.ports.text(p.ports.t(`savedType${item.itemType[0]?.toUpperCase()??''}${item.itemType.slice(1)}`),p.language)}</span><strong>{p.ports.text(item.title,p.language)}</strong></div></a>;});
}
