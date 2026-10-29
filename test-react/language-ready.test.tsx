import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';
import { StrictMode, act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { App } from '../frontend/App';
import { messages } from '../frontend/content/messages';

const boot = await readFile('assets/js/theme-init.js', 'utf8');
test('React reveals the first hydrated page only after its saved language is committed, without mismatch', async t => {
  const dom = new JSDOM(`<html lang="ru"><head><title>Русский заголовок</title></head><body><div id="react-root">${renderToString(<App page="home" />)}</div></body></html>`, { url: 'https://guide.example/index.html', runScripts: 'outside-only', pretendToBeVisual: true });
  t.after(() => dom.window.close());
  const w = dom.window;
  for (const key of ['window', 'document', 'Node', 'HTMLElement', 'HTMLInputElement', 'Event', 'MouseEvent', 'FormData', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: w.requestAnimationFrame.bind(w) });
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList;
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.localStorage.setItem('siteLanguage', 'jp'); w.localStorage.setItem('siteTheme', 'dark'); w.localStorage.setItem('route-draft', 'untouched');
  runInContext(boot, dom.getInternalVMContext());
  assert.equal(w.document.documentElement.dataset.languagePending, 'jp');
  const errors: unknown[] = [], snapshots: { language: string; text: string; pending: boolean }[] = [];
  w.addEventListener('jsg:language-ready', event => snapshots.push({ language: (event as CustomEvent<{ language: string }>).detail.language, text: w.document.querySelector('h1')?.textContent || '', pending: w.document.documentElement.hasAttribute('data-language-pending') }));
  let root: ReturnType<typeof hydrateRoot> | undefined;
  try {
    await act(async () => { root = hydrateRoot(w.document.getElementById('react-root')!, <StrictMode><App page="home" /></StrictMode>, { onRecoverableError: error => errors.push(error) }); });
    assert.deepEqual(errors, []); assert.ok(snapshots.length > 0);
    assert.ok(snapshots.every(snapshot => snapshot.language === 'jp' && snapshot.text === messages.jp.heroTitle && !snapshot.pending));
    assert.equal(w.document.documentElement.dataset.theme, 'dark');
    assert.equal(w.document.documentElement.lang, 'ja');
    assert.equal(w.document.title, messages.jp.pageTitleHome);
    assert.equal(w.localStorage.getItem('route-draft'), 'untouched');
    // A cached page can return after the preference changed on another page.
    w.localStorage.setItem('siteLanguage', 'en');
    await act(async () => { w.dispatchEvent(new w.PageTransitionEvent('pageshow', { persisted: true })); });
    assert.equal(w.document.querySelector('h1')?.textContent, messages.en.heroTitle);
    assert.equal(w.document.documentElement.hasAttribute('data-language-pending'), false);
    assert.equal(w.localStorage.getItem('route-draft'), 'untouched');
  } finally { act(() => root?.unmount()); }
});
