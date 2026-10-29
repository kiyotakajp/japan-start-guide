import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const html = await read('personal-route.html');
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const answers = { goal: 'move', city: 'tokyo', companions: 'solo', age: '20-29', education: 'bachelor', japanese: 'n2', experience: '3plus', budget: 0, targetDate: '', targetUnknown: true };
async function fixture(t, language, account) {
  const dom = new JSDOM(html, { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true }), w = dom.window, d = w.document, errors = [];
  t.after(() => dom.window.close());
  w.localStorage.setItem('siteLanguage', language); w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify(answers));
  w.JapanStartAccount = account;
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.addEventListener('error', event => errors.push(event.error));
  for (const source of sources) runInContext(source, dom.getInternalVMContext());
  await tick(); assert.deepEqual(errors, []); assert.equal(d.getElementById('routeResult').hidden, false);
  return { w, d, errors };
}
for (const language of ['ru', 'en', 'jp']) test(`partial account save is honest, retryable and keeps local answers/task keys (${language})`, async t => {
  const routes = [], taskSets = []; let succeed = false;
  const { w, d, errors } = await fixture(t, language, { ready: Promise.resolve(true), saveItem: async item => { routes.push(item); return true; }, saveChecklistItems: async tasks => { taskSets.push(tasks); if (!succeed) throw new Error('offline'); return true; } });
  const before = w.localStorage.getItem('jsgPersonalRouteResultV1');
  d.querySelector('[data-save-route]').click(); await tick();
  assert.equal(routes.length, 1); assert.equal(taskSets.length, 1); assert.equal(d.querySelector('[data-save-route]').disabled, false);
  assert.equal(d.querySelector('.route-login-link').hasAttribute('data-route-saved'), false);
  assert.match(d.querySelector('.route-save-status').textContent, { ru: /Сам маршрут сохранён.*задачи/, en: /route is saved.*not all tasks/, jp: /ルートは.*保存されましたが/ }[language]);
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); succeed = true;
  d.querySelector('[data-save-route]').click(); await tick();
  assert.equal(routes.length, 2); assert.deepEqual(Array.from(taskSets[0], item => item.itemKey), Array.from(taskSets[1], item => item.itemKey));
  assert.equal(d.querySelector('[data-save-route]').disabled, true); assert.equal(d.querySelector('.route-login-link').dataset.routeSaved, 'true');
  assert.equal(d.querySelector('.route-login-link').getAttribute('href'), 'account.html?route=move#overview');
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); assert.deepEqual(errors, []);
});
test('pending auth captures one snapshot, locks reset/second save and survives locale replacement', async t => {
  let release; const routes = [], taskSets = [], ready = new Promise(resolve => { release = resolve; });
  const { w, d, errors } = await fixture(t, 'ru', { ready, saveItem: async item => { routes.push(item); return true; }, saveChecklistItems: async tasks => { taskSets.push(tasks); return true; } });
  const initialTitle = d.querySelector('.route-result-head h2').textContent;
  d.querySelector('[data-save-route]').click(); assert.equal(d.querySelector('[data-restart-route]').disabled, true);
  w.appI18n.changeLanguage('jp'); d.querySelector('[data-save-route]').click();
  assert.equal(d.querySelector('[data-save-route]').disabled, true); assert.equal(routes.length, 0);
  release(true); await tick();
  assert.equal(routes.length, 1); assert.equal(taskSets.length, 1); assert.equal(routes[0].title, initialTitle);
  assert.equal(routes[0].metadata.answers.budget, 0); assert.equal(routes[0].metadata.answers.targetUnknown, true);
  assert.doesNotMatch(d.querySelector('.route-save-status').textContent, /[А-Яа-яЁё]/);
  assert.equal(d.querySelector('[data-save-route]').disabled, true); assert.equal(d.querySelector('[data-restart-route]').disabled, false);
  assert.deepEqual(errors, []);
});
test('failed route request never imports tasks, never erases local result and unlocks retry', async t => {
  let routes = 0, tasks = 0;
  const { w, d, errors } = await fixture(t, 'en', { ready: Promise.resolve(true), saveItem: async () => { routes++; return false; }, saveChecklistItems: async () => { tasks++; return true; } });
  const before = w.localStorage.getItem('jsgPersonalRouteResultV1');
  d.querySelector('[data-save-route]').click(); await tick();
  assert.equal(routes, 1); assert.equal(tasks, 0); assert.equal(d.querySelector('[data-save-route]').disabled, false);
  assert.match(d.querySelector('.route-save-status').textContent, /Could not save/); assert.equal(d.querySelector('.route-login-link').hasAttribute('data-route-saved'), false);
  assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before); assert.deepEqual(errors, []);
});
