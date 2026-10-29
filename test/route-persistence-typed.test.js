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
async function fixture(t, language, draft, result) {
  const dom = new JSDOM(html, { url: 'https://guide.example/personal-route.html', runScripts: 'outside-only', pretendToBeVisual: true }), w = dom.window, d = w.document, errors = [];
  t.after(() => dom.window.close());
  w.localStorage.setItem('siteLanguage', language);
  if (draft !== undefined) w.localStorage.setItem('jsgPersonalRouteDraftV1', draft);
  if (result !== undefined) w.localStorage.setItem('jsgPersonalRouteResultV1', result);
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.addEventListener('error', event => errors.push(event.error));
  for (const source of sources) runInContext(source, dom.getInternalVMContext());
  await tick(); assert.deepEqual(errors, []);
  return { w, d, errors, form: d.getElementById('routeForm') };
}
for (const language of ['ru', 'en', 'jp']) test(`typed persistence never rewrites malformed drafts or separate saved results during read (${language})`, async t => {
  const result = JSON.stringify({ goal: 'travel', city: 'tokyo', companions: 'solo', travelStyle: 'classic', tripDays: 7, budget: 0, targetDate: '', targetUnknown: true, extra: { note: 'keep nested data' } });
  const ctx = await fixture(t, language, '{broken', result);
  assert.equal(ctx.form.hidden, false); assert.equal(ctx.w.localStorage.getItem('jsgPersonalRouteDraftV1'), '{broken');
  assert.equal(ctx.w.localStorage.getItem('jsgPersonalRouteResultV1'), result);
  ctx.form.querySelector('[name="goal"][value="work"]').click(); ctx.d.getElementById('routeNext').click();
  const draft = JSON.parse(ctx.w.localStorage.getItem('jsgPersonalRouteDraftV1'));
  assert.equal(draft.goal, 'work'); assert.equal(draft.__question, 'workTarget');
  assert.equal(ctx.w.localStorage.getItem('jsgPersonalRouteResultV1'), result);
  assert.deepEqual(ctx.errors, []);
});
test('typed persistence reports rejected writes while keeping the previous record and live question usable', async t => {
  const raw = JSON.stringify({ goal: 'work', workTarget: 'company', __question: 'workTarget' }), ctx = await fixture(t, 'jp', raw);
  const proto = Object.getPrototypeOf(ctx.w.localStorage), original = proto.setItem;
  proto.setItem = function (key, value) { if (key === 'jsgPersonalRouteDraftV1') throw new ctx.w.DOMException('Quota exceeded', 'QuotaExceededError'); return original.call(this, key, value); };
  ctx.form.querySelector('[data-quiz-options="workTarget"] [data-quiz-value="ssw"]').click(); ctx.d.getElementById('routeNext').click();
  assert.equal(ctx.form.dataset.quizQuestion, 'workSector'); assert.equal(ctx.form.elements.workTarget.value, 'ssw');
  assert.equal(ctx.w.localStorage.getItem('jsgPersonalRouteDraftV1'), raw);
  const notice = ctx.d.getElementById('routeStorageWarning'); assert.ok(notice); assert.equal(notice.getAttribute('role'), 'status'); assert.doesNotMatch(notice.textContent, /[А-Яа-яЁё]/);
  assert.deepEqual(ctx.errors, []);
});
