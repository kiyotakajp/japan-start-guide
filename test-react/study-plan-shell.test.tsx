import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { act } from 'react';
import { bindStudyPlanShell, studyPlanShellFor } from '../frontend/route/study-plan-shell-binding';
import { studyPlanShellSchema } from '../frontend/route/StudyPlanShell';

const packet = () => ({ language: 'en', housing: 'dorm', copy: {
  selected: 'Selected', school: 'Choose', title: 'Study plan', intro: 'Plan', basic: 'Settings', expenses: 'Expenses', housing: 'Housing', housingOptions: ['Dorm', 'Share', 'Apartment', 'Other'], courseNote: 'Confirm the course', schoolLink: 'School website', estimate: 'Estimate', setupNote: 'No duplicate fees', source: 'Living costs', feesSource: 'Academic fees', disclaimer: 'Not a guarantee', print: 'Print', saveNote: 'Save later',
}, residence: { label: 'Residence city', follow: 'Follow campus', value: 'Kyoto', options: [{ value: 'Kyoto', label: 'Kyoto' }] } });
async function fixture(t: TestContext) {
  const dom = new JSDOM('<main><div class="route-result-grid"></div></main>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = await import('react-dom/client'), container = w.document.querySelector('main')!, roots = new Map<HTMLElement, ReturnType<typeof createRoot>>(), cleanup = new Map<HTMLElement, () => void>();
  let prints = 0, shell!: ReturnType<typeof bindStudyPlanShell>;
  const ports = { render(host: HTMLElement, content: React.ReactNode) { let root = roots.get(host); if (!root) { root = createRoot(host); roots.set(host, root); } root.render(content); }, cleanup(host: HTMLElement, retire: () => void) { cleanup.set(host, retire); } };
  act(() => { shell = bindStudyPlanShell(container, packet(), { onPrint: () => { prints++; } }, ports); });
  const retire = () => act(() => { for (const [host, root] of roots) { cleanup.get(host)?.(); root.unmount(); } roots.clear(); });
  t.after(() => { retire(); w.close(); }); return { w, container, shell, ports, roots, retire, prints: () => prints };
}
test('shell boundary strips unrelated state and rejects invalid choices or incomplete copy', () => {
  const data = { ...packet(), notes: 'private', tuition: 1 }, before = structuredClone(data), parsed = studyPlanShellSchema.parse(data);
  assert.equal('notes' in parsed, false); assert.equal('tuition' in parsed, false); assert.deepEqual(data, before);
  for (const patch of [{ language: 'fr' }, { housing: 'unknown' }, { copy: {} }, { residence: { value: 1 } }]) assert.equal(studyPlanShellSchema.safeParse({ ...data, ...patch }).success, false);
});
test('one portal root preserves native slots, values, invalid drafts, focus and moved labels across view updates', async t => {
  const f = await fixture(t), { form } = f.shell, housing = form.elements.namedItem('housing') as HTMLSelectElement;
  assert.equal(studyPlanShellFor(form), f.shell); assert.equal(form.noValidate, true); assert.equal(f.roots.size, 1); assert.equal(form.querySelectorAll('[data-study-money-slot]').length, 7);
  const input = f.w.document.createElement('input'); input.name = 'nativeAmount'; input.type = 'number'; input.min = '0'; input.value = '-1'; form.append(input); input.focus(); housing.value = 'apartment';
  const label = housing.closest('label')!, target = form.querySelectorAll('fieldset')[1]!; target.append(label);
  act(() => { f.shell.update({ chosen: true, confirmed: true }); f.shell.basicTitle('<img src=x>'); });
  assert.equal(housing.value, 'apartment'); assert.equal(input.value, '-1'); assert.equal(input.validity.valid, false); assert.equal(f.w.document.activeElement, input); assert.equal(housing.closest('label'), label); assert.equal(f.container.querySelector('img'), null);
  assert.equal((form.elements.namedItem('residenceCity') as HTMLSelectElement).value, 'Kyoto'); const before = f.container.innerHTML; assert.throws(() => f.shell.update({ chosen: true })); assert.equal(f.container.innerHTML, before);
  assert.throws(() => bindStudyPlanShell(f.container, packet(), { onPrint() {} }, f.ports)); assert.equal(f.container.querySelectorAll('.study-plan').length, 1);
  const submit = new f.w.Event('submit', { cancelable: true }); assert.equal(form.dispatchEvent(submit), false);
});
test('moved official-link target keeps safe React text and blocks executable or credentialed URLs', async t => {
  const f = await fixture(t), link = f.container.querySelector<HTMLAnchorElement>('.study-school-link')!, aside = f.w.document.createElement('aside'); f.container.append(aside); aside.append(link);
  act(() => { f.shell.schoolLink({ label: '<script>bad()</script>', href: 'https://school.example/course', visible: true }); });
  assert.equal(link.hidden, false); assert.equal(link.textContent, '<script>bad()</script>'); assert.equal(link.getAttribute('rel'), 'noopener noreferrer'); assert.equal(link.href, 'https://school.example/course'); assert.equal(f.container.querySelector('script'), null);
  for (const href of ['javascript:alert(1)', '//evil.example', 'https://name:pass@school.example', 'https://school.example/\ncourse']) { act(() => { f.shell.schoolLink({ label: 'School', href, visible: true }); }); assert.equal(link.hidden, true); assert.equal(link.hasAttribute('href'), false); }
  const before = link.outerHTML; assert.throws(() => f.shell.schoolLink({ label: 'Bad' })); assert.equal(link.outerHTML, before);
});
test('print guards and native submit cleanup retire with every shell portal, including moved tools', async t => {
  const f = await fixture(t), tools = f.container.querySelector<HTMLElement>('.study-tools')!, button = tools.querySelector<HTMLButtonElement>('button')!, header = f.container.querySelector('header')!;
  f.container.append(tools); act(() => button.click()); assert.equal(f.prints(), 0);
  act(() => { f.shell.update({ chosen: true, confirmed: true }); }); tools.setAttribute('inert', ''); act(() => button.click()); tools.removeAttribute('inert'); assert.equal(f.prints(), 0); act(() => button.click()); assert.equal(f.prints(), 1);
  f.retire(); assert.equal(header.childNodes.length, 0); assert.equal(tools.childNodes.length, 0); assert.equal(studyPlanShellFor(f.shell.form), null); act(() => button.click()); assert.equal(f.prints(), 1);
  assert.equal(f.shell.update(null), false); assert.equal(f.shell.schoolLink(null), false); assert.equal(f.shell.basicTitle('Late'), false); assert.equal(f.shell.form.dispatchEvent(new f.w.Event('submit', { cancelable: true })), true);
});
