import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM, VirtualConsole } from 'jsdom';
import { renderToString } from 'react-dom/server';
import { App } from '../frontend/App';
import { categories, filterGuides, guideIds, guides, isGuideId } from '../frontend/guide/content';
import { guideCopy } from '../frontend/guide/copy';
import { saveGuide } from '../frontend/guide/save';

const dom = new JSDOM('<!doctype html><html><head><title></title></head><body></body></html>', { url: 'https://guide.example/guide.html', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
const w = dom.window;
for (const key of ['window', 'document', 'Node', 'HTMLElement', 'HTMLInputElement', 'Event', 'MouseEvent', 'FormData', 'StorageEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: w.requestAnimationFrame.bind(w), cancelAnimationFrame: w.cancelAnimationFrame.bind(w) });
w.matchMedia = () => Object.assign(new w.EventTarget(), { matches: false, media: '', onchange: null, addListener() {}, removeListener() {} });
w.HTMLElement.prototype.scrollIntoView = function () {};
const { render, cleanup, fireEvent, act } = await import('@testing-library/react');
const { hydrateRoot } = await import('react-dom/client');
const originalFetch = globalThis.fetch;
afterEach(() => { cleanup(); w.localStorage.clear(); w.history.replaceState(null, '', '/guide.html'); globalThis.fetch = originalFetch; });
const go = async (hash: string) => act(async () => { w.history.pushState(null, '', `/guide.html#${hash}`); w.dispatchEvent(new w.HashChangeEvent('hashchange')); });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('six guides have distinct IDs, complete localized copy, assets, dates and official sources', async () => {
  assert.deepEqual(guides.map(g => g.id), [...guideIds]);
  for (const guide of guides) {
    assert.match(guide.checked, /^\d{4}-\d{2}-\d{2}$/);
    await readFile(guide.image);
    assert.ok(categories[guide.category]);
    assert.equal(guide.steps.length, 3);
    for (const language of ['ru', 'en', 'jp'] as const) {
      for (const field of [guide.title, guide.summary, guide.audience, guide.caution, guide.detail.title, guide.detail.text, ...guide.steps.flatMap(step => [step.title, step.text])]) assert.ok(field[language].trim().length > 0);
    }
    for (const id of guide.related) { assert.ok(isGuideId(id)); assert.notEqual(id, guide.id); }
    for (const source of guide.sources) {
      const url = new URL(source.url);
      assert.equal(url.protocol, 'https:');
      assert.ok(['www.studyinjapan.go.jp', 'www.jlpt.jp', 'www.jasso.go.jp', 'www.mofa.go.jp', 'www.moj.go.jp', 'www.fsa.go.jp'].includes(url.hostname));
    }
  }
});

test('guide artwork is unique per topic, lightweight and displayed without cropping', async () => {
  const manifest = JSON.parse(await readFile('assets/images/guide/manifest.json', 'utf8'));
  assert.equal(new Set(guides.map(guide => guide.image)).size, guides.length);
  let total = 0;
  for (const guide of guides) {
    assert.equal(guide.image, `assets/images/guide/${guide.id}-v1.webp`);
    const asset = await readFile(guide.image);
    assert.equal(asset.toString('ascii', 0, 4), 'RIFF');
    assert.equal(asset.toString('ascii', 8, 12), 'WEBP');
    assert.ok(asset.length < 100_000);
    total += asset.length;
    assert.equal(manifest.assets.find((entry: { id: string }) => entry.id === guide.id)?.file, `${guide.id}-v1.webp`);
  }
  assert.ok(total < 350_000);
  const view = render(<App page="guide" />);
  for (const image of view.container.querySelectorAll('.guide-card > img')) {
    assert.equal(image.getAttribute('width'), '1200');
    assert.equal(image.getAttribute('height'), '400');
    assert.equal(image.getAttribute('alt'), '');
  }
  const css = await readFile('frontend/guide/guide.css', 'utf8');
  for (const selector of ['.guide-card > img', '.guide-article-head img', '.guide-related img']) {
    const rule = css.slice(css.indexOf(selector)).split('}')[0]!;
    assert.match(rule, /object-fit: contain/);
  }
});

test('search ANDs words, combines categories, accepts ё/е and never interprets markup', () => {
  assert.equal(filterGuides('', 'all', 'ru').length, 6);
  assert.equal(filterGuides('', 'language', 'ru').length, 2);
  assert.deepEqual(filterGuides('банк связь', 'arrival', 'ru').map(g => g.id), ['daily-life']);
  assert.equal(filterGuides('банк связь', 'language', 'ru').length, 0);
  assert.deepEqual(filterGuides('жильё', 'all', 'ru'), filterGuides('жилье', 'all', 'ru'));
  assert.equal(filterGuides('<img src=x>', 'all', 'ru').length, 0);
  assert.equal(isGuideId('../account.html'), false);
});

test('hub filtering, no-results and reset work without network requests or writes', () => {
  globalThis.fetch = async () => { throw new Error('No browsing-time network requests allowed'); };
  const view = render(<App page="guide" />);
  assert.equal(view.container.querySelectorAll('.guide-card').length, 6);
  fireEvent.click(view.getByRole('button', { name: 'После приезда' }));
  assert.equal(view.container.querySelectorAll('.guide-card').length, 2);
  fireEvent.change(view.getByRole('searchbox'), { target: { value: 'банк' } });
  assert.equal(view.container.querySelectorAll('.guide-card').length, 1);
  fireEvent.change(view.getByRole('searchbox'), { target: { value: 'notfound' } });
  assert.equal(view.container.querySelectorAll('.guide-card').length, 0);
  assert.ok(view.getByText(guideCopy.ru.empty));
  fireEvent.click(view.getAllByRole('button', { name: 'Сбросить фильтры' })[0]!);
  assert.equal(view.container.querySelectorAll('.guide-card').length, 6);
});

test('deep links, language changes and Back preserve the selected guide and hub filters', async () => {
  const view = render(<App page="guide" />);
  fireEvent.change(view.getByRole('searchbox'), { target: { value: 'JLPT' } });
  await go('jlpt');
  assert.equal(view.getByRole('heading', { level: 1 }).textContent, guides[2]!.title.ru);
  assert.equal(view.container.querySelectorAll('.guide-steps li').length, 3);
  assert.equal(view.container.querySelector('details')?.open, false);
  fireEvent.click(view.getByRole('button', { name: 'English' }));
  assert.equal(view.getByRole('heading', { level: 1 }).textContent, guides[2]!.title.en);
  fireEvent.click(view.getByRole('button', { name: '日本語' }));
  assert.equal(view.getByRole('heading', { level: 1 }).textContent, guides[2]!.title.jp);
  await go('guides');
  assert.equal((view.getByRole('searchbox') as HTMLInputElement).value, 'JLPT');
  await go('%E0%A4%A');
  assert.ok(view.getByText(guideCopy.jp.missing));
  assert.equal(view.container.querySelectorAll('.guide-article').length, 0);
});

test('skip navigation preserves the guide deep link and moves keyboard focus to main', () => {
  w.history.replaceState(null, '', '/guide.html#jlpt');
  const view = render(<App page="guide" />);
  const skip = view.container.querySelector<HTMLAnchorElement>('.site-skip-link')!;
  assert.equal(fireEvent.click(skip), false);
  assert.equal(w.location.hash, '#jlpt');
  assert.equal(w.document.activeElement?.id, 'siteMain');
  assert.equal(view.getByRole('heading', { level: 1 }).textContent, guides[2]!.title.ru);
});

test('a direct link hydrates without mismatch even with saved language and theme', async () => {
  w.history.replaceState(null, '', '/guide.html#eju');
  w.localStorage.setItem('siteLanguage', 'en'); w.localStorage.setItem('siteTheme', 'dark');
  const host = w.document.createElement('div'); host.innerHTML = renderToString(<App page="guide" />); w.document.body.append(host);
  const errors: unknown[] = [];
  let root: ReturnType<typeof hydrateRoot>;
  await act(async () => { root = hydrateRoot(host, <App page="guide" />, { onRecoverableError: error => errors.push(error) }); });
  assert.deepEqual(errors, []);
  assert.equal(host.querySelector('h1')?.textContent, guides[3]!.title.en);
  assert.equal(w.document.documentElement.dataset.theme, 'dark');
  act(() => root!.unmount()); host.remove();
});

test('save uses the existing session and CSRF endpoint with a stable namespaced ID', async () => {
  const calls: [string, RequestInit | undefined][] = [];
  globalThis.fetch = async (url, options) => { calls.push([String(url), options]); return calls.length === 1 ? json({ user: { id: 'test' }, csrfToken: 'local-csrf' }) : json({ savedItem: { id: 'saved' } }, 201); };
  assert.equal(await saveGuide(guides[0]!, 'ru'), 'saved');
  assert.deepEqual(calls.map(c => c[0]), ['/api/auth/me', '/api/saved-items']);
  assert.equal(calls[1]![1]!.credentials, 'same-origin');
  assert.equal(new Headers(calls[1]![1]!.headers).get('X-CSRF-Token'), 'local-csrf');
  assert.deepEqual(JSON.parse(String(calls[1]![1]!.body)), { itemType: 'study', itemKey: 'guide:admission', title: guides[0]!.title.ru, metadata: { kind: 'guide', note: guides[0]!.summary.ru, guideId: 'admission' } });
});

test('anonymous, expired, quota, network and rejected saves never report success', async () => {
  let writes = 0;
  globalThis.fetch = async () => { writes++; return json({}, 401); };
  assert.equal(await saveGuide(guides[0]!, 'ru'), 'login'); assert.equal(writes, 1);
  for (const [status, code, expected] of [[401, '', 'login'], [403, '', 'failed'], [409, 'SAVED_LIMIT_REACHED', 'limit'], [503, '', 'failed']] as const) {
    globalThis.fetch = async url => String(url) === '/api/auth/me' ? json({ user: {}, csrfToken: 'local' }) : json({ error: { code } }, status);
    assert.equal(await saveGuide(guides[0]!, 'ru'), expected);
  }
  globalThis.fetch = async () => { throw new Error('offline'); };
  assert.equal(await saveGuide(guides[0]!, 'ru'), 'failed');
});

test('save button is explicit, disables double submission and reports account success', async () => {
  w.history.replaceState(null, '', '/guide.html#coe');
  let calls = 0;
  globalThis.fetch = async url => { calls++; return String(url) === '/api/auth/me' ? json({ user: {}, csrfToken: 'test' }) : json({ savedItem: {} }, 201); };
  const view = render(<App page="guide" />);
  assert.equal(calls, 0);
  const button = view.getByRole('button', { name: guideCopy.ru.save });
  await act(async () => { fireEvent.click(button); fireEvent.click(button); });
  assert.equal(calls, 2);
  assert.equal((button as HTMLButtonElement).disabled, true);
  assert.ok(view.container.querySelector('.guide-save-status')?.textContent?.includes(guideCopy.ru.saved));
});

test('account guide links use an allowlist and ignore untrusted metadata URLs', async () => {
  const source = await readFile('assets/js/account.js', 'utf8');
  const fn = source.match(/function savedItemDestination\(saved\) \{[\s\S]*?\n\}/)?.[0];
  assert.ok(fn);
  const destination = new Function('saved', 'JSGPlanner', `${fn}; return savedItemDestination(saved);`);
  const planner = { safeLink: () => '' };
  for (const id of guideIds) assert.equal(destination({ itemType: 'study', itemKey: `guide:${id}`, metadata: { url: 'javascript:alert(1)' } }, planner).href, `guide.html#${id}`);
  assert.equal(destination({ itemType: 'study', itemKey: 'guide:../../secret', metadata: {} }, planner).href, 'move.html#study');
});

test('production guide has real content and no legacy scripts or inline handlers', async () => {
  const html = await readFile('dist/pages/guide.html', 'utf8');
  assert.match(html, /data-page="guide"/);
  for (const guide of guides) assert.ok(html.includes(guide.title.ru));
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>|\bon(?:click|change|submit)=/i);
  assert.doesNotMatch(html, /assets\/js\/(script|site-ui|account)\.js/);
});
