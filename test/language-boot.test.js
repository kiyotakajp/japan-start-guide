import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';
const boot = await readFile(new URL('../assets/js/theme-init.js', import.meta.url), 'utf8');
const ready = await readFile(new URL('../assets/js/language-ready.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../assets/css/language-init.css', import.meta.url), 'utf8');
const startup = await readFile(new URL('../dist/data/language-startup.html', import.meta.url), 'utf8');
const visibleStartup = w => [...w.document.querySelectorAll('.language-startup')].filter(node => w.getComputedStyle(node).display !== 'none');
const contexts = new WeakMap();
function fixture(t, language) {
    const dom = new JSDOM('<!doctype html><html lang="ru"><head></head><body>'+startup+'<main>Русский исходный текст</main></body></html>', { url: 'https://guide.example/index.html', runScripts: 'outside-only' });
    contexts.set(dom.window, dom.getInternalVMContext());
    t.after(() => dom.window.close());
    if (language) dom.window.localStorage.setItem('siteLanguage', language);
    runInContext(boot, dom.getInternalVMContext());
    const style = dom.window.document.createElement('style'); style.textContent = css; dom.window.document.head.append(style);
    return dom.window;
}

test('saved Japanese is gated before page content is exposed, not after a Russian first paint', t => {
    const w = fixture(t, 'jp');
    assert.equal(w.document.documentElement.dataset.languagePending, 'jp');
    assert.equal(w.document.documentElement.lang, 'ru', 'bootstrap must not pretend untranslated markup is Japanese');
    assert.equal(visibleStartup(w).length, 1);
    assert.equal(visibleStartup(w)[0].lang, 'ja');
    assert.equal(w.getComputedStyle(w.document.querySelector('main')).visibility, 'hidden');
    w.dispatchEvent(new w.CustomEvent('jsg:language-ready', { detail: { language: 'ru' } }));
    assert.equal(w.document.documentElement.dataset.languagePending, 'jp');
    w.document.documentElement.lang = 'ja';
    w.dispatchEvent(new w.CustomEvent('jsg:language-ready', { detail: { language: 'jp' } }));
    assert.equal(w.document.documentElement.hasAttribute('data-language-pending'), false);
    // SSR copy remains available for an immediate bfcache/prepaint recovery,
    // but no status is rendered or focusable after the ready signal.
    assert.equal(visibleStartup(w).length, 0);
    assert.equal(w.getComputedStyle(w.document.querySelector('main')).visibility, 'visible');
    assert.equal(w.localStorage.getItem('siteLanguage'), 'jp');
});

test('a delayed renderer gets a localized fallback instead of an indefinitely blank page', t => {
    const dom = new JSDOM('<html lang="ru"><head><style>'+css+'</style></head><body>'+startup+'<main>Original content</main></body></html>', { url: 'https://guide.example', runScripts: 'outside-only' });
    t.after(() => dom.window.close());
    const w = dom.window; w.localStorage.setItem('siteLanguage', 'jp');
    let timeout;
    w.setTimeout = callback => { timeout = callback; return 123; };
    runInContext(boot, dom.getInternalVMContext()); assert.equal(typeof timeout, 'function'); timeout();
    assert.equal(visibleStartup(w).length, 1);
    const button = visibleStartup(w)[0].querySelector('button'); assert.equal(button.hidden, false); assert.notEqual(w.getComputedStyle(button).display, 'none'); assert.match(button.textContent, /元のページ/);
    button.click();
    assert.equal(w.document.documentElement.hasAttribute('data-language-pending'), false);
    assert.equal(w.localStorage.getItem('siteLanguage'), 'jp');
    assert.equal(w.location.href, 'https://guide.example/');
});

test('legacy back/forward restoration reapplies the saved language before revealing cached content', t => {
    const w = fixture(t, 'ru');
    let current = 'ru';
    w.appI18n = { getLanguage: () => current, changeLanguage(language) { assert.equal(w.document.documentElement.dataset.languagePending, 'jp'); current = language; w.document.documentElement.lang = language === 'jp' ? 'ja' : language; w.document.querySelector('main').textContent = '日本語の内容'; } };
    runInContext(ready, contexts.get(w));
    w.localStorage.setItem('siteLanguage', 'jp'); w.localStorage.setItem('test-draft', 'keep');
    w.dispatchEvent(new w.PageTransitionEvent('pageshow', { persisted: true }));
    assert.equal(current, 'jp'); assert.equal(w.document.querySelector('main').textContent, '日本語の内容');
    assert.equal(w.document.documentElement.hasAttribute('data-language-pending'), false);
    assert.equal(w.localStorage.getItem('test-draft'), 'keep');
});

test('unavailable storage keeps the original document usable without throwing', t => {
    const w = fixture(t, null);
    Object.defineProperty(w, 'localStorage', { get() { throw new w.DOMException('Unavailable', 'SecurityError'); } });
    assert.doesNotThrow(() => runInContext(boot, contexts.get(w)));
    assert.equal(w.document.documentElement.hasAttribute('data-language-pending'), false);
});

test('legacy documents load the language gate in the head and readiness after feature scripts', async () => {
    for (const page of ['index', 'services', 'account', 'move', 'travel', 'personal-route', 'videos']) {
        const source = await readFile(new URL(`../${page}.html`, import.meta.url), 'utf8');
        const dom = new JSDOM(source), d = dom.window.document;
        try {
            assert.ok(d.head.querySelector('link[href*="language-init.css"]'), page);
            assert.match(d.head.querySelector('script[src*="theme-init.js"]').src, /language-first-paint-v1/);
            assert.match([...d.body.querySelectorAll('script[src]')].at(-1).src, /language-ready\.js/);
        } finally { dom.window.close(); }
    }
});

test('Russian and unknown preferences do not hide the default page', t => {
    for (const language of [null, 'ru', 'invalid']) {
        const w = fixture(t, language);
        assert.equal(w.document.documentElement.hasAttribute('data-language-pending'), false);
    }
});
