import type {ReadinessFrame} from './readiness-owner';
import {useCallback} from 'react';
import {useRouteVisitor,RouteText} from '../route/RouteVisitorText';
import type {RouteVisitorApi} from '../route/RouteVisitorText';

/** All readiness content belongs to JSX; the retained work-plan only moves the
 * whole neutral section until its own scaffold is migrated. */
export function WorkReadiness({host,data,disabled,onOpen}:Pick<ReadinessFrame,'host'|'data'|'disabled'|'onOpen'>){
  const c=data.copy;
  const visitor=useCallback(()=>(host.ownerDocument.defaultView as unknown as {JSGVisitorTools?:RouteVisitorApi}|null)?.JSGVisitorTools,[host]);
  const api=useRouteVisitor(host.ownerDocument,visitor),text=(value:string)=><RouteText text={value} language={data.language} api={api}/>;
  return <>
    <h3>{text(c.title)}</h3><p className="trip-note">{text(c.note)}</p>
    <div className="work-readiness-list">{data.items.map(item=><article data-work-check={item.id} key={item.id}>
      <span className="work-readiness-label">{text(`${item.label} · ${c.check}`)}</span>
      <h4>{text(item.title)}</h4><p>{text(item.body)}</p>
      <button className="btn btn-secondary" type="button" data-work-open={item.target} disabled={disabled} onClick={()=>onOpen(item.target)}>{text(c.open)}</button>
    </article>)}</div>
  </>;
}
