import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { categories, filterGuides, guideIds, searchGuides } from '../frontend/guide/content';
import { filterPlannerIds, plannerIds, searchPlannerIds } from '../frontend/guide/planning-documents';
import { guideCopy } from '../frontend/guide/copy';
import { createSearchDocument, normalizeSearch, searchCopy, searchEntries, searchTerms, searchTopics, singleTypo, suggestedSearchTopics } from '../frontend/guide/search-model';

test('curated aliases target existing materials, and suggested topic queries have results in every language', () => {
  assert.equal(new Set(searchTopics.map(topic => topic.id)).size, searchTopics.length);
  for (const topic of searchTopics) {
    assert.ok(topic.aliases.length);
    for (const id of topic.articles) assert.ok(guideIds.includes(id));
    for (const id of topic.tools) assert.ok(plannerIds.includes(id));
    for (const lang of ['ru', 'en', 'jp'] as const) {
      assert.ok(topic.title[lang].trim());
      assert.ok(filterGuides(topic.query[lang], 'all', lang).length + filterPlannerIds(topic.query[lang], 'all').length > 0, `${topic.id}/${lang}`);
    }
  }
});

test('aliases find the intended article or tool without fuzzy matching in all languages', () => {
  for (const lang of ['ru', 'en', 'jp'] as const) {
    for (const query of ['медстраховка', 'МЕДСТРАХОВКУ', 'hoken', '健康保険']) {
      assert.equal(searchGuides(query, 'all', lang)[0]!.item.id, 'insurance-pension');
      assert.equal(searchGuides(query, 'all', lang)[0]!.typo, false);
    }
    assert.ok(filterGuides('рирэкисё', 'all', lang).some(guide => guide.id === 'resume'));
    assert.ok(filterGuides('зайрю', 'all', lang).some(guide => guide.id === 'visa-resident-rules'));
  }
  for (const query of ['арубайто', 'арбайто', 'baito', 'バイト']) {
    assert.ok(searchPlannerIds(query, 'work').some(hit => hit.item === 'student-work' && !hit.typo));
  }
});

test('one edit or adjacent swap is tolerated only for longer alphabetic words', () => {
  for (const [query, word] of [['страхвка', 'страховка'], ['страаховка', 'страховка'], ['медстрахофка', 'медстраховка'], ['кваритра', 'квартира']]) assert.equal(singleTypo(query!, word!), true);
  for (const [query, word] of [['N2', 'N1'], ['COF', 'COE'], ['7000000', '6000000'], ['保健', '保険'], ['tax', 'taxi'], ['страхффка', 'страховка']]) assert.equal(singleTypo(query!, word!), false);
  assert.equal(searchGuides('страхвка', 'all', 'ru')[0]!.item.id, 'insurance-pension');
  assert.equal(searchGuides('страхвка', 'all', 'ru')[0]!.typo, true);
  assert.equal(searchPlannerIds('кваритра', 'all')[0]!.item, 'rental-help');
  assert.ok(filterPlannerIds('стипендиия', 'all').includes('scholarships'));
  assert.equal(suggestedSearchTopics('медстрахофк')[0]!.id, 'insurance');
});

test('exact matches win, all query terms must match, and filters are never silently broadened', () => {
  const docs = [
    { id: 1, index: createSearchDocument('Страховка', 'Страховка N1 COE 7000000', 'articles', 'jlpt') },
    { id: 2, index: createSearchDocument('Страховки', 'Страховки', 'articles', 'jlpt') },
  ];
  assert.deepEqual(searchEntries('страховка', docs, doc => doc.index).map(hit => hit.item.id), [1]);
  for (const query of ['N2', 'COF', '6000000', 'страхвка жираф']) assert.equal(searchEntries(query, docs, doc => doc.index).length, 0);
  assert.deepEqual(filterGuides('банк SIM', 'arrival', 'ru').map(guide => guide.id), ['daily-life']);
  assert.deepEqual(filterGuides('медстраховка', 'language', 'ru'), []);
  assert.deepEqual(filterPlannerIds('арубайто', 'visa', 'family'), []);
  assert.deepEqual(filterGuides('visa-family', 'visa', 'ru', 'family').map(guide => guide.visaTopic), ['family']);
  assert.deepEqual(filterGuides('visa-family', 'visa', 'ru', 'work'), []);
  assert.equal(normalizeSearch('ＪＬＰＴ жильё'), 'jlpt жилье');
  assert.deepEqual(filterGuides('ＪＬＰＴ', 'all', 'ru'), filterGuides('JLPT', 'all', 'ru'));
  assert.ok(filterGuides('страховка?', 'all', 'ru').length > 0);
});

test('hostile, symbol-only and oversized queries stay bounded and cannot turn into a match-all search', () => {
  for (const query of ['<script>', '<img src=x onerror=alert(1)>', '!!!', 'x'.repeat(161)]) {
    assert.equal(searchTerms(query), null);
    assert.deepEqual(filterGuides(query, 'all', 'ru'), []);
    assert.deepEqual(filterPlannerIds(query, 'all'), []);
  }
  assert.deepEqual(filterGuides('__proto__', 'all', 'ru'), []);
  assert.deepEqual(searchTerms(' \t '), []);
  assert.equal(filterGuides('', 'all', 'ru').length, guideIds.length);
});

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://guide.example/guide.html', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
const w = dom.window;
for (const key of ['window', 'document', 'Node', 'HTMLElement', 'HTMLInputElement', 'Event', 'MouseEvent', 'FormData', 'StorageEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: w.requestAnimationFrame.bind(w), cancelAnimationFrame: w.cancelAnimationFrame.bind(w) });
w.matchMedia = () => Object.assign(new w.EventTarget(), { matches: false, media: '', onchange: null, addListener() {}, removeListener() {} });
w.HTMLElement.prototype.scrollIntoView = function () {};
const { render, cleanup, fireEvent, within } = await import('@testing-library/react');
const originalFetch = globalThis.fetch;
afterEach(() => { cleanup(); w.localStorage.clear(); w.history.replaceState(null, '', '/guide.html'); globalThis.fetch = originalFetch; });

test('UI explains fuzzy matches, keeps the typed query and updates separate totals without sending or storing searches', () => {
  let requests = 0;
  globalThis.fetch = async () => { requests++; throw new Error('Search must stay local'); };
  const view = render(<App page="guide"/>);
  const input = view.getByRole('searchbox') as HTMLInputElement;
  const beforeStorage = JSON.stringify({ ...w.localStorage });
  fireEvent.change(input, { target: { value: 'страхвка' } });
  assert.equal(input.value, 'страхвка');
  assert.equal(input.getAttribute('aria-describedby'), 'guide-search-similar');
  assert.ok(view.getByText(searchCopy.ru.similar));
  assert.equal(view.container.querySelector('.guide-article-count')?.textContent, `Статей: ${filterGuides('страхвка', 'all', 'ru').length}`);
  assert.equal(view.container.querySelector('.guide-tool-count')?.textContent, `Инструментов: ${filterPlannerIds('страхвка', 'all').length}`);
  fireEvent.change(input, { target: { value: 'медстраховка' } });
  assert.equal(view.container.querySelector('#guide-search-similar'), null);
  assert.equal(input.hasAttribute('aria-describedby'), false);
  assert.equal(view.container.querySelector('.guide-card')?.getAttribute('href'), 'guide.html#insurance-pension');
  assert.equal(requests, 0);
  assert.equal(JSON.stringify({ ...w.localStorage }), beforeStorage);
});

test('a no-result topic offers a deliberate all-topics search without clearing the query', () => {
  w.history.replaceState(null, '', '/guide.html#visas/family');
  const view = render(<App page="guide"/>);
  const input = view.getByRole('searchbox') as HTMLInputElement;
  fireEvent.change(input, { target: { value: 'арубайто' } });
  assert.equal(view.container.querySelectorAll('.guide-card,.planning-link').length, 0);
  assert.equal(w.location.hash, '#visas/family');
  fireEvent.click(view.getByRole('button', { name: /^Искать во всех темах/ }));
  assert.equal(input.value, 'арубайто');
  assert.equal(view.getByRole('button', { name: 'Все темы' }).getAttribute('aria-pressed'), 'true');
  assert.ok(view.container.querySelector('.planning-link[href="#student-work"]'));
  assert.equal(w.document.activeElement, input);
  assert.equal(w.location.hash, '#guides');
});

test('empty state offers at most three valid translated suggestions and applies them within the selected topic', () => {
  const view = render(<App page="guide"/>);
  const input = view.getByRole('searchbox') as HTMLInputElement;
  for (const [lang, label] of [['ru', 'Русский'], ['en', 'English'], ['jp', '日本語']] as const) {
    fireEvent.click(view.getByRole('button', { name: label }));
    fireEvent.click(view.getByRole('button', { name: categories.language[lang] }));
    fireEvent.change(input, { target: { value: 'xyzunknown987' } });
    const group = view.getByRole('group', { name: searchCopy[lang].suggestions });
    const buttons = within(group).getAllByRole('button');
    assert.ok(buttons.length > 0 && buttons.length <= 3);
    fireEvent.click(buttons[0]!);
    assert.ok(view.container.querySelectorAll('.guide-card,.planning-link').length > 0);
    assert.equal(view.getByRole('button', { name: categories.language[lang] }).getAttribute('aria-pressed'), 'true');
    assert.equal(w.document.activeElement, input);
    fireEvent.click(view.getAllByRole('button', { name: guideCopy[lang].reset })[0]!);
  }
});

test('a severe misspelling offers a related topic and malicious input never becomes HTML', () => {
  const view = render(<App page="guide"/>);
  const input = view.getByRole('searchbox');
  fireEvent.change(input, { target: { value: 'медстрахофк' } });
  const group = view.getByRole('group', { name: searchCopy.ru.suggestions });
  assert.match(within(group).getAllByRole('button')[0]!.textContent!, /Медицинская страховка/);
  fireEvent.click(within(group).getByRole('button', { name: /Медицинская страховка/ }));
  assert.ok(view.container.querySelector('[data-guide-card="insurance-pension"]'));
  fireEvent.change(input, { target: { value: '<img src=x onerror=alert(1)>' } });
  assert.equal(view.container.querySelector('img[src="x"],script'), null);
  assert.equal(view.container.querySelectorAll('.guide-card,.planning-link').length, 0);
});
