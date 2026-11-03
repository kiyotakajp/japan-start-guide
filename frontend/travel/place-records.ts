import { isPlaceCoordinates, isPlaceStatus } from './custom-places';
import type { PlaceCoordinates } from './custom-places';

/** Existing local format: retain extra/unknown fields rather than rewriting records on load. */
export interface StoredTravelPlace extends PlaceCoordinates {
  id: string; name?: unknown; note?: unknown; status?: unknown;
  [field: string]: unknown;
}
export interface TravelPlacePayload {
  itemType: 'city' | 'place'; itemKey: string; title: string; metadata: Record<string, unknown>;
}
export interface TravelPlaceRecordPorts {
  read: (key: string) => string | null;
  write: (key: string, value: string) => void;
  active: () => boolean;
  cities: () => readonly { id: string; name: string }[];
  defaultName: () => string;
  now: () => number;
  saveItem: (payload: TravelPlacePayload) => void;
  removeItem: (id: string) => void;
  renderCustom: () => void;
  addMarker: (id: string) => void;
  removeMarker: (id: string) => void;
  openCustom: (id: string) => void;
  openCity: (id: string) => void;
  refreshPopups: () => void;
  stopAdding: () => void;
  closePopup: () => void;
  cancelFocus: () => void;
}
export interface TravelPlaceRecords {
  readonly places: readonly StoredTravelPlace[];
  readonly statuses: Readonly<Record<string, unknown>>;
  displayName: (place: { name?: unknown } | null | undefined) => string;
  setCityStatus: (id: unknown, status: unknown) => boolean;
  create: (coordinates: unknown, draft: unknown) => string | null;
  setCustomStatus: (id: unknown, status: unknown) => boolean;
  remove: (id: unknown) => boolean;
}
const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
function coordinates(value: unknown): value is PlaceCoordinates & Record<string, unknown> {
  return object(value) && typeof value.lat === 'number' && typeof value.lng === 'number' && isPlaceCoordinates({ lat: value.lat, lng: value.lng });
}
function storedPlace(value: unknown): value is StoredTravelPlace {
  return coordinates(value) && typeof value.id === 'string' && value.id.length > 0;
}

/** Sole canonical local-record writer. Views and Leaflet borrow these same records through ports. */
export function createTravelPlaceRecords(ports: TravelPlaceRecordPorts): TravelPlaceRecords {
  function read(key: string): unknown { try { return JSON.parse(ports.read(key) || 'null') as unknown; } catch { return null; } }
  const rawStatuses = read('japanPlaceStatuses'), rawPlaces = read('customJapanPlaces');
  const statuses: Record<string, unknown> = Object.assign(Object.create(null), object(rawStatuses) ? rawStatuses : {});
  const places = Array.isArray(rawPlaces) ? rawPlaces.filter(storedPlace) : [];
  function write(key: string, value: unknown) { try { ports.write(key, JSON.stringify(value)); } catch { /* Memory/account actions remain independent of local storage. */ } }
  function normalizeName(name: unknown): string {
    const text = typeof name === 'string' ? name.trim() : '';
    return !text || ['自分の場所', 'My place', 'Моё место', 'Мое место', '__custom_default__'].includes(text) ? ports.defaultName() : text;
  }
  function save(place: StoredTravelPlace) {
    write('customJapanPlaces', places);
    ports.saveItem({ itemType: 'place', itemKey: place.id, title: normalizeName(place.name).slice(0, 180),
      metadata: { note: place.note, status: place.status, lat: place.lat, lng: place.lng } });
    ports.renderCustom();
  }
  return {
    places, statuses, displayName: place => normalizeName(place?.name),
    setCityStatus(id, status) {
      if (!ports.active() || typeof id !== 'string' || !isPlaceStatus(status)) return false;
      const city = ports.cities().find(city => city.id === id); if (!city) return false;
      statuses[id] = status;
      write('japanPlaceStatuses', statuses);
      ports.saveItem({ itemType: 'city', itemKey: id, title: String(city.name || id).slice(0, 180), metadata: { status } });
      ports.refreshPopups(); ports.openCity(id); return true;
    },
    create(point, draft) {
      if (!ports.active() || !coordinates(point) || !object(draft)
        || typeof draft.name !== 'string' || draft.name.length > 16000 || typeof draft.note !== 'string' || draft.note.length > 65536 || !isPlaceStatus(draft.status)) return null;
      const place: StoredTravelPlace = { id: 'custom_' + ports.now(), name: draft.name || '__custom_default__',
        note: draft.note, status: draft.status, lat: point.lat, lng: point.lng };
      while (places.some(item => item.id === place.id)) place.id += '_';
      places.push(place); save(place);
      ports.addMarker(place.id); ports.stopAdding(); ports.closePopup(); return place.id;
    },
    setCustomStatus(id, status) {
      if (!ports.active() || typeof id !== 'string' || !isPlaceStatus(status)) return false;
      const place = places.find(place => place.id === id); if (!place) return false;
      place.status = status; save(place); ports.openCustom(id); return true;
    },
    remove(id) {
      if (!ports.active() || typeof id !== 'string') return false;
      const index = places.findIndex(place => place.id === id); if (index < 0) return false;
      ports.cancelFocus(); ports.removeItem(id); ports.removeMarker(id);
      places.splice(index, 1); write('customJapanPlaces', places); ports.renderCustom(); ports.closePopup(); return true;
    },
  };
}
