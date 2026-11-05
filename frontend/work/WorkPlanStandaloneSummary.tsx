import {useCallback} from 'react';
import {WorkPlanSummary} from './WorkPlanSummary';
import type {WorkPlanSummaryProps} from './WorkPlanSummary';
import {useRouteVisitor,RouteText,RoutePriceAction} from '../route/RouteVisitorText';
import type {RouteVisitorApi} from '../route/RouteVisitorText';

/** Compatibility callers still borrow the same section and visitor authority. */
export function WorkPlanStandaloneSummary({host,...props}:Pick<WorkPlanSummaryProps,'data'|'copy'|'language'>&{host:HTMLElement}){
  const get=useCallback(()=>(host.ownerDocument.defaultView as unknown as {JSGVisitorTools?:RouteVisitorApi}|null)?.JSGVisitorTools,[host]);
  const api=useRouteVisitor(host.ownerDocument,get);
  return <WorkPlanSummary {...props} text={value=><RouteText text={value} language={props.language} api={api}/>} price={value=><RoutePriceAction text={value} api={api} disabled={false}/>}/>;
}
