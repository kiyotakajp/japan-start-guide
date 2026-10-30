import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { bindResultCatalogue, resultCatalogueFor, resultCatalogueRetired } from '../frontend/route/result-catalogue-binding';
import type { ResultCatalogueData } from '../frontend/route/result-catalogue';

const data = (): ResultCatalogueData => ({ title: 'Catalogue', intro: 'No automatic choice', open: 'Open', choose: 'Choose', selected: 'Selected', currency: 'Currency', cards: [{ id: 'language-10', title: 'Kyoto', meta: 'Kyoto', cost: 'Unknown', convert: false, note: 'Ask', reasons: [], href: null, selectable: true, photo: null }] });
test('shared catalogue binding preserves exact snapshots, validates patches atomically and rejects retired handles', () => {
  const dom = new JSDOM('<section></section>'), host = dom.window.document.querySelector('section')!; let paints = 0;
  const value = data(), before = structuredClone(value), calls: string[] = [];
  const c = bindResultCatalogue(host, value, { busy: () => false, onChoose: id => calls.push(id) }, { paint: () => { paints++; }, live: () => true, busy: () => false });
  try {
    assert.equal(resultCatalogueFor(host), c.binding); c.binding.fold('Details'); c.binding.view({ schoolLayout: true, selected: 'language-10', confirmed: true });
    const snapshot = c.snapshot(); assert.equal(snapshot.view.folded, true); assert.equal(snapshot.view.selected, 'language-10');
    assert.throws(() => c.binding.view({ busy: false, extra: true })); assert.throws(() => c.binding.comparison({ selected: ['bad'] }, () => {})); assert.deepEqual(c.snapshot().view, snapshot.view);
    c.snapshot().onChoose('not-a-card'); c.snapshot().onChoose('language-10'); assert.deepEqual(calls, ['language-10']); assert.deepEqual(value, before);
    c.retire(); c.retire(); snapshot.onChoose('language-10'); assert.equal(c.binding.view(null), false); assert.equal(c.binding.comparison(null, () => {}), false); assert.equal(resultCatalogueFor(host), null); assert.equal(resultCatalogueRetired(host), true); assert.equal(paints, 2);
    assert.throws(() => bindResultCatalogue(host, value, { busy: () => false, onChoose() {} }, { paint() {}, live: () => true, busy: () => false }));
  } finally { c.retire(); dom.window.close(); }
});
test('live comparison/choice actions respect both busy sources, membership, limits and inherited or detached locks', () => {
  const dom = new JSDOM('<fieldset><section></section></fieldset>'), host = dom.window.document.querySelector('section')!, fieldset = dom.window.document.querySelector('fieldset')!;
  let busy = false, feedbackBusy = false, live = true; const calls: string[] = [];
  const c = bindResultCatalogue(host, data(), { busy: () => busy, onChoose: id => calls.push(id) }, { paint() {}, live: () => live, busy: () => feedbackBusy });
  c.binding.comparison({ selected: [], available: ['language-10'], label: 'Compare' }, (id, checked) => calls.push(`${id}:${checked}`)); const snapshot = c.snapshot();
  const click = () => { snapshot.onChoose('language-10'); snapshot.onCompare('language-10', true); };
  try {
    busy = true; click(); busy = false; feedbackBusy = true; click(); assert.equal(c.snapshot().view.busy, true); feedbackBusy = false;
    c.binding.lock(true); click(); c.binding.lock(false); host.setAttribute('inert', ''); click(); host.removeAttribute('inert'); fieldset.disabled = true; click(); fieldset.disabled = false;
    live = false; click(); live = true; host.remove(); click(); fieldset.append(host); assert.equal(calls.length, 0);
    c.binding.comparison({ selected: ['language-0', 'language-1', 'language-2'], available: ['language-10'], label: 'Compare' }, () => assert.fail('Over limit'));
    snapshot.onCompare('language-10', true); snapshot.onCompare('language-99', false);
    c.binding.comparison({ selected: [], available: ['language-10'], label: 'Compare' }, (id, checked) => calls.push(`${id}:${checked}`)); click(); assert.deepEqual(calls, ['language-10', 'language-10:true']);
  } finally { c.retire(); dom.window.close(); }
});
