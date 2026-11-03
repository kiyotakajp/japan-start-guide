/** @jsxRuntime classic */
/** @jsx React.createElement */
import type * as React from 'react';
import type { createElement } from 'react';
import type { createPortal } from 'react-dom';
import type { MapPanelsPresentation } from './map-panels';
import { renderMapPopups } from './MapPopups';
import { renderMapControls } from './MapControls';

/** Factories come from the existing cohort, including in the classic compatibility build. */
export function renderMapPanels(React: { createElement: typeof createElement }, portal: typeof createPortal, state: MapPanelsPresentation): React.ReactPortal[] {
  const { view: v, targets, focusedCity, act } = state, c = v.copy;
  const route = v.routes.find(item => item.id === v.activeRouteId);
  const routes = v.routes.filter(item => v.filter === 'all' || item.category === v.filter);
  const stops = route ? route.cityIds.map(id => v.cities.find(city => city.id === id)!) : v.cities;
  return [portal([
    <header key="heading" className="tm-panel-head"><span className="tm-eyebrow">JAPAN · EXPLORE</span><h3 id="travelMapRoutesTitle">{c.title}</h3><p>{c.intro}</p></header>,
    <div key="filters" className="tm-filters" role="group" aria-label={c.routes}>{v.filters.map(filter =>
      <button type="button" key={filter.id} data-tm-filter={filter.id} aria-pressed={v.filter === filter.id}
        onClick={e => act('filter', filter.id, e.currentTarget)}>{filter.label}</button>)}</div>,
    <button key="all" type="button" className="tm-all" data-tm-action="all" aria-pressed={!route} onClick={e => act('all', '', e.currentTarget)}>
      <span aria-hidden="true">◎</span> {c.all}<span className="tm-count">{v.cities.length}</span></button>,
    <div key="label" className="tm-list-label">{c.routes}<span>{routes.length}</span></div>,
    <div key="routes" className="tm-route-list">{routes.map(item => <button key={item.id} type="button" className="tm-route" data-tm-route={item.id}
      aria-pressed={route?.id === item.id} onClick={e => act('route', item.id, e.currentTarget)}>
      <span className="tm-route-icon" aria-hidden="true">{item.icon || '↗'}</span><span><strong>{item.title}</strong><small>{item.meta}</small></span>
      <span className="tm-route-arrow" aria-hidden="true">↗</span></button>)}</div>
  ], targets.choices, 'map-choices'), portal([
    <header key="heading" className="tm-panel-head"><span className="tm-eyebrow">{route ? c.journey : c.cities}</span>
      <h3 id="travelMapStopsTitle">{route ? route.title : c.all}</h3><p>{route ? route.meta : c.cityHint}</p></header>,
    route && <p key="summary" className="tm-summary">{route.summary}</p>,
    route && <div key="actions" className="tm-actions"><button type="button" data-tm-action="budget" onClick={e => act('budget', route.id, e.currentTarget)}>{c.budget} ↗</button>
      <button type="button" data-tm-action="details" onClick={e => act('details', route.id, e.currentTarget)}>{c.details} ↓</button></div>,
    <ol key="stops" className="tm-stops">{stops.map((city, index) => <li key={city.id} data-tm-stop={city.id} className={focusedCity === city.id ? 'is-focused' : undefined}>
      <button type="button" className="tm-stop" data-tm-city={city.id} aria-label={`${c.focus}: ${city.name}`} onClick={e => act('city', city.id, e.currentTarget)}>
        <span className="tm-photo"><img src={city.image} alt="" loading="lazy" decoding="async" />{route && <b>{index + 1}</b>}</span>
        <span><strong>{city.name}</strong><small>{city.tags.join(' · ')}</small></span><span aria-hidden="true">↗</span></button>
      <details className="tm-places"><summary data-tm-places={city.id}>{c.places}</summary>{city.places.length
        ? <ul>{city.places.map((place, index) => <li key={index}><strong>{place.name}</strong><p>{place.description}</p></li>)}</ul>
        : <p>{city.description}</p>}</details>
    </li>)}</ol>
  ], targets.itinerary, 'map-itinerary'), ...[...state.labels].flatMap(([id,target])=>{
    const city=v.cities.find(city=>city.id===id);return city?[portal(city.name,target,`map-label:${id}`)]:[];
  }), ...[...state.badges].flatMap(([id,target])=>{
    const index=route?.cityIds.indexOf(id)??-1;return index>=0?[portal(index+1,target,`map-route-number:${id}`)]:[];
  }), ...renderMapPopups(React,portal,state), ...renderMapControls(React,portal,state)];
}
