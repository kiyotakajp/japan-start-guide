import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { PageShell } from '../frontend/PageShell';
import { HomePage } from '../frontend/pages/HomePage';
import { ServicesPage } from '../frontend/pages/ServicesPage';
import { PreferencesProvider } from '../frontend/lib/i18n';
import { GuidePage } from '../frontend/guide/GuidePage';
import { LazyPlanningPage } from '../frontend/guide/LazyPlanningPage';
import { LazyGuideArticle } from '../frontend/guide/LazyGuideArticle';
import { loadPlanningTool, type PlanningTool } from '../frontend/guide/planning-loaders';
import { plannerIds, plannerTitles, type PlannerId } from '../frontend/guide/planning-documents';
import { guides } from '../frontend/guide/content';

const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'https://guide.example/guide.html', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
const w = dom.window;
for (const key of ['window', 'document', 'Node', 'HTMLElement', 'HTMLInputElement', 'Event', 'MouseEvent', 'FormData', 'StorageEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: w.requestAnimationFrame.bind(w), cancelAnimationFrame: w.cancelAnimationFrame.bind(w) });
w.matchMedia = () => Object.assign(new w.EventTarget(), { matches: false, media: '', onchange: null, addListener() {}, removeListener() {} });
w.HTMLElement.prototype.scrollIntoView = function () {};
const { render, cleanup, fireEvent, act, waitFor } = await import('@testing-library/react');
const { hydrateRoot } = await import('react-dom/client');
const originalFetch = globalThis.fetch;
afterEach(() => { cleanup(); w.localStorage.clear(); w.history.replaceState(null, '', '/guide.html'); globalThis.fetch = originalFetch; });

const clientGuide = <PageShell page="guide"><GuidePage Planner={LazyPlanningPage} Article={LazyGuideArticle}/></PageShell>;
const go = async (id: string) => act(async () => { w.history.pushState(null, '', `/guide.html#${id}`); w.dispatchEvent(new w.HashChangeEvent('hashchange')); });

test('all 17 on-demand tools open, retain their headings and return to the catalogue', async () => {
  let requests = 0;
  globalThis.fetch = async () => { requests++; throw new Error('No automatic API requests'); };
  const view = render(clientGuide);
  for (const id of plannerIds) {
    await go(id);
    await waitFor(() => assert.ok(view.container.querySelector('#guide-planner-heading')), { timeout: 4000 });
    assert.equal(view.container.querySelector('#guide-planner-heading')?.textContent, plannerTitles[id].ru);
    assert.equal(w.document.activeElement?.id, 'guide-planner-heading');
    assert.equal(view.container.querySelectorAll('.guide-planner').length, 1);
    assert.equal(view.container.querySelector('[role="alert"]'), null, id);
    const definition = await loadPlanningTool(id);
    assert.match(definition.checked, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(view.container.querySelector('.planning-heading time')?.getAttribute('datetime'), definition.checked);
    await go('guides');
    assert.ok(view.getByRole('searchbox'));
    assert.equal(view.container.querySelector('.guide-planner'), null);
  }
  assert.equal(requests, 0, 'Opening guide tools must not send data or save anything');
});

test('all on-demand articles open, and search still reaches text inside reference articles', async () => {
  const view = render(clientGuide);
  fireEvent.change(view.getByRole('searchbox'), { target: { value: 'резюме' } });
  assert.ok(view.container.querySelector('[data-guide-card="resume"]'));
  for (const guide of guides) {
    await go(guide.id);
    await waitFor(() => assert.ok(view.container.querySelector('#guide-heading')), { timeout: 4000 });
    assert.equal(view.container.querySelector('#guide-heading')?.textContent, guide.title.ru);
    assert.equal(w.document.activeElement?.id, 'guide-heading');
    assert.ok(view.container.querySelector('.guide-reference-section'), guide.id);
    await go('guides');
  }
});

test('separate browser entries hydrate prerendered pages and direct links without mismatches', async () => {
  const pages = [
    { page: 'home', hash: '', content: <HomePage/> },
    { page: 'services', hash: '', content: <ServicesPage/> },
    { page: 'guide', hash: '#scholarships', content: <GuidePage Planner={LazyPlanningPage} Article={LazyGuideArticle}/> },
    { page: 'guide', hash: '#resume', content: <GuidePage Planner={LazyPlanningPage} Article={LazyGuideArticle}/> },
  ] as const;
  w.localStorage.setItem('siteLanguage', 'jp');
  w.localStorage.setItem('siteTheme', 'dark');
  for (const entry of pages) {
    w.history.replaceState(null, '', `/${entry.page === 'home' ? 'index' : entry.page}.html${entry.hash}`);
    const host = w.document.createElement('div');
    host.innerHTML = renderToString(<App page={entry.page}/>);
    w.document.body.append(host);
    const errors: unknown[] = [];
    let root!: ReturnType<typeof hydrateRoot>;
    await act(async () => { root = hydrateRoot(host, <StrictMode><PageShell page={entry.page}>{entry.content}</PageShell></StrictMode>, { onRecoverableError: error => errors.push(error) }); });
    if (entry.hash) await waitFor(() => assert.ok(host.querySelector(entry.hash === '#resume' ? '#guide-heading' : '#guide-planner-heading')));
    assert.deepEqual(errors, [], `${entry.page}${entry.hash}`);
    assert.equal(w.document.documentElement.lang, 'ja');
    assert.equal(w.document.documentElement.dataset.theme, 'dark');
    assert.equal(host.querySelectorAll('#siteMain').length, 1);
    act(() => root.unmount()); host.remove();
  }
});

test('a failed chunk can be retried without clearing saved data or leaving the guide', async () => {
  w.localStorage.setItem('saved-route-probe', 'keep this route');
  let attempts = 0;
  const load = async (): Promise<PlanningTool> => {
    if (++attempts === 1) throw new Error('Temporary network failure');
    return { Component: () => <p>Recovered content</p>, checked: '2026-10-25' };
  };
  const view = render(<PreferencesProvider><LazyPlanningPage id="documents-helper" load={load}/></PreferencesProvider>);
  assert.ok(await view.findByRole('alert'));
  assert.ok(view.getByRole('link', { name: /Все материалы/ }));
  fireEvent.click(view.getByRole('button', { name: 'Попробовать снова' }));
  assert.ok(await view.findByText('Recovered content'));
  assert.equal(attempts, 2);
  assert.equal(w.localStorage.getItem('saved-route-probe'), 'keep this route');
  assert.equal(view.queryByRole('alert'), null);
});

test('late responses from a previous tool cannot replace the currently selected tool', async () => {
  const resolvers = new Map<PlannerId, (tool: PlanningTool) => void>();
  const load = (id: PlannerId) => new Promise<PlanningTool>(resolve => resolvers.set(id, resolve));
  const view = render(<PreferencesProvider><LazyPlanningPage id="documents-helper" load={load}/></PreferencesProvider>);
  await act(async () => {});
  view.rerender(<PreferencesProvider><LazyPlanningPage id="urgent-help" load={load}/></PreferencesProvider>);
  await act(async () => { await Promise.resolve(); resolvers.get('urgent-help')!({ Component: () => <p>Current tool</p>, checked: '2026-10-25' }); });
  assert.ok(view.getByText('Current tool'));
  await act(async () => { resolvers.get('documents-helper')!({ Component: () => <p>Stale tool</p>, checked: '2026-10-25' }); });
  assert.equal(view.queryByText('Stale tool'), null);
  assert.ok(view.getByText('Current tool'));
});
