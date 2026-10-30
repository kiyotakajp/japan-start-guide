import test from 'node:test';
import assert from 'node:assert/strict';
import { createContext } from 'node:vm';
import { readFile, readdir } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { browserFixtures, runBrowserScript } from './helpers/browser-fixtures.js';

test('planner integration suites stay process-bounded and close pages after every case', async () => {
    const names = (await readdir(new URL('./', import.meta.url))).filter(name => /^personal-route(?:-.+)?\.test\.js$/.test(name));
    assert.ok(names.length > 1, 'Do not recombine the planner into one growing jsdom process');
    const titles = new Set();
    for (const name of names) {
        const source = await readFile(new URL(name, import.meta.url), 'utf8');
        const cases = [...source.matchAll(/^test\((['"])(.+)\1,/gm)];
        assert.ok(cases.length > 0 && cases.length <= 14, `${name}: split suites larger than 14 cases`);
        assert.equal(cases.length, [...source.matchAll(/^test\(/gm)].length, `${name}: every case needs a unique static title`);
        assert.match(source, /import \{ closeFixtures[, }].+from "\.\/helpers\/personal-route-fixture\.js";/);
        assert.equal([...source.matchAll(/^afterEach\(closeFixtures\);$/gm)].length, 1, `${name}: missing fixture cleanup`);
        for (const [, , title] of cases) {
            assert.equal(titles.has(title), false, `Duplicated planner test: ${title}`);
            titles.add(title);
        }
    }
});

test('compiled browser scripts keep isolated globals, functions and repeated execution per page', () => {
    const source = 'globalThis.count = (globalThis.count || 0) + 1; globalThis.next = () => ++globalThis.count;';
    const first = createContext({}), second = createContext({});
    runBrowserScript(source, first); runBrowserScript(source, second);
    assert.equal(first.next(), 2); assert.equal(second.count, 1);
    runBrowserScript(source, first); assert.equal(first.count, 3); assert.equal(second.next(), 2);
    assert.throws(() => runBrowserScript('throw new Error("setup failed")', first), /setup failed/);
});

function page({ fail = false } = {}) {
    const calls = [], hosts = [{ id: 'reset' }, { id: 'impact' }];
    const window = {
        document: { querySelectorAll: () => hosts },
        close() { calls.push('native close'); },
        JSGRouteLanguages: {
            unmountSummaries(document) { assert.equal(document, window.document); calls.push('React cleanup'); if (fail) throw new Error('cleanup failed'); },
            unmount(host) { calls.push(host.id); },
        },
    };
    return { window, calls };
}

test('fixtures retire React and modal roots before native close, exactly once', () => {
    const pages = browserFixtures(), dom = page(); assert.equal(pages.track(dom), dom);
    dom.window.close(); dom.window.close(); pages.closeAll();
    assert.deepEqual(dom.calls, ['React cleanup', 'reset', 'impact', 'native close']);
});

test('after-test cleanup closes unfinished fixtures and continues after an unmount error', () => {
    const pages = browserFixtures(), broken = page({ fail: true }), good = page();
    pages.track(broken); pages.track(good);
    assert.throws(() => pages.closeAll(), error => error instanceof AggregateError && error.errors[0].message === 'cleanup failed');
    assert.deepEqual(broken.calls, ['React cleanup', 'native close']);
    assert.deepEqual(good.calls, ['React cleanup', 'reset', 'impact', 'native close']);
    pages.closeAll(); broken.window.close(); assert.equal(broken.calls.length, 2);
});

test('a page that failed before the React bundle loaded still closes safely', () => {
    const pages = browserFixtures(), dom = page(); delete dom.window.JSGRouteLanguages;
    pages.track(dom); pages.closeAll(); assert.deepEqual(dom.calls, ['native close']);
});

test('real planner React controls unmount before the jsdom document closes', async () => {
    const pages = browserFixtures(), errors = [];
    const dom = pages.track(new JSDOM('<main><select name="age"><option value="20-29">20–29</option></select><div id="choices"></div></main>', { runScripts: 'outside-only', url: 'https://guide.example' }));
    try {
        const w = dom.window, host = w.document.getElementById('choices');
        w.addEventListener('error', event => errors.push(event.error));
        runBrowserScript(await readFile(new URL('../dist/client/assets/route-languages.js', import.meta.url), 'utf8'), dom.getInternalVMContext());
        let choices = 0;
        assert.equal(w.JSGRouteLanguages.choices(host, w.document.querySelector('select'), 'en', () => choices++), true);
        const button = host.querySelector('button'); assert.ok(button); button.click(); assert.equal(choices, 1);
        const unmount = w.JSGRouteLanguages.unmountSummaries;
        w.JSGRouteLanguages.unmountSummaries = container => { unmount(container); assert.equal(host.childNodes.length, 0); };
        pages.closeAll(); button.click(); assert.equal(choices, 1); assert.deepEqual(errors, []);
    } finally { pages.closeAll(); }
});
