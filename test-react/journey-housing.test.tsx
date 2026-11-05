import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from '../test/helpers/study-budget-source.js';
import { createContext, runInContext } from 'node:vm';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { JourneyHousing, JourneyHousingReport } from '../frontend/route/JourneyHousing';
import { journeyHousingSchema, housingCosts } from '../frontend/route/journey-housing';
import type { JourneyHousingData, HousingStage, HousingType, HousingBuffer } from '../frontend/route/journey-housing';

const source = await readFile(new URL('../assets/js/journey-housing.js', import.meta.url), 'utf8'), context = createContext();
runInContext(`${source.slice(source.indexOf('    const copy='), source.indexOf('    const node='))}${source.slice(source.indexOf('    const designCopy ='), source.indexOf('    function mount('))};globalThis.copies=copy;globalThis.designs=designCopy;`, context);
const labels = context as unknown as { copies: Record<string, JourneyHousingData['copy']>; designs: Record<string, JourneyHousingData['design']> };
function input(): JourneyHousingData {
  const stage = { key: 'first', type: 'dorm', city: 'Osaka', cityLabel: 'Osaka', fromLabel: 'Tokyo', months: 12, start: '2028-04', end: '2029-04', rent: 40000, utilities: 9000, management: 0, monthly: 49000, setup: 105000, upfront: 154000, renewal: 0, total: 693000, moving: null, source: 'https://www.studyinjapan.go.jp/en/life/accomodation/', checked: '2026-10-22', basis: 'JASSO 2023 planning proxy', note: 'Not a school dorm quote' };
  return journeyHousingSchema.parse({ language: 'en', copy: labels.copies.en, design: labels.designs.en, busy: false, incomplete: false, approximate: false, overlap: null, total: 1531000, gap: null,
    stages: [stage, { ...stage, key: 'work', months: 3, type: 'apartment', city: 'Tokyo', cityLabel: 'Tokyo', fromLabel: 'Osaka', note: null, moving: { total: 145000, shipment: 115000, ticket: 30000 } }], sources: [{ title: 'Moving source', href: 'https://hikkoshi.suumo.jp/soba/type_tanshin/' }, { title: 'Housing guide', href: 'guide.html#rental-help' }] });
}
async function fixture(t: TestContext) {
  const dom = new JSDOM('<main id="root"></main>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }); const { createRoot } = await import('react-dom/client');
  const host = w.document.getElementById('root')!, root = createRoot(host), calls: unknown[] = [];
  const actions = { type: (stage: HousingStage, type: HousingType) => calls.push([stage, type]), buffer: (months: HousingBuffer) => calls.push(months), convert: (amount: number, trigger: HTMLButtonElement) => calls.push({ amount, trigger }) };
  const render = (data: JourneyHousingData, report = false) => act(() => root.render(report ? <JourneyHousingReport data={data} /> : <JourneyHousing data={data} actions={actions} />));
  t.after(() => { act(() => root.unmount()); w.close(); }); return { host, w, calls, render };
}
test('housing boundary rejects duplicate/out-of-order stages, unsafe numeric values and invalid work buffers', () => {
  const data = input(), before = structuredClone(data); assert.deepEqual(journeyHousingSchema.parse(data), data);
  for (const stages of [[...data.stages, data.stages[0]], [...data.stages].reverse(), [{ ...data.stages[0], monthly: -1 }], [{ ...data.stages[1], months: 2 }]]) assert.equal(journeyHousingSchema.safeParse({ ...data, stages }).success, false);
  assert.equal(journeyHousingSchema.safeParse({ ...data, total: Infinity }).success, false); assert.deepEqual(data, before);
});
test('housing updates preserve native sources/method disclosures and focus with no automatic selections', async t => {
  const f = await fixture(t), data = input(); f.render(data); assert.deepEqual(f.calls, []);
  const details = [...f.host.querySelectorAll('details')], field = f.host.querySelector<HTMLSelectElement>('[data-housing-type]')!; details.forEach(details => details.open = true); field.focus();
  data.stages[0]!.rent = 50000; f.render(data); assert.equal(f.w.document.activeElement, field); assert.ok(details.every(details => details.isConnected && details.open)); assert.deepEqual(f.calls, []);
  await act(async () => { field.value = 'share'; field.dispatchEvent(new f.w.Event('change', { bubbles: true })); }); assert.deepEqual(f.calls, [['first', 'share']]);
});
test('housing conversion uses the exact current zero/nonzero amount and busy controls cannot change choices', async t => {
  const f = await fixture(t), data = input(); f.render(data); const button = f.host.querySelector<HTMLButtonElement>('[data-housing-cost="management"] button')!;
  await act(async () => button.click()); assert.equal((f.calls[0] as { amount: number }).amount, 0); data.busy = true; f.render(data); assert.ok([...f.host.querySelectorAll<HTMLButtonElement | HTMLSelectElement>('button,select')].every(field => field.disabled));
  await act(async () => button.click()); assert.equal(f.calls.length, 1);
});
test('read-only housing report reproduces every model amount without cloning controls, IDs or disclosures', async t => {
  const f = await fixture(t), data = input(); f.render(data, true); assert.equal(f.host.querySelector('button,input,select,label,details,[id]'), null);
  for (const stage of data.stages) for (const key of housingCosts) { const value = f.host.querySelector(`[data-housing-stage="${stage.key}"] [data-housing-cost="${key}"] strong`)!.textContent!; assert.equal(Number(value.replace(/\D/g, '')), stage[key]); }
  assert.equal(f.host.querySelectorAll('.housing-moving').length, 1);
});
test('same-city moving is zero and overlapping/incomplete dates never imply a confirmed total', async t => {
  const f = await fixture(t), data = input(); data.stages[1]!.moving = { total: 0, shipment: 0, ticket: 0 }; data.approximate = true; data.incomplete = true; f.render(data);
  assert.equal(f.host.querySelector('.housing-moving button'), null); assert.match(f.host.querySelector('.housing-total-price strong')!.textContent!, /≈/);
  data.overlap = 'Dates overlap — review your plan'; f.render(data); assert.equal(f.host.querySelector('.housing-total-price strong')!.textContent, data.overlap); assert.equal(f.host.querySelector('.housing-total-price button'), null);
});
test('housing names and source links remain text/safe URLs, including local guide links', async t => {
  const f = await fixture(t), data = input(); data.stages[0]!.cityLabel = '<img src=x onerror=bad()>'; data.stages[0]!.source = 'javascript:bad()'; data.sources.push({ title: 'Bad', href: 'https://user:secret@bad.example' }); f.render(data);
  assert.equal(f.host.querySelector('img,script,a[href^="javascript:"],a[href*="secret"]'), null); assert.ok(f.host.querySelector('h4')!.textContent!.includes('<img')); assert.ok(f.host.querySelector('a[href="guide.html#rental-help"]'));
});
test('typed housing projection retains existing scenario amounts over all cities/types/durations/dates and locales', async () => {
  const modelContext = createContext();
  for (const name of ['guide-catalog', 'institution-data', 'college-data', 'school-fees', 'school-profiles', 'tuition-estimate', 'study-plan', 'route-budget', 'study-continuation', 'housing-data', 'work-explorer', 'work-guide', 'study-career', 'journey-plan', 'journey-housing']) runInContext(await readFile(new URL(`../assets/js/${name}.js`, import.meta.url), 'utf8'), modelContext);
  const models = modelContext as unknown as { JSGHousingData: { cities: string[] }; JSGJourneyHousing: { stage: (value: object) => Record<string, unknown> } };
  let checked = 0;
  for (const language of ['ru', 'en', 'jp']) for (const city of [...models.JSGHousingData.cities, 'Tsukuba']) for (const type of ['dorm', 'share', 'apartment']) for (const months of [1, 12, 24, 48, 72]) for (const start of ['2028-04', '2028-10', '']) {
    const original = models.JSGJourneyHousing.stage({ key: 'first', city, type, months, start, school: { name: 'ISI Japanese Language School' }, previousCity: 'Tokyo' }), before = JSON.stringify(original), data = input();
    const parsed = journeyHousingSchema.parse({ ...data, language, copy: labels.copies[language], design: labels.designs[language], stages: [{ ...original, cityLabel: city, fromLabel: 'Tokyo', basis: 'Planning reference', note: null }] });
    for (const key of housingCosts) assert.equal(parsed.stages[0]![key], original[key]); assert.equal(JSON.stringify(original), before); assert.equal(parsed.stages[0]!.start, original.start); assert.equal(parsed.stages[0]!.end, original.end); checked++;
  }
  assert.ok(checked >= 2000);
});
