import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
import { act } from 'react';
import { JSDOM } from 'jsdom';
import { TuitionReceipt } from '../frontend/route/TuitionReceipt';
import { tuitionReceiptSchema, receiptPhoto } from '../frontend/route/tuition-receipt';
import type { TuitionReceiptData, TuitionReceiptView } from '../frontend/route/tuition-receipt';

const context = createContext();
for (const file of ['guide-catalog', 'institution-data', 'college-data', 'school-fees', 'school-profiles', 'tuition-estimate']) runInContext(await readFile(new URL(`../assets/js/${file}.js`, import.meta.url), 'utf8'), context);
type School = { name: string };
const models = context as unknown as {
  JSGGuideCatalog: { study: Record<'language' | 'college' | 'university', { institutions: School[] }>; schoolCities: (school: School) => string[] };
  JSGTuitionEstimate: { receiptData: (school: School | null, city: string, months: number, language: string, state?: object) => unknown; get: (name: string, city: string, months: number) => { status: string; high?: number; low?: number } };
  JSGSchoolFees: { quote: (name: string, state: object) => { status: string; total?: number; low?: number } };
};
const school = (name = 'ARC Tokyo Japanese Language School') => models.JSGGuideCatalog.study.language.institutions.find(school => school.name === name)!;
const input = (language = 'en', months = 24) => tuitionReceiptSchema.parse(models.JSGTuitionEstimate.receiptData(school(), 'Kyoto', months, language));
const plain: TuitionReceiptView = { mode: 'plain', foldLabel: '', photo: null };
async function fixture(t: TestContext) {
  const dom = new JSDOM('<main id="root"></main>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }); const { createRoot } = await import('react-dom/client');
  const host = w.document.getElementById('root')!, root = createRoot(host), art: boolean[] = [], onArt = (value: boolean) => art.push(value);
  const render = (data: TuitionReceiptData, view = plain) => act(() => root.render(<TuitionReceipt key={`${data.school?.name}::${data.school?.city}::${view.photo?.src ?? ''}`} data={data} view={view} onArt={onArt} />));
  t.after(() => { act(() => root.unmount()); w.close(); }); return { host, w, art, render };
}
test('receipt boundary rejects inverted/negative amounts, malformed statuses and duplicate evidence', () => {
  const data = input(), before = structuredClone(data); assert.deepEqual(tuitionReceiptSchema.parse(data), data);
  for (const estimate of [{ status: 'estimate', low: 100, high: 50, items: [] }, { status: 'estimate', low: -1, high: 10, items: [] }, { status: 'free' }]) assert.equal(tuitionReceiptSchema.safeParse({ ...data, receipt: { ...data.receipt, estimate } }).success, false);
  assert.ok(data.facts); data.facts.sections.push(data.facts.sections[0]!); assert.equal(tuitionReceiptSchema.safeParse(data).success, false); assert.equal(before.facts!.sections.length, 5);
});
test('all known school/campus/duration/locales retain exact lookup values, caveats and no mutation', () => {
  let checked = 0;
  for (const language of ['ru', 'en', 'jp']) for (const type of ['language', 'college', 'university'] as const) for (const item of models.JSGGuideCatalog.study[type].institutions) for (const city of models.JSGGuideCatalog.schoolCities(item)) for (const months of [12, 15, 18, 21, 24, 48]) {
    const raw = models.JSGTuitionEstimate.receiptData(item, city, months, language), before = JSON.stringify(raw), data = tuitionReceiptSchema.parse(raw), estimate = models.JSGTuitionEstimate.get(item.name, city, months);
    assert.equal(data.school!.city, city); assert.equal(data.receipt.estimate.status, estimate.status); assert.equal(JSON.stringify(raw), before);
    if (data.receipt.estimate.status === 'estimate') { assert.equal(data.receipt.estimate.high, estimate.high); assert.equal(data.receipt.estimate.low, estimate.low); }
    else assert.equal(data.facts?.sections.some(section => section.key === 'fees') ?? false, false);
    checked++;
  }
  assert.ok(checked >= 1000);
});
test('only the exact selected current programme can replace the generic reference range', () => {
  const state = { city: 'Kyoto', months: 24, start: '2027-04', feeOption: 'arc-kyoto' }, quote = models.JSGSchoolFees.quote(school().name, state);
  assert.equal(quote.status, 'available'); const exact = tuitionReceiptSchema.parse(models.JSGTuitionEstimate.receiptData(school(), 'Kyoto', 24, 'en', state));
  assert.equal(exact.receipt.estimate.status, 'estimate'); if (exact.receipt.estimate.status === 'estimate') assert.equal(exact.receipt.estimate.high, quote.total);
  for (const patch of [{ city: 'Tokyo' }, { months: 18 }, { start: '2035-04' }, { feeOption: 'not-this-campus' }]) {
    const reference = tuitionReceiptSchema.parse(models.JSGTuitionEstimate.receiptData(school(), 'Kyoto', 24, 'en', { ...state, ...patch })); assert.equal(reference.receipt.estimate.status, 'estimate');
    if (reference.receipt.estimate.status === 'estimate') assert.equal(reference.receipt.estimate.high, models.JSGTuitionEstimate.get(school().name, 'Kyoto', 24).high);
  }
});
test('native receipt disclosures and currency-button focus survive updates without changing money', async t => {
  const f = await fixture(t), data = input(); f.render(data, { ...plain, mode: 'folded', foldLabel: 'Details' });
  const details = [...f.host.querySelectorAll('details')], button = f.host.querySelector<HTMLButtonElement>('.visitor-price')!; details.forEach(detail => detail.open = true); button.focus();
  f.render({ ...data, language: 'jp' }, { ...plain, mode: 'folded', foldLabel: '内訳' });
  assert.ok(details.every(detail => detail.isConnected && detail.open)); assert.equal(f.w.document.activeElement, button); assert.match(button.textContent!, /別の通貨/);
});
test('missing school/price remains explicit and compact dates retain every price limitation without duplicate sources', async t => {
  const f = await fixture(t); f.render(tuitionReceiptSchema.parse(models.JSGTuitionEstimate.receiptData(null, '', 12, 'en'))); assert.equal(f.host.querySelector('h3,strong,a'), null);
  const unknown = tuitionReceiptSchema.parse(models.JSGTuitionEstimate.receiptData(school(), 'Kyoto', 15, 'en')); f.render(unknown); assert.equal(f.host.querySelector('.tuition-amount'), null); assert.equal(f.host.querySelector('a')!.href, unknown.receipt.website);
  const minsai = tuitionReceiptSchema.parse(models.JSGTuitionEstimate.receiptData(school('Kyoto Minsai Japanese Language School'), 'Kyoto', 12, 'en')); f.render(minsai); const caveats = [...f.host.querySelectorAll('.tuition-important,.tuition-caution')].map(node => node.textContent);
  f.render(minsai, { ...plain, mode: 'dates' }); assert.equal(f.host.querySelector('details,a'), null); assert.ok(f.host.querySelector('.dates-receipt-body')); for (const text of caveats) assert.ok(f.host.textContent.includes(text!));
});
test('date photographs must match the exact campus, retain credits and hide immediately on error', async t => {
  const f = await fixture(t), data = input(), request = { school: school().name, city: 'Kyoto', label: 'Photo source', media: { src: 'assets/images/schools/123abc.jpg', alt: 'Kyoto', source: 'https://school.example/photo', author: 'Author', license: 'CC BY', licenseUrl: 'https://creativecommons.org/licenses/by/4.0/' } };
  const photo = receiptPhoto(request, data); assert.ok(photo); assert.equal(receiptPhoto({ ...request, city: 'Tokyo' }, data), null); assert.equal(receiptPhoto({ ...request, media: { ...request.media, src: 'https://other.example/photo.jpg' } }, data), null);
  f.render(data, { ...plain, mode: 'dates', photo }); assert.equal(f.host.querySelector('figcaption')!.textContent, 'Author ↗ · CC BY'); await act(async () => f.host.querySelector('img')!.dispatchEvent(new f.w.Event('error'))); assert.equal(f.host.querySelector<HTMLElement>('figure')!.hidden, true); assert.equal(f.art.at(-1), false);
});
test('receipt text/URLs are safe and explicit-zero ranges convert in full without choosing anything', async t => {
  const f = await fixture(t), data = input(); data.receipt.name = '<script>bad()</script>'; data.receipt.website = 'javascript:bad()'; data.receipt.estimate = { status: 'estimate', low: 0, high: 123456, items: [] }; data.facts!.extra = ['https://user:secret@bad.example', 'javascript:bad()']; f.render(data);
  assert.equal(f.host.querySelector('script,img,a[href^="javascript:"],a[href*="secret"]'), null); assert.equal(f.host.querySelector('h3')!.textContent, data.receipt.name);
  const events: { text: string }[] = []; f.w.addEventListener('jsg:convert-yen', event => events.push((event as CustomEvent).detail)); await act(async () => f.host.querySelector<HTMLButtonElement>('.visitor-price')!.click()); assert.equal(events.length, 1); assert.match(events[0]!.text, /0.*123,456/);
});
