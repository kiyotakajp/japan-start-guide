import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';
const source = await readFile(new URL('../assets/js/script.js', import.meta.url), 'utf8');

test('legacy language and theme controls still work when browser storage is denied', t => {
    const dom = new JSDOM('<!doctype html><html><head><meta name="theme-color"></head><body><button class="lang-btn" data-lang="en"></button><button class="theme-toggle"></button><p data-i18n="navHome"></p></body></html>', { url: 'https://guide.example/personal-route.html', runScripts: 'outside-only' });
    t.after(() => dom.window.close());
    Object.defineProperty(dom.window, 'localStorage', { get() { throw new dom.window.DOMException('Unavailable', 'SecurityError'); } });
    assert.doesNotThrow(() => runInContext(source, dom.getInternalVMContext()));
    assert.equal(dom.window.appI18n.getLanguage(), 'ru');
    dom.window.document.querySelector('[data-lang="en"]').click();
    assert.equal(dom.window.appI18n.getLanguage(), 'en');
    dom.window.document.querySelector('.theme-toggle').click();
    assert.equal(dom.window.document.documentElement.getAttribute('data-theme'), 'dark');
});

test('the full questionnaire starts without storage and clearly warns that drafts cannot be saved', async t => {
    const html = await readFile(new URL('../personal-route.html', import.meta.url), 'utf8');
    const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
    const paths = [...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop()));
    const sources = await Promise.all(paths.map(path => readFile(new URL(`../${path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path}`, import.meta.url), 'utf8')));
    const dom = new JSDOM(html, { url: 'https://guide.example/personal-route.html', runScripts: 'outside-only', pretendToBeVisual: true });
    t.after(() => dom.window.close());
    const w = dom.window, errors = [];
    w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    w.HTMLElement.prototype.scrollIntoView = function () {};
    w.addEventListener('error', event => errors.push(event.error));
    Object.defineProperty(w, 'localStorage', { get() { throw new w.DOMException('Unavailable', 'SecurityError'); } });
    for (const source of sources) runInContext(source, dom.getInternalVMContext());
    for (let i = 0; i < 4; i++) await new Promise(setImmediate);
    assert.equal(w.document.getElementById('routeForm').hidden, false);
    assert.ok(w.document.getElementById('routeStorageWarning'));
    w.document.querySelector('[name="goal"][value="work"]').click(); w.document.getElementById('routeNext').click();
    assert.equal(w.document.getElementById('routeForm').dataset.quizQuestion, 'workTarget');
    w.appI18n.changeLanguage('en');
    assert.match(w.document.getElementById('routeStorageWarning').textContent, /Browser storage is unavailable/);
    assert.equal(w.document.getElementById('routeForm').dataset.quizQuestion, 'workTarget');
    assert.deepEqual(errors, []);
});
