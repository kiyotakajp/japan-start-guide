import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { build } from 'vite';
import type { Manifest } from 'vite';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from '../frontend/App';
import { isPage, pageConfig } from '../frontend/pages';
import { messages } from '../frontend/content/messages';
import { MapApp } from '../frontend/map/MapApp';
import { buildMapCatalog } from './map-catalog';
import { composeTravelPage,serializeTravelCatalogue } from './travel-page';
import {createTravelFrameData,prerenderTravelFrame} from './travel-initial';
import {verifyVisitorCompatibility,composeVisitorDocuments} from './visitor-compat';
import {verifyRouteBudgetCompatibility,composeRouteBudgetDocuments} from './route-budget-compat';
import {verifyRouteModelCompatibility,composeRouteModelDocuments} from './route-models-compat';
import {verifyPreferencesCompatibility} from './preferences-compat';
import {verifyAccountArrivalCompatibility} from './account-arrival-compat';
import {verifyAccessPage} from './site-access-page';
import {buildMovePage} from './move-page';
import {verifyDocumentChromeCompatibility} from './document-chrome-compat';
import {verifyLanguageBootstrap,composeLanguagePages} from './language-bootstrap';
import {composeSavedJourneyPage} from './saved-journey-document';

await buildMapCatalog();
await build();
await build({ configFile: false, publicDir: false, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/route/study-budget-entry.ts', name: 'JSGStudyBudgetModel', formats: ['iife'], fileName: () => 'assets/study-budget-model.js' },
} });
await build({ configFile: false, publicDir: false, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/route/housing-model-entry.ts', name: 'JSGJourneyHousingModel', formats: ['iife'], fileName: () => 'assets/journey-housing-model.js' },
} });
await build({ configFile: false, publicDir: false, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/route/journey-model-entry.ts', name: 'JSGJourneyPlanModel', formats: ['iife'], fileName: () => 'assets/journey-plan-model.js' },
} });
await build({ configFile: false, publicDir: false, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/route/planning-models-entry.ts', name: 'JSGPlanningModels', formats: ['iife'], fileName: () => 'assets/planning-models.js' },
} });
await build({ configFile: false, publicDir: false, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/route/saved-journey-budget-entry.ts', name: 'JSGSavedJourneyBudget', formats: ['iife'], fileName: () => 'assets/saved-journey-budget.js' },
} });
await build({ configFile: false, publicDir: false, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/route/study-context.ts', name: 'JSGStudyContext', formats: ['iife'], fileName: () => 'assets/study-context.js' },
} });
// A small React island for the legacy planner; no second owner of the form or saved answers.
await build({ configFile: false, publicDir: false, define: { 'process.env.NODE_ENV': JSON.stringify('production') }, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/route/language-entry.tsx', name: 'JSGRouteLanguages', formats: ['iife'], fileName: () => 'assets/route-languages.js' },
} });
const manifest = JSON.parse(await readFile('dist/client/.vite/manifest.json', 'utf8')) as Manifest;
// Presentation-only travel island; the existing calculator remains the yen authority.
await build({ configFile: false, publicDir: false, define: { 'process.env.NODE_ENV': JSON.stringify('production') }, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/travel/compat-view.ts', name: 'JSGTravelView', formats: ['iife'], fileName: () => 'assets/travel-view.js' },
} });
// Compatibility view extension: borrows React factories from the core, no bundled React/runtime.
await build({ configFile: false, publicDir: false, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/travel/map-panels-entry.ts', name: 'JSGTravelPanelsModule', formats: ['iife'], fileName: () => 'assets/travel-panels.js' },
} });
await build({ configFile: false, publicDir: false, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/travel/calculator-entry.ts', name: 'JSGTripCalculatorModule', formats: ['iife'], fileName: () => 'assets/trip-calculator-view.js' },
} });
await build({ configFile: false, publicDir: false, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/travel/trip-account-entry.ts', name: 'JSGTravelAccountModule', formats: ['iife'], fileName: () => 'assets/travel-account-view.js' },
} });
await build({ configFile: false, publicDir: false, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/travel/landing-entry.ts', name: 'JSGTravelLandingModule', formats: ['iife'], fileName: () => 'assets/travel-landing-view.js' },
} });
await build({ configFile: false, publicDir: false, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/travel/map-engine-entry.ts', name: 'JSGTravelEngineModule', formats: ['iife'], fileName: () => 'assets/travel-map-engine.js' },
} });
await build({ configFile: false, publicDir: false, build: {
  outDir: 'dist/client', emptyOutDir: false, target: 'es2022',
  lib: { entry: 'frontend/travel/document-entry.ts', name: 'JSGTravelDocumentModule', formats: ['iife'], fileName: () => 'assets/travel-document-view.js' },
} });
// Data decoder only: compatibility fixtures borrow the same JSON as production.
await build({ configFile: false, publicDir: false, build: {
  outDir:'dist/client', emptyOutDir:false, target:'es2022',
  lib:{entry:'frontend/travel/catalogue-entry.ts',name:'JSGTravelCatalogueModule',formats:['iife'],fileName:()=> 'assets/travel-catalogue.js'},
} });
await mkdir('dist/data',{recursive:true});
await build({configFile:false,publicDir:false,build:{
  outDir:'dist/client',emptyOutDir:false,target:'es2022',
  lib:{entry:'frontend/travel/shell-entry.ts',name:'JSGTravelShellModule',formats:['iife'],fileName:()=> 'assets/travel-shell.js'},
}});
await writeFile('dist/data/travel-catalogue.json',serializeTravelCatalogue());
await verifyVisitorCompatibility();
await verifyPreferencesCompatibility();
await verifyDocumentChromeCompatibility();
const languageStartupMarkup=await verifyLanguageBootstrap();
await verifyAccountArrivalCompatibility();
await verifyAccessPage();
// The production move document keeps its stable classic URL while consuming
// the full typed owner. Its retained source HTML/script remain untouched.
await buildMovePage();
await build({configFile:false,publicDir:false,build:{
  outDir:'dist/client',emptyOutDir:false,target:'es2022',
  lib:{entry:'frontend/travel/page-entry.ts',name:'JSGTravelPageModule',formats:['iife'],fileName:()=> 'assets/travel-page-controller.js'},
}});
const pageEntries = { home: 'frontend/main.tsx', life:'frontend/life-main.tsx',guide: 'frontend/guide-main.tsx', services: 'frontend/services-main.tsx', videos: 'frontend/videos-main.tsx' };
function stylesFor(key: string, visited = new Set<string>()): string[] {
  if (visited.has(key)) return [];
  visited.add(key);
  const chunk = manifest[key];
  if (!chunk) throw new Error(`Missing manifest chunk: ${key}`);
  return [...new Set([...(chunk.imports ?? []).flatMap(dependency => stylesFor(dependency, visited)), ...(chunk.css ?? [])])];
}
function preloadsFor(key: string, visited = new Set<string>()): string[] {
  if (visited.has(key)) return [];
  visited.add(key);
  const chunk = manifest[key];
  if (!chunk) throw new Error(`Missing manifest chunk: ${key}`);
  // Preload only static dependencies, never optional guide tools or the map library.
  return [...new Set((chunk.imports ?? []).flatMap(dependency => [manifest[dependency]!.file, ...preloadsFor(dependency, visited)]))];
}
const escape = (text: string) => text.replace(/[&<>"']/g, value => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[value] ?? value);
const commonStyles = ['style.css?v=production-v5', 'site-ui.css?v=sakura-header-v1', 'visitor-tools.css?v=visitor-inline-v2'];
await mkdir('dist/pages', { recursive: true });
const travelEntry = manifest['frontend/travel-main.ts'];
if (!travelEntry?.isEntry) throw Error('React travel entrypoint is missing');
await writeFile('dist/pages/travel.html', composeTravelPage(await readFile('travel.html', 'utf8'), {
  entry: travelEntry.file, styles: stylesFor('frontend/travel-main.ts'), preloads: preloadsFor('frontend/travel-main.ts'),
},prerenderTravelFrame(await createTravelFrameData())));
for (const name of Object.keys(pageConfig)) {
  if (!isPage(name)) throw new Error('Invalid page');
  const config = pageConfig[name];
  const entryKey = pageEntries[name], entry = manifest[entryKey];
  if (!entry?.isEntry) throw new Error(`React build entrypoint is missing: ${entryKey}`);
  const title = escape('metadata' in config?config.metadata.ru.title:messages.ru[config.title]);
  const description = escape('metadata' in config?config.metadata.ru.description:messages.ru[config.description]);
  const html = `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light dark"><meta name="theme-color" content="#f4f6fc">
<link rel="stylesheet" href="/assets/css/language-init.css?v=language-first-paint-v1">
<script src="/assets/js/theme-init.js?v=production-v5&amp;rev=language-first-paint-v1"></script>
<title>${title}</title><meta name="description" content="${description}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:type" content="website">
<meta property="og:image" content="https://japan-start-guide-ru.onrender.com/og-glass.png"><meta property="og:image:alt" content="Japan Start Guide — Учёба · Переезд · Путешествия">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="https://japan-start-guide-ru.onrender.com/og-glass.png">
${name === 'videos' ? '<link rel="canonical" href="https://japan-start-guide-ru.onrender.com/videos.html">' : ''}
<link rel="icon" href="/assets/images/ui/favicon.svg" type="image/svg+xml">
${[...commonStyles, ...config.styles].map(style => `<link rel="stylesheet" href="/assets/css/${style}">`).join('\n')}
${stylesFor(entryKey).map(css => `<link rel="stylesheet" href="/react-assets/${escape(css)}">`).join('\n')}
${preloadsFor(entryKey).map(file => `<link rel="modulepreload" href="/react-assets/${escape(file)}">`).join('\n')}
</head><body class="${config.bodyClass}">
<div id="react-root" data-page="${name}">${renderToString(createElement(App, { page: name }))}</div>
<script type="module" src="/react-assets/${escape(entry.file)}"></script>
</body></html>`;
  await writeFile(resolve('dist/pages', config.file), html);
}
const mapEntry = manifest['frontend/map-main.tsx'];
if (!mapEntry?.isEntry) throw new Error('React map entrypoint is missing');
await writeFile('dist/pages/map.html', `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><title>Карта возможностей · Japan Start Guide</title>
<meta name="description" content="Выбери город Японии по языковым школам, университетам, колледжам и языку обучения. Сравни варианты на интерактивной карте и составь свой маршрут.">
<link rel="stylesheet" href="/assets/css/language-init.css?v=language-first-paint-v1">
<script src="/assets/js/theme-init.js?v=production-v5&amp;rev=language-first-paint-v1"></script>
<link rel="icon" href="/assets/images/ui/favicon.svg" type="image/svg+xml">
${commonStyles.slice(0, 2).map(style => `<link rel="stylesheet" href="/assets/css/${style}">`).join('\n')}
${stylesFor('frontend/map-main.tsx').map(css => `<link rel="stylesheet" href="/react-assets/${escape(css)}">`).join('\n')}
${preloadsFor('frontend/map-main.tsx').map(file => `<link rel="modulepreload" href="/react-assets/${escape(file)}">`).join('\n')}
<link rel="stylesheet" href="/map-assets/map.css">
</head><body class="site-refresh opportunity-page"><div id="react-root" data-page="map">${renderToString(createElement(MapApp))}</div>
<script type="module" src="/react-assets/${escape(mapEntry.file)}"></script></body></html>`);
await composeLanguagePages(languageStartupMarkup);
await composeVisitorDocuments();
await verifyRouteBudgetCompatibility();
await composeRouteBudgetDocuments();
await verifyRouteModelCompatibility();
await composeRouteModelDocuments();
await composeSavedJourneyPage();
console.log(`Prerendered ${Object.keys(pageConfig).length + 1} React pages; no legacy UI scripts included.`);
console.log('Generated the hybrid travel page with one shared React module entry.');
console.log('Composed React-SSR language recovery in all ten application documents.');
