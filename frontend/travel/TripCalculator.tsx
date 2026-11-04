/** @jsxRuntime classic */
/** @jsx React.createElement */
import type * as React from 'react';
import type { CalculatorField } from './calculator-copy';
import { fixedCalculatorOptions,calculatorDefaults } from './calculator-copy';
import type { CalculatorFormState, CalculatorSummaryState, CalculatorPresentation, TripCalculatorRuntime, YenRange } from './calculator';
import type { BudgetCopyKey } from './budget-copy';
import type {CurrencyDecoration} from './composition-contract';
import type {TravelFrameData} from './frame-data';

export type InitialControlFlags=Pick<CalculatorFormState,'disabled'|'readOnly'>;
/** First hydration frame only; real commands/refs are attached by the controller
 * before any sibling can cause another form paint. No calculation runs here. */
export function renderInitialCalculator(React:Pick<TripCalculatorRuntime,'createElement'|'budgetText'>,data:TravelFrameData['calculator'],flags?:InitialControlFlags){
  const noop=()=>{},state:CalculatorFormState={view:data.view,values:calculatorDefaults,initial:calculatorDefaults,disabled:flags?.disabled??new Set(),readOnly:flags?.readOnly??new Set(),invalidDates:false,invalidPeople:false,edit:noop,action:noop,register:noop};
  return(currency?:CurrencyDecoration)=>({form:renderTripCalculatorForm(React,state,currency),summary:renderTripCalculatorSummary(React,{...data.summary,view:data.view},currency)});
}

/** The same authored form is used by the portal adapter and direct/SSR trees.
 * It needs no document, mounting targets, root or second calculator model. */
export function renderTripCalculatorForm(React: Pick<TripCalculatorRuntime,'createElement'|'budgetText'>, state: CalculatorFormState,decoration?:CurrencyDecoration): React.ReactNode {
  const {view:v,values,initial,edit,action} = state, c = v.copy;
  const budget = (key: BudgetCopyKey) => React.budgetText(key,v.language);
  const icon = (symbol: string, className = 'tl-icon') => <svg className={className} aria-hidden="true"><use href={`#${symbol}`}/></svg>;
  const field = (id: CalculatorField, label: typeof import('./calculator-copy').calculatorCopyKeys[number], size = '') => {
    const input = id === 'tripStartDate' || id === 'tripEndDate' || id === 'tripTravelers';
    const countries = v.countries.find(item => item.id === values.tripOriginCountry)?.cities ?? [];
    const choices = id === 'tripOriginCountry' ? v.countries : id === 'tripOriginCity' ? countries : id === 'tripArrivalCity' ? v.arrivals
      : id === 'tripRouteSelect' ? [{id:'custom',label:c.tripRouteCustom},...v.routes.map(item => ({...item,label:`${c.tripRouteReadyPrefix}: ${item.label}`}))]
      : id in fixedCalculatorOptions ? fixedCalculatorOptions[id as keyof typeof fixedCalculatorOptions].map(([id,key]) => ({id,label:c[key]})) : [];
    const disabled = state.disabled.has(id);
    return <div key={id} className={`trip-field${size ? ` trip-field-${size}` : ''}`}><label htmlFor={id}>{c[label]}</label>
      {input ? <input id={id} ref={control=>state.register(id,control)} type={id === 'tripTravelers'?'number':'date'} defaultValue={initial[id]}
        min={id === 'tripTravelers'?1:undefined} max={id === 'tripTravelers'?8:undefined} step={id === 'tripTravelers'?1:undefined}
        disabled={disabled} readOnly={state.readOnly.has(id)} aria-describedby="tripBudgetStatus" aria-invalid={id === 'tripTravelers'?state.invalidPeople:state.invalidDates}
        onInput={e=>edit(e.nativeEvent)} onChange={e=>edit(e.nativeEvent)}/>
        : <select id={id} ref={control=>state.register(id,control)} value={values[id]} disabled={disabled} onChange={e=>edit(e.nativeEvent)}>{choices.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</select>}
    </div>;
  };
  const group = (key: 'basics'|'comfort'|'route'|'extras', symbol: string, fields: React.ReactNode) => <fieldset key={key} className="tb-group"><legend>{icon(symbol)}<span>{budget(key)}</span></legend><div className="trip-budget-form">{fields}</div></fieldset>;
  return [
    <div className="tb-panel-head" key="heading">{icon('tl-budget','tl-icon tb-orb')}<div><h2>{budget('parameters')}</h2><p>{budget('parametersHint')}</p></div>
      <button className="tb-reset" id="tripResetBtn" type="button" onClick={e=>action('reset',e.currentTarget)}>{icon('tb-reset')}<span>{budget('reset')}</span></button></div>,
    group('basics','tl-plane',[field('tripOriginCountry','tripOriginCountryLabel'),field('tripOriginCity','tripOriginCityLabel'),field('tripArrivalCity','tripArrivalCityLabel'),field('tripStartDate','tripStartDateLabel','small'),field('tripEndDate','tripEndDateLabel','small'),field('tripTravelers','tripTravelersLabel','small')]),
    group('comfort','tl-house',[field('tripTravelStyle','tripStyleLabel'),field('tripAccommodation','tripAccommodationLabel')]),
    group('route','tl-map',[field('tripTransportMode','tripTransportLabel','wide'),field('tripRouteSelect','tripRouteLabel','wide')]),
    group('extras','tl-bag',field('tripReserveSelect','tripReserveLabel','wide')),
    <div key="actions" className="trip-budget-actions"><button className="btn btn-primary tb-calculate" type="submit">{icon('tl-budget')}<span>{budget('calculate')}</span><span aria-hidden="true">→</span></button>
      <button className="btn btn-secondary" id="tripBuildOwnBtn" type="button" onClick={e=>action('build',e.currentTarget)}>{icon('tl-map')}<span>{c.tripBuildOwnBtn}</span></button></div>,
    <button key="open-route" className="tb-route-link" id="tripOpenSelectedRouteBtn" type="button" onClick={e=>action('route',e.currentTarget)}>{c.tripOpenRouteBtn}</button>,
    <p key="privacy" className="tb-private">{icon('tb-shield')}<span data-budget-copy="private" data-summary-root={decoration?'':undefined}>{decoration?.copy('private')}</span></p>,
  ];
}

/** All summary JSX is also usable in the initial direct/SSR tree. */
export function renderTripCalculatorSummary(React:Pick<TripCalculatorRuntime,'createElement'>,state:CalculatorSummaryState,decoration?:CurrencyDecoration) {
  const c=state.view.copy;
  const yen = (range: YenRange): React.ReactNode => {
    if (!range) return '—';
    const format = (value: number) => `¥${Math.round(value).toLocaleString('en-US')}`, single = range[0] === range[1];
    return <span className={`yen-range${single?' yen-range-single':''}`}><span className="yen-amount">{format(range[0])}</span>{!single && [<span key="separator" className="yen-separator">–</span>,<span key="high" className="yen-amount">{format(range[1])}</span>]}</span>;
  };
  const tipYen = (range: YenRange) => range ? `¥${range[0].toLocaleString('en-US')}${range[0]===range[1]?'':` – ¥${range[1].toLocaleString('en-US')}`}` : '—';
  const routeRange: YenRange = ['tripStayRange','tripFoodRange','tripTransportRange','tripActivitiesRange','tripExtrasRange'].every(id => state.ranges[id as keyof typeof state.ranges])
    ? [state.ranges.tripStayRange![0]+state.ranges.tripFoodRange![0]+state.ranges.tripTransportRange![0]+state.ranges.tripActivitiesRange![0]+state.ranges.tripExtrasRange![0],
       state.ranges.tripStayRange![1]+state.ranges.tripFoodRange![1]+state.ranges.tripTransportRange![1]+state.ranges.tripActivitiesRange![1]+state.ranges.tripExtrasRange![1]] : null;
  return {amount:(id:string)=>yen(id==='tripRouteRange'?routeRange:state.ranges[id as keyof typeof state.ranges]),
  status:<p id="tripBudgetStatus" role="status" hidden={!state.status} className={state.error?'trip-budget-error':undefined}>{state.status}</p>,
  route:state.routeText,
  tips:state.tips ? [
    <div key="person"><svg className="tl-icon tb-line-icon" aria-hidden="true">{decoration?.icon('tripPerPersonRange')}</svg><span>{c.tripPerPersonLabel}</span><b id="tripPerPersonRange">{tipYen(state.perPerson)}</b><small data-trip-converted="tripPerPersonRange" data-summary-root="" hidden={decoration?.hidden}>{decoration?.amount('tripPerPersonRange')}</small></div>,
    <div key="day"><svg className="tl-icon tb-line-icon" aria-hidden="true">{decoration?.icon('tripPerDayRange')}</svg><span>{c.tripPerDayLabel}</span><b id="tripPerDayRange">{tipYen(state.perDay)}</b><small data-trip-converted="tripPerDayRange" data-summary-root="" hidden={decoration?.hidden}>{decoration?.amount('tripPerDayRange')}</small></div>,
    <p key="hint"><svg className="tl-icon tb-line-icon" aria-hidden="true">{decoration?.icon('info')}</svg>{c.tripBudgetTipText}</p>,
  ] : null};
}
export type CalculatorSummaryContent = ReturnType<typeof renderTripCalculatorSummary>;

/** Only mounting targets live here; authored content is shared with direct trees. */
export function renderTripCalculator(React: TripCalculatorRuntime, state: CalculatorPresentation,includeForm=true): React.ReactNode {
  const parts=renderTripCalculatorSummary(React,state),portal=React.createPortal;
  return [includeForm&&portal(renderTripCalculatorForm(React,state),state.form,'calculator-form'),
    ...[...state.amounts].map(([id,target])=>portal(parts.amount(id),target,`calculator:${id}`)),
    portal(parts.status,state.statusHost,'calculator-status'),portal(parts.route,state.routeHost,'calculator-route'),portal(parts.tips,state.tipsHost,'calculator-tips')];
}
