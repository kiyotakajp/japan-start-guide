/** @jsxRuntime classic */
/** @jsx React.createElement */
import type {FormEventHandler,ReactNode} from 'react';
import type {TripCalculatorRuntime} from './calculator';
import type {TravelShellView,TravelShellInitial} from './shell';
import {renderTravelSymbols} from './TravelSymbols';
import type {LandingComposition,CurrencyComposition} from './composition-contract';
import type {CalculatorSummaryContent} from './TripCalculator';
import type {BudgetCopyKey} from './budget-copy';

export interface TravelShellChildren {
  form?:ReactNode;
  landing?:LandingComposition|undefined;account?:ReactNode;
  currency?:CurrencyComposition|undefined;
  summary?:CalculatorSummaryContent;
  manual?:{summary:string;label:string;hint:string;invalid:boolean;onInput:FormEventHandler<HTMLInputElement>};
}

/** Real page parents with declarative children for direct/SSR composition.
 * Existing portal clients use the same empty ports; never HTML strings. */
export function renderTravelShell(React:Pick<TripCalculatorRuntime,'createElement'>,view:TravelShellView,initial:TravelShellInitial,children:TravelShellChildren={}){
  const c=view.copy,hidden=(visible:boolean)=>visible?'':' hidden-content',landing=children.landing,currency=children.currency,parts=currency?.content,summary=children.summary,owned=currency?'':undefined,calculated=summary?'':undefined;
  const external={target:'_blank',rel:'noopener noreferrer'};
  const icon=(name:string,className='tl-icon')=><svg className={className} aria-hidden="true"><use href={`#${name}`}/></svg>;
  const budget=(name:BudgetCopyKey)=><span data-budget-copy={name} data-summary-root={owned}>{currency?.copy(name)}</span>;
  const converted=(id:string,tag='small',className?:string)=>React.createElement(tag,{className,'data-trip-converted':id,'data-summary-root':owned,hidden:currency?.hidden},currency?.amount(id));
  const lines=[['tripFlightRange','tripSummaryFlight'],['tripStayRange','tripSummaryStay'],['tripFoodRange','tripSummaryFood'],['tripTransportRange','tripSummaryTransport'],
    ['tripActivitiesRange','tripSummaryActivities'],['tripExtrasRange','tripSummaryExtras'],['tripReserveRange','tripSummaryReserve']] as const;
  return <main id="siteMain" className="tl-landing" tabIndex={-1} data-travel-shell="">
    {renderTravelSymbols(React)}
    <section className="tl-hero" aria-labelledby="travelLandingTitle">{landing?.content.hero}</section>
    <section className="section travel-mode-section" id="travelPlanner"><div className="container">
      <div className="travel-mode-head">{landing?.content.planning}</div><div className="travel-mode-grid" aria-label={landing?.modeLabel}>{landing?.content.modes}</div>
    </div></section>
    <section className="section trip-budget-section" id="tripBudgetCalculator"><div className="container">
      <details className="ui-budget-details" id="tripBudgetDetails" data-reveal-anchor="" ref={initial.budgetDetails} open={initial.budgetOpen}>
        <summary>{icon('tl-budget','tl-icon tl-budget-icon')}<span><strong>{c.uiTripBudget}</strong><small>{c.uiTripBudgetHint}</small></span></summary>
        <div className="trip-budget-layout tb-layout" data-inline-currency="">
          <form className="trip-budget-card tb-panel" id="tripBudgetForm" noValidate>{children.form}</form>
          <aside className="trip-budget-summary tb-panel" aria-labelledby="tripResultTitle">
            <div className="tb-panel-head">{icon('tb-chart','tl-icon tb-orb')}<div><h2 id="tripResultTitle">{c.tripSummaryLabel}</h2><p data-budget-copy="estimateHint" data-summary-root={owned}>{currency?.copy('estimateHint')}</p></div>
              <span className="tb-date-badge">{icon('tb-calendar')}<span id="tripDateBadge" data-travel-currency-owned={owned}>{parts?.date}</span></span></div>
            <span data-travel-status-seed="">{summary&&<span style={{display:'contents'}}>{summary.status}</span>}</span>
            <div className="tb-total" tabIndex={-1} id="tripResult" aria-live="polite" aria-atomic="true">
              {icon('tb-wallet','tl-icon tb-total-icon')}<div className="tb-total-content">{budget('total')}<strong id="tripTotalRange" data-summary-root={calculated}>{summary?.amount('tripTotalRange')}</strong>
                <div className="tb-currency-row">{converted('tripTotalRange','span','tb-total-converted')}
                  <label><span className="site-sr-only" data-budget-copy="currency" data-summary-root={owned}>{currency?.copy('currency')}</span><span data-travel-currency-seed="">{parts?.currency}</span></label></div>
              </div>
            </div>
            <div className="tb-exchange"><p id="tripCurrencyStatus" role="status" data-travel-currency-owned={owned}>{parts?.status}</p><span data-travel-retry-seed="">{parts?.retry}</span>
              <details id="tripManualRate" ref={initial.manualDetails} open={initial.manualOpen} hidden={currency?.hidden} data-travel-currency-owned={owned}><summary data-travel-currency-owned={owned}>{parts?.['manual-summary']??children.manual?.summary}</summary><label><span id="tripManualLabel" data-travel-currency-owned={owned}>{parts?.['manual-label']??children.manual?.label}</span>
                <input id="tripManualRateInput" type="number" min="0.000000001" max="1000000" step="any" inputMode="decimal"
                  defaultValue={initial.manual.value} disabled={initial.manual.disabled} readOnly={initial.manual.readOnly}
                  aria-invalid={currency?.invalid??children.manual?.invalid} onInput={children.manual?.onInput}/></label><p data-budget-copy="rateHint" data-travel-currency-owned={owned}>{parts?.['manual-hint']??children.manual?.hint}</p>
              </details>
            </div>
            <span data-travel-account-host="">{children.account}</span>
            <div className="tb-breakdown"><div className="tb-breakdown-head"><h3>{icon('tb-chart')}{budget('breakdown')}</h3><p id="tripSummaryRoute" data-summary-root={calculated}>{summary?.route}</p></div>
              <div className="trip-summary-lines trip-summary-lines-pro">{lines.map(([id,key])=><div key={id}><svg className="tl-icon tb-line-icon" aria-hidden="true">{currency?.icon(id)}</svg><span>{c[key]}</span><b id={id} data-summary-root={calculated}>{summary?.amount(id)}</b>{converted(id)}</div>)}</div>
            </div>
            <div className="trip-budget-tips" id="tripBudgetTips" data-summary-root={calculated}>{summary?.tips}</div>
            <p className="trip-summary-note">{c.tripSummaryNote}</p>
          </aside>
        </div>
      </details>
    </div></section>
    <section className={'section build-trip-section travel-planner-content'+hidden(view.mode==='build')} id="buildTripSection"><div className="container"/></section>
    <section className={'section travel-map-wrapper'+hidden(Boolean(view.mode))} id="travelMapSection" data-travel-map-mode={view.mode||undefined}>
      <div className="container"><div className="map-section has-travel-explorer">
        <div className="map-header"><div><h2>{c.mapTitle}</h2><p>{c.mapText}</p></div><div className="map-legend"><span>{c.legendVisited}</span><span>{c.legendWant}</span><span>{c.legendFavorite}</span></div></div>
        <div className={'map-toolbar'+hidden(view.mode!=='routes')}/>
        <div id="activeRouteMapPanel" className={'active-route-map-panel'+hidden(view.activeRoute)}/>
        <div id="customPlacesList" className={'custom-places-list'+hidden(view.mode!=='routes')}/>
        <div className="travel-map-workspace">
          <aside className="tm-panel tm-sidebar" aria-labelledby="travelMapRoutesTitle"><div id="travelMapChoices"/></aside>
          <div className="tm-canvas"><div id="japanMap"/><button type="button" className="tm-fit" id="travelMapFit"/>
            <div id="travelMapStatus" className="travel-map-status" role="status" aria-live="polite"/></div>
          <aside className="tm-panel tm-itinerary" aria-labelledby="travelMapStopsTitle"><div id="travelMapItinerary"/></aside>
        </div>
        <p id="travelMapNote" className="tm-map-note"/>
        <details className="tm-map-sources"><summary id="travelMapSourcesTitle"/><p><a href="https://www.naturalearthdata.com/about/terms-of-use/" {...external}>Natural Earth</a> · <a href="https://leafletjs.com" {...external}>Leaflet</a> · <a id="travelMapLicence" href="/map-assets/LEAFLET-LICENSE.txt" {...external}/></p></details>
      </div></div>
    </section>
    <section className={'section ready-routes-section travel-planner-content'+hidden(view.mode==='routes')} id="readyRoutes"><div className="container">
      <div className="travel-routes-head"><div><h2>{c.readyRoutesTitle}</h2><p className="section-text">{c.readyRoutesText}</p></div><div className="routes-source-note">{c.readyRoutesNote}</div></div>
      <div className="route-filter-buttons" role="group" aria-label={c.readyRoutesFilterAria}/><div id="readyRoutesGrid" className="ready-routes-grid"/>
    </div></section>
    <section className="container tl-video" aria-labelledby="travelVideoTitle">{landing?.content.video}</section>
    <nav className="container tl-shortcuts" aria-label={landing?.shortcutsLabel}>{landing?.content.shortcuts}</nav>
  </main>;
}
