import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { measureIslands, islandBudgets, measureFrontend } from '../scripts/frontend-budget.js';

test('travel currency presentation is a bounded React entry, not the old DOM renderer or another calculator', async () => {
  const [bridge, component, html, model, runtime] = await Promise.all([
    'assets/js/travel-budget-ui.js', 'frontend/travel/BudgetCurrency.tsx', 'travel.html',
    'frontend/travel/budget-currency.ts', 'dist/client/assets/travel-view.js',
  ].map(file => readFile(file, 'utf8')));
  assert.match(bridge, /JSGTravelView\.mountBudgetCurrency/);
  assert.doesNotMatch(bridge, /createElement|\.textContent|replaceChildren|\.addEventListener|localStorage/);
  assert.match(component, /createPortal/); assert.doesNotMatch(component, /dangerouslySetInnerHTML|innerHTML/);
  assert.ok(html.indexOf('/react-assets/assets/travel-view.js') < html.indexOf('assets/js/travel-budget-ui.js'));
  assert.doesNotMatch(model, /JSGTripBudget|calculateTrip|localStorage|document\.|fetch\(/);
  for (const data of ['JSGGuideCatalog', 'HspCalculator', 'KCP International', 'JSGRouteLanguages']) assert.ok(!runtime.includes(data), data);
  const result = (await measureIslands()).travelCurrency, budget = islandBudgets.travelCurrency;
  assert.ok(result.bytes <= budget.bytes); assert.ok(result.gzip <= budget.gzip);
});

test('ready routes use typed React cards and filters with one catalogue and unchanged map/budget ports', async () => {
  const [bridge, component, model, binding, html] = await Promise.all([
    'frontend/travel/page.ts', 'frontend/travel/ReadyRoutes.tsx', 'frontend/travel/ready-routes.ts',
    'frontend/travel/ready-routes-binding.tsx', 'travel.html',
  ].map(file => readFile(file, 'utf8')));
  const start=bridge.indexOf('function renderReadyRoutes()'),end=bridge.indexOf('function activateTravelMode(');assert.ok(start>=0 && end>start);const renderer=bridge.slice(start,end);
  assert.match(renderer, /JSGTravelView\.mountReadyRoutes/); assert.match(renderer, /items: readyRoutes\.map/);
  assert.match(renderer, /openBudget: openRouteBudget/); assert.match(renderer, /activateRouteOnMap\(id\)/);
  assert.doesNotMatch(renderer, /innerHTML|createElement|addEventListener|expandedRouteSections/);
  assert.doesNotMatch(bridge, /expandedRouteIds|function initRouteFilters|function routeDuration/);
  assert.match(component, /createPortal/); assert.match(component, /data-route-filter/); assert.match(component, /jsg:convert-yen/);
  assert.doesNotMatch(component + binding + model, /dangerouslySetInnerHTML|innerHTML|fetch\(|localStorage|JSGGuideCatalog|calculateTrip/);
  assert.match(binding, /owner\.retire/);
  assert.ok(html.indexOf('/react-assets/assets/travel-view.js') < html.indexOf('assets/js/travel.js'));
  assert.equal(html.match(/src="\/react-assets\/assets\/travel-view\.js/g).length, 1);
});

test('travel browser fixtures retire both React trees and reuse compiled code without sharing windows', async () => {
  for (const file of ['test/travel-map.test.js', 'test/travel-landing.test.js']) {
    const source = await readFile(file, 'utf8');
    assert.match(source, /runBrowserScript as runInContext/); assert.match(source, /new JSDOM/);
    assert.match(source, /unmountReadyRoutes/);
    assert.ok(source.indexOf('"dist/client/assets/travel-view.js"') < source.indexOf('"assets/js/travel.js"'));
  }
});

test('city and place JSX replace the legacy builders without copying catalogue data or handling storage', async () => {
  const [bridge, component, model, binding, fixture, controller] = await Promise.all([
    'frontend/travel/page.ts', 'frontend/travel/TravelCities.tsx', 'frontend/travel/cities.ts',
    'frontend/travel/cities-binding.tsx', 'test/helpers/study-budget-source.js', 'frontend/travel/map-controller.ts',
  ].map(file => readFile(file, 'utf8')));
  const presenter = bridge.slice(bridge.indexOf('function renderTravelCities()'), bridge.indexOf('function selectCity('));
  assert.match(presenter, /JSGTravelView\.mountTravelCities/); assert.match(presenter, /cities: cities\.map/);
  assert.match(presenter, /focusPlace: focusCityPlace/); assert.doesNotMatch(presenter, /innerHTML|addEventListener|localStorage/);
  assert.doesNotMatch(bridge, /function renderCitySelect|function renderCitiesGrid|function renderCityPlaces|const seasonButtons/);
  assert.doesNotMatch(bridge, /function handleTravelAction|handleTravelAction\(trigger\)/);
  assert.doesNotMatch(component + model + binding, /innerHTML|dangerouslySetInnerHTML|fetch\(|localStorage|japanPlaceStatuses|customJapanPlaces|35\.6812/);
  assert.match(component, /aria-pressed/); assert.match(binding, /owner\.retire/);
  assert.match(fixture, /unmountTravelCities/); assert.match(controller, /win\.clearTimeout\(timer\)/); assert.match(controller, /cancel\('city'\)/);
});

test('custom list, editor and marker popups have one typed React owner and no duplicate storage or document actions', async () => {
  const [bridge, component, model, binding, fixtures, controller] = await Promise.all([
    'frontend/travel/page.ts', 'frontend/travel/CustomPlaces.tsx', 'frontend/travel/custom-places.ts',
    'frontend/travel/custom-places-binding.tsx', 'test/helpers/study-budget-source.js', 'frontend/travel/map-controller.ts',
  ].map(file => readFile(file, 'utf8')));
  const start=bridge.indexOf('function commitCustomPlace('),end=bridge.indexOf('function cancelCustomPlaceFocus(');assert.ok(start>=0 && end>start);const renderer=bridge.slice(start,end);
  assert.match(renderer, /JSGTravelView\.mountCustomPlaces/); assert.match(renderer, /items: customPlaces\.map/);
  assert.match(renderer, /create: commitCustomPlace/); assert.match(controller, /\.openEditor\(target, \{ lat, lng \}\)/);
  assert.doesNotMatch(renderer, /innerHTML|travelEscapeHtml|custom-place-item|map-popup-buttons|customPlaceNameInput/);
  assert.match(component, /createPortal/); assert.match(component, /aria-pressed/);
  assert.doesNotMatch(component + model + binding, /innerHTML|dangerouslySetInnerHTML|localStorage|fetch\(|saveItem|removeItem|Date\.now/);
  assert.doesNotMatch(binding, /createRoot\(/); assert.match(binding, /joinTravelTree/);
  assert.match(binding, /owner\.retire/); assert.match(fixtures, /unmountCustomPlaces/);
  assert.doesNotMatch(bridge, /function handleTravelAction|handleTravelAction\(trigger\)/); assert.match(controller, /win\.clearTimeout\(timer\)/); assert.match(controller, /cancel\('custom'\)/);
});

test('map status, retry and sources use portals in the existing custom-place cohort, not another root or renderer', async () => {
  const [bridge, component, binding, cohort, availability] = await Promise.all([
    'frontend/travel/map-engine.ts', 'frontend/travel/MapFeedback.tsx', 'frontend/travel/map-feedback.ts',
    'frontend/travel/custom-places-binding.tsx', 'frontend/travel/controls.ts',
  ].map(file => readFile(file, 'utf8')));
  const start=bridge.indexOf('function renderStatus('),end=bridge.indexOf('async function loadGeography(');assert.ok(start>=0 && end>start);const feedback=bridge.slice(start,end);
  assert.match(feedback, /JSGTravelView\.mountMapFeedback/); assert.match(feedback, /retry:\(\)=>\{void loadGeography\(\);\},fit:fitJapan/);
  assert.doesNotMatch(feedback, /createElement|textContent|replaceChildren|append\(|addEventListener/);
  assert.doesNotMatch(bridge, /fit\.textContent|fit\.addEventListener|travelMapNote"\)\.textContent|travelMapLicence"\)\.textContent/);
  assert.match(component, /createPortal/); assert.match(cohort, /<MapFeedback/); assert.doesNotMatch(cohort, /createRoot\(/); assert.match(cohort, /joinTravelTree/);
  assert.doesNotMatch(component + binding, /createRoot|innerHTML|dangerouslySetInnerHTML|fetch\(|localStorage|L\.geoJSON/);
  assert.match(availability, /hidden-content/); assert.match(binding, /availableTravelControl/);
  assert.match(bridge, /event\.persisted/); assert.match(bridge, /request\?\.controller\.abort/); assert.match(bridge, /clearTimeout\(request\.timeout\)/);
});

test('route and stop panels replace legacy HTML builders and workspace delegation with a typed shared-root view', async () => {
  const [bridge, component, binding, cohort, projection] = await Promise.all(['frontend/travel/map-engine.ts','frontend/travel/MapPanels.tsx','frontend/travel/map-panels.ts','frontend/travel/custom-places-binding.tsx','frontend/travel/map-engine-model.ts'].map(file => readFile(file, 'utf8')));
  assert.match(bridge, /JSGTravelPanels\.mountMapPanels/); assert.match(projection, /routes: state\.routes\.map/); assert.match(projection, /cities: state\.cities\.map/);
  assert.doesNotMatch(bridge, /innerHTML|placesMarkup|workspace\.addEventListener\("click"|classList\.toggle\("is-focused"/);
  assert.match(component, /data-tm-route/); assert.match(component, /data-tm-city/); assert.match(component, /React\.createElement/);
  assert.doesNotMatch(component + binding, /dangerouslySetInnerHTML|innerHTML|createRoot|localStorage|fetch\(|L\.geoJSON/);
  assert.doesNotMatch(cohort, /createRoot\(/); assert.match(cohort, /joinTravelTree/); assert.match(cohort, /panels\?\.draw\(createElement, createPortal\)/);
});

test('the compatibility panel extension contains no React runtime and the production graph retains its original size ceilings', async () => {
  const [extension, source, built] = await Promise.all(['dist/client/assets/travel-panels.js','travel.html','dist/pages/travel.html'].map(file => readFile(file, 'utf8')));
  assert.doesNotMatch(extension, /rendererPackageName|react\.transitional\.element|react-dom-client/); assert.match(extension, /composeMapPanels/);
  assert.ok(source.indexOf('/react-assets/assets/travel-view.js') < source.indexOf('/react-assets/assets/travel-panels.js'));
  assert.ok(source.indexOf('/react-assets/assets/travel-panels.js') < source.indexOf('assets/js/travel.js'));
  assert.doesNotMatch(built, /src="\/react-assets\/assets\/travel-(?:view|panels)\.js/);
  const result = (await measureIslands()).travelPanels, budget = islandBudgets.travelPanels; assert.ok(result.bytes <= budget.bytes); assert.ok(result.gzip <= budget.gzip);
});

test('map editing controls and legacy route banner have one React owner and no duplicated native mutations or listeners', async () => {
  const [host, component, binding] = await Promise.all(['frontend/travel/page.ts','frontend/travel/MapControls.tsx','frontend/travel/map-panels.ts'].map(file => readFile(file, 'utf8')));
  const adding = host.slice(host.indexOf('function setAddingMode('),host.indexOf('function setPlaceStatus('));
  const start=host.indexOf('function updateActiveRoutePanel('),end=host.indexOf('function clearActiveRouteMap(');assert.ok(start>=0 && end>start);const banner=host.slice(start,end);
  assert.match(adding,/isAddingCustomMarker = isActive/);assert.match(adding,/travelMapExplorer\?\.render/);assert.doesNotMatch(adding,/getElementById|\.disabled|classList/);
  assert.doesNotMatch(banner,/textContent|classList|getElementById/);assert.match(banner,/travelMapExplorer\?\.render/);
  assert.doesNotMatch(host,/addMarkerBtn\.addEventListener|cancelAddMarkerBtn\.addEventListener|clearRouteMapBtn\.addEventListener/);
  for(const id of ['addMarkerBtn','cancelAddMarkerBtn','clearRouteMapBtn','activeRouteMapTitle','activeRouteMapText'])assert.ok(component.includes(id),id);
  assert.match(component,/disabled=\{v\.adding\}/);assert.match(binding,/paintControls/);assert.doesNotMatch(component,/createRoot|innerHTML|localStorage|fetch\(/);
});

test('all travel clients use one typed presentation tree, without storage, HTML wrappers or duplicate React roots', async () => {
  const tree = await readFile('frontend/travel/view-tree.tsx', 'utf8');
  assert.equal((tree.match(/createRoot\(host\)/g) || []).length, 1);
  assert.match(tree, /WeakMap<Document, TravelTree>/); assert.match(tree, /event\.persisted/); assert.match(tree, /root\.unmount/);
  assert.match(tree, /slots\.values/); assert.match(tree, /retiredNodes\.has\(doc\)/); assert.match(tree, /retiredNodes\.has\(scope\)/);
  for (const file of ['ready-routes','cities','custom-places','budget-currency']) {
    const binding = (await Promise.all((file === 'budget-currency' ? ['frontend/travel/budget-currency-binding.tsx','frontend/travel/currency-controller.ts','frontend/travel/currency-presentation.ts'] : [`frontend/travel/${file}-binding.tsx`]).map(path => readFile(path, 'utf8')))).join('\n');
    assert.match(binding, /joinTravelTree/); assert.match(binding, /owner\.retire/); assert.doesNotMatch(binding, /createRoot|hydrateRoot|\.unmount\(/);
  }
  assert.doesNotMatch(tree, /innerHTML|dangerouslySetInnerHTML|localStorage|fetch\(|JSGTripBudget|calculateTrip|location\.reload/);
});

test('trip calculator form, yen output, validation and v1 drafts are typed React owners instead of legacy HTML builders or duplicate formulas', async () => {
  const [bridge,view,binding,copy,entry] = await Promise.all(['frontend/travel/page.ts','frontend/travel/TripCalculator.tsx','frontend/travel/calculator.ts','frontend/travel/calculator-copy.ts','frontend/travel/calculator-entry.ts'].map(file=>readFile(file,'utf8')));
  assert.match(bridge,/JSGTripCalculatorView\.mount/);assert.match(bridge,/model: JSGTripBudget/);assert.match(bridge,/countries: Object\.entries\(tripFlightOrigins\)/);
  assert.doesNotMatch(bridge,/function (fillTripSelect|renderTripBudgetOptions|renderTripBudgetTips|getSelectedRouteRange|getStayRange|getFoodRange|getTransportRange|getTripDateMultiplier)|tripValidationCopy|currentTripCalculation|tripDraftFields/);
  assert.match(view,/onInput=/);assert.match(view,/onChange=/);assert.match(view,/React\.createPortal/);assert.match(binding,/ports\.model\.calculate/);assert.match(binding,/runtime\.joinTravelTree/);assert.match(binding,/register\(id,control\)/);
  assert.match(copy,/jsg-travel-budget-draft-v1/);assert.match(binding,/version:1,fields:/);assert.match(binding,/controls\.get\(id\) !== target/);
  assert.doesNotMatch(view+binding+entry,/createRoot|hydrateRoot|dangerouslySetInnerHTML|innerHTML|fetch\(|1\.34|1\.24|3500|65000/);
});

test('calculator compatibility view borrows the same renderer and production consumes the declared extension exactly once', async () => {
  const [extension,source,built] = await Promise.all(['dist/client/assets/trip-calculator-view.js','travel.html','dist/pages/travel.html'].map(file=>readFile(file,'utf8')));
  assert.doesNotMatch(extension,/rendererPackageName|react\.transitional\.element|react-dom-client/);assert.match(extension,/joinTravelTree/);
  assert.equal((source.match(/src="\/react-assets\/assets\/trip-calculator-view\.js/g)||[]).length,1);
  assert.ok(source.indexOf('/react-assets/assets/travel-view.js')<source.indexOf('/react-assets/assets/trip-calculator-view.js'));assert.ok(source.indexOf('/react-assets/assets/trip-calculator-view.js')<source.indexOf('assets/js/travel.js'));
  assert.doesNotMatch(built,/src="\/react-assets\/assets\/trip-calculator-view\.js/);
  const measured=(await measureIslands()).tripCalculator,budget=islandBudgets.tripCalculator;assert.ok(measured.bytes<=budget.bytes);assert.ok(measured.gzip<=budget.gzip);
});

test('trip account panel, modal, confirmation and retries have a strict typed React owner and no native DOM renderer', async () => {
  const [bridge,view,binding,model]=await Promise.all(['assets/js/travel-account.js','frontend/travel/TripAccount.tsx','frontend/travel/trip-account-binding.ts','frontend/travel/trip-account-model.ts'].map(file=>readFile(file,'utf8')));
  assert.match(bridge,/JSGTravelAccountView\.mount/);assert.doesNotMatch(bridge,/createElement|textContent|innerHTML|addEventListener|localStorage|fetch\(/);
  assert.match(view,/React\.createPortal/);assert.match(view,/<dialog/);assert.match(view,/onCancel=/);assert.match(view,/data-summary-root/);
  assert.match(binding,/runtime\.joinTravelTree/);assert.match(binding,/await askReview/);assert.ok(binding.indexOf('await askReview')<binding.indexOf('await ports.account.saveConfirmedTrip'));
  assert.match(binding,/operation===generation/);assert.match(binding,/pendingTasks=\{items:null/);assert.match(binding,/ports\.account\.saveChecklistItems/);
  assert.match(model,/funds:models\.normalize\(prior\.tripPlan\)\.funds/);assert.match(model,/personal:travel/);assert.doesNotMatch(view+binding+model,/createRoot|hydrateRoot|innerHTML|dangerouslySetInnerHTML|fetch\(|localStorage/);
});

test('the account extension has no second React runtime, preserves existing size ceilings and is consumed by the production entry',async()=>{
  const [extension,source,built]=await Promise.all(['dist/client/assets/travel-account-view.js','travel.html','dist/pages/travel.html'].map(file=>readFile(file,'utf8')));
  assert.doesNotMatch(extension,/rendererPackageName|react\.transitional\.element|react-dom-client/);assert.match(extension,/joinTravelTree/);
  assert.equal((source.match(/src="\/react-assets\/assets\/travel-account-view\.js/g)||[]).length,1);assert.doesNotMatch(built,/src="\/react-assets\/assets\/travel-account-view\.js/);
  const result=(await measureIslands()).travelAccount,budget=islandBudgets.travelAccount;assert.ok(result.bytes<=budget.bytes);assert.ok(result.gzip<=budget.gzip);
});

test('landing presentation uses typed React portals instead of native text/image mutation and listeners',async()=>{
  const [bridge,view,binding]=await Promise.all(['assets/js/travel-landing.js','frontend/travel/TravelLanding.tsx','frontend/travel/landing-binding.ts'].map(file=>readFile(file,'utf8')));
  assert.match(bridge,/JSGTravelLandingView\.mount/);assert.doesNotMatch(bridge,/textContent|setAttribute|addEventListener|createElement|innerHTML/);
  assert.match(view,/React\.createPortal/);assert.match(view,/onError=/);assert.match(view,/data-travel-build-link/);assert.match(binding,/runtime\.joinTravelTree/);
  assert.doesNotMatch(view+binding,/createRoot|hydrateRoot|dangerouslySetInnerHTML|innerHTML|fetch\(|localStorage/);
});

test('the landing extension borrows the shared runtime and fits its declared compatibility limit',async()=>{
  const [extension,source,built]=await Promise.all(['dist/client/assets/travel-landing-view.js','travel.html','dist/pages/travel.html'].map(file=>readFile(file,'utf8')));
  assert.doesNotMatch(extension,/rendererPackageName|react\.transitional\.element|react-dom-client/);assert.match(extension,/joinTravelTree/);
  assert.equal((source.match(/src="\/react-assets\/assets\/travel-landing-view\.js/g)||[]).length,1);assert.doesNotMatch(built,/src="\/react-assets\/assets\/travel-landing-view\.js/);
  const result=(await measureIslands()).travelLanding,budget=islandBudgets.travelLanding;assert.ok(result.bytes<=budget.bytes);assert.ok(result.gzip<=budget.gzip);
});

test('travel mode transitions and map refresh scheduling are typed effects with no legacy card handlers or state decoration',async()=>{
  const [host,binding,view,modes]=await Promise.all(['frontend/travel/page.ts','frontend/travel/landing-binding.ts','frontend/travel/TravelLanding.tsx','frontend/travel/modes.ts'].map(file=>readFile(file,'utf8')));
  assert.doesNotMatch(host,/function (initTravelModeCards|getTravelModeFromTarget|updateMapControlsForMode|invalidateTravelMapSoon)|\.travel-mode-card/);
  assert.match(host,/travelLandingView\?\.activate\(mode, options\)/);assert.match(host,/getMode: \(\) => currentTravelMode/);assert.match(host,/setMode: mode => \{ currentTravelMode = mode; travelShell\?\.refresh\(\); \}/);
  assert.match(view,/aria-expanded=\{s\.mode===mode\}/);assert.match(view,/s\.chooseMode/);assert.match(binding,/createTravelModes/);assert.match(modes,/timers\.clear/);assert.match(modes,/removeEventListener\('hashchange'/);
  assert.doesNotMatch(modes,/localStorage|fetch\(|createRoot|innerHTML|createElement/);
});

test('travel mode controller is consumed by the existing landing extension without another script, React runtime or increased budget',async()=>{
  const [extension,entry,source]=await Promise.all(['dist/client/assets/travel-landing-view.js','frontend/travel/landing-entry.ts','travel.html'].map(file=>readFile(file,'utf8')));
  assert.doesNotMatch(extension,/rendererPackageName|react\.transitional\.element|react-dom-client/);assert.match(entry,/bindTravelLanding/);
  assert.equal((source.match(/src="\/react-assets\/assets\/travel-landing-view\.js/g)||[]).length,1);
  const result=(await measureIslands()).travelLanding,budget=islandBudgets.travelLanding;assert.equal(budget.bytes,20000);assert.equal(budget.gzip,8000);assert.ok(result.bytes<=budget.bytes);assert.ok(result.gzip<=budget.gzip);
});

test('the typed Leaflet engine replaces the native controller and React owns city tooltip contents in the existing cohort',async()=>{
  const [legacy,engine,entry,view,binding,model]=await Promise.all(['assets/js/travel-map.js','frontend/travel/map-engine.ts','frontend/travel/map-engine-entry.ts','frontend/travel/MapPanels.tsx','frontend/travel/map-panels.ts','frontend/travel/map-engine-model.ts'].map(file=>readFile(file,'utf8')));
  assert.doesNotMatch(legacy,/function|addEventListener|createElement|textContent|innerHTML|fetch\(/);assert.match(entry,/attachTravelMap/);assert.match(engine,/AbortController/);assert.match(engine,/request!==current/);assert.match(engine,/lifetime\.disconnect/);assert.match(engine,/map\?\.off\('unload',destroy\)/);
  assert.match(engine,/panels!\.tooltip\(city\.id\)/);assert.doesNotMatch(engine,/innerHTML|\.textContent|createElement|localStorage|tileLayer|map\.remove\(/);assert.match(view,/portal\(city\.name,target/);assert.match(binding,/labels\.clear\(\)/);assert.doesNotMatch(view+binding,/createRoot|hydrateRoot|dangerouslySetInnerHTML/);
  assert.match(model,/readMapPanels/);assert.match(model,/Number\.isFinite/);assert.doesNotMatch(model,/localStorage|fetch\(|document\.|createElement/);
});

test('the map engine compatibility extension has no second framework runtime and production consumes it once within existing page ceilings',async()=>{
  const [extension,source,built,entry]=await Promise.all(['dist/client/assets/travel-map-engine.js','travel.html','dist/pages/travel.html','frontend/travel-main.ts'].map(file=>readFile(file,'utf8')));
  assert.doesNotMatch(extension,/rendererPackageName|react\.transitional\.element|react-dom-client|Map container is already initialized/);assert.match(extension,/geography\.json/);assert.match(entry,/\.\/travel\/map-engine-entry/);
  assert.equal((source.match(/src="\/react-assets\/assets\/travel-map-engine\.js/g)||[]).length,1);assert.ok(source.indexOf('/react-assets/assets/travel-panels.js')<source.indexOf('/react-assets/assets/travel-map-engine.js'));assert.ok(source.indexOf('/react-assets/assets/travel-map-engine.js')<source.indexOf('assets/js/travel.js'));assert.doesNotMatch(built,/src="\/react-assets\/assets\/travel-map-engine\.js/);
  const all=await measureIslands();assert.ok(all.travelEngine.bytes<=islandBudgets.travelEngine.bytes);assert.ok(all.travelEngine.gzip<=islandBudgets.travelEngine.gzip);assert.equal(islandBudgets.travelCurrency.bytes,260000);assert.equal(islandBudgets.travelCurrency.gzip,85000);const {pages}=await measureFrontend();assert.ok(pages.travel.bytes<=478000);assert.ok(pages.travel.gzip<=145000);
});

test('route geometry coordination is typed and its number/label contents belong to React rather than native HTML builders',async()=>{
  const [host,engine,route,view,binding]=await Promise.all(['frontend/travel/page.ts','frontend/travel/map-engine.ts','frontend/travel/route-map.ts','frontend/travel/MapPanels.tsx','frontend/travel/map-panels.ts'].map(file=>readFile(file,'utf8')));
  const start=host.indexOf('function renderActiveRouteOnMap('),end=host.indexOf('function clearActiveRouteMap(');assert.ok(start>=0&&end>start);const adapter=host.slice(start,end);assert.match(adapter,/travelMapExplorer\?\.renderRoute/);assert.doesNotMatch(adapter,/L\.|createElement|textContent|innerHTML|bindTooltip|bindPopup/);assert.doesNotMatch(host,/function createRouteNumberIcon|const tooltip = document\.createElement/);
  assert.match(engine,/api\.routeLayer\?\.clearLayers\(\)/);assert.match(engine,/renderRouteMap/);assert.match(route,/html:host\.badge!/);assert.match(route,/panels\.badge\(city\.id\)/);assert.match(route,/panels\.tooltip\(city\.id\)/);assert.match(view,/portal\(index\+1,target/);assert.match(binding,/badges\.clear\(\)/);
  assert.doesNotMatch(route,/innerHTML|textContent|createElement|dangerouslySetInnerHTML|localStorage|fetch\(|createRoot|setTimeout/);assert.match(route,/maxZoom:7/);assert.match(route,/dashArray:'10 8'/);
});

test('route drawing uses the existing map engine extension and root without a second framework or increased ceilings',async()=>{
  const [extension,source,tree]=await Promise.all(['dist/client/assets/travel-map-engine.js','travel.html','frontend/travel/view-tree.tsx'].map(file=>readFile(file,'utf8')));
  assert.doesNotMatch(extension,/rendererPackageName|react\.transitional\.element|react-dom-client|Map container is already initialized/);assert.match(extension,/route-map-number-marker/);assert.equal((source.match(/src="\/react-assets\/assets\/travel-map-engine\.js/g)||[]).length,1);assert.equal((tree.match(/createRoot\(host\)/g)||[]).length,1);
  const all=await measureIslands();assert.equal(islandBudgets.travelEngine.bytes,25000);assert.equal(islandBudgets.travelEngine.gzip,10000);assert.ok(all.travelEngine.bytes<=25000);assert.ok(all.travelEngine.gzip<=10000);const {pages}=await measureFrontend();assert.ok(pages.travel.bytes<=478000);assert.ok(pages.travel.gzip<=145000);
});

test('map construction, markers, editor hosts and all delayed focus effects have one typed lifecycle owner instead of native handlers',async()=>{
  const [host,controller,model,entry]=await Promise.all(['frontend/travel/page.ts','frontend/travel/map-controller.ts','frontend/travel/map-controller-model.ts','frontend/travel/map-engine-entry.ts'].map(file=>readFile(file,'utf8')));
  assert.match(host,/JSGTravelMap\.createController/);assert.match(host,/japanMap = travelMapController\.map/);assert.match(host,/mapMarkers = travelMapController\.cityMarkers/);assert.doesNotMatch(host,/L\.|createElement|textContent|innerHTML|setTimeout|pendingCityPlaceFocus|pendingCustomPlaceFocus|function (createCrowdIndicator|createRating|getCrowdText|saveTripBudgetDraft)/);
  assert.match(controller,/timers\.get\(key\)!==timer/);assert.match(controller,/schedule\('custom',500/);assert.match(controller,/schedule\('city',500/);assert.match(controller,/schedule\('route',400/);assert.match(controller,/observer\.disconnect/);assert.match(controller,/event\.persisted/);assert.match(controller,/map\?\.off\('click',click\)/);assert.match(controller,/view\.closeEditor\(target\)/);
  assert.doesNotMatch(controller,/Marker\.prototype|innerHTML|textContent|localStorage|fetch\(|saveItem|removeItem|createRoot|hydrateRoot/);assert.doesNotMatch(model,/document\.|window\.|fetch\(|localStorage/);assert.match(entry,/createController:createTravelMapController/);
});

test('the typed calculator route method replaces external select mutation without adding a renderer, runtime or larger engine ceiling',async()=>{
  const [host,calculator,extension]=await Promise.all(['frontend/travel/page.ts','frontend/travel/calculator.ts','dist/client/assets/travel-map-engine.js'].map(file=>readFile(file,'utf8')));
  assert.match(host,/tripCalculatorView\?\.selectRoute\(routeId, true\)/);assert.doesNotMatch(host,/select\.value = routeId|tripRouteSelect\.value = routeId/);assert.match(calculator,/selectRoute\(id,reveal=false\)/);assert.match(calculator,/values\.tripRouteSelect=id/);assert.match(calculator,/if\(!render\(\)\)return false;save\(\)/);
  assert.doesNotMatch(extension,/rendererPackageName|react\.transitional\.element|react-dom-client/);const all=await measureIslands();assert.equal(islandBudgets.travelEngine.bytes,25000);assert.equal(islandBudgets.travelEngine.gzip,10000);assert.ok(all.travelEngine.bytes<=25000);assert.ok(all.travelEngine.gzip<=10000);const {pages}=await measureFrontend();assert.ok(pages.travel.bytes<=478000);assert.ok(pages.travel.gzip<=145000);
});

test('place record loading and explicit CRUD have one strict typed owner rather than duplicate native persistence',async()=>{
  const [host,records,entry]=await Promise.all(['frontend/travel/page.ts','frontend/travel/place-records.ts','frontend/travel/map-engine-entry.ts'].map(file=>readFile(file,'utf8')));
  assert.match(host,/JSGTravelMap\.createRecords/);assert.match(host,/const savedPlaceStatuses = travelPlaceRecords\.statuses/);assert.match(host,/const customPlaces = travelPlaceRecords\.places/);
  assert.match(host,/travelPlaceRecords\.setCityStatus/);assert.match(host,/travelPlaceRecords\.create\(coordinates, draft\)/);assert.match(host,/travelPlaceRecords\.setCustomStatus/);assert.match(host,/travelPlaceRecords\.remove\(placeId\)/);
  assert.doesNotMatch(host,/function (readTravelLocal|saveCustomPlaces)|customPlaces\.(push|splice)|savedPlaceStatuses\[|JSON\.parse|JSON\.stringify|itemType: "(?:city|place)"/);
  assert.match(records,/export interface TravelPlaceRecordPorts/);assert.match(records,/isPlaceCoordinates/);assert.match(records,/ports\.active\(\)/);assert.match(records,/Object\.create\(null\)/);assert.match(entry,/createRecords:createTravelPlaceRecords/);
  assert.doesNotMatch(records,/\bany\b|as unknown as|document\.|window\.|fetch\(|localStorage|createRoot|innerHTML|\.addEventListener|new Map/);
});

test('record persistence stays in the existing engine extension without a duplicate runtime or larger ceilings',async()=>{
  const [extension,source]=await Promise.all(['dist/client/assets/travel-map-engine.js','travel.html'].map(file=>readFile(file,'utf8')));
  assert.match(extension,/customJapanPlaces/);assert.match(extension,/japanPlaceStatuses/);assert.doesNotMatch(extension,/rendererPackageName|react\.transitional\.element|react-dom-client/);
  assert.equal((source.match(/src="\/react-assets\/assets\/travel-map-engine\.js/g)||[]).length,1);
  const all=await measureIslands();assert.equal(islandBudgets.travelEngine.bytes,25000);assert.equal(islandBudgets.travelEngine.gzip,10000);assert.ok(all.travelEngine.bytes<=25000);assert.ok(all.travelEngine.gzip<=10000);
  const {pages}=await measureFrontend();assert.ok(pages.travel.bytes<=478000);assert.ok(pages.travel.gzip<=145000);
});

test('travel document chrome uses shared typed React header/footer views and retires legacy chrome writers',async()=>{
  const [host,chrome,view,header,footer,legacy,preferences]=await Promise.all(['frontend/travel/page.ts','frontend/travel/chrome.ts','frontend/travel/TravelChrome.tsx','frontend/components/SiteHeader.tsx','frontend/components/SiteFooter.tsx','frontend/components/document-chrome-entry.ts','frontend/preferences/legacy.ts'].map(file=>readFile(file,'utf8')));
  assert.match(host,/JSGTravelDocument\.mountChrome/);assert.match(chrome,/runtime\.joinTravelTree/);assert.match(chrome,/controller\.stop\(\)/);assert.match(chrome,/observer\.disconnect/);
  assert.match(view,/renderSiteHeader/);assert.match(view,/renderSiteFooter/);assert.match(header,/renderSiteHeader/);assert.match(footer,/renderSiteFooter/);
  assert.match(legacy,/header\?\.hasAttribute\("data-travel-chrome-owned"\)/);assert.match(preferences,/#react-root,\[data-travel-react-root\],\[data-travel-chrome-owned\]/);assert.equal((preferences.match(/if\(!unowned\(button\)\)continue/g)||[]).length,2);
  assert.doesNotMatch(view+chrome,/createRoot|hydrateRoot|innerHTML|dangerouslySetInnerHTML|fetch\(|localStorage|saveItem|removeItem/);
});

test('document compatibility artifact borrows one renderer and does not increase any existing page or island ceiling',async()=>{
  const [extension,source,built,entry]=await Promise.all(['dist/client/assets/travel-document-view.js','travel.html','dist/pages/travel.html','frontend/travel-main.ts'].map(file=>readFile(file,'utf8')));
  assert.doesNotMatch(extension,/rendererPackageName|react\.transitional\.element|react-dom-client|KCP International|jsg-travel-budget-draft-v1/);assert.match(entry,/\.\/travel\/document-entry/);
  assert.equal((source.match(/src="\/react-assets\/assets\/travel-document-view\.js/g)||[]).length,1);assert.doesNotMatch(built,/src="\/react-assets\/assets\/travel-document-view\.js/);
  const all=await measureIslands();assert.equal(islandBudgets.travelDocument.bytes,9500);assert.equal(islandBudgets.travelDocument.gzip,4000);assert.ok(all.travelDocument.bytes<=9500);assert.ok(all.travelDocument.gzip<=4000);
  assert.equal(islandBudgets.travelLanding.bytes,20000);assert.equal(islandBudgets.travelCurrency.bytes,260000);assert.equal(islandBudgets.travelEngine.bytes,25000);
  const {pages}=await measureFrontend();assert.ok(pages.travel.bytes<=478000);assert.ok(pages.travel.gzip<=145000);
  const [{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]);
  const app=createApp({database:{query:async()=>{throw Error('Private static asset must not access accounts');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
  for(const method of ['get','head']){const response=await request(app)[method]('/react-assets/assets/travel-document-view.js').expect(503);assert.match(response.headers['cache-control'],/private, no-store/);}
});

test('static travel catalogue has one typed data owner and no executable city/place tables in the native host',async()=>{
  const [host,model,entry,source,built]=await Promise.all(['frontend/travel/page.ts','frontend/travel/catalogue.ts','frontend/travel/catalogue-entry.ts','travel.html','dist/pages/travel.html'].map(file=>readFile(file,'utf8')));
  for(const name of ['cities','routePlaceGuides','cityPlaces','routeCovers','routeVisualCopy','routeCityNames'])assert.match(host,new RegExp(`const ${name} = travelCatalogue\\.${name};`));
  assert.ok(host.indexOf('JSGTravelCatalogue.read')<host.indexOf('JSGTravelMap.createRecords'));
  assert.match(host,/const readyRoutes = JSGGuideCatalog\.routes/);assert.match(host,/const \{ origins: tripFlightOrigins, arrivals: tripArrivalCities \} = JSGTripRates/);
  assert.doesNotMatch(model+entry,/fetch\(|localStorage|createRoot|hydrateRoot|innerHTML|saveItem|removeItem|location\.reload/);
  assert.equal((source.match(/id="travelCatalogueData"/g)||[]).length,1);assert.equal((built.match(/id="travelCatalogueData"/g)||[]).length,1);
  assert.doesNotMatch(built,/src="\/react-assets\/assets\/travel-catalogue\.js/);
  const extension=await readFile('dist/client/assets/travel-catalogue.js','utf8');assert.doesNotMatch(extension,/rendererPackageName|react\.transitional\.element|customJapanPlaces|tokyo-card\.webp/);
  const measured=(await measureIslands()).travelCatalogue;assert.ok(measured.bytes<=6000);assert.ok(measured.gzip<=2500);
  assert.equal(islandBudgets.travelCurrency.bytes,260000);assert.equal(islandBudgets.travelDocument.bytes,9500);assert.equal(islandBudgets.travelEngine.gzip,10000);
});

test('catalogue compatibility decoder and containing HTML remain owner-only for GET and HEAD',async()=>{
  const [{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]);
  const calls=[];
  const app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Static catalogue must not access accounts');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
  for(const path of ['/travel.html','/react-assets/assets/travel-catalogue.js','/data/travel-catalogue.json'])for(const method of ['get','head']){
    const response=await request(app)[method](path).expect(503);assert.match(response.headers['cache-control'],/private, no-store/);
    if(method==='get')assert.doesNotMatch(response.text,/Tokyo|travelCatalogueData/);
  }
  assert.deepEqual(calls,[]);
});

test('the main shell owns real JSX parents in the existing root and retires native parent writers',async()=>{
  const [shell,view,tree,modes,panels,host]=await Promise.all(['frontend/travel/shell.ts','frontend/travel/TravelShell.tsx','frontend/travel/view-tree.tsx','frontend/travel/modes.ts','frontend/travel/map-panels.ts','frontend/travel/page.ts'].map(file=>readFile(file,'utf8')));
  assert.match(view,/<main id="siteMain"/);assert.match(view,/view\.mode==='build'/);assert.match(view,/view\.mode==='routes'/);assert.match(view,/view\.activeRoute/);
  assert.match(shell,/runtime\.joinTravelTree/);assert.match(tree,/scope\.matches\('\[data-travel-page\]'\)/);assert.match(modes,/!root\.hasAttribute\('data-travel-shell'\)/);assert.match(panels,/root\.closest\('\[data-travel-shell\]'\)/);
  assert.match(host,/JSGTravelShell\?\.mount/);assert.match(shell,/controller\.destroy\(\);map\?\.remove\(\)/);assert.match(shell,/map\?\.once\('unload'/);
  assert.doesNotMatch(shell+view,/innerHTML|dangerouslySetInnerHTML|createRoot|hydrateRoot|localStorage|fetch\(|location\.reload/);
  assert.equal((tree.match(/createRoot\(host\)/g)||[]).length,1);
});

test('the no-runtime shell compatibility artifact is consumed once and remains owner-only',async()=>{
  const [extension,source,built]=await Promise.all(['dist/client/assets/travel-shell.js','travel.html','dist/pages/travel.html'].map(file=>readFile(file,'utf8')));
  assert.doesNotMatch(extension,/rendererPackageName|react\.transitional\.element|react-dom-client|customJapanPlaces|jsg-travel-budget-draft-v1/);
  assert.equal((source.match(/src="\/react-assets\/assets\/travel-shell\.js/g)||[]).length,1);assert.doesNotMatch(built,/src="\/react-assets\/assets\/travel-shell\.js/);
  const measured=(await measureIslands()).travelShell;assert.ok(measured.bytes<=16000);assert.ok(measured.gzip<=6000);
  assert.equal(islandBudgets.travelCurrency.bytes,260000);assert.equal(islandBudgets.travelEngine.gzip,10000);const{pages}=await measureFrontend();assert.ok(pages.travel.bytes<=478000);assert.ok(pages.travel.gzip<=145000);
  const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]);
  const app=createApp({database:{query:async()=>{throw Error('Private shell must not access accounts');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
  for(const method of ['get','head']){const response=await request(app)[method]('/react-assets/assets/travel-shell.js').expect(503);assert.match(response.headers['cache-control'],/private, no-store/);}
});

test('travel production state, data projection, bootstrap and language lifecycle have one strict typed controller rather than a native UI owner',async()=>{
  const[page,contract,entry,start,native]=await Promise.all(['frontend/travel/page.ts','frontend/travel/page-contract.ts','frontend/travel-main.ts','frontend/travel/page-start.ts','assets/js/travel.js'].map(file=>readFile(file,'utf8')));
  assert.match(page,/WeakMap<Document,TravelPageController>/);assert.match(page,/previous\.active\(\)\?previous:null/);assert.match(page,/satisfies ReadyRoutesView/);assert.match(page,/satisfies TravelCitiesView/);assert.match(page,/satisfies CustomPlacesView/);
  assert.match(page,/window\.removeEventListener\('languageChanged',languageChanged\)/);assert.match(page,/if\(!event\.persisted\)destroy\(\)/);assert.match(page,/descriptor&&!descriptor\.configurable/);assert.match(page,/prior\.set\(key,descriptor\)/);
  assert.match(contract,/TravelPageServices/);assert.match(contract,/readonly records:TravelPlaceRecords/);assert.match(entry,/\.\/travel\/page-start/);assert.doesNotMatch(entry,/import '\.\.\/assets\/js\/travel\.js'/);assert.match(start,/mount\(document\)/);
  assert.match(native,/window\.JSGTravelPage\.mount\(document\)/);assert.doesNotMatch(native,/\blet\b|function |addEventListener|localStorage|fetch\(|innerHTML|mountReadyRoutes|mountTravelCities|mountCustomPlaces/);
  assert.doesNotMatch(page+contract,/\bany\b|@ts-ignore|@ts-nocheck|dangerouslySetInnerHTML|innerHTML|location\.reload|createRoot|hydrateRoot/);
});

test('the page-controller compatibility artifact has no second framework or static data and remains owner-only with unchanged total ceilings',async()=>{
  const[extension,source,built]=await Promise.all(['dist/client/assets/travel-page-controller.js','travel.html','dist/pages/travel.html'].map(file=>readFile(file,'utf8')));
  assert.doesNotMatch(extension,/rendererPackageName|react\.transitional\.element|react-dom-client|tokyo-card\.webp|KCP International/);assert.match(extension,/JSGTravelPage/);
  assert.equal((source.match(/src="\/react-assets\/assets\/travel-page-controller\.js/g)||[]).length,1);assert.doesNotMatch(built,/src="\/react-assets\/assets\/travel-page-controller\.js/);
  const measured=(await measureIslands()).travelPage;assert.ok(measured.bytes<=16000);assert.ok(measured.gzip<=6000);
  assert.equal(islandBudgets.travelCurrency.bytes,260000);assert.equal(islandBudgets.travelEngine.gzip,10000);const{pages}=await measureFrontend();assert.ok(pages.travel.bytes<=478000);assert.ok(pages.travel.gzip<=145000);
  const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]);const calls=[];
  const app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Private controller must not query accounts');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
  for(const method of ['get','head']){const response=await request(app)[method]('/react-assets/assets/travel-page-controller.js').expect(503);assert.match(response.headers['cache-control'],/private, no-store/);}assert.deepEqual(calls,[]);
});
