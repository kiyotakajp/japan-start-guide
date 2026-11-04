/* Classic compatibility facade only. Production imports the strict typed page.
 * Every legacy diagnostic alias borrows the live canonical controller; no UI,
 * mutable selection, listeners, calculator, catalogue or persistence lives here. */
const travelPage = window.JSGTravelPage.mount(document);
const travelCatalogue = travelPage.inspect.catalogue;
const cities = travelCatalogue.cities, cityPlaces = travelCatalogue.cityPlaces;
const readyRoutes = travelPage.inspect.readyRoutes;
const travelPlaceRecords = travelPage.inspect.records;
const customPlaces = travelPlaceRecords.places, savedPlaceStatuses = travelPlaceRecords.statuses;
for (const key of ['japanMap','isMapReady','currentSeason','selectedCityId','currentRouteFilter','activeRouteId','currentTravelMode','isAddingCustomMarker','cityPlaceLayer','routeMapLayer','mapMarkers','customMarkers']) {
    Object.defineProperty(window, key, { configurable: true, get: () => travelPage.inspect[key] });
}
for (const [key, source] of [['travelMapExplorer','explorer'],['customPlacesView','customView'],['travelMapController','mapController']]) {
    Object.defineProperty(window, key, { configurable: true, get: () => travelPage.inspect[source] });
}
