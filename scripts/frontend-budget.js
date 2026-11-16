import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

export const pageEntries = {
  home: 'frontend/main.tsx', guide: 'frontend/guide-main.tsx',
  services: 'frontend/services-main.tsx', map: 'frontend/map-main.tsx',
  videos: 'frontend/videos-main.tsx',
  travel: 'frontend/travel-main.ts',
  life:'frontend/life-main.tsx',
};
export const gzipBudgets = { home: 112_000, services: 108_000, guide: 300_000, map: 165_000, videos: 140_000, travel: 145_000,life:125_000 };
// Below the replaced classic boot chain: 478,087 raw / 145,029 gzip bytes, measured before migration.
export const rawBudgets = { travel: 478_000 };
// Exact combined native head + final-ready footprint before migration. Measure
// the actually served stable mirrors, including their generated headers.
export const languageBootstrapBudget = { bytes: 4_501, gzip: 2_016 };
export async function measureLanguageBootstrap(directory = 'assets/js') {
  const files=['theme-init.js','language-ready.js'];
  const buffers=await Promise.all(files.map(file=>readFile(resolve(directory,file))));
  return {files,bytes:buffers.reduce((sum,value)=>sum+value.length,0),gzip:buffers.reduce((sum,value)=>sum+gzipSync(value).length,0)};
}
export const islandBudgets = {
  // New pure saved-route calculator is loaded only by the account page.
  savedJourneyBudget: { file: 'assets/saved-journey-budget.js', bytes: 30_000, gzip: 12_000 },
  // Frozen original complete matcher/path footprints, including served headers.
  routeMatcher: { file: 'assets/route-matcher-compat.js', bytes: 5_682, gzip: 2_109 },
  routePath: { file: 'assets/route-path-compat.js', bytes: 27_035, gzip: 9_286 },
  // Frozen complete native route-budget bridge, including the served header.
  routeBudget: { file: 'assets/route-budget-compat.js', bytes: 9_318, gzip: 4_056 },
  // Shared complete header/footer facade, without a bundled React runtime.
  documentChrome: { file: 'assets/site-ui-compat.js', bytes: 11_000, gzip: 4_500 },
  // Whole move page: one renderer replaces 477 kB native move/work boot plus
  // the formerly lazy 807 kB route renderer. No existing ceiling is raised.
  movePage: { file: 'assets/move-page-react.js', bytes: 650_000, gzip: 190_000 },
  // Independent public maintenance document: its one React renderer contains no
  // private page modules. All application bundle ceilings below stay unchanged.
  siteAccess: { file: 'assets/site-access-react.js', bytes: 230_000, gzip: 75_000 },
  // Full replaced native work-guide facade: copy/model only, one borrowed view.
  workGuide: { file: 'assets/work-guide-compat.js', bytes: 39_272, gzip: 14_430 },
  workExplorer: { file: 'assets/work-explorer-compat.js', bytes: 33_916, gzip: 13_266 },
  personalRoute: { file: 'assets/personal-route-compat.js', bytes: 77_126, gzip: 23_619 },
  // Frozen original account-sync source; the notice borrows the page renderer.
  accountSync: { file: 'assets/account-sync-compat.js', bytes: 5_317, gzip: 2_023 },
  // Exact replaced native trip planner footprint at ecf0703; no extra renderer.
  tripPlan: { file: 'assets/trip-plan-compat.js', bytes: 34_710, gzip: 11_993 },
  // Exact replaced native work-plan footprint at dd3c690. One borrowed renderer.
  workPlan: { file: 'assets/work-plan-compat.js', bytes: 31_327, gzip: 11_460 },
  // Exact replaced native readiness source at 14babbe; JSX borrows ResultShell.
  workReadiness: { file: 'assets/work-readiness-compat.js', bytes: 20_423, gzip: 7_793 },
  // Exact replaced classic comparison-controller footprint at b1eb001.
  schoolCompare: { file: 'assets/school-compare-compat.js', bytes: 27_882, gzip: 9_938 },
  // Exact native footprints from f49bae4; strict facades borrow the one renderer.
  routeOverview: { file: 'assets/route-overview-compat.js', bytes: 37_285, gzip: 12_191 },
  routeAffordability: { file: 'assets/route-affordability-compat.js', bytes: 27_220, gzip: 9_214 },
  // Native journey facade footprint at 2407bbb; no renderer or duplicated core.
  journeyPlan: { file: 'assets/journey-plan-compat.js', bytes: 28_206, gzip: 10_641 },
  // Native controller replacement; model and view borrow their existing owners.
  journeyHousing: { file: 'assets/journey-housing-compat.js', bytes: 20_461, gzip: 8_597 },
  // Canonical career model/projection borrows the existing result renderer.
  // Ceiling is the replaced native source, not an allowance for another root.
  studyCareer: { file: 'assets/study-career-compat.js', bytes: 23_178, gzip: 8_408 },
  // Strict layout coordinators borrow the result renderer. Caps are the frozen
  // a54746b classic source footprints; existing ceilings remain unchanged.
  routeFlow: { file: 'assets/route-flow-compat.js', bytes: 19_526, gzip: 6_943 },
  journeyNext: { file: 'assets/journey-next-compat.js', bytes: 13_427, gzip: 5_568 },
  journeySchool: { file: 'assets/journey-school-compat.js', bytes: 5_388, gzip: 2_303 },
  journeySummary: { file: 'assets/journey-summary-compat.js', bytes: 2_490, gzip: 1_180 },
  // Below the former local-letter script, with the study root borrowing React.
  schoolInquiry: { file: 'assets/school-inquiry-compat.js', bytes: 14_904, gzip: 6_378 },
  // The strict dates projection stays below the replaced classic script footprint.
  journeyDates: { file: 'assets/journey-dates-compat.js', bytes: 4_350, gzip: 1_891 },
  travelCurrency: { file: 'assets/travel-view.js', bytes: 260_000, gzip: 85_000 },
  travelPanels: { file: 'assets/travel-panels.js', bytes: 15_000, gzip: 5_000 },
  // Compatibility view only; production folds it into the unchanged travel graph ceiling.
  tripCalculator: { file: 'assets/trip-calculator-view.js', bytes: 25_000, gzip: 9_000 },
  travelAccount: { file: 'assets/travel-account-view.js', bytes: 25_000, gzip: 10_000 },
  travelLanding: { file: 'assets/travel-landing-view.js', bytes: 20_000, gzip: 8_000 },
  travelDocument: { file: 'assets/travel-document-view.js', bytes: 9_500, gzip: 4_000 },
  // Decoder only, no React or catalogue literals; production uses the same ESM graph.
  travelCatalogue: { file: 'assets/travel-catalogue.js', bytes: 6_000, gzip: 2_500 },
  // Page JSX and its initial-control handoff; borrows the one existing renderer.
  travelShell: { file: 'assets/travel-shell.js', bytes: 16_000, gzip: 6_000 },
  travelPage: { file: 'assets/travel-page-controller.js', bytes: 16_000, gzip: 6_000 },
  visitorCompat: { file: 'assets/visitor-tools-compat.js', bytes: 26_000, gzip: 11_000 },
  // Below the original classic preference script: 234944 raw / 61189 gzip.
  preferencesCompat: { file: 'assets/preferences-compat.js', bytes: 210_000, gzip: 60_000 },
  // First React owner on the private account page; one production renderer.
  accountArrival: { file: 'assets/account-arrival-react.js', bytes: 260_000, gzip: 83_000 },
  // Single authored model/copy, not bundled again into the account view.
  arrivalModel: { file: 'assets/arrival-model-compat.js', bytes: 23_500, gzip: 9_800 },
  // Both private panels borrow one existing account renderer; this entry has none.
  accountNeighborhood: { file: 'assets/account-neighborhood-entry.js', bytes: 1_400, gzip: 700 },
  neighborhoodModel: { file: 'assets/school-neighborhood-model.js', bytes: 18_000, gzip: 7_000 },
  // Admissions uses the page's existing renderer and one separately authored model.
  accountAdmissions: { file: 'assets/account-admissions-react.js', bytes: 22_000, gzip: 7_600 },
  admissionsModel: { file: 'assets/admissions-model-compat.js', bytes: 24_000, gzip: 9_200 },
  // Early route entry forwards to the existing account renderer after bootstrap.
  accountRoute: { file: 'assets/account-route-react.js', bytes: 34_000, gzip: 13_000 },
  accountVisuals: { file: 'assets/account-visuals-compat.js', bytes: 1_400, gzip: 800 },
  accountSaved: { file: 'assets/account-saved-react.js', bytes: 26_000, gzip: 10_000 },
  // Full dashboard/tasks/document cohort; no bundled React or second account store.
  accountDashboard: { file: 'assets/account-dashboard-react.js', bytes: 78_000, gzip: 26_000 },
  // Shared housing cohort: canonical data, one JSX guide, and private parent.
  housingData: { file: 'assets/housing-data-model.js', bytes: 7_500, gzip: 3_500 },
  housingGuide: { file: 'assets/housing-guide-react.js', bytes: 45_000, gzip: 17_000 },
  accountHousing: { file: 'assets/account-housing-react.js', bytes: 28_000, gzip: 11_500 },
  accountCore: { file: 'assets/account-core-react.js', bytes: 65_000, gzip: 22_000 },
  accountLedger: { file: 'assets/account-planner-react.js', bytes: 68_000, gzip: 24_000 },
  plannerModel: { file: 'assets/planner-model-compat.js', bytes: 3_000, gzip: 1_500 },
  accountGuideTools: { file: 'assets/account-guide-tools-react.js', bytes: 8_000, gzip: 3_900 },
  travelEngine: { file: 'assets/travel-map-engine.js', bytes: 25_000, gzip: 10_000 },
};

export async function measureIslands(directory = 'dist/client') {
  return Object.fromEntries(await Promise.all(Object.entries(islandBudgets).map(async ([name, budget]) => {
    const buffer = await readFile(resolve(directory, budget.file));
    return [name, { file: budget.file, bytes: buffer.length, gzip: gzipSync(buffer).length }];
  })));
}

export function staticChunks(manifest, entry, seen = new Set()) {
  if (seen.has(entry)) return seen;
  const chunk = manifest[entry];
  if (!chunk) throw new Error(`Missing build chunk: ${entry}`);
  seen.add(entry);
  for (const dependency of chunk.imports ?? []) staticChunks(manifest, dependency, seen);
  return seen;
}

export async function measureFrontend(directory = 'dist/client') {
  const manifest = JSON.parse(await readFile(resolve(directory, '.vite/manifest.json'), 'utf8'));
  const pages = {};
  for (const [name, entry] of Object.entries(pageEntries)) {
    const files = [...staticChunks(manifest, entry)].map(key => manifest[key].file);
    const buffers = await Promise.all(files.map(file => readFile(resolve(directory, file))));
    pages[name] = { files, bytes: buffers.reduce((sum, buffer) => sum + buffer.length, 0), gzip: buffers.reduce((sum, buffer) => sum + gzipSync(buffer).length, 0) };
  }
  return { manifest, pages };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { pages } = await measureFrontend();
  let exceeded = false;
  for (const [name, result] of Object.entries(pages)) {
    const pass = result.gzip <= gzipBudgets[name] && result.bytes <= (rawBudgets[name] ?? Infinity);
    const rawLimit = rawBudgets[name] ? ` / ${rawBudgets[name] / 1000} kB` : '';
    console.log(`${pass ? 'PASS' : 'FAIL'} ${name}: ${(result.bytes / 1000).toFixed(1)} kB JS${rawLimit}; ${(result.gzip / 1000).toFixed(1)} kB gzip / ${gzipBudgets[name] / 1000} kB budget (${result.files.length} files)`);
    exceeded ||= !pass;
  }
  for (const [name, result] of Object.entries(await measureIslands())) {
    const budget = islandBudgets[name], pass = result.bytes <= budget.bytes && result.gzip <= budget.gzip;
    console.log(`${pass ? 'PASS' : 'FAIL'} ${name}: ${(result.bytes / 1000).toFixed(1)} kB JS / ${budget.bytes / 1000} kB; ${(result.gzip / 1000).toFixed(1)} kB gzip / ${budget.gzip / 1000} kB budget`);
    exceeded ||= !pass;
  }
  const startup=await measureLanguageBootstrap(),startupPass=startup.bytes<=languageBootstrapBudget.bytes&&startup.gzip<=languageBootstrapBudget.gzip;
  console.log(`${startupPass?'PASS':'FAIL'} languageBootstrap: ${startup.bytes} raw / ${languageBootstrapBudget.bytes}; ${startup.gzip} gzip / ${languageBootstrapBudget.gzip} bytes`);
  exceeded ||= !startupPass;
  if (exceeded) process.exitCode = 1;
}
