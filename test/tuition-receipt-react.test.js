import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM, VirtualConsole } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [html, bundle, estimateSource, datesSource, flowSource] = await Promise.all(['personal-route.html', 'dist/client/assets/route-languages.js', 'assets/js/tuition-estimate.js', 'frontend/route/journey-dates-entry.ts', 'assets/js/route-flow.js'].map(read));
const excluded = new Set(['theme-init.js', 'account-sync.js', 'site-ui.js', 'visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match => match[1]).filter(path => !excluded.has(path.split('/').pop())).map(path => read(path.startsWith('/react-assets/') ? path.replace('/react-assets/', 'dist/client/') : path)));
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise(setImmediate); };
const answers = { goal: 'study', city: 'kyoto', age: '20-29', education: 'bachelor', japanese: 'n3', experience: 'none', companions: 'solo', budget: 1500000, targetDate: '2027-04', studyTarget: 'language', languagePath: 'school', careerPlan: { enabled: false }, studyPlan: { version: 2, school: 'language-10', confirmed: true, city: 'Kyoto', months: 24, start: '2027-04', feeMode: 'manual', tuition: 2000000, rent: 41000, living: 64000, flight: 100000, setup: 150000, funds: 1500000, reserve: 15, housing: 'dorm', continuation: { enabled: false } } };
function fixture(t, language = 'en') {
  const errors = [], console = new VirtualConsole(); console.on('jsdomError', error => errors.push(error));
  const dom = new JSDOM(html, { url: 'https://guide.example/personal-route.html#result', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console }); t.after(() => dom.window.close());
  const w = dom.window, d = w.document; w.localStorage.setItem('siteLanguage', language); w.localStorage.setItem('jsgPersonalRouteResultV1', JSON.stringify(answers));
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} }); w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new w.Event('close')); };
  w.addEventListener('error', event => errors.push(event.error)); for (const source of sources) runInContext(source, dom.getInternalVMContext());
  const change = (field, value) => { field.value = value; field.dispatchEvent(new w.Event('change', { bubbles: true })); };
  return { dom, w, d, errors, change, saved: () => JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1')) };
}
for (const language of ['ru', 'en', 'jp']) test(`React tuition receipt retains price provenance, exact photo and manual invoice (${language})`, async t => {
  const ctx = fixture(t, language), { w, d, errors } = ctx; await tick(); const before = w.localStorage.getItem('jsgPersonalRouteResultV1'); w.JSGRouteFlow.goPage('dates');
  const root = d.querySelector('.study-quick-receipt[data-tuition-receipt-root]'); assert.ok(root); assert.equal(root.querySelectorAll('.dates-receipt-body').length, 1); assert.equal(root.querySelectorAll('details').length, 0);
  const state = ctx.saved().studyPlan, school = w.JSGStudyPlan.schools(w.JSGGuideCatalog).find(school => school.id === state.school), media = w.JSGSchoolMedia.get(school.name, state.city);
  assert.equal(root.querySelector('img').getAttribute('src'), media.src); assert.equal(root.querySelector('figcaption a').href, media.source); assert.equal(root.querySelector('.dates-receipt-body a'), null);
  assert.equal(ctx.saved().studyPlan.tuition, 2000000); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), before);
  for (const page of ['school', 'dates', 'study', 'dates']) w.JSGRouteFlow.goPage(page); assert.equal(root, d.querySelector('.study-quick-receipt')); assert.equal(root.querySelectorAll('.dates-school-photo').length, 1);
  if (language !== 'ru') assert.doesNotMatch(root.textContent, /[А-Яа-яЁё]/); assert.deepEqual(errors, []);
});
test('receipt updates keep native disclosure inspection and retired roots cannot be repainted', async t => {
  const { w, d, errors } = fixture(t); await tick(); const host = d.createElement('div'); d.body.append(host);
  const school = w.JSGStudyPlan.schools(w.JSGGuideCatalog).find(school => school.id === 'language-10'), data = w.JSGTuitionEstimate.receiptData(school, 'Kyoto', 24, 'en');
  const binding = w.JSGRouteLanguages.mountTuitionReceipt(host, data); assert.equal(w.JSGRouteLanguages.mountTuitionReceipt(host, data), binding); binding.fold('Details');
  const details = [...host.querySelectorAll('details')]; details.forEach(detail => detail.open = true); const button = host.querySelector('.visitor-price'); button.focus();
  binding.update(w.JSGTuitionEstimate.receiptData(school, 'Kyoto', 18, 'en')); assert.ok(details.every(detail => detail.isConnected && detail.open)); assert.equal(d.activeElement, button);
  w.JSGRouteLanguages.unmount(host); assert.equal(w.JSGRouteLanguages.tuitionReceiptFor(host), null); assert.equal(binding.update(null), false); assert.equal(binding.fold('Retired'), false); assert.equal(binding.dates(null), false); assert.equal(w.JSGRouteLanguages.mountTuitionReceipt(host, null), null); assert.deepEqual(errors, []);
});
test('receipt converter uses current full ranges and visitor helpers cannot decorate React-owned output', async t => {
  const ctx = fixture(t), { w, d, errors } = ctx; await tick(); w.JSGRouteFlow.goPage('dates'); const root = d.querySelector('.study-quick-receipt'), before = root.innerHTML, saved = w.localStorage.getItem('jsgPersonalRouteResultV1');
  w.fetch = async () => ({ ok: false }); runInContext(await read('assets/js/visitor-tools.js'), ctx.dom.getInternalVMContext()); await new Promise(resolve => setTimeout(resolve, 25)); assert.equal(root.innerHTML, before);
  const price = root.querySelector('.tuition-amount').firstChild.textContent, expected = w.JSGVisitorTools.parseYen(price).at(-1); root.querySelector('.visitor-price').click(); assert.equal(d.getElementById('currencyConverter').open, true); assert.equal(Number(d.querySelector('#currencyConverter [name="yen"]').value), expected); assert.equal(w.localStorage.getItem('jsgPersonalRouteResultV1'), saved); assert.deepEqual(errors, []);
});
test('receipt photo failures persist for the same campus and different-campus requests cannot substitute artwork', async t => {
  const { w, d, errors } = fixture(t); await tick(); w.JSGRouteFlow.goPage('dates'); const host = d.querySelector('.study-quick-receipt'), binding = w.JSGRouteLanguages.tuitionReceiptFor(host), image = host.querySelector('img');
  image.dispatchEvent(new w.Event('error')); assert.equal(host.querySelector('figure').hidden, true); assert.equal(host.classList.contains('dates-has-art'), false);
  w.JSGRouteFlow.goPage('dates'); assert.equal(host.querySelector('figure').hidden, true); assert.equal(host.classList.contains('dates-has-art'), false);
  const media = w.JSGSchoolMedia.get('ARC Tokyo Japanese Language School', 'Kyoto'); binding.dates({ school: 'ARC Tokyo Japanese Language School', city: 'Tokyo', label: 'Photo', media }); assert.equal(host.querySelector('figure'), null); assert.equal(host.classList.contains('dates-has-art'), false);
  w.JSGRouteFlow.goPage('dates'); assert.equal(host.querySelector('figure').hidden, false); assert.equal(host.classList.contains('dates-has-art'), true); assert.deepEqual(errors, []);
});
test('old receipt and date-photo builders are removed and compatibility scripts only project data or move roots', () => {
  assert.doesNotMatch(estimateSource, /replaceChildren|\.innerHTML|insertAdjacentHTML|document\.createElement|\.append\(/); assert.match(estimateSource, /mountTuitionReceipt/);
  assert.doesNotMatch(datesSource, /receipt\.childNodes|body\.querySelectorAll|figure\.append|image\.src|receipt\.prepend/); assert.match(datesSource, /tuitionReceiptFor\(receipt\)/); assert.doesNotMatch(flowSource, /extra = \[\.\.\.receipt\.children\]/);
  assert.ok(bundle.includes('tuitionReceiptFor')); for (const file of ['route-languages.js', 'tuition-estimate.js', 'journey-dates.js', 'route-flow.js']) assert.ok(html.split('\n').find(line => line.includes(file)).includes('&amp;receipt=react-v1'), file);
});
