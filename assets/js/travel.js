const travelCatalogue = window.JSGTravelCatalogue.read(document, JSGGuideCatalog.routes.map(route => route.id));
const cities = travelCatalogue.cities;

let japanMap = null;
let isMapReady = false;
let isAddingCustomMarker = false;
let currentSeason = "all";
let selectedCityId = "";
let currentRouteFilter = "all";
let activeRouteId = "";
let currentTravelMode = "";
let cityPlaceLayer = null;
let routeMapLayer = null;
let travelMapExplorer = null;
let travelMapController = null;

let readyRoutesView = null;
let travelLandingView = null;
let travelCitiesView = null;
let customPlacesView = null;
let mapMarkers = Object.create(null);
let customMarkers = Object.create(null);
let travelShell = null;

const travelPlaceRecords = window.JSGTravelMap.createRecords({
    read: key => localStorage.getItem(key), write: (key, value) => localStorage.setItem(key, value),
    active: () => Boolean(travelMapController?.active()), cities: () => cities,
    defaultName: () => t("customPlaceDefaultName"), now: () => Date.now(),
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

function getRoutePlaceGuide(routeId) {
    return Object.hasOwn(routePlaceGuides, routeId) ? routePlaceGuides[routeId] : null;
}

const cityPlaces = travelCatalogue.cityPlaces;

function getLang() {
    return window.appI18n.getLanguage();
}

function t(key) {
    return window.appI18n.t(key);
}




function getLocalizedValue(value) {
    const lang = getLang();

    if (!value) {
        return "";
    }

    return value[lang] || value.ru || "";
}

function getRouteCategoryLabel(category) {
    const labels = {
        classic: t("routeFilterClassic"),
        culture: t("routeFilterCulture"),
        food: t("routeFilterFood"),
        shopping: t("routeFilterShopping"),
        nature: t("routeFilterNature")
    };

    return labels[category] || t("routeFilterAll");
}

function getRouteById(routeId) {
    return readyRoutes.find(function (route) {
        return route.id === routeId;
    });
}

function getRouteCities(route) {
    return route.cityIds.map(function (cityId) {
        return getCityById(cityId);
    }).filter(Boolean);
}

function updateActiveRoutePanel() {
    travelMapExplorer?.render();
}

function renderActiveRouteOnMap(shouldFitBounds) {
    travelMapExplorer?.renderRoute(Boolean(shouldFitBounds));
}

function clearActiveRouteMap() {
    travelMapController?.cancelRouteFocus();
    activeRouteId = "";
    travelShell?.refresh();

    travelMapExplorer?.renderRoute(false);

    updateActiveRoutePanel();
    renderReadyRoutes();
    initTripBudgetCalculator();
}

function activateRouteOnMap(routeId) {
    return travelMapController?.activateRoute(routeId);
}

function getRouteBudgetPreview(budgetText) {
    if (!budgetText) {
        return { amount: "", note: "" };
    }

    const text = String(budgetText).trim();
    const amountMatch = text.match(/¥[\d,]+(?:[–〜-]¥?[\d,]+)?\+?/);
    const amount = amountMatch ? amountMatch[0].replace(/〜/g, "–") : text.split(/[.!。]/)[0].trim();
    const lang = getLang();
    const note = t("tripBudgetWithStayNote");

    return { amount: amount || text, note: amountMatch ? note : "" };
}


let tripCalculatorView = null;
window.JSGTravelCalculator = Object.freeze({ snapshot: () => tripCalculatorView?.snapshot() || null });

function tripCalculatorPacket() {
    return {
        language: getLang(),
        copy: Object.fromEntries(window.JSGTripCalculatorView.copyKeys.map(key => [key, t(key)])),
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

function openRouteBudget(routeId) {
    if (getRouteById(routeId)) return tripCalculatorView?.selectRoute(routeId, true);
}
function showRouteSide(card, showBack) {
    return readyRoutesView?.show(card?.dataset.routeCard, showBack);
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
        filters: ["all", "classic", "culture", "food", "shopping", "nature"].map(id => ({ id, label: t("routeFilter" + id[0].toUpperCase() + id.slice(1)) })),
        items: readyRoutes.map(route => ({ id: route.id, icon: route.icon, category: route.category, categoryLabel: getRouteCategoryLabel(route.category),
            title: getLocalizedValue(route.title), summary: getLocalizedValue(route.summary), days: route.days,
            cover: "assets/images/travel/" + routeCovers[route.id],
            cities: getRouteCities(route).map(city => routeCityNames[city.id]?.[languageIndex] || city.name),
            budget: getRouteBudgetPreview(getLocalizedValue(route.budget)), plan: getLocalizedValue(route.plan),
            transport: getLocalizedValue(route.transport), places: getLocalizedValue(getRoutePlaceGuide(route.id) || route.highlights), advice: getLocalizedValue(route.advice) }))
    }, {
        selectFilter(id) { currentRouteFilter = id; renderReadyRoutes(); },
        selectMap(id) { if (activeRouteId === id) clearActiveRouteMap(); else activateRouteOnMap(id); },
        openBudget: openRouteBudget
    });
}

function activateTravelMode(mode, options) {
    travelLandingView?.activate(mode, options);
}

function initTravelLanding() {
    const root = document.querySelector(".travel-page .tl-landing");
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

function getCityById(cityId) {
    return cities.find(function (city) {
        return city.id === cityId;
    });
}

function clearCityPlaceMarkers() { travelMapController?.clearCities(); }
function showCityPlaceMarkers(cityId) { return travelMapController?.showPlaces(cityId); }

function renderTravelCities() {
    const root = document.getElementById("buildTripSection"), lang = getLang();
    if (!root) return;
    travelCitiesView = window.JSGTravelView.mountTravelCities(root, {
        language: lang, season: currentSeason, selectedCityId,
        copy: { heading: t("seasonCityTitle"), intro: t("seasonCityText"), selectLabel: t("citySelectLabel"), selectDefault: t("citySelectDefault"),
            recommended: t("recommendedCitiesTitle"), recommendedHint: t("recommendedCitiesText"), placesTitle: t("cityPlacesTitle"), placesHint: t("cityPlacesText"),
            back: t("backToCitiesBtn"), open: t("openCityBtn"), focus: t("focusPlaceBtn"), crowdHigh: t("crowdHigh"), crowdMedium: t("crowdMedium"), crowdLow: t("crowdLow") },
        seasons: ["all", "spring", "summer", "autumn", "winter"].map(id => ({ id, label: t("season" + id[0].toUpperCase() + id.slice(1)) })),
        cities: cities.map(city => ({ id: city.id, name: city.name, description: city.description[lang], image: city.image || null,
            rating: city.rating, crowd: city.crowd, seasons: city.seasons, tags: city.tags[lang],
            places: (cityPlaces[city.id] || []).map((place, index) => ({ index, name: place.name, description: place.description[lang], rating: place.rating, tags: place.tags[lang] })) }))
    }, {
        chooseSeason(season) { currentSeason = season; renderTravelCities(); },
        chooseCity: selectCity,
        clearCity: clearSelectedTravelCity,
        focusPlace: focusCityPlace
    });
}

function selectCity(cityId) { return travelMapController?.selectCity(cityId); }
function clearSelectedTravelCity(back) { return travelMapController?.clearCity(back); }

// City controls and keyboard interactions are owned by TravelCities.tsx.

function getCustomPlaceDisplayName(place) {
    return travelPlaceRecords.displayName(place);
}

function setAddingMode(isActive) {
    isAddingCustomMarker = isActive;
    travelMapExplorer?.render();
}

function setPlaceStatus(cityId, status) {
    return travelPlaceRecords.setCityStatus(cityId, status);
}

function refreshMapPopups() { travelMapController?.refreshPopups(); }

function commitCustomPlace(coordinates, draft) {
    return travelPlaceRecords.create(coordinates, draft);
}

function addCustomMarker(place) { return travelMapController?.addCustom(place?.id); }

function updateCustomPlaceStatus(placeId, status) {
    return travelPlaceRecords.setCustomStatus(placeId, status);
}

function removeCustomPlace(placeId) {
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
            status: ["visited", "want", "favorite"].includes(place.status) ? place.status : "none" }))
    }, { create: commitCustomPlace, focus: showCustomPlace, status: updateCustomPlaceStatus, delete: removeCustomPlace });
}

function cancelCustomPlaceFocus() { travelMapController?.cancelCustomFocus(); }
function showCustomPlace(placeId) { return travelMapController?.focusCustom(placeId); }
function focusCityPlace(cityId, placeIndex) { return travelMapController?.focusPlace(cityId, placeIndex); }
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
            const card = document.querySelector(`[data-route-card="${route.id}"]`);
            if (card) { showRouteSide(card, true); card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }); }
        }
    });

}

window.addEventListener("languageChanged", function () {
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
});

window.setPlaceStatus = setPlaceStatus;
window.saveCustomPlace = (lat, lng) => customPlacesView?.saveEditor(lat, lng);
window.setCustomPlaceStatus = (id, status) => { if (customPlacesView?.active()) updateCustomPlaceStatus(id, status); };
window.deleteCustomPlace = id => { if (customPlacesView?.active()) removeCustomPlace(id); };
window.focusCustomPlace = id => { if (customPlacesView?.active()) showCustomPlace(id); };
window.focusCityPlace = focusCityPlace;
window.selectCity = selectCity;
window.activateRouteOnMap = activateRouteOnMap;
window.clearActiveRouteMap = clearActiveRouteMap;
window.activateTravelMode = activateTravelMode;

travelShell = window.JSGTravelShell?.mount(document, {
    language: getLang, translate: t, state: () => ({ mode: currentTravelMode, activeRoute: Boolean(activeRouteId) })
}) || null;
window.JSGTravelDocument.mountChrome(document, {
    language: getLang, translate: t,
    setLanguage: language => window.appI18n.changeLanguage(language),
    toggleTheme: () => window.appI18n.toggleTheme()
});
initTravelLanding();
renderReadyRoutes();
initTripBudgetCalculator();
renderTravelCities();
initJapanMap();

// A recommendation opens the actual catalogue itinerary, not the generic list.
const recommendedRoute = getRouteById(new URLSearchParams(location.search).get("route"));
if (recommendedRoute) {
    currentRouteFilter = "all";
    activateTravelMode("routes", { scroll: false });
    activateRouteOnMap(recommendedRoute.id);
    renderReadyRoutes();
    const card = document.querySelector(`[data-route-card="${recommendedRoute.id}"]`);
    if (card) showRouteSide(card, true);
    (travelMapExplorer ? document.getElementById("travelMapSection") : card)?.scrollIntoView({ block: "start", behavior: "auto" });
}
