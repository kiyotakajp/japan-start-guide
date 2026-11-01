import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from '../test/helpers/study-budget-source.js';
import { createContext, runInContext } from 'node:vm';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { SchoolComparison } from '../frontend/route/SchoolComparison';
import { schoolComparisonSchema, comparisonCanChoose, comparisonReceiptSchema } from '../frontend/route/school-comparison';
import type { SchoolComparisonData, SchoolComparisonActions } from '../frontend/route/school-comparison';

const source = await readFile(new URL('../assets/js/school-compare.js', import.meta.url), 'utf8');
const context = createContext();
runInContext(`${source.slice(source.indexOf('    const copy ='), source.indexOf('    const expenseKeys ='))};globalThis.copies=copy;`, context);
const copies = context as unknown as { copies: Record<'ru' | 'en' | 'jp', SchoolComparisonData['copy']> };
function input() {
  const option = { id: 'isi-kyoto', campus: 'Kyoto', program: 'academic', schedules: { 24: [4] }, source: { url: 'https://school.example/fees', checked: '2026-09-06', scope: 'study', from: '2027-04', until: '2029-03' } };
  return schoolComparisonSchema.parse({ language: 'en', copy: copies.copies.en, city: 'Kyoto', start: '2027-04', months: 24, status: '', expanded: true, busy: false,
    available: [{ id: 'language-0', name: 'ISI Kyoto' }, { id: 'language-10', name: 'ARC Kyoto' }], selected: ['language-0', 'language-10'],
    expenses: ['rent', 'living', 'flight', 'setup', 'reserve'].map((key, index) => ({ key, value: [41000, 64000, 100000, 150000, 15][index], origin: 'routeValue', invalid: false })),
    cards: ['language-0', 'language-10'].map((id, index) => ({ id, name: index ? 'ARC Kyoto' : 'ISI Kyoto', summary: 'Exact campus conditions', programme: 'isi-kyoto', options: [option],
      quote: { status: 'available', option, total: 1890000, parts: [['tuition', 1890000]] }, calculation: { missing: [], budget: { total: 5359000, rentTotal: 984000, livingTotal: 1536000, contingency: 699000 } },
      facts: [{ key: 'requirements', text: 'Check with campus', source: 'https://school.example/conditions', checked: '2026-09-06' }], website: 'https://school.example', receipt: null })) });
}
async function fixture(t: TestContext) {
  const dom = new JSDOM('<main id="root"></main>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = await import('react-dom/client');
  const host = w.document.getElementById('root')!, root = createRoot(host), calls: string[] = [];
  const actions = { toggle: (id: string) => calls.push(id), expand: () => calls.push('expand'), choose: (id: string) => calls.push(`choose:${id}`), terms: () => calls.push('terms') };
  const render = (data: SchoolComparisonData) => act(() => root.render(<SchoolComparison data={data} actions={actions} />));
  t.after(() => { act(() => root.unmount()); w.close(); }); return { host, w, calls, render };
}
test('comparison boundary rejects stale identities/programmes and impossible quote amounts without mutation', () => {
  const value = input(), before = structuredClone(value); assert.deepEqual(schoolComparisonSchema.parse(value), value);
  for (const patch of [{ selected: ['language-0', 'language-0'] }, { selected: ['bad', 'language-10'] }, { expenses: [] }, { cards: [] }]) assert.equal(schoolComparisonSchema.safeParse({ ...value, ...patch }).success, false);
  const bad = structuredClone(value); bad.cards[0]!.programme = 'not-this-campus'; assert.equal(schoolComparisonSchema.safeParse(bad).success, false);
  const price = structuredClone(value); price.cards[0]!.calculation.budget!.total = -1; assert.equal(schoolComparisonSchema.safeParse(price).success, false); assert.deepEqual(value, before);
});
test('React keeps native programme/expense focus and school disclosures across budget and busy updates', async t => {
  const f = await fixture(t), value = input(); f.render(value); assert.deepEqual(f.calls, []);
  const details = f.host.querySelector('details')!, inputField = f.host.querySelector<HTMLInputElement>('[data-compare-focus="expense-rent"]')!; details.open = true; inputField.focus();
  value.expenses[0]!.value = '60000'; value.expenses[0]!.origin = 'ownValue'; value.busy = true; f.render(value);
  assert.equal(f.host.querySelector('details'), details); assert.equal(details.open, true); assert.equal(f.w.document.activeElement, inputField); assert.equal(inputField.value, '60000');
  assert.ok([...f.host.querySelectorAll<HTMLButtonElement>('[data-compare-choose]')].every(button => button.disabled)); assert.deepEqual(f.calls, []);
});
test('missing tuition is never free and invalid expenses prevent transferring a comparison', async t => {
  const f = await fixture(t), value = input(), card = value.cards[0]!;
  card.quote = { status: 'unsupported' }; card.options = []; card.programme = ''; card.calculation = { missing: ['tuition'], budget: null }; f.render(value);
  assert.equal(f.host.querySelector('.compare-total strong')!.textContent, '—'); assert.equal(comparisonCanChoose(card), true);
  card.calculation.missing.push('flight'); f.render(value); assert.equal(comparisonCanChoose(card), false); assert.equal(f.host.querySelector<HTMLButtonElement>('[data-compare-choose]')!.disabled, true);
});
test('reference fees remain visibly historical with the separate explicit school/invoice action', async t => {
  const f = await fixture(t), value = input(), card = value.cards[0]!, option = card.options[0]!; option.reference = true;
  card.quote = { status: 'reference', option, total: 1779000, parts: [['package', 1779000]] }; f.render(value);
  assert.match(f.host.querySelector('.compare-price dt')!.textContent!, /not a current quote/); assert.match(f.host.querySelector('.compare-explanation')!.textContent!, /2025/);
  assert.equal(f.host.querySelector('[data-compare-choose]')!.textContent, value.copy.chooseReference); assert.deepEqual(f.calls, []);
});
test('comparison text and sources are safe and currency events preserve the full displayed amount', async t => {
  const f = await fixture(t), value = input(); value.cards[0]!.name = '<img src=x onerror=bad()>'; value.cards[0]!.website = 'javascript:bad()'; value.cards[0]!.facts[0]!.source = 'https://user:password@bad.example'; f.render(value);
  assert.equal(f.host.querySelector('img,script,a[href^="javascript:"],a[href*="password"]'), null); assert.equal(f.host.querySelector('h4')!.textContent, value.cards[0]!.name);
  let detail: { text: string; trigger: HTMLElement } | null = null; f.w.addEventListener('jsg:convert-yen', event => { detail = (event as CustomEvent).detail; });
  const button = f.host.querySelector<HTMLButtonElement>('.compare-total .visitor-price')!; await act(async () => button.click()); assert.ok(detail); assert.match((detail as { text: string }).text, /5,359,000/); assert.deepEqual(f.calls, []);
});
test('all known campus receipts and comparison quotes cross the typed boundary without changing the fee model', async () => {
  const dom = new JSDOM('<main><section class="study-plan"></section></main>');
  const modelContext = createContext({ document: dom.window.document }), sources = ['guide-catalog', 'institution-data', 'college-data', 'school-fees', 'school-profiles', 'study-plan', 'tuition-estimate', 'school-compare'];
  for (const name of sources) runInContext(await readFile(new URL(`../assets/js/${name}.js`, import.meta.url), 'utf8'), modelContext);
  type School = { id: string; name: string };
  const models = modelContext as unknown as {
    JSGGuideCatalog: { schoolCities: (school: School) => string[] };
    JSGStudyPlan: { schools: (catalog: unknown) => School[] };
    JSGTuitionEstimate: { comparisonData: (school: School, city: string, months: number, language: string) => unknown };
    JSGSchoolCompare: { reset: () => void; mount: (result: Element, state: () => object, choose: () => void, language: string) => { update: () => void } };
    JSGRouteLanguages: { mountSchoolComparison: (_host: Element, actions: SchoolComparisonActions) => { active: () => boolean; update: (value: unknown) => void }; resultCatalogueFor: () => null };
  };
  let packet: SchoolComparisonData | null = null, actions: SchoolComparisonActions | null = null, receipts = 0, quotes = 0;
  models.JSGRouteLanguages = { mountSchoolComparison(_host, value) { actions = value; return { active: () => true, update(value) { packet = schoolComparisonSchema.parse(value); } }; }, resultCatalogueFor: () => null };
  const all = models.JSGStudyPlan.schools(models.JSGGuideCatalog);
  try {
    for (const language of ['ru', 'en', 'jp']) for (const school of all) for (const city of models.JSGGuideCatalog.schoolCities(school)) for (const months of [12, 18, 24]) {
      const raw = models.JSGTuitionEstimate.comparisonData(school, city, months, language), before = JSON.stringify(raw), parsed = comparisonReceiptSchema.safeParse(raw);
      assert.ok(parsed.success, `${school.id} ${city} ${months} ${language}: ${parsed.success ? '' : JSON.stringify(parsed.error.issues)}`); assert.equal(JSON.stringify(raw), before); receipts++;
    }
    for (const language of ['ru', 'en', 'jp']) for (const city of ['Kyoto', 'Tokyo', 'Osaka', 'Fukuoka', 'Hiroshima', 'Sendai']) {
      const local = all.filter(school => models.JSGGuideCatalog.schoolCities(school).includes(city)).slice(0, 3); if (local.length < 2) continue;
      models.JSGSchoolCompare.reset(); const state = { city, start: '2027-04', months: 24, rent: 41000, living: 64000, flight: 100000, setup: 150000, reserve: 15 };
      const result = dom.window.document.querySelector('main')!; for (const host of result.querySelectorAll('.school-compare')) host.remove();
      models.JSGSchoolCompare.mount(result, () => state, () => assert.fail('Inspection must not choose'), language);
      const currentActions = actions as unknown as SchoolComparisonActions;
      for (const school of local) currentActions.toggle(school.id, true); currentActions.expand();
      for (const school of local) { const current = packet as unknown as SchoolComparisonData; const card = current.cards.find(card => card.id === school.id)!;
        for (const option of card.options) { currentActions.programme(school.id, option.id); const updated = packet as unknown as SchoolComparisonData; assert.equal(updated.cards.find(card => card.id === school.id)!.programme, option.id); quotes++; }
      }
    }
    assert.ok(receipts >= 500); assert.ok(quotes >= 20);
  } finally { dom.window.close(); }
});
