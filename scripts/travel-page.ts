// The checked-in HTML remains the compatibility fixture; production uses the shared ESM entry.
export const travelEntryScripts = [
  '/react-assets/assets/travel-document-view.js',
  '/react-assets/assets/travel-map-engine.js',
  'assets/js/travel-map.js', '/react-assets/assets/travel-view.js', '/react-assets/assets/travel-panels.js', '/react-assets/assets/trip-calculator-view.js', '/react-assets/assets/travel-account-view.js', 'assets/js/travel.js',
  '/react-assets/assets/travel-landing-view.js', 'assets/js/site-ui.js', 'assets/js/visitor-tools.js', 'assets/js/travel-landing.js',
  'assets/js/travel-budget-ui.js', 'assets/js/travel-account.js', 'assets/js/language-ready.js',
] as const;
export interface TravelPageAssets { entry: string; styles: readonly string[]; preloads: readonly string[] }
function asset(file: string, extension: string): string {
  if (!/^assets\/[A-Za-z0-9_./-]+$/.test(file) || file.includes('..') || !file.endsWith(extension)) throw Error('Invalid travel asset');
  return `/react-assets/${file}`;
}
export function composeTravelPage(source: string, assets: TravelPageAssets): string {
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
  return html.replace('</head>', `${links.join('\n')}\n</head>`);
}
