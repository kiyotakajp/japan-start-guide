import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { act } from 'react';
import { flushSync } from 'react-dom';
import { createStudyView, legacyStudyView } from '../frontend/route/study-view';
import type { LegacyStudyViewBudget, StudyViewBudget, StudyViewConfig, StudyViewCopy, StudyViewEffects, StudyViewState } from '../frontend/route/study-view';
import { bindStudyView } from '../frontend/route/study-view-binding';
import type { StudyViewPorts } from '../frontend/route/study-view-binding';
import { bindStudyPlanShell } from '../frontend/route/study-plan-shell-binding';
import { legacyBudgetReportSchema } from '../frontend/route/budget-report';

const base = (): StudyViewState => ({ school: 'language-0', city: 'Tokyo', months: 12, start: '2028-04', confirmed: true, housing: 'dorm', rent: 0, tuition: null, setup: 0, living: 0, flight: 0, funds: 0, feeMode: 'manual' });
const config = (language: StudyViewConfig['language'] = 'en'): StudyViewConfig => ({ language, pending: 'Choose a school', copy: Object.fromEntries(['tuition','rent','living','flight','setup','funds','unknownDate','month','invalid','total','partial','rentRow','livingRow','reserveRow','period','missing','monthly','gap','savings','unknown','dateHint','enough','savingsNote','past'].map(key => [key, language + ':' + key])) as unknown as StudyViewCopy });
const legacy = (): LegacyStudyViewBudget => ({ complete: false, missing: ['tuition'], total: 123456, rentTotal: 0, livingTotal: 0, contingency: 1000, monthly: 0, gap: 123456, monthsLeft: 12, monthlySavings: 10288, dateKnown: true, end: '2029-04' });
function fixture(state: StudyViewState, budget: StudyViewBudget | null, invalid = false, fixed?: number) {
  const calls: unknown[] = [];
  const note = (name: string) => () => { calls.push([name]); };
  const effects: StudyViewEffects = {
    fixedDuration() { calls.push(['fixed']); return fixed; }, clearTuition: note('clear'),
    timing() { calls.push(['timing', state.months, state.tuition, state.feeMode]); }, school: note('school'), housing: note('housing'), inquiry: note('inquiry'), continuation: note('continuation'), calendar: note('calendar'),
    receipt(chosen) { calls.push(['receipt', chosen]); }, visibility(chosen, confirmed) { calls.push(['visibility', chosen, confirmed]); }, moneyRefresh: note('money'),
    budget() { calls.push(['budget']); return budget; }, invalid() { calls.push(['invalid']); return invalid; },
    displayName() { calls.push(['name']); return 'Exact campus'; }, report(view) { calls.push(['report', view]); },
  };
  return { effects, calls };
}
// Frozen pre-migration projection, not another application calculator.
function oldUpdate(state: StudyViewState, cfg: StudyViewConfig, e: StudyViewEffects) {
  const fixed = e.fixedDuration();
  if (fixed && state.months !== fixed) { state.months = fixed; state.tuition = null; e.clearTuition(); state.feeMode = ''; }
  e.timing(); e.school(); const chosen = Boolean(state.school); e.housing(); e.inquiry(); e.continuation(); e.calendar(); e.receipt(chosen); e.visibility(chosen, Boolean(state.confirmed));
  if (!chosen) { e.report({ kind: 'message', text: cfg.pending }); return; }
  e.moneyRefresh(); const result = e.budget(), invalid = e.invalid();
  if (!result || invalid) { e.report({ kind: 'message', text: cfg.copy.invalid }); return; }
  const name = e.displayName(), c = cfg.copy;
  const date = (value: string | null) => { if (!value) return c.unknownDate; const [year, month] = value.split('-').map(Number); return new Intl.DateTimeFormat(cfg.language === 'jp' ? 'ja-JP' : cfg.language === 'en' ? 'en-US' : 'ru-RU', { year: 'numeric', month: 'short' }).format(new Date(year!, month! - 1, 1)); };
  if (result.kind === 'unified') { e.report({ kind: 'unified', value: result.value, context: `${name} · ${state.city} · ${state.months} ${c.month} · ${result.value.dateKnown ? `${date(state.start)} → ${date(result.value.end)}` : c.unknownDate}` }); return; }
  const b = result.value;
  e.report({ kind: 'legacy', data: {
    language: cfg.language, title: b.complete ? c.total : c.partial, total: b.total,
    school: `${name} · ${state.city} · ${state.months} ${c.month}`, period: `${c.period}: ${date(state.start)} → ${date(b.end)}`,
    missing: b.missing.length ? c.missing + b.missing.map(key => c[key]).join('; ') : '',
    rows: [{ label: c.tuition, value: state.tuition }, { label: c.rentRow, value: b.rentTotal }, { label: c.livingRow, value: b.livingTotal }, { label: c.flight, value: state.flight }, { label: c.setup, value: state.setup }, { label: c.reserveRow, value: b.contingency }],
    monthly: state.rent === null || state.living === null ? null : b.monthly, complete: b.complete, gap: b.gap, savings: b.monthsLeft ? b.monthlySavings : null,
    copy: { monthly: c.monthly, gap: c.gap, savings: c.savings, unknown: c.unknown }, note: b.complete ? !b.dateKnown ? c.dateHint : b.gap === 0 ? c.enough : b.monthsLeft ? c.savingsNote : c.past : '',
  } });
}
test('study refresh matches the old projection, mutation and effect order across 672 combinations', () => {
  const budgets: (StudyViewBudget | null)[] = [null, { kind: 'unified', value: { dateKnown: false, end: null } }, ...[legacy(), { ...legacy(), complete: true, missing: [] }, { ...legacy(), complete: true, dateKnown: false, end: null }, { ...legacy(), complete: true, monthsLeft: 0 }, { ...legacy(), complete: true, gap: 0 }].map(value => ({ kind: 'legacy' as const, value }))];
  let checked = 0;
  for (const language of ['ru','en','jp'] as const) for (const school of ['', 'language-0']) for (const months of [12, 24]) for (const fixed of [undefined, 24]) for (const invalid of [false, true]) for (const rent of [null, 0]) for (const budget of budgets) {
    const before = { ...base(), school, months, rent }, next = structuredClone(before), cfg = config(language), old = fixture(before, budget, invalid, fixed), fresh = fixture(next, budget, invalid, fixed);
    oldUpdate(before, cfg, old.effects); assert.equal(createStudyView(next, cfg, fresh.effects, () => true).update(), true);
    assert.deepEqual(next, before); assert.deepEqual(fresh.calls, old.calls); checked++;
  }
  assert.equal(checked, 672);
});
test('legacy projection preserves null versus zero and uses borrowed precomputed figures, including missing dates', () => {
  const state = base(), cfg = config(), budget = { ...legacy(), total: 987654, monthly: 87654, complete: true, dateKnown: false, end: null, monthsLeft: null };
  const view = legacyStudyView(state, budget, cfg, '<Campus>');
  assert.equal(view.total, 987654); assert.equal(view.rows[0]!.value, null); assert.equal(view.rows[1]!.value, 0); assert.equal(view.monthly, 87654); assert.equal(view.savings, null); assert.equal(view.note, cfg.copy.dateHint); assert.match(view.school, /^<Campus>/);
  assert.equal(legacyBudgetReportSchema.safeParse(view).success, true); state.rent = null; assert.equal(legacyStudyView(state, budget, cfg, 'Campus').monthly, null);
});
test('retired/detached refreshes cannot normalize state, calculate or render', () => {
  const state = base(), before = structuredClone(state), f = fixture(state, null, false, 24); let live = false;
  const controller = createStudyView(state, config(), f.effects, () => live);
  assert.equal(controller.update(), false); live = true; controller.destroy(); controller.destroy(); assert.equal(controller.update(), false); assert.deepEqual(state, before); assert.deepEqual(f.calls, []);
});

async function nativeFixture(t: TestContext) {
  const dom = new JSDOM('<main><div class="route-result-grid"></div></main>', { url: 'https://guide.example', pretendToBeVisual: true }), w = dom.window;
  for (const key of ['window','document','HTMLElement','Node','Event','CustomEvent','MouseEvent','navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = await import('react-dom/client'), roots = new Map<HTMLElement, ReturnType<typeof createRoot>>(), cleanup = new Map<HTMLElement, () => void>(), container = w.document.querySelector('main')!;
  let shell!: ReturnType<typeof bindStudyPlanShell>;
  act(() => { shell = bindStudyPlanShell(container, { language: 'en', housing: 'dorm', residence: null, copy: { title: 'Plan', intro: '', selected: 'Selected', school: 'School', basic: 'Study', expenses: 'Costs', housing: 'Housing', housingOptions: ['Dorm','Share','Apartment','Other'], courseNote: '', schoolLink: '', estimate: '', setupNote: '', source: '', feesSource: '', disclaimer: '', print: 'Print', saveNote: '' } }, { onPrint() {} }, { render(host, content) { let root = roots.get(host); if (!root) { root = createRoot(host); roots.set(host, root); } flushSync(() => root.render(content)); }, unmount(host) { cleanup.get(host)?.(); cleanup.delete(host); roots.get(host)?.unmount(); roots.delete(host); }, cleanup(host, fn) { cleanup.set(host, fn); } }); });
  const state = base(), f = fixture(state, { kind: 'legacy', value: legacy() });
  const fields: Record<string, HTMLInputElement> = {};
  for (const name of ['tuition', 'rent', 'flight']) { const input = w.document.createElement('input'); input.name = name; input.type = 'number'; input.min = '0'; input.value = state[name] === null ? '' : String(state[name]); shell.form.append(input); fields[name] = input; }
  const owned = w.document.createElement('label'); owned.dataset.studyMoneyRoot = ''; fields.rent!.replaceWith(owned); owned.append(fields.rent!); fields.rent!.setAttribute('aria-invalid', 'keep-owner');
  const guide = w.document.createElement('div'), draft = w.document.createElement('input'); guide.className = 'housing-guide'; draft.type = 'number'; draft.min = '0'; draft.value = '-1'; guide.append(draft); shell.form.append(guide);
  let fixed: number | undefined, receipt = true;
  const ports: StudyViewPorts = { ...f.effects, fixedDuration: () => fixed, hasReceipt: () => receipt, receipt() { f.calls.push(['receipt']); }, report(host, view) { assert.equal(host, container.querySelector('.study-budget')); f.calls.push(['report', view]); } };
  const view = bindStudyView(shell.form, state, config(), ports);
  const retire = () => act(() => { for (const [host, root] of roots) { cleanup.get(host)?.(); root.unmount(); } roots.clear(); });
  t.after(() => { retire(); w.close(); }); return { w, shell, state, fields, f, ports, view, retire, fixed(value?: number) { fixed = value; }, receipt(value: boolean) { receipt = value; } };
}
test('native refresh excludes housing drafts, keeps invalid raw input/focus and does not overwrite React-owned validation', async t => {
  const f = await nativeFixture(t); act(() => { f.view.update(); }); assert.equal(f.shell.receipt.hidden, false);
  f.fields.flight!.value = '-1'; f.fields.flight!.focus(); act(() => { f.view.update(); });
  assert.equal(f.fields.flight!.value, '-1'); assert.equal(f.w.document.activeElement, f.fields.flight); assert.equal(f.fields.flight!.getAttribute('aria-invalid'), 'true'); assert.equal(f.fields.rent!.getAttribute('aria-invalid'), 'keep-owner'); assert.deepEqual(f.f.calls.at(-1), ['report', { kind: 'message', text: config().copy.invalid }]);
  f.fields.flight!.value = ''; f.receipt(false); act(() => { f.view.update(); }); assert.equal(f.fields.flight!.getAttribute('aria-invalid'), 'false'); assert.equal(f.shell.receipt.hidden, true);
});
test('native fixed-duration refresh clears only stale tuition once and pending choice hides outputs without calculating', async t => {
  const f = await nativeFixture(t); f.fixed(24); f.state.tuition = 999; f.fields.tuition!.value = '999'; act(() => { f.view.update(); });
  assert.equal(f.state.months, 24); assert.equal(f.state.tuition, null); assert.equal(f.fields.tuition!.value, ''); assert.equal(f.state.feeMode, '');
  f.state.tuition = 123; f.fields.tuition!.value = '123'; act(() => { f.view.update(); }); assert.equal(f.fields.tuition!.value, '123');
  f.state.school = ''; f.f.calls.length = 0; act(() => { f.view.update(); }); assert.equal(f.shell.form.querySelectorAll('fieldset')[1]!.hidden, true); assert.equal(f.shell.section.querySelector<HTMLElement>('.study-timeline')!.hidden, true); assert.equal(f.shell.receipt.hidden, true); assert.equal(f.f.calls.some(call => Array.isArray(call) && call[0] === 'budget'), false);
});
test('native view bindings reject duplicates/missing targets and retire with the shell', async t => {
  const f = await nativeFixture(t); assert.throws(() => bindStudyView(f.shell.form, f.state, config(), f.ports));
  f.view.destroy(); f.fields.tuition!.remove(); assert.throws(() => bindStudyView(f.shell.form, f.state, config(), f.ports)); f.shell.form.append(f.fields.tuition!);
  const view = bindStudyView(f.shell.form, f.state, config(), f.ports);
  const parent = f.shell.form.parentNode!; f.shell.form.remove(); assert.equal(view.update(), false); parent.appendChild(f.shell.form);
  f.retire(); const before = structuredClone(f.state); assert.equal(view.update(), false); assert.equal(f.view.update(), false); view.destroy(); assert.deepEqual(f.state, before); assert.deepEqual(f.f.calls, []); assert.throws(() => bindStudyView(f.shell.form, f.state, config(), f.ports));
});
