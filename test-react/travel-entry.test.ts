import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { composeTravelPage, travelEntryScripts } from '../scripts/travel-page';
import { registerTravelView } from '../frontend/travel/register-view';
import type { TravelRuntimeHost } from '../frontend/travel/register-view';
import type * as TravelView from '../frontend/travel-view';
const source = readFileSync(new URL('../travel.html', import.meta.url), 'utf8');
const assets = { entry: 'assets/travel-test.js', styles: ['assets/test.css'], preloads: ['assets/react-test.js'] };
const runtime = () => Object.fromEntries(['mountBudgetCurrency','unmountBudgetCurrency','mountReadyRoutes','unmountReadyRoutes','mountTravelCities','unmountTravelCities','mountCustomPlaces','unmountCustomPlaces','mountMapFeedback','composeMapPanels'].map(key => [key, () => { throw Error('Registration must not render or save'); }])) as unknown as typeof TravelView;

test('production travel composition preserves the complete visible source document and all native form identities', () => {
  const old = new JSDOM(source), next = new JSDOM(composeTravelPage(source, assets));
  try {
    const before=old.window.document, after=next.window.document;
    for (const selector of ['main','.header','.footer','title','meta[name="description"]']) assert.equal(after.querySelector(selector)?.outerHTML, before.querySelector(selector)?.outerHTML, selector);
    assert.deepEqual([...after.querySelectorAll('input,select,textarea')].map(node=>node.outerHTML), [...before.querySelectorAll('input,select,textarea')].map(node=>node.outerHTML));
    assert.equal(after.querySelectorAll('script[type="module"]').length,1); assert.equal(after.querySelector('#travelReactEntry')?.getAttribute('src'),'/react-assets/assets/travel-test.js');
  } finally { old.window.close(); next.window.close(); }
});

test('every declared legacy script is required exactly once before a hybrid page can be published', () => {
  for (const path of travelEntryScripts) {
    const tag = [...source.matchAll(/<script[^>]+src="([^"]+)"[^>]*>\s*<\/script>/g)].find(match => match[1]?.split('?')[0] === path)?.[0];
    assert.ok(tag,path); assert.throws(()=>composeTravelPage(source.replace(tag,''),assets),/Missing/);
  }
});

test('duplicate boot scripts or applying the composition twice fail before publishing another startup', () => {
  const tag = '<script src="assets/js/travel.js"></script>';
  assert.throws(()=>composeTravelPage(source.replace('</body>',tag+'</body>'),assets),/Duplicate/);
  assert.throws(()=>composeTravelPage(composeTravelPage(source,assets),assets),/Invalid travel source/);
});

test('unsafe module, CSS and preload paths cannot inject URLs, attributes or traverse outside the asset directory', () => {
  for (const path of ['https://example.test/x.js','//example.test/x.js','assets/../x.js','assets/x.js" onload="bad','assets/x.js?x=1','assets/x.css','/assets/x.js'])
    assert.throws(()=>composeTravelPage(source,{...assets,entry:path}),/Invalid travel asset/);
  assert.throws(()=>composeTravelPage(source,{...assets,styles:['assets/file.js']}),/Invalid travel asset/);
  assert.throws(()=>composeTravelPage(source,{...assets,preloads:['assets/../../server.js']}),/Invalid travel asset/);
});

test('styles and preloads are deduplicated and the original classic prerequisites retain their order', () => {
  const dom = new JSDOM(composeTravelPage(source,{...assets,styles:[...assets.styles,...assets.styles],preloads:[...assets.preloads,...assets.preloads]}));
  try {
    const d=dom.window.document;
    assert.equal(d.querySelectorAll('link[rel="modulepreload"]').length,1); assert.equal(d.querySelectorAll('link[href="/react-assets/assets/test.css"]').length,1);
    const actual=[...d.querySelectorAll('script[src]')].map(node=>node.getAttribute('src')!.split('?')[0]);
    const old=[...source.matchAll(/<script[^>]+src="([^"]+)"/g)].map(match=>match[1]!.split('?')[0]!).filter(path=>!travelEntryScripts.some(value=>value===path));
    assert.deepEqual(actual.slice(0,-1),old); assert.equal(actual.at(-1),'/react-assets/assets/travel-test.js');
  } finally { dom.window.close(); }
});

test('a missing or ambiguous head never produces a partial hybrid document', () => {
  for (const invalid of [source.replace('</head>',''),source.replace('</head>','</head></head>')]) assert.throws(()=>composeTravelPage(invalid,assets),/Invalid travel source/);
});

test('runtime registration installs one immutable API without invoking renderers or controllers', () => {
  const host:TravelRuntimeHost={}, view=runtime(), installed=registerTravelView(host,view);
  assert.equal(host.JSGTravelView,installed); assert.equal(Object.isFrozen(installed),true);
  for (const key of Object.keys(view) as (keyof typeof TravelView)[]) assert.equal(installed[key],view[key]);
});

test('re-registering the same module keeps the exact live namespace instead of restarting UI', () => {
  const host:TravelRuntimeHost={}, view=runtime(), first=registerTravelView(host,view);
  assert.equal(registerTravelView(host,{...view}),first); assert.equal(host.JSGTravelView,first);
});

test('a conflicting renderer is rejected without replacing its namespace or existing state', () => {
  for (const previous of [null,false,{},runtime()]) {
    const host:TravelRuntimeHost={JSGTravelView:previous}; assert.throws(()=>registerTravelView(host,runtime()),/different travel renderer/);
    assert.equal(host.JSGTravelView,previous);
  }
});

test('the module entry installs the runtime before native controllers and signals language readiness last', () => {
  const entry=readFileSync(new URL('../frontend/travel-main.ts',import.meta.url),'utf8');
  const imports=[...entry.matchAll(/^import '([^']+)';/gm)].map(match=>match[1]);
  assert.deepEqual(imports,['./travel/install-view','./travel/catalogue-entry','./travel/shell-entry','./travel/document-entry','./travel/map-panels-entry','./travel/calculator-entry','./travel/trip-account-entry','./travel/landing-entry','./travel/map-engine-entry','./travel/page-start',...travelEntryScripts.filter(path=>!path.startsWith('/react-assets/')&&path!=='assets/js/travel.js').map(path=>path==='assets/js/visitor-tools.js'?'./visitor/travel-entry':'../'+path)]);
  assert.doesNotMatch(entry,/createRoot|hydrateRoot|localStorage|fetch\(|setTimeout|location\.reload|innerHTML/);
});
