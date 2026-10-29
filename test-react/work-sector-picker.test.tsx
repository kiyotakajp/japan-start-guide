import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { WorkSectorPicker, sectorChoiceSchema, sectorIds } from '../frontend/route/WorkSectorPicker';
import type { SectorChoiceData } from '../frontend/route/WorkSectorPicker';

const groups = [sectorIds.slice(0, 5), sectorIds.slice(5, 11), sectorIds.slice(11, 15), sectorIds.slice(15)];
const data = sectorChoiceSchema.parse({ intro: 'Read first', unknown: 'Undecided', selected: 'Selected', reviewed: 'Check availability', choose: 'Choose', official: 'Official source', groups: groups.map((ids, index) => ({ id: `group-${index}`, title: `Group ${index}`, items: ids.map(id => ({ id, title: id, example: `About ${id}`, flag: id === 'linen' ? 'Pending' : null, paragraphs: [{ text: `${id} requirements`, caution: id === 'linen' }], url: 'https://www.ssw.go.jp/en/about/visa/' })) })) });
async function fixture(t: TestContext) {
  const dom = new JSDOM('<div id="root"></div>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'HTMLDetailsElement', 'Event', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const host = w.document.getElementById('root')!, root = createRoot(host), chosen: string[] = [];
  const render = async (value: string, disabled = false, content: SectorChoiceData = data) => { await act(async () => root.render(<WorkSectorPicker data={content} value={value} disabled={disabled} onChoose={id => chosen.push(id)} />)); };
  t.after(() => { act(() => root.unmount()); dom.window.close(); });
  const toggle = (selector: string, open: boolean) => { const element = host.querySelector<HTMLDetailsElement>(selector)!; element.open = open; element.dispatchEvent(new w.Event('toggle')); return element; };
  return { host, w, chosen, render, toggle };
}
test('typed SSW IDs match the single checked-in catalogue, rather than a separate list of occupations', async () => {
  const context = createContext({}); runInContext(await readFile('assets/js/work-explorer.js', 'utf8'), context);
  const ids: unknown = runInContext('JSGWorkExplorer.sectors.map(field => field.id)', context);
  assert.deepEqual(JSON.parse(JSON.stringify(ids)), [...sectorIds]);
});
test('SSW groups and cards reconcile immediately, and inspection or translation never chooses a profession', async t => {
  const f = await fixture(t); await f.render('undecided');
  assert.equal(f.host.querySelectorAll('.work-field-group[open]').length, 0);
  await act(async () => {
    f.toggle('[data-work-option="group-0"]', true); f.toggle('[data-work-option="care"]', true);
    f.toggle('[data-work-option="cleaning"]', true);
    assert.equal(f.host.querySelectorAll('[data-work-option="group-0"] .work-explorer-card[open]').length, 1);
    f.toggle('[data-work-option="group-1"]', true);
    assert.equal(f.host.querySelectorAll('.work-field-group[open]').length, 1);
  });
  assert.equal(f.chosen.length, 0);
  await f.render('undecided', false, { ...data, intro: '説明', groups: data.groups.map(group => ({ ...group, title: `日本語 ${group.id}` })) });
  assert.equal(f.host.querySelector<HTMLDetailsElement>('[data-work-option="group-1"]')?.open, true); assert.equal(f.chosen.length, 0);
  await act(async () => f.host.querySelector<HTMLButtonElement>('[data-quiz-value="construction"]')!.click());
  assert.deepEqual(f.chosen, ['construction']);
  await f.render('construction'); assert.equal(f.host.querySelector('[data-work-option="construction"]')?.getAttribute('data-selected'), 'true');
});
test('saved SSW choice opens its own group, manual collapse survives refresh and disabled controls cannot choose', async t => {
  const f = await fixture(t); await f.render('driving');
  assert.equal(f.host.querySelector<HTMLDetailsElement>('[data-work-option="group-2"]')?.open, true);
  assert.equal(f.host.querySelector<HTMLDetailsElement>('[data-work-option="driving"]')?.open, true);
  await act(async () => f.toggle('[data-work-option="driving"]', false)); await f.render('driving');
  assert.equal(f.host.querySelector<HTMLDetailsElement>('[data-work-option="driving"]')?.open, false);
  await f.render('driving', true);
  await act(async () => { f.host.querySelector<HTMLButtonElement>('[data-quiz-value="care"]')!.click(); f.host.querySelector<HTMLButtonElement>('[data-quiz-value="undecided"]')!.click(); });
  assert.equal(f.chosen.length, 0);
  await f.render(''); assert.equal(f.host.querySelectorAll('[aria-pressed="true"]').length, 0);
});
test('SSW boundary rejects unsafe sources, duplicates and unknown fields; text is never executed as markup', async t => {
  const firstGroup = data.groups[0]!, first = firstGroup.items[0]!;
  for (const item of [{ ...first, id: 'made-up' }, { ...first, url: 'javascript:alert(1)' }, { ...first, url: 'https://user:pass@ssw.example/' }]) assert.equal(sectorChoiceSchema.safeParse({ ...data, groups: [{ ...firstGroup, items: [item] }] }).success, false);
  assert.equal(sectorChoiceSchema.safeParse({ ...data, groups: [firstGroup, firstGroup] }).success, false);
  const f = await fixture(t); await f.render('care', false, { ...data, groups: [{ ...firstGroup, items: [{ ...first, title: '<img src=x onerror=alert(1)>' }] }] });
  assert.equal(f.host.querySelector('img'), null); assert.ok(f.host.textContent?.includes('<img src=x'));
});
