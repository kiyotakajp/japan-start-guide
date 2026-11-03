import { createPortal } from 'react-dom';
import type { CustomPlacesView, PlaceCoordinates, PlaceStatus } from './custom-places';
import { placeStatuses } from './custom-places';

export interface CustomPlacesProps {
  view: CustomPlacesView;
  popups: ReadonlyMap<string, HTMLElement>;
  editor: { target: HTMLElement; coordinates: PlaceCoordinates } | null;
  act: (action: 'focus' | 'delete' | PlaceStatus, id: string, source: HTMLElement) => void;
  save: (source: HTMLElement) => void;
}
const icons = { visited: '✅', want: '⭐', favorite: '❤️' } as const;
export function CustomPlaces({ view, popups, editor, act, save }: CustomPlacesProps) {
  const c = view.copy;
  return <>
    {view.items.length > 0 && <h3>{c.heading}</h3>}
    {view.items.map(place => <div className="custom-place-item" key={place.id}>
      <div className="custom-place-info"><h4>{place.name}</h4><p>{c[place.status]}{place.note ? ` — ${place.note}` : ''}</p></div>
      <div className="custom-place-actions">
        <button type="button" data-travel-action="focus-custom-place" data-place-id={place.id} onClick={e => act('focus', place.id, e.currentTarget)}>{c.focus}</button>
        {placeStatuses.map(status => <button key={status} type="button" data-travel-action="set-custom-status" data-place-id={place.id} data-status={status}
          aria-label={c[status]} aria-pressed={place.status === status} onClick={e => act(status, place.id, e.currentTarget)}>{icons[status]}</button>)}
        <button type="button" data-travel-action="delete-custom-place" data-place-id={place.id} onClick={e => act('delete', place.id, e.currentTarget)}>{c.delete}</button>
      </div>
    </div>)}
    {view.items.map(place => {
      const target = popups.get(place.id);
      return target ? createPortal(<div className="map-popup"><h3>{place.name}</h3><p>{place.note}</p><span className="map-status">{c[place.status]}</span>
        <div className="map-popup-buttons">
          {placeStatuses.map(status => <button key={status} type="button" data-travel-action="set-custom-status" data-place-id={place.id} data-status={status}
            onClick={e => act(status, place.id, e.currentTarget)}>{c[status === 'visited' ? 'buttonVisited' : status === 'want' ? 'buttonWant' : 'buttonFavorite']}</button>)}
          <button className="delete-marker-btn" type="button" data-travel-action="delete-custom-place" data-place-id={place.id} onClick={e => act('delete', place.id, e.currentTarget)}>{c.delete}</button>
        </div></div>, target, place.id) : null;
    })}
    {editor && createPortal(<div className="map-popup"><h3>{c.add}</h3><div className="map-form">
      <input id="customPlaceNameInput" type="text" placeholder={c.name} aria-label={c.name} defaultValue="" />
      <textarea id="customPlaceNoteInput" placeholder={c.note} aria-label={c.note} defaultValue="" />
      <select id="customPlaceStatusInput" aria-label={c.none} defaultValue="want">
        {(['want', 'visited', 'favorite'] as const).map(status => <option key={status} value={status}>{c[status]}</option>)}
      </select>
      <button type="button" data-travel-action="save-custom-place" data-lat={editor.coordinates.lat} data-lng={editor.coordinates.lng}
        onClick={e => save(e.currentTarget)}>{c.save}</button>
    </div></div>, editor.target)}
  </>;
}
