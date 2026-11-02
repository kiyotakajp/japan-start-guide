import type { TravelCitiesView, TravelCity, CitySeason } from './cities';
import { cityStars } from './cities';

export interface TravelCitiesProps {
  view: TravelCitiesView;
  enabled: (source: HTMLElement) => boolean;
  chooseSeason: (season: CitySeason, source: HTMLButtonElement) => void;
  chooseCity: (id: string, source: HTMLElement) => void;
  focusPlace: (id: string, index: number, source: HTMLButtonElement) => void;
  back: (source: HTMLButtonElement) => void;
}
function Crowd({ city, copy }: { city: TravelCity; copy: TravelCitiesView['copy'] }) {
  const count = { high: 3, medium: 2, low: 1 }[city.crowd];
  const label = { high: copy.crowdHigh, medium: copy.crowdMedium, low: copy.crowdLow }[city.crowd];
  return <span className={`crowd crowd-icon ${city.crowd}`} aria-label={label} title={label}>
    <span className={`crowd-people crowd-people-${count}`} aria-hidden="true">{Array.from({ length: count }, (_, index) => <span key={index} className="crowd-person" aria-hidden="true" />)}</span>
  </span>;
}
export function TravelCities(props: TravelCitiesProps) {
  const { view } = props, c = view.copy;
  const selected = view.cities.find(city => city.id === view.selectedCityId);
  return <>
    <div className="build-trip-anchor-title"><h2>{c.heading}</h2><p className="section-text">{c.intro}</p></div>
    <div className="season-buttons">{view.seasons.map(season => <button key={season.id} type="button"
      className={`season-btn${view.season === season.id ? ' active' : ''}`} data-season={season.id} aria-pressed={view.season === season.id}
      onClick={event => props.chooseSeason(season.id, event.currentTarget)}>{season.label}</button>)}</div>
    <div className="city-select-box"><label htmlFor="citySelect">{c.selectLabel}</label>
      <select id="citySelect" value={view.selectedCityId} onChange={event => props.chooseCity(event.currentTarget.value, event.currentTarget)}>
        <option value="">{c.selectDefault}</option>{view.cities.map(city => <option key={city.id} value={city.id}>{city.name}</option>)}
      </select>
    </div>
    <h2>{c.recommended}</h2><p className="section-text">{c.recommendedHint}</p>
    <div id="citiesGrid" className="travel-grid">{view.cities.filter(city => view.season === 'all' || city.seasons.includes(view.season)).map(city =>
      <div key={city.id} className={`place-card city-card${city.id === view.selectedCityId ? ' selected' : ''}`}
        data-travel-action="select-city" data-city-id={city.id} role="button" tabIndex={0} aria-pressed={city.id === view.selectedCityId} aria-controls="cityPlacesSection"
        onClick={event => { const target = event.target as Node;
          if ((target.nodeType === 1 ? target as Element : target.parentElement)?.closest('button')) return;
          if (props.enabled(event.currentTarget)) props.chooseCity(city.id, event.currentTarget);
        }}
        onKeyDown={event => { if (event.target === event.currentTarget && !event.repeat && (event.key === 'Enter' || event.key === ' ') && props.enabled(event.currentTarget)) {
          event.preventDefault(); props.chooseCity(city.id, event.currentTarget);
        } }}>
        {city.image && <div className="city-card-media"><img src={city.image} alt={city.name} loading="lazy" decoding="async" /></div>}
        <div className="city-card-body"><div className="place-top"><h3>{city.name}</h3><Crowd city={city} copy={c} /></div>
          <p>{city.description}</p><div className="rating">{cityStars(city.rating)}</div>
          <div className="place-tags">{city.tags.map((tag, index) => <span key={index}>{tag}</span>)}</div>
          <button className="btn btn-primary" type="button" aria-controls="cityPlacesSection" onClick={event => {
            event.stopPropagation(); if (props.enabled(event.currentTarget)) props.chooseCity(city.id, event.currentTarget);
          }}>{c.open}</button>
        </div>
      </div>)}</div>
    <div id="cityPlacesSection" className={`city-places-section${selected ? '' : ' hidden-content'}`} aria-labelledby="cityPlacesTitle">
      <div className="city-places-header"><div><h2 id="cityPlacesTitle">{selected ? `${selected.name} — ${c.placesTitle}` : c.placesTitle}</h2>
        <p id="cityPlacesText" className="section-text">{selected?.description ?? c.placesHint}</p></div>
        <button id="backToCitiesBtn" className="btn btn-secondary" type="button" onClick={event => props.back(event.currentTarget)}>{c.back}</button>
      </div>
      <div id="cityPlacesGrid" className="city-places-grid">{selected && (selected.places.length ? selected.places.map(place =>
        <div className="city-place-card" key={`${selected.id}:${place.index}`}><h3>{place.name}</h3><p>{place.description}</p>
          <div className="rating">{cityStars(place.rating)}</div><div className="city-place-meta">{place.tags.map((tag, index) => <span key={index}>{tag}</span>)}</div>
          <button className="btn btn-secondary" type="button" data-travel-action="focus-city-place" data-city-id={selected.id} data-place-index={place.index}
            onClick={event => props.focusPlace(selected.id, place.index, event.currentTarget)}>{c.focus}</button>
        </div>) : <div className="city-place-card"><h3>{selected.name}</h3><p>{selected.description}</p><div className="rating">{cityStars(selected.rating)}</div></div>)}</div>
    </div>
  </>;
}
