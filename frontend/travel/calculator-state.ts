import {calculatorValidation} from './calculator-copy';
import type {CalculatorValues} from './calculator-copy';
import type {TripCalculatorView,TripCalculatorPorts,CalculatorSummaryState,YenRange} from './calculator';

export const amountIds=['tripTotalRange','tripFlightRange','tripStayRange','tripFoodRange','tripTransportRange','tripActivitiesRange','tripExtrasRange','tripReserveRange'] as const;
/** The same calculation/validation projection is used at build time and by the
 * live controller. Rendering an initial frame never invents another formula. */
export function calculatorState(view:TripCalculatorView,values:CalculatorValues,model:TripCalculatorPorts['model'],badStart=false,badEnd=false){
  const c=calculatorValidation(view.language),start=values.tripStartDate,end=values.tripEndDate,people=Number(values.tripTravelers);
  const partial=Boolean(start)!==Boolean(end),badDate=Boolean(start&&end&&end<start);
  const route=view.routes.find(item=>item.id===values.tripRouteSelect),routeDays=route?.days??7;
  const actualDays=start&&end?model.dateRange(start,end):null,days=start&&end?actualDays??1:routeDays;
  const badPeople=values.tripTravelers===''||!Number.isInteger(people)||people<1||people>8;
  const outOfRange=days>60||Boolean(start&&model.day(start)===null||end&&model.day(end)===null);
  const error=outOfRange?c.range:badDate||badStart||badEnd?c.dates:partial?c.partial:badPeople?c.people:'';
  const status=error||(!start?c.example.replaceAll('{days}',String(days)):routeDays!==days?c.mismatch.replaceAll('{days}',String(routeDays)).replaceAll('{actual}',String(days)):'');
  const calculation=error?null:model.calculate({days,start,end,travelers:people,routeId:values.tripRouteSelect,country:values.tripOriginCountry,origin:values.tripOriginCity,arrival:values.tripArrivalCity,city:values.tripArrivalCity,housing:values.tripAccommodation,style:values.tripTravelStyle,transport:values.tripTransportMode,reserve:Number(values.tripReserveSelect),extra:0});
  const range=(key:string):YenRange=>{const line=calculation?.lines.find(item=>item.key===key);return line&&typeof line.low==='number'&&typeof line.high==='number'&&Number.isFinite(line.low)&&Number.isFinite(line.high)&&line.low>=0&&line.high>=line.low?[line.low,line.high]:null;};
  const total:YenRange=calculation&&calculation.totalLow!==null&&calculation.total!==null?[calculation.totalLow,calculation.total]:null;
  const ranges={tripTotalRange:total,tripFlightRange:range('flight'),tripStayRange:range('stay'),tripFoodRange:range('food'),tripTransportRange:range('transport'),tripActivitiesRange:range('activities'),tripExtrasRange:range('extras'),tripReserveRange:range('reserve')};
  const perPerson:YenRange=total?[Math.round(total[0]/people),Math.round(total[1]/people)]:null;
  const perDay:YenRange=perPerson?[Math.round(perPerson[0]/Math.max(days,1)),Math.round(perPerson[1]/Math.max(days,1))]:null;
  const summary:CalculatorSummaryState={view,status,error:Boolean(error),ranges,perPerson,perDay,routeText:error?'':`${route?.label??view.copy.tripRouteCustom} · ${days} ${view.copy.tripDaysUnit} · ${people} ${view.copy.tripPeopleUnit}`,tips:!error};
  return{calculation,summary,invalidDates:badDate||partial||badStart||badEnd||outOfRange,invalidPeople:badPeople};
}
