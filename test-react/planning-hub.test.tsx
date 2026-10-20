import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { PlanningArt } from '../frontend/guide/PlanningArt';
import { guideCopy, guideDiscoveryCopy } from '../frontend/guide/copy';
import { categories, filterGuides, guides } from '../frontend/guide/content';
import { visaHubCopy } from '../frontend/guide/visa-taxonomy';
import { plannerIds, plannerTitles, filterPlannerIds } from '../frontend/guide/planning-documents';
import { planningPreviewCount, planningMobilePreviewCount, toolPreviews, toolKinds, toolThemes } from '../frontend/guide/planning-hub';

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

test('mobile CSS shows three cards before hydration; desktop shows six and explicit expansion shows all', async () => {
  const css = await readFile('frontend/guide/planning-hub.css', 'utf8');
  // JSDOM does not evaluate viewport media queries. Apply the actual matching rules for this CSS contract test.
  const parsed = new JSDOM(`<style>${css}</style>`, { virtualConsole: new VirtualConsole() });
  const rules = [...parsed.window.document.styleSheets[0]!.cssRules];
  const style = w.document.createElement('style');
  const setWidth = (width: number) => {
    style.textContent = rules.flatMap(rule => {
      if (rule.type === 1) return [rule.cssText];
      if (rule.type !== 4) return [];
      const media = rule as CSSMediaRule;
      const max = /^\(max-width:\s*(\d+)px\)$/.exec(media.conditionText);
      return max && width <= Number(max[1]) ? [...media.cssRules].map(item => item.cssText) : [];
    }).join('\n');
  };
  w.document.head.append(style);
  try {
    const ssr = new JSDOM(renderToStaticMarkup(<App page="guide"/>));
    const initialCards = ssr.window.document.querySelectorAll('.planning-hub[data-preview-collapsed="true"] .planning-link:not(.planning-mobile-extra)');
    assert.equal(initialCards.length, planningMobilePreviewCount, 'Server markup already identifies the mobile preview');
    ssr.window.close();
    const view = open();
    const visible = () => cards(view.container).filter(card => w.getComputedStyle(card).display !== 'none');
    for (const width of [320, 390, 620, 621, 1024, 1440]) {
      setWidth(width);
      assert.equal(visible().length, width <= 620 ? planningMobilePreviewCount : planningPreviewCount);
      const counter = view.container.querySelector(width <= 620 ? '.planning-preview-mobile' : '.planning-preview-desktop')!;
      assert.notEqual(w.getComputedStyle(counter).display, 'none');
      assert.match(counter.textContent!, new RegExp(`Показано ${visible().length} из ${plannerIds.length}`));
    }
    setWidth(390);
    const toggle = view.getByRole('button', { name: `Все инструменты · ${plannerIds.length}` });
    toggle.focus(); fireEvent.click(toggle);
    assert.equal(visible().length, plannerIds.length);
    setWidth(1440); assert.equal(visible().length, plannerIds.length);
    setWidth(390); assert.equal(visible().length, plannerIds.length);
    fireEvent.click(toggle);
    assert.equal(visible().length, planningMobilePreviewCount);
    assert.equal(w.document.activeElement, toggle);
    assert.equal(view.queryByRole('link', { name: plannerTitles['after-school'].ru }), null, 'Collapsed extra cards leave the accessibility tree');
    fireEvent.click(view.getByRole('button', { name: categories.practical.ru }));
    assert.equal(visible().length, filterPlannerIds('', 'practical').length, 'Topic results are not truncated on mobile');
    fireEvent.click(view.getByRole('button', { name: 'Все темы' }));
    assert.equal(visible().length, planningMobilePreviewCount);
    fireEvent.change(view.getByRole('searchbox'), { target: { value: 'NERV' } });
    assert.equal(visible().length, filterPlannerIds('NERV', 'all').length, 'Search can find a tool beyond the preview');
  } finally { style.remove(); parsed.window.close(); }
});

test('article and tool totals remain separate in each language, category and search state', () => {
  const view = open();
  for (const [lang, label] of [['ru', 'Русский'], ['en', 'English'], ['jp', '日本語']] as const) {
    fireEvent.click(view.getByRole('button', { name: label }));
    const copy = guideDiscoveryCopy[lang];
    const assertCounts = (articles: number, tools: number) => {
      assert.equal(view.container.querySelector('.guide-article-count')?.textContent, `${copy.articleCount} ${articles}`);
      assert.equal(view.container.querySelector('.guide-tool-count')?.textContent, `${copy.toolCount} ${tools}`);
      assert.equal(!!view.queryByRole('button', { name: copy.jump }), articles > 0 && tools > 0);
    };
    assertCounts(guides.length, plannerIds.length);
    fireEvent.click(view.getByRole('button', { name: categories.work[lang] }));
    assertCounts(filterGuides('', 'work', lang).length, filterPlannerIds('', 'work').length);
    fireEvent.click(view.getByRole('button', { name: guideCopy[lang].all }));
    for (const query of ['NERV', 'xyz-no-such-guide-12345']) {
      fireEvent.change(view.getByRole('searchbox'), { target: { value: query } });
      assertCounts(filterGuides(query, 'all', lang).length, filterPlannerIds(query, 'all').length);
    }
    assert.equal(view.container.querySelector('#guide-articles-title'), null);
    fireEvent.click(view.getAllByRole('button', { name: guideCopy[lang].reset })[0]!);
    assertCounts(guides.length, plannerIds.length);
  }
});

test('skip to articles moves focus and scrolls without resetting the topic, query or URL', () => {
  const view = open('life');
  fireEvent.change(view.getByRole('searchbox'), { target: { value: 'Япони' } });
  const button = view.getByRole('button', { name: guideDiscoveryCopy.ru.jump });
  const heading = w.document.getElementById(button.getAttribute('aria-controls')!)!;
  const hub = view.container.querySelector('.planning-tools-section')!;
  assert.ok(button.compareDocumentPosition(hub) & w.Node.DOCUMENT_POSITION_FOLLOWING);
  let scrolled = false;
  heading.scrollIntoView = () => { scrolled = true; };
  const url = w.location.href;
  fireEvent.click(button);
  assert.equal(w.document.activeElement, heading);
  assert.equal(scrolled, true);
  assert.equal(w.location.href, url);
  assert.equal((view.getByRole('searchbox') as HTMLInputElement).value, 'Япони');
  assert.equal(view.getByRole('button', { name: categories.practical.ru }).getAttribute('aria-pressed'), 'true');
});
