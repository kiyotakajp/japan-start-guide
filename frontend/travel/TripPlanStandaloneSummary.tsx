import {useCallback} from 'react';
import {TripPlanSummaryContent} from './TripPlanSummary';
import type {TripPlanSummaryProps} from './TripPlanSummary';
import {useRouteVisitor,RouteText,RoutePriceAction} from '../route/RouteVisitorText';
import type {RouteVisitorApi} from '../route/RouteVisitorText';
export function TripPlanStandaloneSummary({host,...props}:Pick<TripPlanSummaryProps,'data'|'copy'|'language'>&{host:HTMLElement}){
 const get=useCallback(()=>(host.ownerDocument.defaultView as unknown as {JSGVisitorTools?:RouteVisitorApi}|null)?.JSGVisitorTools,[host]),api=useRouteVisitor(host.ownerDocument,get);
 return <TripPlanSummaryContent {...props} text={value=><RouteText text={value} language={props.language} api={api}/>} price={value=><RoutePriceAction text={value} api={api} disabled={false}/>}/>;
}
