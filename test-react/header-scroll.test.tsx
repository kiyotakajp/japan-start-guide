import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { StrictMode } from 'react';
import { SiteHeader } from '../frontend/components/SiteHeader';
import { PreferencesProvider } from '../frontend/lib/i18n';

test('React header applies the same scroll state and cleans up listeners, including StrictMode', async () => {
  const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://example.test/map.html', pretendToBeVisual: true });
  const w = dom.window;
  for (const key of ['window', 'document', 'Node', 'HTMLElement', 'Element', 'Event', 'navigator', 'location'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  w.matchMedia = query => Object.assign(new w.EventTarget(), { matches: false, media: query, onchange: null, addListener() {}, removeListener() {} }) as MediaQueryList;
  const scrollListeners = new Set<unknown>(), add = w.addEventListener.bind(w), remove = w.removeEventListener.bind(w);
  w.addEventListener = ((...args: Parameters<typeof w.addEventListener>) => { if (args[0] === 'scroll') scrollListeners.add(args[1]); add(...args); }) as typeof w.addEventListener;
  w.removeEventListener = ((...args: Parameters<typeof w.removeEventListener>) => { if (args[0] === 'scroll') scrollListeners.delete(args[1]); remove(...args); }) as typeof w.removeEventListener;
  const { render, fireEvent, cleanup } = await import('@testing-library/react');
  try {
    const view = render(<StrictMode><PreferencesProvider><SiteHeader page="map.html" /></PreferencesProvider></StrictMode>);
    const header = view.container.querySelector('header')!;
    assert.equal(scrollListeners.size, 1);
    Object.defineProperty(w, 'scrollY', { configurable: true, value: 300 }); fireEvent.scroll(window);
    assert.equal(header.classList.contains('is-scrolled'), true);
    fireEvent.click(header.querySelector('.site-menu-toggle')!);
    assert.equal(header.classList.contains('is-menu-open'), true);
    assert.equal(header.classList.contains('is-scrolled'), true, 'opening the menu must retain the scroll effect');
    fireEvent.keyDown(header, { key: 'Escape' });
    assert.equal(header.classList.contains('is-menu-open'), false);
    assert.equal(header.classList.contains('is-scrolled'), true);
    Object.defineProperty(w, 'scrollY', { configurable: true, value: 0 }); fireEvent.scroll(window);
    assert.equal(header.classList.contains('is-scrolled'), false);
    assert.equal(header.querySelectorAll('.nav a').length, 8);
    cleanup(); assert.equal(scrollListeners.size, 0);
  } finally { cleanup(); w.close(); }
});
