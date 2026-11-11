import { readFile as readSource } from 'node:fs/promises';

const model = await readSource(new URL('../../dist/client/assets/study-budget-model.js', import.meta.url), 'utf8');
const routeRenderer = await readSource(new URL('../../dist/client/assets/route-languages.js', import.meta.url), 'utf8');
const movePage = await readSource(new URL('../../dist/client/assets/move-page-react.js', import.meta.url), 'utf8');
const moveInspection = await readSource(new URL('../../dist/test/move-inspection.js', import.meta.url), 'utf8');
const moveInspectionFunctions=['getRequirementInfo','getLocalizedRequirements','getLocalizedInstitution','getAnnualStudyCost','institutionMatchesKeywords','institutionMatchesCity','institutionLanguageText','institutionTextMatchesKeywords'];
const moveFixture = movePage+'\n'+moveInspection+'\nconst moveData=JSGGuideCatalog.study;\n'+moveInspectionFunctions.map(name=>`function ${name}(...args){return JSGMoveInspectionModule.model.${name}(...args);}`).join('\n')+'\nfunction renderInstitutionDetails(...args){return JSGMoveInspectionModule.renderInstitutionDetails(...args);}\n(function(){const close=window.close.bind(window);window.close=function(){window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:false}));close();};})();';
const housing = await readSource(new URL('../../dist/client/assets/journey-housing-model.js', import.meta.url), 'utf8');
const journey = await readSource(new URL('../../dist/client/assets/journey-plan-model.js', import.meta.url), 'utf8');
const planning = await readSource(new URL('../../dist/client/assets/planning-models.js', import.meta.url), 'utf8');
const savedJourney = await readSource(new URL('../../dist/client/assets/saved-journey-budget.js', import.meta.url), 'utf8');
const travelPanels = await readSource(new URL('../../dist/client/assets/travel-panels.js', import.meta.url), 'utf8');
const tripCalculator = await readSource(new URL('../../dist/client/assets/trip-calculator-view.js', import.meta.url), 'utf8');
const travelAccount = await readSource(new URL('../../dist/client/assets/travel-account-view.js', import.meta.url), 'utf8');
const travelLanding = await readSource(new URL('../../dist/client/assets/travel-landing-view.js', import.meta.url), 'utf8');
const travelDocument = await readSource(new URL('../../dist/client/assets/travel-document-view.js', import.meta.url), 'utf8');
const travelCatalogue = await readSource(new URL('../../dist/client/assets/travel-catalogue.js', import.meta.url), 'utf8');
const travelCatalogueJson = await readSource(new URL('../../dist/data/travel-catalogue.json', import.meta.url), 'utf8');
const travelShell = await readSource(new URL('../../dist/client/assets/travel-shell.js',import.meta.url),'utf8');
const travelPage = await readSource(new URL('../../dist/client/assets/travel-page-controller.js',import.meta.url),'utf8');
const travelEngine = await readSource(new URL('../../dist/client/assets/travel-map-engine.js', import.meta.url), 'utf8');
const travelMap = travelEngine + '\n' + await readSource(new URL('../../assets/js/travel-map.js', import.meta.url), 'utf8');
const closeTravel = `\n(function () {
const closeTravelFixture = window.close.bind(window);
window.close = () => {
  window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }));
  JSGTravelView.unmountCustomPlaces(document.getElementById('customPlacesList'));
  JSGTravelView.unmountTravelCities(document.getElementById('buildTripSection'));
  JSGTravelView.unmountReadyRoutes(document.getElementById('readyRoutes'));
  JSGTravelView.unmountBudgetCurrency(document.getElementById('tripBudgetCalculator'));
  JSGTripCalculatorView.unmount(document.getElementById('tripBudgetCalculator'));
  JSGTravelAccountView.unmount(document.getElementById('tripBudgetCalculator'));
  JSGTravelLandingView.unmount(document.querySelector('.tl-landing'));
  closeTravelFixture();
};
})();`;
const extensions = '\n' + travelPanels + '\n' + tripCalculator + '\n' + travelAccount + '\n' + travelLanding + '\n' + travelDocument + '\n' + travelCatalogue + '\n' + travelShell + '\n' + travelPage + closeTravel;
const travelView = (await readSource(new URL('../../dist/client/assets/travel-view.js', import.meta.url), 'utf8')) + extensions;
/** Manual VM fixtures load real build dependencies; HTML fixtures separately verify script order. */
export async function readStudyFixtureFile(path, options) {
  const source = await readSource(path, options);
  const name = typeof path === 'string' ? path.replaceAll('\\', '/') : path instanceof URL ? path.pathname : '';
  if(typeof source==='string' && name.endsWith('/travel.html')){
    const marker='<script type="application/json" id="travelCatalogueData"></script>';
    if(source.split(marker).length!==2)throw Error('Missing travel fixture catalogue marker');
    return source.replace(marker,()=>marker.replace('></script>',()=>`>${travelCatalogueJson}</script>`));
  }
  // Execute the actual compiled page, not the protected native source. The
  // aliases below exist only in historical outside-only VM fixtures; assertions
  // and the complete original integration file remain unchanged.
  if(typeof source==='string' && name.endsWith('/assets/js/move.js'))return moveFixture;
  // The production account shadow loads this pure calculator immediately
  // before its consumer. Outside-only fixtures need the same dependency.
  if(typeof source==='string' && name.endsWith('/assets/js/account-route.js'))return savedJourney+'\n'+source;
  // jsdom.close removes the body without the real browser's pagehide event.
  // Let the actual framework owners retire before their portal DOM disappears.
  if(typeof source==='string' && name.endsWith('/assets/js/visitor-tools.js'))return source+'\n(function(){const close=window.close.bind(window);let closed=false;window.close=function(){if(closed)return;closed=true;window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:false}));close();};})();';
  if (typeof source === 'string' && name.endsWith('/assets/js/travel-map.js')) return travelEngine + '\n' + source;
  // Outside-only VM fixtures cannot fetch a lazily appended browser script.
  // Supply the complete real renderer dependency, never a substitute presenter;
  // preserve an existing renderer and leave the fixture's assertions untouched.
  if (typeof source === 'string' && name.endsWith('/assets/js/work-guide.js')) return `if (typeof JSGRouteLanguages === 'undefined') {\n${routeRenderer}\n}\n${source}`;
  if (typeof source === 'string' && name.endsWith('/dist/client/assets/travel-view.js')) return source + extensions;
  if (typeof source === 'string' && name.endsWith('/assets/js/travel.js')) return `if (typeof JSGTravelView === 'undefined') {\n${travelView}\n}\nif (typeof JSGTravelMap === 'undefined') {\n${travelMap}\n}\n${source}`;
  if (typeof source === 'string' && ['study-continuation.js','work-budget.js','trip-budget.js'].some(file => name.endsWith('/assets/js/' + file))) return `if (typeof JSGPlanningModels === 'undefined') {\n${planning}\n}\n${source}`;
  if (typeof source === 'string' && name.endsWith('/assets/js/journey-plan.js')) return `if (typeof JSGJourneyPlanModel === 'undefined') {\n${journey}\n}\n${source}`;
  if (typeof source === 'string' && name.endsWith('/assets/js/journey-housing.js')) return `if (typeof JSGJourneyHousingModel === 'undefined') {\n${housing}\n}\n${source}`;
  if (typeof source !== 'string' || !['study-plan.js', 'route-budget.js'].some(file => name.endsWith('/assets/js/' + file))) return source;
  return `if (typeof JSGStudyBudgetModel === 'undefined') {\n${model}\n}\n${source}`;
}
