import {WorkPlanSummary} from '../work/WorkPlanSummary';
import type {WorkPlanSummaryProps} from '../work/WorkPlanSummary';
import {TripPlanSummary} from '../travel/TripPlanSummary';
import type {TripPlanSummaryProps} from '../travel/TripPlanSummary';

/** Saved and live plans share presenters; no calculator or native UI is copied. */
export function WorkBudgetSummary(props:WorkPlanSummaryProps){return <div><WorkPlanSummary {...props}/></div>;}
export function TripBudgetSummary(props:TripPlanSummaryProps){return <TripPlanSummary {...props}/>;}
