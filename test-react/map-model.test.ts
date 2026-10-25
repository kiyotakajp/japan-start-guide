import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
import { buildMapCatalog } from '../scripts/map-catalog';
import { catalogSchema, fieldIds, safeHttps } from '../frontend/map/catalog';
import { cities, explore, fee, normalize, paths, queryString, readLocation, routeUrl, toggleTeaching } from '../frontend/map/model';
import type { CityResult } from '../frontend/map/model';

const catalog = await buildMapCatalog({ write: false });
const context = createContext({ URL, URLSearchParams });
for (const file of ['guide-catalog', 'institution-data', 'college-data', 'school-fees', 'school-profiles', 'tuition-estimate', 'english-programs']) runInContext(await readFile(`assets/js/${file}.js`, 'utf8'), context);
runInContext(await readFile('server/owner-map/assets/model.js', 'utf8'), context);

test('typed model has full parity with the old filter model over 1,092 combinations', () => {
  const summary = (rows: CityResult[]) => rows.map(row => ({ city: row.city.id, matches: row.matches, failures: row.failures, counts: row.counts, allCounts: row.allCounts, stages: row.stageItems.map(items => items.map(item => ({ id: item.id, english: item.english.map(programme => programme.id) }))) }));
  let checked = 0;
  for (const path of paths) for (const teaching of ['any', 'japanese', 'english', 'both']) for (const fields of [[], ...fieldIds.map(field => [field]), ['it', 'business'], ['game', 'design'], [...fieldIds], ['engineering', 'science']]) for (const region of ['any', 'kansai', 'kanto']) {
    const state = normalize({ path, teaching, fields, region });
    const expected: unknown = JSON.parse(String(runInContext(`JSON.stringify(JSGOpportunityMap.explore(${JSON.stringify(state)}).map(row => ({city:row.city.id,matches:row.matches,failures:row.failures,counts:row.counts,allCounts:row.allCounts,stages:row.stageItems.map(items=>items.map(item=>({id:item.id,english:(item.english||[]).map(p=>p.id)})))})))`, context)));
    assert.deepEqual(summary(explore(state, catalog)), expected, JSON.stringify(state)); checked++;
  }
  assert.equal(checked, 1092);
});

test('catalogue contains stable identities, local photos, same-city chains and campus-specific English programmes', () => {
  assert.equal(catalog.schools.length, 68); assert.equal(catalog.programmes.length, 19); assert.equal(Object.keys(catalog.photos).length, 11);
  assert.equal(explore(normalize(), catalog).filter(row => row.matches).length, 17);
  assert.equal(explore(normalize({ path: 'language-university' }), catalog).filter(row => row.matches).length, 8);
  const english = explore(normalize({ path: 'language-university', teaching: 'english', fields: ['it'] }), catalog);
  assert.deepEqual(english.find(row => row.city.id === 'kyoto')?.stageItems[1]?.flatMap(item => item.english.map(programme => programme.id)), ['kuas-engineering']);
  const osaka = english.find(row => row.city.id === 'osaka')!;
  assert.equal(osaka.matches, true); assert.ok(osaka.stageItems[0]?.length);
  assert.deepEqual(osaka.stageItems[1]?.flatMap(item => item.english.map(programme => programme.id)), ['ritsu-isse']);
  assert.equal(fee(osaka.stageItems[1]![0]!, osaka.city), null, 'Do not pass general faculty prices off as an English programme fee');
  assert.equal(explore(normalize({ path: 'language-college', teaching: 'english' }), catalog).filter(row => row.matches).length, 0);
});

test('October regional additions unlock same-city chains without inventing neighbouring campuses', () => {
  const rows = explore(normalize({ path: 'language-college', teaching: 'japanese' }), catalog);
  for (const id of ['sendai', 'sapporo', 'fukuoka']) {
    const row = rows.find(item => item.city.id === id)!;
    assert.equal(row.matches, true, id);
    assert.ok(row.stageItems.every(stage => stage.length > 0));
  }
  const university = explore(normalize({ path: 'language-university' }), catalog);
  assert.equal(university.find(row => row.city.id === 'sendai')?.matches, true);
  assert.equal(university.find(row => row.city.id === 'hiroshima')?.matches, false);
  assert.equal(university.find(row => row.city.id === 'higashihiroshima')?.matches, false);
  const english = explore(normalize({ path: 'university', teaching: 'english', fields: ['it'] }), catalog);
  const tokyo = english.find(row => row.city.id === 'tokyo')!;
  assert.deepEqual(tokyo.stageItems[0]?.flatMap(item => item.english.map(programme => programme.id)), ['tiu-dbi', 'tiu-dsai']);
  assert.ok(!english.some(row => row.stageItems.flat().some(item => item.id === 'university-19')), 'Seika is not an English-taught programme');
});

test('every migrated campus fee equals the legacy source, including unknowns and included insurance', () => {
  for (const row of explore(normalize(), catalog)) for (const item of row.stageItems.flat()) {
    const expected: unknown = JSON.parse(String(runInContext(`JSON.stringify((()=>{const M=JSGOpportunityMap,f=M.fee(M.schools().find(s=>s.id===${JSON.stringify(item.id)}),M.cities.find(c=>c.id===${JSON.stringify(row.city.id)}));return f?{low:f.low,high:f.high,insurance:!!f.insurance}:null})())`, context)));
    const actual = fee(item, row.city);
    assert.deepEqual(actual ? { low: actual.low, high: actual.high, insurance: actual.insurance } : null, expected, `${item.id}:${row.city.id}`);
  }
});

test('runtime validation rejects unsafe links, negative fees and references to missing institutions', () => {
  assert.equal(safeHttps('javascript:alert(1)'), null); assert.equal(safeHttps('https://user:secret@example.com'), null);
  for (const mutate of [
    (data: typeof catalog) => { data.programmes[0]!.admissions = 'javascript:alert(1)'; },
    (data: typeof catalog) => { data.programmes[0]!.schoolId = 'missing'; },
    (data: typeof catalog) => { data.schools.push(data.schools[0]!); },
    (data: typeof catalog) => { data.schools[0]!.campuses['Tokyo'] = { name: 'Invalid', url: null, fee: { low: -1, high: 0, insurance: false, source: null } }; },
    (data: typeof catalog) => { data.photos['bad'] = { src: '//evil.test/image.jpg', author: '', source: 'https://example.com', license: '', licenseUrl: 'https://example.com' }; },
  ]) { const invalid = structuredClone(catalog); mutate(invalid); assert.equal(catalogSchema.safeParse(invalid).success, false); }
});

test('URL round trips, invalid and retired controls, and teaching OR toggles stay compatible', () => {
  const state = normalize({ path: 'study-work', teaching: 'both', fields: ['it', 'it', 'business', 'invalid'] });
  assert.deepEqual(readLocation(queryString(state, 'kyoto')), { filters: state, selected: 'kyoto' });
  assert.deepEqual(readLocation('?path=bad&teaching=bad&city=bad&region=kanto&japanese=n2').filters, normalize());
  assert.equal(toggleTeaching(toggleTeaching('any', 'english'), 'japanese'), 'both');
  assert.equal(toggleTeaching('both', 'english'), 'japanese');
  assert.equal(routeUrl(cities.find(city => city.id === 'kyoto')!, state), '/personal-route.html?mapCity=kyoto&mapPath=study-work&mapTeaching=both');
  for (const input of [null, 5, 'bad', [], { fields: 'it' }]) assert.deepEqual(normalize(input), normalize());
});

test('built pages include shared CSS and independent map entry, never legacy DOM/data scripts', async () => {
  const manifest = JSON.parse(await readFile('dist/client/.vite/manifest.json', 'utf8')) as Record<string, { file: string; css?: string[]; imports?: string[] }>;
  for (const [name, key] of [['index', 'frontend/main.tsx'], ['guide', 'frontend/guide-main.tsx'], ['services', 'frontend/services-main.tsx'], ['map', 'frontend/map-main.tsx']] as const) {
    const html = await readFile(`dist/pages/${name}.html`, 'utf8'), entry = manifest[key]!;
    for (const css of [...(entry.css ?? []), ...(entry.imports ?? []).flatMap(dependency => manifest[dependency]?.css ?? [])]) assert.ok(html.includes(css), `${name}:${css}`);
    assert.ok(html.includes(entry.file));
    assert.doesNotMatch(html, /<script[^>]+(?:map-assets\/|guide-catalog|institution-data|school-fees|english-programs)/);
  }
});
