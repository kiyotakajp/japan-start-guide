import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { routeDuration, routeYenShortcut } from './ready-routes';
import type { ReadyRoutesView, RouteFilter, RouteSection } from './ready-routes';

export interface ReadyRoutesProps {
  view: ReadyRoutesView; grid: HTMLElement; filters: HTMLElement;
  expanded: ReadonlySet<string>; sections: ReadonlySet<string>;
  flip: (id: string, back: boolean, tips?: boolean) => void;
  section: (key: string, open: boolean) => void;
  chooseFilter: (id: RouteFilter, source: HTMLButtonElement) => void;
  chooseMap: (id: string, source: HTMLButtonElement) => void;
  budget: (id: string, source: HTMLButtonElement) => void;
  enabled: (source: HTMLElement) => boolean;
}
function Disclosure({ id, section, label, open, children, onToggle }: {
  id: string; section: RouteSection; label: string; open: boolean; children: ReactNode;
  onToggle: (key: string, open: boolean) => void;
}) {
  const ref = useRef<HTMLDetailsElement>(null), key = `${id}:${section}`;
  // Native toggles may be queued while a locale/map update is already rendering.
  // Synchronize the real property even when React's last prop has not changed.
  useLayoutEffect(() => { if (ref.current) ref.current.open = open; });
  return <details ref={ref} className="route-itinerary" data-route-plan={section === 'plan' ? id : undefined}
    data-route-section={key} open={open} onToggle={event => onToggle(key, event.currentTarget.open)}>
    <summary>{label}<span className="route-disclosure-icon" aria-hidden="true">+</span></summary>{children}
  </details>;
}
export function ReadyRoutes(props: ReadyRoutesProps) {
  const { view, expanded, sections, flip } = props, c = view.copy;
  const routes = view.items.filter(item => view.filter === 'all' || item.category === view.filter);
  return <>{createPortal(view.filters.map(filter => <button key={filter.id} type="button"
    className={`route-filter-btn${view.filter === filter.id ? ' active' : ''}`} data-route-filter={filter.id}
    aria-pressed={view.filter === filter.id} onClick={event => props.chooseFilter(filter.id, event.currentTarget)}>{filter.label}</button>), props.filters)}
    {createPortal(routes.length ? routes.map(route => {
      const back = expanded.has(route.id), active = view.activeRouteId === route.id;
      const yen = routeYenShortcut(route.budget.amount);
      const turn = (source: HTMLButtonElement, showBack: boolean, tips = false) => { if (props.enabled(source)) flip(route.id, showBack, tips); };
      const disclosure = (key: RouteSection, label: string, content: ReactNode) => <Disclosure key={key} id={route.id} section={key}
        label={label} open={sections.has(`${route.id}:${key}`)} onToggle={props.section}>{content}</Disclosure>;
      return <article key={route.id} className={`ready-route-card route-visual-card${active ? ' is-map-active' : ''}`}
        data-route-card={route.id} data-route-side={back ? 'back' : 'front'} aria-labelledby={`route-${back ? 'back-title' : 'title'}-${route.id}`}
        onKeyDown={event => { if (event.key === 'Escape' && back && props.enabled(event.currentTarget)) {
          event.preventDefault(); event.stopPropagation(); flip(route.id, false);
        } }}>
        <div className="route-card-side route-side-front" id={`route-front-${route.id}`} hidden={back}>
          <div className="route-cover"><div className="route-cover-media">
            <img className="route-cover-image" src={route.cover} alt="" width="640" height="960" loading="lazy" decoding="async" />
            <div className="route-cover-top"><span className="route-pill"><span aria-hidden="true">{route.icon}</span> {route.categoryLabel}</span>
              <span className="route-pill">{routeDuration(route.days, view.language)}</span>
              {active && <span className="route-pill route-selected-pill">{c.active}</span>}</div>
          </div><div className="route-cover-copy"><h3 id={`route-title-${route.id}`}>{route.title}</h3></div></div>
          <div className="route-card-content"><p className="route-card-description">{route.summary}</p>
            <ol className="route-city-trail" aria-label={c.cities}>{route.cities.map((city, index) => <li key={index}>{city}</li>)}</ol>
            <div className="route-card-price"><span>{c.cost}</span><strong data-summary-root=""><span>{route.budget.amount}</span>{yen &&
              <button className="visitor-price" type="button" data-amount={yen.at(-1)} data-low={yen[0]}
                title={yen.length === 2 ? `${route.budget.amount} · ${yen.at(-1)} JPY` : route.budget.amount}
                onClick={event => { const source = event.currentTarget, win = source.ownerDocument.defaultView;
                  if (win && props.enabled(source)) win.dispatchEvent(new win.CustomEvent('jsg:convert-yen', { detail: { text: route.budget.amount, trigger: source } }));
                }}>{{ ru: 'В другой валюте', en: 'In another currency', jp: '別の通貨で見る' }[view.language]}</button>}</strong><small>{route.budget.note}</small></div>
          </div>
        </div>
        <div className="route-card-side route-side-back" id={`route-details-${route.id}`} hidden={!back}>
          <div className="route-back-heading"><button className="route-action" type="button" data-route-return={route.id}
            aria-controls={`route-front-${route.id}`} onClick={event => turn(event.currentTarget, false)}>{c.flipBack}</button>
            <h3 id={`route-back-title-${route.id}`}>{route.title}</h3></div>
          <div className="route-back-sections"><p className="route-back-summary">{route.summary}</p>
            {disclosure('plan', c.plan, <ol className="route-itinerary-list">{route.plan.map((item, index) => <li key={index}>
              <span className="route-itinerary-day">{item.day}</span><p>{item.text}</p></li>)}</ol>)}
            {disclosure('transport', c.transport, <div className="route-back-detail-copy"><p>{route.transport}</p></div>)}
            {disclosure('places', c.places, <div className="route-back-detail-copy"><ul>{route.places.map((place, index) => <li key={index}>{place}</li>)}</ul></div>)}
            {disclosure('advice', c.advice, <div className="route-back-detail-copy"><ul>{route.advice.map((advice, index) => <li key={index}>{advice}</li>)}</ul></div>)}
          </div>
        </div>
        <div className="route-card-content route-card-footer"><div className="route-card-actions">
          <button className="route-action route-action-primary" type="button" data-route-details={route.id} aria-controls={`route-details-${route.id}`}
            aria-expanded={back} onClick={event => turn(event.currentTarget, !back)}>{back ? c.flipBack : c.flipOpen}</button>
          <button className="route-action route-map-btn" type="button" data-route-map={route.id} aria-pressed={active}
            onClick={event => props.chooseMap(route.id, event.currentTarget)}>{active ? c.clear : c.map}</button>
          <button className="route-action route-action-quiet" type="button" data-route-tips={route.id} aria-controls={`route-details-${route.id}`}
            onClick={event => turn(event.currentTarget, true, true)}>{c.tips}</button>
          <button className="route-action route-action-quiet" type="button" data-route-budget={route.id} aria-describedby={`route-budget-hint-${route.id}`}
            onClick={event => props.budget(route.id, event.currentTarget)}>{c.budget}</button>
          <span className="route-budget-hint" id={`route-budget-hint-${route.id}`}>{c.budgetHint}</span>
        </div></div>
      </article>;
    }) : <div className="route-empty-state"><h3>{c.emptyTitle}</h3><p>{c.emptyText}</p></div>, props.grid)}
  </>;
}
