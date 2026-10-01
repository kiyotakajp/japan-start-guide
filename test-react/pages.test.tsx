import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM, VirtualConsole } from 'jsdom';
import { readFile } from 'node:fs/promises';
import { createElement, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from '../frontend/App';
import { messages } from '../frontend/content/messages';
import { readServiceRequest, requestMailto } from '../frontend/pages/services-model';

const dom = new JSDOM('<!doctype html><html><head><title></title><meta name="description"></head><body></body></html>', { url: 'https://guide.example/services.html', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
const w = dom.window;
for (const key of ['window', 'document', 'Node', 'HTMLElement', 'HTMLInputElement', 'Event', 'MouseEvent', 'FormData', 'StorageEvent', 'navigator'] as const) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
}
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: w.requestAnimationFrame.bind(w) });
const media = new w.EventTarget();
w.matchMedia = () => Object.assign(media, { matches: false, media: '', onchange: null, addListener() {}, removeListener() {} });
w.HTMLElement.prototype.scrollIntoView = function () {};
const { render, cleanup, fireEvent, act } = await import('@testing-library/react');
const { hydrateRoot } = await import('react-dom/client');
afterEach(() => { cleanup(); w.localStorage.clear(); w.history.replaceState(null, '', '/services.html'); });

test('home video preview is bounded, uses a sharp source and falls back without losing its link', async () => {
  for (const failure of ['error', 'placeholder'] as const) {
    const view = render(<App page="home" />);
    const link = view.container.querySelector<HTMLAnchorElement>('.ui-video-preview')!;
    const image = link.querySelector<HTMLImageElement>('img')!;
    assert.match(image.src, /PptECX9lbSs\/maxresdefault\.jpg$/);
    assert.equal(image.width, 1280); assert.equal(image.height, 720);
    if (failure === 'placeholder') {
      Object.defineProperty(image, 'naturalWidth', {value:120}); fireEvent.load(image);
    } else fireEvent.error(image);
    assert.match(image.src, /PptECX9lbSs\/hqdefault\.jpg$/);
    fireEvent.error(image); assert.match(image.src, /\/hqdefault\.jpg$/);
    assert.equal(link.getAttribute('href'), 'videos.html#student-budget');
    assert.equal(view.container.querySelector('iframe'), null);
    view.unmount();
  }
  const css = await readFile('assets/css/site-ui.css', 'utf8');
  assert.match(css, /\.ui-video-preview\s*\{[^}]*width: 100%;[^}]*max-width: 440px/);
  assert.match(css, /\.ui-video-preview img\s*\{[^}]*aspect-ratio: 16\/9;[^}]*object-fit: cover/);
  assert.match(css, /@media\(max-width:820px\)[\s\S]*?\.ui-feature-grid\s*\{\s*grid-template-columns: 1fr/);
});

test('React pages preserve visible copy, navigation, local links and unique IDs', async () => {
  for (const [page, file] of [['home', 'index'], ['services', 'services']] as const) {
    const current = new JSDOM(renderToString(createElement(App, { page })));
    const legacy = new JSDOM(await readFile(`${file}.html`, 'utf8'));
    const doc = current.window.document;
    const ids = Array.from(doc.querySelectorAll('[id]'), node => node.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(doc.querySelectorAll('main').length, 1);
    for (const node of legacy.window.document.querySelectorAll('main [data-i18n]')) {
      const key = node.getAttribute('data-i18n') as keyof typeof messages.ru;
      assert.ok(doc.querySelector('main')?.textContent?.includes(messages.ru[key]), key);
    }
    assert.deepEqual(Array.from(doc.querySelectorAll('#siteNavigation a'), link => link.getAttribute('href')), Array.from(legacy.window.document.querySelectorAll('#siteNavigation a'), link => link.getAttribute('href')));
    for (const link of doc.querySelectorAll('[src^="assets/"],a[href$=".html"]')) {
      const path = link.getAttribute('src') || link.getAttribute('href') || '';
      await readFile(path === 'map.html' ? 'server/owner-map/map.html' : path);
    }
    current.window.close(); legacy.window.close();
  }
});

test('all languages and both themes update and preserve existing preference keys', () => {
  const view = render(<StrictMode><App page="home" /></StrictMode>);
  for (const [label, lang, htmlLang] of [['English', 'en', 'en'], ['日本語', 'jp', 'ja'], ['Русский', 'ru', 'ru']] as const) {
    fireEvent.click(view.getByRole('button', { name: label }));
    assert.equal(w.localStorage.getItem('siteLanguage'), lang);
    assert.equal(w.document.documentElement.lang, htmlLang);
    assert.ok(view.getByRole('heading', { level: 1 }).textContent?.includes(messages[lang].heroTitle));
    assert.equal(view.getByRole('button', { name: label }).getAttribute('aria-pressed'), 'true');
  }
  fireEvent.click(view.getByRole('button', { name: messages.ru.themeToggleLabel }));
  assert.equal(w.document.documentElement.dataset.theme, 'dark');
  assert.equal(w.localStorage.getItem('siteTheme'), 'dark');
  fireEvent.click(view.getByRole('button', { name: messages.ru.themeToggleLabel }));
  assert.equal(w.document.documentElement.dataset.theme, 'light');
});

test('menu closes with Escape, outside click, keyboard blur and breakpoint changes', () => {
  const view = render(<App page="home" />);
  const toggle = view.container.querySelector<HTMLButtonElement>('.site-menu-toggle')!;
  fireEvent.click(toggle);
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  fireEvent.keyDown(toggle, { key: 'Escape' });
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(w.document.activeElement, toggle);
  fireEvent.click(toggle); fireEvent.click(w.document.body);
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  fireEvent.click(toggle);
  fireEvent.blur(toggle, { relatedTarget: view.getByRole('heading', { level: 1 }) });
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  fireEvent.click(toggle);
  act(() => { media.dispatchEvent(new w.Event('change')); });
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
});

test('pointer focus change does not swallow the first mobile navigation tap', () => {
  const view = render(<App page="home" />);
  const toggle = view.container.querySelector<HTMLButtonElement>('.site-menu-toggle')!;
  fireEvent.click(toggle);
  fireEvent.pointerDown(w.document.body);
  fireEvent.blur(toggle, { relatedTarget: w.document.body });
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  fireEvent.pointerUp(w.document.body);
  fireEvent.click(view.container.querySelector('#siteNavigation a')!);
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
});

test('service details toggle individually and form data survives language changes', () => {
  const view = render(<App page="services" />);
  const buttons = view.getAllByRole('button', { name: messages.ru.serviceDetailsBtn });
  fireEvent.click(buttons[0]!);
  assert.equal(view.container.querySelector<HTMLElement>('#service-details-transfer')!.hidden, false);
  fireEvent.click(buttons[1]!);
  assert.equal(view.container.querySelector<HTMLElement>('#service-details-transfer')!.hidden, true);
  assert.equal(view.container.querySelector<HTMLElement>('#service-details-documents')!.hidden, false);
  fireEvent.click(buttons[1]!);
  assert.equal(view.container.querySelector<HTMLElement>('#service-details-documents')!.hidden, true);
  fireEvent.click(view.getAllByRole('link', { name: messages.ru.servicesContactBtn })[0]!);
  const input = view.container.querySelector<HTMLInputElement>('#serviceRequestName')!;
  fireEvent.change(input, { target: { value: 'Тестовый посетитель' } });
  fireEvent.click(view.getByRole('button', { name: 'English' }));
  assert.equal(input.value, 'Тестовый посетитель');
  assert.equal(view.container.querySelector<HTMLElement>('#serviceRequestForm')!.hidden, false);
});

test('direct form link opens the form; empty/whitespace requests are not submitted', () => {
  w.history.replaceState(null, '', '/services.html#serviceRequestForm');
  const view = render(<App page="services" />);
  assert.equal(view.container.querySelector<HTMLElement>('#serviceRequestForm')!.hidden, false);
  fireEvent.submit(view.container.querySelector('form')!);
  assert.equal(view.container.querySelector('#serviceRequestStatus')!.textContent, messages.ru.serviceRequestStatusNeed);
  assert.equal(w.localStorage.getItem('jsgServiceRequestDraft'), null);
  const data = new w.FormData(); data.set('name', '   ');
  assert.equal(readServiceRequest(data), null);
});

test('unavailable browser storage cannot break page preferences or email preparation', () => {
  const get = w.Storage.prototype.getItem, set = w.Storage.prototype.setItem;
  w.Storage.prototype.getItem = () => { throw new Error('blocked'); };
  w.Storage.prototype.setItem = () => { throw new Error('full'); };
  try {
    const view = render(<App page="services" />);
    fireEvent.click(view.getByRole('button', { name: 'English' }));
    assert.equal(w.document.documentElement.lang, 'en');
    fireEvent.click(view.getAllByRole('link', { name: messages.en.servicesContactBtn })[0]!);
    for (const [id, value] of [['Name', 'A'], ['Method', 'Email'], ['Contact', 'example@example.test'], ['Question', 'Q']]) {
      fireEvent.change(view.container.querySelector(`#serviceRequest${id}`)!, { target: { value } });
    }
    fireEvent.submit(view.container.querySelector('form')!);
    assert.ok(view.container.querySelector('#serviceRequestStatus')?.textContent?.includes(messages.en.serviceRequestStatusOpeningEmail));
    assert.match(view.container.querySelector('#serviceRequestStatus a')?.getAttribute('href') ?? '', /^mailto:/);
  } finally { w.Storage.prototype.getItem = get; w.Storage.prototype.setItem = set; }
});

test('email encodes untrusted text and never adds recipients from form fields', () => {
  const request = { name: '<script>x</script>', method: 'Email', contact: 'x&bcc=other@example.test', question: '日本語\n&subject=bad', createdAt: '2026-10-01' };
  const url = new URL(requestMailto(request, key => messages.ru[key]));
  assert.equal(url.pathname, 'khek.khek123@gmail.com');
  assert.equal(url.searchParams.get('bcc'), null);
  assert.equal(url.searchParams.get('subject'), messages.ru.serviceRequestEmailSubject);
  assert.ok(url.searchParams.get('body')?.includes(request.question));
});

test('prerendered HTML hydrates without mismatch with saved Japanese/dark preferences', async () => {
  w.localStorage.setItem('siteLanguage', 'jp'); w.localStorage.setItem('siteTheme', 'dark');
  const root = w.document.createElement('div');
  root.innerHTML = renderToString(<App page="home" />);
  w.document.body.append(root);
  const errors: unknown[] = [];
  let hydrated: ReturnType<typeof hydrateRoot>;
  await act(async () => { hydrated = hydrateRoot(root, <StrictMode><App page="home" /></StrictMode>, { onRecoverableError: error => errors.push(error) }); });
  assert.deepEqual(errors, []);
  assert.equal(w.document.documentElement.lang, 'ja');
  assert.equal(w.document.documentElement.dataset.theme, 'dark');
  assert.equal(root.querySelector('h1')?.textContent, messages.jp.heroTitle);
  act(() => { hydrated!.unmount(); }); root.remove();
});

test('production documents contain actual content and no legacy runtime or inline JS', async () => {
  for (const file of ['index', 'services']) {
    const html = await readFile(`dist/pages/${file}.html`, 'utf8');
    assert.match(html, /id="react-root"/);
    assert.match(html, /<h1>/);
    assert.doesNotMatch(html, /assets\/js\/(?:script|site-ui|services|visitor-tools)\.js/);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>|\bon(?:click|change|submit)=/i);
    assert.match(html, /type="module" src="\/react-assets\/assets\/main-[\w-]+\.js"/);
  }
});
