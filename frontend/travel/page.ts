import type {Map as LeafletMap,LayerGroup,Marker} from 'leaflet';
import type {TravelPageWindow,TravelPageRoute,TravelLocalized,TravelPageCommands,TravelPageController} from './page-contract';
import type {CatalogueCity} from './catalogue';
import type {TravelMapController} from './map-controller';
import type {MapEngineBinding} from './map-engine';
import type {ReadyRoutesBinding} from './ready-routes-binding';
import type {TravelCitiesBinding} from './cities-binding';
import type {CustomPlacesBinding} from './custom-places-binding';
import type {LandingBinding} from './landing-binding';
import type {TravelShellBinding} from './shell';
import type {TripCalculatorBinding,TripCalculatorView} from './calculator';
import type {CitySeason,TravelCitiesView} from './cities';
import type {RouteFilter,ReadyRoutesView} from './ready-routes';
import {isRouteFilter} from './ready-routes';
import {isPlaceStatus} from './custom-places';
import type {TravelMode} from './modes';
import type {StoredTravelPlace} from './place-records';
import {createTravelComposition} from './composition';
import {readInitialTravelFrame} from './initial-frame';
import type {PlaceCoordinates,CustomPlaceDraft,CustomPlacesView} from './custom-places';
const pages=new WeakMap<Document,TravelPageController>();
/** Single state/bootstrap/lifecycle owner. All visible rendering is delegated to
 * existing JSX bindings; the shared catalogue, records and yen model are borrowed. */
export function mountTravelPage(document:Document,window:TravelPageWindow):TravelPageController|null {
  const previous=pages.get(document);if(previous)return previous.active()?previous:null;
  if(window.document!==document||!document.body||!document.querySelector('main#siteMain.tl-landing'))return null;
  const initialFrame=readInitialTravelFrame(document,window);
  if(document.querySelector('[data-travel-ssr]')&&!initialFrame)return null;
  const {JSGGuideCatalog,JSGTripRates,JSGTripBudget}=window;
  let disposed=false,main:HTMLElement|null=null;
  const travelCatalogue = window.JSGTravelCatalogue.read(document, JSGGuideCatalog.routes.map(route => route.id));
  const cities = travelCatalogue.cities;

  let japanMap: LeafletMap|null = null;
  let isMapReady = false;
  let isAddingCustomMarker = false;
  let currentSeason: CitySeason = "all";
  let selectedCityId = "";
  let currentRouteFilter: RouteFilter = "all";
  let activeRouteId = "";
  let currentTravelMode: TravelMode|'' = "";
  let cityPlaceLayer: LayerGroup|null = null;
  let routeMapLayer: LayerGroup|null = null;
  let travelMapExplorer: MapEngineBinding|null = null;
  let travelMapController: TravelMapController|null = null;

  let readyRoutesView: ReadyRoutesBinding|null = null;
  let travelLandingView: LandingBinding|null = null;
  let travelCitiesView: TravelCitiesBinding|null = null;
  let customPlacesView: CustomPlacesBinding|null = null;
  let mapMarkers: Record<string,Marker> = Object.create(null);
  let customMarkers: Record<string,Marker> = Object.create(null);
  let travelShell: TravelShellBinding|null = null;

  const travelPlaceRecords = window.JSGTravelMap.createRecords({
      read: key => window.localStorage.getItem(key), write: (key, value) => window.localStorage.setItem(key, value),
      active: () => Boolean(travelMapController?.active()), cities: () => cities,
      defaultName: () => t("customPlaceDefaultName"), now: () => window.Date.now(),
      saveItem: item => window.JapanStartAccount?.saveItem(item),
      removeItem: id => window.JapanStartAccount?.removeItem("place", id),
      renderCustom: renderCustomPlacesList, addMarker: id => addCustomMarker({ id }),
      removeMarker: id => travelMapController?.removeCustom(id),
      openCustom: id => travelMapController?.openCustom(id), openCity: id => travelMapController?.openCity(id),
      refreshPopups: refreshMapPopups, stopAdding: () => setAddingMode(false),
      closePopup: () => travelMapController?.closePopup(), cancelFocus: cancelCustomPlaceFocus
  });
  const savedPlaceStatuses = travelPlaceRecords.statuses;
  const customPlaces = travelPlaceRecords.places;

  const { origins: tripFlightOrigins, arrivals: tripArrivalCities } = JSGTripRates;

  const readyRoutes = JSGGuideCatalog.routes;

  const routePlaceGuides = travelCatalogue.routePlaceGuides;

  function getRoutePlaceGuide(routeId:string) {
      return Object.hasOwn(routePlaceGuides, routeId) ? routePlaceGuides[routeId] : null;
  }

  const cityPlaces = travelCatalogue.cityPlaces;

  function getLang() {
      return window.appI18n.getLanguage();
  }

  function t(key:string) {
      return window.appI18n.t(key);
  }

  function getLocalizedValue<T>(value:TravelLocalized<T>) {
      const lang = getLang();

      return value[lang] || value.ru;
  }

  function getRouteCategoryLabel(category:TravelPageRoute['category']) {
      const labels = {
          classic: t("routeFilterClassic"),
          culture: t("routeFilterCulture"),
          food: t("routeFilterFood"),
          shopping: t("routeFilterShopping"),
          nature: t("routeFilterNature")
      };

      return labels[category] || t("routeFilterAll");
  }

  function getRouteById(routeId:unknown) {
      return readyRoutes.find(function (route) {
          return route.id === routeId;
      });
  }

  function getRouteCities(route:TravelPageRoute) {
      return route.cityIds.map(function (cityId) {
          return getCityById(cityId);
      }).filter((city):city is CatalogueCity => Boolean(city));
  }

  function updateActiveRoutePanel() {
      travelMapExplorer?.render();
  }

  function renderActiveRouteOnMap(shouldFitBounds:boolean) {
      travelMapExplorer?.renderRoute(Boolean(shouldFitBounds));
  }

  function clearActiveRouteMap() {
      if(disposed)return;
      travelMapController?.cancelRouteFocus();
      activeRouteId = "";
      travelShell?.refresh();

      travelMapExplorer?.renderRoute(false);

      updateActiveRoutePanel();
      renderReadyRoutes();
      initTripBudgetCalculator();
  }

  function activateRouteOnMap(routeId:unknown) {
      return travelMapController?.activateRoute(routeId)??false;
  }

  function getRouteBudgetPreview(budgetText:string) {
      if (!budgetText) {
          return { amount: "", note: "" };
      }

      const text = String(budgetText).trim();
      const amountMatch = text.match(/¥[\d,]+(?:[–〜-]¥?[\d,]+)?\+?/);
      const amount = amountMatch ? amountMatch[0].replace(/〜/g, "–") : text.split(/[.!。]/)[0]!.trim();
      const note = t("tripBudgetWithStayNote");

      return { amount: amount || text, note: amountMatch ? note : "" };
  }

  let tripCalculatorView: TripCalculatorBinding|null = null;
  const calculator = Object.freeze({ snapshot: () => tripCalculatorView?.snapshot() || null });

  function tripCalculatorPacket():TripCalculatorView {
      return {
          language: getLang(),
          copy: Object.fromEntries(window.JSGTripCalculatorView.copyKeys.map(key => [key, t(key)])) as TripCalculatorView['copy'],
          countries: Object.entries(tripFlightOrigins).map(([id, country]) => ({
              id, label: getLocalizedValue(country.label),
              cities: Object.entries(country.cities).map(([id, city]) => ({ id, label: getLocalizedValue(city.label) }))
          })),
          arrivals: Object.entries(tripArrivalCities).map(([id, city]) => ({ id, label: getLocalizedValue(city.label) })),
          routes: readyRoutes.map(route => ({ id: route.id, label: getLocalizedValue(route.title), days: Number(route.days) }))
      };
  }
  function updateTripBudgetSummary() {
      if (tripCalculatorView?.active()) tripCalculatorView.refresh(tripCalculatorPacket());
  }
  function initTripBudgetCalculator() {
      const root = document.getElementById("tripBudgetCalculator");
      if (!root) return;
      if (tripCalculatorView) { updateTripBudgetSummary(); return; }
      tripCalculatorView = window.JSGTripCalculatorView.mount(root, tripCalculatorPacket(), {
          model: JSGTripBudget,
          build: () => activateTravelMode("build"),
          route: id => id !== "custom" && getRouteById(id) ? activateRouteOnMap(id) : activateTravelMode("routes")
      });
  }

  // Existing local artwork: each itinerary has an explicit, themed cover.
  const routeCovers = travelCatalogue.routeCovers;
  const routeVisualCopy = travelCatalogue.routeVisualCopy;
  const routeCityNames = travelCatalogue.routeCityNames;

  function openRouteBudget(routeId:string) {
      if (getRouteById(routeId)) return tripCalculatorView?.selectRoute(routeId, true);
  }
  function showRouteSide(card:HTMLElement|null, showBack:boolean) {
      const id=card?.dataset.routeCard;return id?readyRoutesView?.show(id, showBack):false;
  }
  function renderReadyRoutes() {
      travelMapExplorer?.render();
      const root = document.getElementById("readyRoutes");
      if (!root) return;
      const languageIndex = { ru: 0, en: 1, jp: 2 }[getLang()] ?? 0;
      const visual = routeVisualCopy[getLang()] || routeVisualCopy.ru;
      readyRoutesView = window.JSGTravelView.mountReadyRoutes(root, {
          language: getLang(), filter: currentRouteFilter, activeRouteId: activeRouteId || null,
          copy: { cost: t("routeCostLabel"), cities: t("routeCitiesLabel"), active: t("routeMapActiveBadge"),
              map: t("routeMapBtn"), clear: t("routeClearMapBtn"), plan: t("routePlanLabel"), transport: t("routeTransportLabel"),
              places: t("routeHighlightsLabel"), advice: t("routeAdviceLabel"), emptyTitle: t("routeEmptyTitle"), emptyText: t("routeEmptyText"), ...visual },
          filters: (["all", "classic", "culture", "food", "shopping", "nature"] as const).map(id => ({ id, label: t("routeFilter" + id[0]!.toUpperCase() + id.slice(1)) })),
          items: readyRoutes.map(route => ({ id: route.id, icon: route.icon, category: route.category, categoryLabel: getRouteCategoryLabel(route.category),
              title: getLocalizedValue(route.title), summary: getLocalizedValue(route.summary), days: route.days,
              cover: "assets/images/travel/" + routeCovers[route.id],
              cities: getRouteCities(route).map(city => routeCityNames[city.id]?.[languageIndex] || city.name),
              budget: getRouteBudgetPreview(getLocalizedValue(route.budget)), plan: getLocalizedValue(route.plan),
              transport: getLocalizedValue(route.transport), places: getLocalizedValue(getRoutePlaceGuide(route.id) || route.highlights), advice: getLocalizedValue(route.advice) }))
      } satisfies ReadyRoutesView, {
          selectFilter(id) { currentRouteFilter = id; renderReadyRoutes(); },
          selectMap(id) { if (activeRouteId === id) clearActiveRouteMap(); else activateRouteOnMap(id); },
          openBudget: openRouteBudget
      });
  }

  function activateTravelMode(mode:unknown, options?:unknown) {
      travelLandingView?.activate(mode, options);
  }

  function initTravelLanding() {
      const root = document.querySelector<HTMLElement>(".travel-page .tl-landing");
      if (!root) return;
      travelLandingView = window.JSGTravelLandingView.mount(root, {
          language: getLang, translate: t, deferInitialBuild: true,
          modes: {
              getMode: () => currentTravelMode,
              setMode: mode => { currentTravelMode = mode; travelShell?.refresh(); },
              clearRoute: clearActiveRouteMap, clearCities: clearCityPlaceMarkers,
              cancelFocus: cancelCustomPlaceFocus,
              stopAdding: () => setAddingMode(false),
              closePopup: () => travelMapController?.closePopup(),
              renderMap: () => travelMapExplorer?.render(),
              hasMap: () => Boolean(japanMap), hasExplorer: () => Boolean(travelMapExplorer),
              invalidate: () => travelMapController?.invalidate(),
              hasRoute: () => Boolean(activeRouteId), redrawRoute: () => renderActiveRouteOnMap(false)
          }
      });
  }

  function getCityById(cityId:string) {
      return cities.find(function (city) {
          return city.id === cityId;
      });
  }

  function clearCityPlaceMarkers() { travelMapController?.clearCities(); }
  function showCityPlaceMarkers(cityId:string) { return travelMapController?.showPlaces(cityId); }

  function renderTravelCities() {
      const root = document.getElementById("buildTripSection"), lang = getLang();
      if (!root) return;
      travelCitiesView = window.JSGTravelView.mountTravelCities(root, {
          language: lang, season: currentSeason, selectedCityId,
          copy: { heading: t("seasonCityTitle"), intro: t("seasonCityText"), selectLabel: t("citySelectLabel"), selectDefault: t("citySelectDefault"),
              recommended: t("recommendedCitiesTitle"), recommendedHint: t("recommendedCitiesText"), placesTitle: t("cityPlacesTitle"), placesHint: t("cityPlacesText"),
              back: t("backToCitiesBtn"), open: t("openCityBtn"), focus: t("focusPlaceBtn"), crowdHigh: t("crowdHigh"), crowdMedium: t("crowdMedium"), crowdLow: t("crowdLow") },
          seasons: (["all", "spring", "summer", "autumn", "winter"] as const).map(id => ({ id, label: t("season" + id[0]!.toUpperCase() + id.slice(1)) })),
          cities: cities.map(city => ({ id: city.id, name: city.name, description: city.description[lang], image: city.image || null,
              rating: city.rating, crowd: city.crowd, seasons: city.seasons, tags: city.tags[lang],
              places: (cityPlaces[city.id] || []).map((place, index) => ({ index, name: place.name, description: place.description[lang], rating: place.rating, tags: place.tags[lang] })) }))
      } satisfies TravelCitiesView, {
          chooseSeason(season) { currentSeason = season; renderTravelCities(); },
          chooseCity: selectCity,
          clearCity: clearSelectedTravelCity,
          focusPlace: focusCityPlace
      });
  }

  function selectCity(cityId:unknown) { return travelMapController?.selectCity(cityId)??false; }
  function clearSelectedTravelCity(back:unknown) { return travelMapController?.clearCity(back); }

  // City controls and keyboard interactions are owned by TravelCities.tsx.

  function getCustomPlaceDisplayName(place:StoredTravelPlace) {
      return travelPlaceRecords.displayName(place);
  }

  function setAddingMode(isActive:boolean) {
      isAddingCustomMarker = isActive;
      travelMapExplorer?.render();
  }

  function setPlaceStatus(cityId:unknown, status:unknown) {
      return travelPlaceRecords.setCityStatus(cityId, status);
  }

  function refreshMapPopups() { travelMapController?.refreshPopups(); }

  function commitCustomPlace(coordinates:PlaceCoordinates, draft:CustomPlaceDraft) {
      return travelPlaceRecords.create(coordinates, draft);
  }

  function addCustomMarker(place:Pick<StoredTravelPlace,'id'>|null) { return travelMapController?.addCustom(place?.id); }

  function updateCustomPlaceStatus(placeId:unknown, status:unknown) {
      return travelPlaceRecords.setCustomStatus(placeId, status);
  }

  function removeCustomPlace(placeId:unknown) {
      return travelPlaceRecords.remove(placeId);
  }

  function renderCustomPlacesList() {
      const list = document.getElementById("customPlacesList");
      if (!list) return;
      customPlacesView = window.JSGTravelView.mountCustomPlaces(list, {
          language: getLang(),
          copy: { heading: t("customPlacesTitle"), add: t("addMarkerBtn"), name: t("customPlaceName"), note: t("customPlaceNote"),
              save: t("savePlaceBtn"), focus: t("focusPlaceBtn"), delete: t("deletePlaceBtn"), visited: t("mapVisited"), want: t("mapWant"),
              favorite: t("mapFavorite"), none: t("mapNoStatus"), buttonVisited: t("mapBtnVisited"), buttonWant: t("mapBtnWant"), buttonFavorite: t("mapBtnFavorite") },
          items: customPlaces.map(place => ({ id: place.id, name: getCustomPlaceDisplayName(place), note: String(place.note || ""),
              status: isPlaceStatus(place.status) ? place.status : "none" }))
      } satisfies CustomPlacesView, { create: commitCustomPlace, focus: showCustomPlace, status: updateCustomPlaceStatus, delete: removeCustomPlace });
  }

  function cancelCustomPlaceFocus() { travelMapController?.cancelCustomFocus(); }
  function showCustomPlace(placeId:unknown) { return travelMapController?.focusCustom(placeId); }
  function focusCityPlace(cityId:unknown, placeIndex:unknown) { return travelMapController?.focusPlace(cityId, placeIndex)??false; }
  function initJapanMap() {
      const mapElement = document.getElementById("japanMap");
      if (!mapElement) return;
      travelMapController = window.JSGTravelMap.createController(mapElement, {
          getState: () => ({ cities, customPlaces, places: cityPlaces, routeIds: readyRoutes.map(route => route.id),
              selectedCityId, activeRouteId, mode: currentTravelMode, adding: isAddingCustomMarker }),
          getExplorer: () => travelMapExplorer, getCustomView: () => customPlacesView, getCityView: () => travelCitiesView,
          renderCustom: renderCustomPlacesList, renderCities: renderTravelCities, attachExplorer: attachTravelMapExplorer,
          renderRoutes: renderReadyRoutes, activateMode: activateTravelMode,
          setSelectedCity: id => { selectedCityId = id; }, setActiveRoute: id => { activeRouteId = id; travelShell?.refresh(); },
          selectBudgetRoute: id => tripCalculatorView?.selectRoute(id)
      });
      if (!travelMapController) return;
      japanMap = travelMapController.map;
      routeMapLayer = travelMapController.routeLayer;
      cityPlaceLayer = travelMapController.cityLayer;
      mapMarkers = travelMapController.cityMarkers;
      customMarkers = travelMapController.customMarkers;
      isMapReady = Boolean(japanMap);
      travelMapController.start();
      travelShell?.manageMap(travelMapController, () => { japanMap = null; isMapReady = false; });
  }

  function attachTravelMapExplorer() {
      const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      travelMapExplorer = window.JSGTravelMap.attach(japanMap, {
          getState: () => ({ routes: readyRoutes, cities, activeRouteId, filter: currentRouteFilter, language: getLang(), statuses: savedPlaceStatuses,
              mode: currentTravelMode, adding: isAddingCustomMarker }),
          getPopupCopy: () => ({ popupSelect: t("showPlacesBtn"), popupActive: t("activeRouteLabel"), popupVisited: t("mapVisited"), popupWant: t("mapWant"),
              popupFavorite: t("mapFavorite"), popupNone: t("mapNoStatus"), popupButtonVisited: t("mapBtnVisited"), popupButtonWant: t("mapBtnWant"), popupButtonFavorite: t("mapBtnFavorite"),
              addMarker: t("addMarkerBtn"), cancelMarker: t("cancelAddMarkerBtn"), activeRouteText: t("activeRouteText"), clearRoute: t("routeClearMapBtn") }),
          markers: mapMarkers,
          routeLayer: routeMapLayer,
          chooseRoute: activateRouteOnMap,
          clearRoute: clearActiveRouteMap,
          chooseFilter: filter => {
              if(!isRouteFilter(filter))return;
              currentRouteFilter = filter;
              renderReadyRoutes();
          },
          showCity: selectCity,
          setStatus: setPlaceStatus,
          addMarker: () => setAddingMode(true),
          cancelMarker: () => { setAddingMode(false); travelMapController?.closePopup(); },
          getPlaces: cityId => cityPlaces[cityId] || [],
          showBudget: openRouteBudget,
          showRouteDetails: routeId => {
              const route = getRouteById(routeId);
              if (!route) return;
              // A filter may exclude the selected route; make its detail card available.
              currentRouteFilter = "all";
              renderReadyRoutes();
              const card = document.querySelector<HTMLElement>(`[data-route-card="${route.id}"]`);
              if (card) { showRouteSide(card, true); card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); }
          }
      });

  }

  function languageChanged() {
      if(!active())return;
      renderReadyRoutes();
      updateTripBudgetSummary();
      renderTravelCities();

      if (selectedCityId) {
          showCityPlaceMarkers(selectedCityId);
      }

      updateActiveRoutePanel();
      travelLandingView?.refreshMap();

      if (isMapReady) {
          refreshMapPopups();
          renderCustomPlacesList();
          renderActiveRouteOnMap(false);
      }
  }

  const commands:TravelPageCommands=Object.freeze<TravelPageCommands>({
      setPlaceStatus,saveCustomPlace:(lat,lng)=>active()?customPlacesView?.saveEditor(lat,lng)??false:false,
      setCustomPlaceStatus:(id,status)=>{if(active()&&customPlacesView?.active())updateCustomPlaceStatus(id,status);},
      deleteCustomPlace:id=>{if(active()&&customPlacesView?.active())removeCustomPlace(id);},
      focusCustomPlace:id=>{if(active()&&customPlacesView?.active())showCustomPlace(id);},
      focusCityPlace:(id,index)=>active()?focusCityPlace(id,index):false,
      selectCity:id=>active()?selectCity(id):false,activateRouteOnMap:id=>active()?activateRouteOnMap(id):false,
      clearActiveRouteMap:()=>{if(active())clearActiveRouteMap();},activateTravelMode:(mode,options)=>{if(active())activateTravelMode(mode,options);}
  });
  const inspect:TravelPageController['inspect']={
      catalogue:travelCatalogue,readyRoutes,records:travelPlaceRecords,
      get currentSeason(){return currentSeason;},get selectedCityId(){return selectedCityId;},get currentRouteFilter(){return currentRouteFilter;},
      get activeRouteId(){return activeRouteId;},get currentTravelMode(){return currentTravelMode;},get isAddingCustomMarker(){return isAddingCustomMarker;},
      get mapController(){return travelMapController;},get explorer(){return travelMapExplorer;},get customView(){return customPlacesView;},
      get japanMap(){return japanMap;},get isMapReady(){return isMapReady;},get cityPlaceLayer(){return cityPlaceLayer;},get routeMapLayer(){return routeMapLayer;},
      get mapMarkers(){return mapMarkers;},get customMarkers(){return customMarkers;}
  };
  const controller:TravelPageController=Object.freeze({active,destroy,inspect:Object.freeze(inspect),commands,calculator});
  const prior=new Map<string,PropertyDescriptor|undefined>();
  const exposed={...commands,JSGTravelCalculator:calculator};
  for(const key of Object.keys(exposed)){
      const descriptor=Object.getOwnPropertyDescriptor(window,key);
      if(descriptor&&!descriptor.configurable||!descriptor&&!Object.isExtensible(window))return null;
      prior.set(key,descriptor);
  }
  pages.set(document,controller);
  let observer:MutationObserver|null=null;
  function active(){return !disposed&&(!main||main.isConnected);}
  function hide(event:PageTransitionEvent){if(!event.persisted)destroy();}
  function destroy(){
      if(disposed)return;disposed=true;observer?.disconnect();window.removeEventListener('languageChanged',languageChanged);window.removeEventListener('pagehide',hide);
      travelMapController?.destroy();
      if(travelShell?.active())travelShell.retire();else{
          // The fallback still joins the same document cohort, including chrome,
          // currency and account clients installed later. Retire that whole cohort.
          window.dispatchEvent(new window.PageTransitionEvent('pagehide',{persisted:false}));
          readyRoutesView?.retire();travelCitiesView?.retire();customPlacesView?.retire();tripCalculatorView?.retire();travelLandingView?.retire();
          japanMap?.remove();japanMap=null;isMapReady=false;
      }
      for(const [key,descriptor]of prior){
          if(Object.getOwnPropertyDescriptor(window,key)?.value!==Reflect.get(exposed,key))continue;
          if(descriptor)Object.defineProperty(window,key,descriptor);
          // Preserve the original callable public API after navigation. Its
          // retired bindings reject commands; never replace it with a native owner.
      }
  }
  try{
  for(const [key,value]of Object.entries(exposed))Object.defineProperty(window,key,{value,writable:true,configurable:true,enumerable:true});
  window.addEventListener('languageChanged',languageChanged);window.addEventListener('pagehide',hide);

  travelShell = window.JSGTravelShell?.mount(document, {
      language: getLang, translate: t, state: () => ({ mode: currentTravelMode, activeRoute: Boolean(activeRouteId) }),
      ...(initialFrame?{initial:initialFrame}:{}),compose:(root,invalidate)=>createTravelComposition(root,invalidate,window.JSGTravelView,initialFrame?.seed)
  }) || null;
  if(initialFrame&&!travelShell){destroy();return null;}
  // Adopt native inputs before a sibling repaint can restore server defaults.
  if(initialFrame)initTripBudgetCalculator();
  window.JSGTravelDocument.mountChrome(document, {
      language: getLang, translate: t,
      setLanguage: language => window.appI18n.changeLanguage(language),
      toggleTheme: () => window.appI18n.toggleTheme()
  });
  initTravelLanding();
  renderReadyRoutes();
  if(!initialFrame)initTripBudgetCalculator();
  renderTravelCities();
  initJapanMap();
  if(initialFrame)travelShell?.refresh();

  // A recommendation opens the actual catalogue itinerary, not the generic list.
  const recommendedRoute = getRouteById(new window.URLSearchParams(window.location.search).get("route"));
  if (recommendedRoute) {
      currentRouteFilter = "all";
      activateTravelMode("routes", { scroll: false });
      activateRouteOnMap(recommendedRoute.id);
      renderReadyRoutes();
      const card = document.querySelector<HTMLElement>(`[data-route-card="${recommendedRoute.id}"]`);
      if (card) showRouteSide(card, true);
      (travelMapExplorer ? document.getElementById("travelMapSection") : card)?.scrollIntoView({ block: "start", behavior: "auto" });
  }

  main=document.getElementById('siteMain');
  observer=new window.MutationObserver(()=>{if(main&&!main.isConnected)destroy();});
  observer.observe(document.body,{childList:true,subtree:true});
  return controller;
  }catch(error){destroy();throw error;}
}
