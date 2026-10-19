import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { PlanningArt } from '../frontend/guide/PlanningArt';
import { guideCopy } from '../frontend/guide/copy';
import { categories } from '../frontend/guide/content';
import { visaHubCopy } from '../frontend/guide/visa-taxonomy';
import { plannerIds, plannerTitles, filterPlannerIds } from '../frontend/guide/planning-documents';
import { planningPreviewCount, toolPreviews, toolKinds, toolThemes } from '../frontend/guide/planning-hub';

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://guide.example/guide.html', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
const w = dom.window;
for (const key of ['window', 'document', 'Node', 'HTMLElement', 'HTMLInputElement', 'Event', 'MouseEvent', 'FormData', 'StorageEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: w.requestAnimationFrame.bind(w), cancelAnimationFrame: w.cancelAnimationFrame.bind(w) });
w.matchMedia = () => Object.assign(new w.EventTarget(), { matches: false, media: '', onchange: null, addListener() {}, removeListener() {} });
w.HTMLElement.prototype.scrollIntoView = function () {};
const { render, cleanup, fireEvent } = await import('@testing-library/react');
const originalFetch = globalThis.fetch;
afterEach(() => { cleanup(); w.localStorage.clear(); w.history.replaceState(null, '', '/guide.html'); globalThis.fetch = originalFetch; });
const open = (id = 'guides') => { w.history.replaceState(null, '', `/guide.html#${id}`); return render(<App page="guide" />); };
const cards = (container: HTMLElement) => [...container.querySelectorAll<HTMLAnchorElement>('.planning-link')];

test('guide explains its purpose without a visa banner, while visas remain accessible through topics', () => {
  const view = open();
  for (const [lang, label] of [['ru', 'Русский'], ['en', 'English'], ['jp', '日本語']] as const) {
    fireEvent.click(view.getByRole('button', { name: label }));
    assert.equal(view.container.querySelector('.guide-hub-heading > div:first-child > p:last-child')?.textContent, guideCopy[lang].intro);
    assert.equal(view.container.querySelector('.guide-visa-callout'), null);
    assert.equal(view.container.querySelector('.guide-visa-hub'), null);
    fireEvent.click(view.getByRole('button', { name: categories.visa[lang] }));
    assert.ok(view.getByRole('heading', { name: visaHubCopy.title[lang] }));
    assert.ok(view.container.querySelectorAll('.guide-card').length > 0);
    fireEvent.click(view.getByRole('button', { name: guideCopy[lang].all }));
  }
  assert.match(guideCopy.ru.intro, /по учёбе, работе, переезду и жизни в Японии/);
  assert.match(guideCopy.ru.intro, /поиском/);
  assert.match(guideCopy.ru.intro, /Практические инструменты/);
});

test('every tool has complete localized preview copy and its own decorative vector', () => {
  assert.deepEqual(Object.keys(toolPreviews), [...plannerIds]);
  const images = [];
  for (const id of plannerIds) {
    const item = toolPreviews[id];
    for (const text of [item.description, item.action, toolKinds[item.kind], toolThemes[item.theme]]) for (const lang of ['ru', 'en', 'jp'] as const) assert.ok(text[lang].length > 0);
    const markup = renderToStaticMarkup(<PlanningArt id={id}/>);
    assert.match(markup, /aria-hidden="true"/);
    assert.match(markup, /focusable="false"/);
    assert.doesNotMatch(markup, /<image|<script|<foreignObject/);
    images.push(markup.replace(/data-art="[^"]+"/, ''));
  }
  assert.equal(new Set(images).size, plannerIds.length);
});

test('search and topics come first; six tools expand to all and collapse without hidden focus targets', () => {
  const view = open();
  const filters = view.container.querySelector('.guide-filters')!;
  const hub = view.container.querySelector('.planning-tools-section')!;
  assert.ok(filters.compareDocumentPosition(hub) & w.Node.DOCUMENT_POSITION_FOLLOWING);
  assert.equal(cards(view.container).length, planningPreviewCount);
  assert.equal(view.container.querySelector('a.planning-link[href="#income-abroad"]'), null);
  const toggle = view.getByRole('button', { name: `Все инструменты · ${plannerIds.length}` });
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(w.document.getElementById(toggle.getAttribute('aria-controls')!)?.className, 'planning-hub');
  toggle.focus(); fireEvent.click(toggle);
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  assert.deepEqual(cards(view.container).map(a => a.getAttribute('href')), plannerIds.map(id => `#${id}`));
  fireEvent.click(toggle);
  assert.equal(cards(view.container).length, planningPreviewCount);
  assert.equal(w.document.activeElement, toggle);
  assert.ok(view.container.querySelectorAll('.guide-card').length > 0);
});

test('search finds a tool outside the preview and clearing search restores the compact view', () => {
  const view = open();
  fireEvent.click(view.getByRole('button', { name: `Все инструменты · ${plannerIds.length}` }));
  fireEvent.change(view.getByRole('searchbox'), { target: { value: 'NERV' } });
  assert.deepEqual(cards(view.container).map(a => a.getAttribute('href')), ['#arrival-apps']);
  assert.equal(view.container.querySelector('.planning-hub-toggle'), null);
  assert.ok(view.getByRole('link', { name: plannerTitles['arrival-apps'].ru }));
  fireEvent.change(view.getByRole('searchbox'), { target: { value: '<script>' } });
  assert.equal(cards(view.container).length, 0);
  assert.equal(view.container.querySelector('.planning-tools-section'), null);
  fireEvent.change(view.getByRole('searchbox'), { target: { value: '' } });
  assert.equal(cards(view.container).length, planningPreviewCount);
  assert.equal(view.getByRole('button', { name: `Все инструменты · ${plannerIds.length}` }).getAttribute('aria-expanded'), 'false');
});

test('category filtering and direct category links show every match, not just the first six', () => {
  const view = open('life');
  assert.deepEqual(cards(view.container).map(a => a.getAttribute('href')), filterPlannerIds('', 'practical').map(id => `#${id}`));
  assert.ok(cards(view.container).length > planningPreviewCount);
  assert.equal(view.container.querySelector('.planning-hub-toggle'), null);
  fireEvent.click(view.getByRole('button', { name: 'Все темы' }));
  assert.equal(cards(view.container).length, planningPreviewCount);
  fireEvent.click(view.getByRole('button', { name: 'Работа' }));
  assert.deepEqual(cards(view.container).map(a => a.getAttribute('href')), filterPlannerIds('', 'work').map(id => `#${id}`));
});

test('expanded cards keep state across languages with descriptive accessible links and no account writes', () => {
  let requests = 0;
  globalThis.fetch = async () => { requests++; throw new Error('No automatic request from discovery UI'); };
  const view = open();
  fireEvent.click(view.getByRole('button', { name: `Все инструменты · ${plannerIds.length}` }));
  for (const [lang, label] of [['ru', 'Русский'], ['en', 'English'], ['jp', '日本語']] as const) {
    fireEvent.click(view.getByRole('button', { name: label }));
    assert.equal(cards(view.container).length, plannerIds.length);
    assert.equal(view.container.querySelector('.planning-hub-toggle')?.getAttribute('aria-expanded'), 'true');
    for (const id of plannerIds) {
      const link = view.getByRole('link', { name: plannerTitles[id][lang] });
      assert.equal(link.getAttribute('href'), `#${id}`);
      assert.equal(w.document.getElementById(link.getAttribute('aria-describedby')!)?.textContent, toolPreviews[id].description[lang]);
      assert.equal(link.querySelector('button,input,a'), null);
    }
    const ids = [...view.container.querySelectorAll('[id]')].map(e => e.id);
    assert.equal(ids.length, new Set(ids).size);
  }
  assert.equal(requests, 0);
});
