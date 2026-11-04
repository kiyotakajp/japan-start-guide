import {catalogueElementId,decodeTravelCatalogue} from '../frontend/travel/catalogue';
import {travelCatalogueData} from '../frontend/travel/catalogue-data';
import type {TravelCatalogue} from '../frontend/travel/catalogue';
import type {TravelPrerender} from './travel-initial';
// The checked-in HTML remains the compatibility fixture; production uses the shared ESM entry.
export const travelEntryScripts = [
  '/react-assets/assets/travel-shell.js',
  '/react-assets/assets/travel-page-controller.js',
  '/react-assets/assets/travel-catalogue.js',
  '/react-assets/assets/travel-document-view.js',
  '/react-assets/assets/travel-map-engine.js',
  'assets/js/travel-map.js', '/react-assets/assets/travel-view.js', '/react-assets/assets/travel-panels.js', '/react-assets/assets/trip-calculator-view.js', '/react-assets/assets/travel-account-view.js', 'assets/js/travel.js',
  '/react-assets/assets/travel-landing-view.js', 'assets/js/site-ui.js', 'assets/js/visitor-tools.js', 'assets/js/travel-landing.js',
  'assets/js/travel-budget-ui.js', 'assets/js/travel-account.js', 'assets/js/language-ready.js',
] as const;
export interface TravelPageAssets { entry: string; styles: readonly string[]; preloads: readonly string[] }
/** Inert HTML data, not inline JavaScript. Escape raw-text delimiters, not JSON values. */
export function serializeTravelCatalogue(data:TravelCatalogue=travelCatalogueData):string {
  const source=JSON.stringify(data);
  decodeTravelCatalogue(source,Object.keys(data.routeCovers));
  return source.replace(/[<>&\u2028\u2029]/g,char=>'\\u'+char.charCodeAt(0).toString(16).padStart(4,'0'));
}
export function embedTravelCatalogue(source:string,json:string):string {
  const marker=`<script type="application/json" id="${catalogueElementId}"></script>`;
  if(source.split(marker).length!==2 || source.split(`id="${catalogueElementId}"`).length!==2)throw Error('Missing or ambiguous travel catalogue marker');
  if(/[<>&\u2028\u2029]/.test(json))throw Error('Unsafe travel catalogue encoding');
  decodeTravelCatalogue(json,Object.keys(travelCatalogueData.routeCovers));
  return source.replace(marker,()=>marker.replace('></script>',()=>`>${json}</script>`));
}
function asset(file: string, extension: string): string {
  if (!/^assets\/[A-Za-z0-9_./-]+$/.test(file) || file.includes('..') || !file.endsWith(extension)) throw Error('Invalid travel asset');
  return `/react-assets/${file}`;
}
export function composeTravelPage(source: string, assets: TravelPageAssets,initial?:TravelPrerender): string {
  if (source.includes('id="travelReactEntry"') || source.split('</head>').length !== 2) throw Error('Invalid travel source document');
  const module = `<script type="module" id="travelReactEntry" src="${asset(assets.entry, '.js')}"></script>`;
  const consumed = new Set<string>(); let placed = false;
  const html = source.replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>\s*<\/script>/g, (tag: string, src: string) => {
    const path = src.split('?')[0]!;
    if (!travelEntryScripts.some(expected => expected === path)) return tag;
    if (consumed.has(path)) throw Error('Duplicate travel boot script');
    consumed.add(path);
    if (placed) return ''; placed = true; return module;
  });
  if (consumed.size !== travelEntryScripts.length) throw Error('Missing travel boot dependency');
  const links = [...new Set(assets.styles)].map(file => `<link rel="stylesheet" href="${asset(file, '.css')}">`)
    .concat([...new Set(assets.preloads)].map(file => `<link rel="modulepreload" href="${asset(file, '.js')}">`));
  let result=embedTravelCatalogue(html.replace('</head>', `${links.join('\n')}\n</head>`),serializeTravelCatalogue());
  if(initial){
    if(result.split('<main ').length!==2||result.split('</main>').length!==2||initial.markup.split('<main ').length!==2||initial.markup.split('</main>').length!==2||/<script\b/i.test(initial.markup)||/[<>&\u2028\u2029]/.test(initial.json)||initial.json.length>65536)throw Error('Invalid travel prerender');
    result=result.replace(/<main\b[\s\S]*?<\/main>/,()=>`<div data-travel-page="" data-travel-react-root="" data-travel-ssr="1">${initial.markup}</div><script type="application/json" id="travelInitialData">${initial.json}</script>`);
  }
  return result;
}
