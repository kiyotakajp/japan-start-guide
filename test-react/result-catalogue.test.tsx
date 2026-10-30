import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { ReactNode } from 'react';
import { JSDOM } from 'jsdom';
import { ResultCatalogue } from '../frontend/route/ResultCatalogue';
import { presentResultCatalogue, resultCatalogueSchema, catalogueComparisonSchema } from '../frontend/route/result-catalogue';
import type { ResultCatalogueInput, CatalogueView } from '../frontend/route/result-catalogue';
import { fromAnswers } from '../frontend/route/study-context';

const copy = { title: 'Catalogue', alternative: 'Alternatives', note: 'Inspect these suggestions', none: 'No exact match', work: 'No vacancies', move: 'Choose a basis', open: 'Open', city: 'Matching city', otherCity: 'Other city', interest: 'Matching interests', days: 'Duration', long: 'Too long', fitsBudget: 'Upper estimate covered', overBudget: 'Below upper estimate', unknown: 'Ask school', travelCost: 'Travel estimate, no flight', schoolCost: 'First year, no living costs', language: 'Language school', college: 'College', university: 'University' };
const input = (): ResultCatalogueInput => ({ language: 'en', city: 'kyoto', anyCity: 'Any city', workTitle: 'Work', canChoose: true, navigation: { path: 'language', city: 'kyoto', teaching: 'japanese' }, copy,
  selection: { mode: 'study', alternatives: false, items: [{ id: 'language-10', kind: 'school', title: 'ARC Kyoto', schoolName: 'ARC Tokyo Japanese Language School', campusCity: 'Kyoto', cityText: 'Kyoto', type: 'language', city: true, budget: null, range: null, hasFees: true, href: 'move.html?school=language-10#study', media: { src: 'assets/images/schools/abc123.jpg', alt: 'Kyoto campus', source: 'https://school.example/photo', author: 'Photographer', license: 'CC BY 4.0', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' } }] } });
const view: CatalogueView = { folded: true, more: 'More', schoolLayout: true, selected: '', confirmed: false, busy: false };
async function fixture(t: TestContext) {
  const dom = new JSDOM('<main id="root"></main>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }); const host = w.document.getElementById('root')!, root = createRoot(host);
  t.after(() => { act(() => root.unmount()); w.close(); }); return { host, w, render: async (content: ReactNode) => { await act(async () => root.render(content)); } };
}

test('catalogue boundary rejects duplicate/malformed identities and inverted ranges without inventing a school', () => {
  const value = input(); assert.deepEqual(resultCatalogueSchema.parse(value), value);
  assert.equal(resultCatalogueSchema.safeParse({ ...value, selection: { ...value.selection, items: [...value.selection.items, ...value.selection.items] } }).success, false);
  for (const patch of [{ id: '<img>' }, { range: [100, 10] }, { budget: 0 }, { hasFees: 'yes' }]) assert.equal(resultCatalogueSchema.safeParse({ ...value, selection: { ...value.selection, items: [{ ...value.selection.items[0], ...patch }] } }).success, false);
});

test('official fee availability is not a numeric quote; unknown prices stay unknown and exact campus credit survives', () => {
  const value = input(), before = structuredClone(value), data = presentResultCatalogue(value), card = data.cards[0]!;
  assert.equal(card.cost, 'Official fees available'); assert.equal(card.convert, false); assert.match(card.note, /Choose campus/); assert.equal(card.photo!.credit, 'Photographer ↗'); assert.equal(card.photo!.alt, 'ARC Tokyo Japanese Language School · Kyoto');
  assert.match(card.href!, /city=kyoto/); assert.match(card.href!, /school=language-10/); assert.deepEqual(value, before);
  const raw = structuredClone(value); const school = raw.selection.items[0]!; if (school.kind !== 'school') throw Error('School fixture'); school.hasFees = false; const unknown = presentResultCatalogue(raw).cards[0]!; assert.equal(unknown.cost, 'Price to be confirmed'); assert.equal(unknown.convert, false);
});

test('selection, comparison, inspection and image failure remain independent explicit actions', async t => {
  const f = await fixture(t), data = presentResultCatalogue(input()), calls: string[] = [], callbacks = { onChoose: (id: string) => calls.push(id), onCompare: (id: string, checked: boolean) => calls.push(`${id}:${checked}`) }, comparison = { selected: [], available: ['language-10'], label: 'Compare' };
  await f.render(<ResultCatalogue data={data} view={view} comparison={comparison} {...callbacks} />); assert.deepEqual(calls, []); const details = f.host.querySelector('details')!, button = f.host.querySelector<HTMLButtonElement>('[data-study-school]')!; details.open = true; button.focus();
  await f.render(<ResultCatalogue data={data} view={{ ...view, confirmed: true, selected: 'language-10' }} comparison={comparison} {...callbacks} />);
  assert.equal(f.host.querySelector('details'), details); assert.equal(details.open, true); assert.equal(f.w.document.activeElement, button); assert.match(button.textContent!, /Selected/); assert.equal(button.getAttribute('aria-pressed'), 'true');
  await act(async () => button.click()); await act(async () => f.host.querySelector<HTMLInputElement>('[data-compare-school]')!.click()); assert.deepEqual(calls, ['language-10', 'language-10:true']);
  await act(async () => f.host.querySelector('img')!.dispatchEvent(new f.w.Event('error'))); assert.equal(f.host.querySelector<HTMLElement>('figure')!.hidden, true); assert.equal(details.open, true);
});

test('save locking affects school choice and comparison limit/unavailable IDs cannot toggle', async t => {
  const f = await fixture(t), data = presentResultCatalogue(input()), actions = { onChoose: () => assert.fail('Locked choose'), onCompare: () => assert.fail('Blocked comparison') };
  await f.render(<ResultCatalogue data={data} view={{ ...view, busy: true }} comparison={{ selected: ['language-0', 'language-1', 'language-2'], available: ['language-10'], label: 'Compare' }} {...actions} />);
  await act(async () => f.host.querySelector<HTMLButtonElement>('[data-study-school]')!.click()); const checkbox = f.host.querySelector<HTMLInputElement>('[data-compare-school]')!; assert.equal(checkbox.disabled, true); await act(async () => checkbox.click());
  await f.render(<ResultCatalogue data={data} view={view} comparison={{ selected: [], available: [], label: 'Compare' }} {...actions} />); assert.equal(checkbox.disabled, true);
  assert.equal(catalogueComparisonSchema.safeParse({ selected: ['bad'], available: [], label: 'Compare' }).success, false);
});

test('unsafe text/links/media are not executed and absent photos never borrow another campus', async t => {
  const f = await fixture(t), raw = input(); raw.selection.items[0]!.title = '<script>bad()</script>'; raw.selection.items[0]!.href = 'javascript:alert(1)'; if (raw.selection.items[0]!.kind === 'school') raw.selection.items[0]!.media = { src: 'https://unknown.example/photo.jpg', alt: 'Bad', source: 'javascript:alert(1)' };
  const data = presentResultCatalogue(raw); await f.render(<ResultCatalogue data={data} view={view} comparison={null} onChoose={() => {}} onCompare={() => {}} />); assert.equal(f.host.querySelector('script,img,a'), null); assert.equal(f.host.querySelector('h4')!.textContent, '<script>bad()</script>');
});

test('the currency action emits the complete current range without choosing or changing the catalogue', async t => {
  const f = await fixture(t), raw = input(), item = raw.selection.items[0]!; if (item.kind !== 'school') throw Error('School fixture'); item.hasFees = false; item.range = [0, 123456]; const data = presentResultCatalogue(raw), events: unknown[] = [];
  f.w.addEventListener('jsg:convert-yen', event => events.push((event as CustomEvent).detail)); await f.render(<ResultCatalogue data={data} view={view} comparison={null} onChoose={() => assert.fail('Currency never chooses')} onCompare={() => {}} />);
  const button = f.host.querySelector<HTMLButtonElement>('.visitor-price')!; await act(async () => button.click()); assert.equal(events.length, 1); assert.equal((events[0] as { text: string }).text, data.cards[0]!.cost); assert.equal((events[0] as { trigger: HTMLElement }).trigger, button); assert.match(data.cards[0]!.cost, /123,456/);
});

test('known catalogue matcher output retains identities, price availability, seasonal warnings and no-selection semantics across 756 projections', async () => {
  const context = createContext({ JSGRouteLanguages: { considersEnglish: () => false, needsStudyChoice: () => false } });
  for (const name of ['guide-catalog', 'institution-data', 'college-data', 'school-fees', 'school-profiles', 'school-media', 'tuition-estimate', 'route-matcher']) runInContext(await readFile(new URL(`../assets/js/${name}.js`, import.meta.url), 'utf8'), context);
  const host = await readFile(new URL('../assets/js/personal-route.js', import.meta.url), 'utf8'), start = host.indexOf('    const catalogCopy ='), end = host.indexOf('    function refreshStudyLinks', start); runInContext(`${host.slice(start, end)};globalThis.catalogueCopy=catalogCopy;`, context);
  const models = context as unknown as { JSGGuideCatalog: unknown; JSGRouteMatcher: { match: (answers: object, catalog: unknown) => { mode: string; alternatives?: boolean; items: Record<string, unknown>[] } }; JSGSchoolFees: { list: (name: string, city?: string) => unknown[] }; JSGSchoolMedia: { get: (name: string, city: string) => unknown }; catalogueCopy: Record<string, unknown> };
  let checked = 0;
  for (const language of ['ru', 'en', 'jp'] as const) for (const goal of ['study', 'work', 'move', 'travel']) for (const studyTarget of ['language', 'college', 'university']) for (const city of ['any', 'kyoto', 'tokyo', 'osaka', 'nagano', 'beppu', 'bad-city']) for (const budget of [null, 0, 3000000]) {
    const answers = { goal, studyTarget, city, budget, japanese: 'n2', education: 'bachelor', travelStyle: 'classic', tripDays: 7, targetDate: '2027-11' }, selected = models.JSGRouteMatcher.match(answers, models.JSGGuideCatalog);
    const value = resultCatalogueSchema.parse({ language, city, anyCity: 'Any', workTitle: 'Work', canChoose: true, navigation: fromAnswers(answers), copy: models.catalogueCopy[language], selection: { ...selected, items: selected.items.map(item => ({ ...item, ...(item.kind === 'school' ? { hasFees: models.JSGSchoolFees.list(String(item.schoolName), String(item.campusCity) || undefined).length > 0, media: models.JSGSchoolMedia.get(String(item.schoolName), String(item.campusCity)) } : {}) })) } });
    const before = JSON.stringify(value), output = presentResultCatalogue(value); assert.deepEqual(output.cards.map(card => card.id), Array.from(selected.items, item => item.id)); assert.equal(JSON.stringify(value), before);
    for (const [index, item] of value.selection.items.entries()) { const card = output.cards[index]!; assert.equal(card.selectable, item.kind === 'school'); if (item.kind === 'school' && item.hasFees) { assert.equal(card.convert, false); assert.equal(card.reasons.includes(value.copy.fitsBudget) || card.reasons.includes(value.copy.overBudget), false); } if (item.kind === 'route' && item.seasonal) assert.ok(card.reasons.length >= 2); }
    checked++;
  }
  assert.equal(checked, 756);
});
