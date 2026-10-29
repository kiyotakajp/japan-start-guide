import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
import { createStudyFees, feeOptionSchema, feeQuoteSchema, schoolFeeLabel, studyFeesSchema } from '../frontend/route/study-fees';
import type { StudyFeeState, StudyFeesData, StudyFeesModel } from '../frontend/route/study-fees';
import { studyFeesCopy } from '../frontend/route/study-fees-copy';

const context = createContext(); runInContext(await readFile(new URL('../assets/js/school-fees.js', import.meta.url), 'utf8'), context);
const model = context.JSGSchoolFees as StudyFeesModel;
const initial = (): StudyFeeState => ({ city: 'Kyoto', months: 24, start: '2027-04', feeOption: 'isi-kyoto', feeMode: '', tuition: null });
function mount(state = initial(), name = 'ISI Japanese Language School') {
  let view: StudyFeesData | undefined, notifications = 0, writes = 0, locked = false;
  const ui = createStudyFees(state, () => name, 'en', model, { paint(data) { view = data; }, tuition() { writes++; }, notify() { notifications++; }, locked: () => locked });
  return { ui, state, view: () => view!, notifications: () => notifications, writes: () => writes, lock(value: boolean) { locked = value; } };
}

test('controller delegates price/date decisions to the existing catalogue across every verified campus', () => {
  let cases = 0;
  for (const name of ['ISI Japanese Language School', 'ARC Tokyo Japanese Language School', 'GenkiJACS']) {
    const all = model.list(name) as { id: string; city: string }[];
    for (const option of all) for (const months of [6, 12, 15, 18, 21, 24]) for (const start of ['', '2026-04', '2027-01', '2027-04', '2027-07', '2027-10', '2028-01', '2029-04']) for (const mode of ['', 'manual', 'official']) {
      const state: StudyFeeState = { city: option.city, months, start, feeOption: option.id, feeMode: mode, tuition: mode === 'manual' ? 123456 : null };
      const expected = feeQuoteSchema.parse(model.quote(name, state)), ctx = mount(state, name);
      assert.equal(state.feeOption, option.id); assert.equal(ctx.view().quote.status, expected.status);
      assert.equal(state.tuition, mode === 'manual' ? 123456 : expected.status === 'available' ? expected.total : null);
      assert.equal(state.feeMode, mode === 'manual' ? 'manual' : 'official'); assert.equal(ctx.notifications(), 0);
      if (mode !== 'manual') assert.equal(state.feeVersion, expected.status === 'available' ? expected.version : '');
      assert.equal(studyFeesSchema.safeParse(ctx.view()).success, true); ctx.ui.destroy(); cases++;
    }
  }
  assert.ok(cases >= 2000);
});

test('manual quotes survive startup/localization, zero is known and official restore ignores saved totals', () => {
  const state = { ...initial(), feeMode: 'manual', tuition: 0, feeVersion: 'old' };
  const ctx = mount(state); assert.equal(ctx.writes(), 0); assert.equal(state.tuition, 0);
  const before = structuredClone(state); let japanese: StudyFeesData | undefined;
  createStudyFees(state, () => 'ISI Japanese Language School', 'jp', model, { paint(data) { japanese = data; }, tuition() { assert.fail('Manual tuition must not be overwritten'); }, notify() { assert.fail('No save during localization'); }, locked: () => false });
  assert.deepEqual(state, before); assert.equal(japanese?.language, 'jp'); assert.equal(japanese?.official, false);
  const restored = mount({ ...initial(), feeMode: 'official', tuition: 1 }); assert.equal(restored.state.tuition, 1890000); assert.equal(restored.view().official, true);
});

test('programme reconciliation retains an explicit valid choice, and only a unique match replaces an incompatible one on date changes', () => {
  const ctx = mount({ ...initial(), feeOption: 'isi-shibuya-career', city: 'Tokyo', months: 12 });
  assert.equal(ctx.state.feeOption, 'isi-shibuya-career'); assert.equal(ctx.state.tuition, 1055000);
  ctx.state.months = 24; ctx.ui.change('months'); assert.equal(ctx.state.feeOption, 'isi-shibuya-career');
  const arc = mount({ ...initial(), feeOption: 'arc-kyoto', months: 12 }, 'ARC Tokyo Japanese Language School');
  assert.equal(arc.state.feeOption, 'arc-kyoto'); assert.equal(arc.state.tuition, null);
  arc.ui.change('start'); assert.equal(arc.state.feeOption, 'arc-kyoto-culture'); assert.equal(arc.state.tuition, 947340);
  arc.state.start = ''; arc.ui.change('start'); assert.equal(arc.state.tuition, null); assert.equal(arc.view().quote.status, 'date');
  arc.state.city = 'Sapporo'; arc.ui.change('city'); assert.equal(arc.state.feeOption, ''); assert.equal(arc.view().options.length, 0); assert.equal(arc.view().quote.status, 'unsupported');
});

test('manual-to-official is one explicit action, blocked when saving and never applies an obsolete quote', () => {
  const ctx = mount({ ...initial(), feeMode: 'manual', tuition: 777777 }); ctx.lock(true);
  assert.equal(ctx.ui.useOfficial(), false); assert.equal(ctx.state.tuition, 777777); assert.equal(ctx.notifications(), 0);
  ctx.lock(false); assert.equal(ctx.ui.useOfficial(), true); assert.equal(ctx.state.tuition, 1890000); assert.equal(ctx.notifications(), 1);
  assert.equal(ctx.ui.useOfficial(), false); assert.equal(ctx.notifications(), 1);
  ctx.state.tuition = 999999; ctx.ui.change('tuition'); assert.equal(ctx.state.feeVersion, '');
  ctx.state.start = '2030-04'; assert.equal(ctx.ui.useOfficial(), false); assert.equal(ctx.state.tuition, 999999); assert.equal(ctx.state.feeMode, 'manual');
  assert.equal(ctx.view().quote.status, 'date'); assert.equal(ctx.notifications(), 1);
});

test('destroyed controllers cannot mutate the shared state, write fields, notify or repaint', () => {
  const ctx = mount({ ...initial(), feeMode: 'manual', tuition: 1 }), before = structuredClone(ctx.state), view = ctx.view();
  ctx.ui.destroy(); assert.equal(ctx.ui.useOfficial(), false); ctx.ui.change('start'); ctx.ui.change('tuition');
  assert.deepEqual(ctx.state, before); assert.equal(ctx.view(), view); assert.equal(ctx.writes(), 0); assert.equal(ctx.notifications(), 0);
});

test('runtime contracts reject malformed fee values and source metadata instead of coercing them', () => {
  const option = feeOptionSchema.parse((model.list('ISI Japanese Language School', 'Kyoto') as unknown[])[0]);
  const quote = feeQuoteSchema.parse(model.quote('ISI Japanese Language School', initial())); assert.equal(quote.status, 'available');
  assert.equal(feeQuoteSchema.safeParse({ ...quote, total: NaN }).success, false);
  assert.equal(feeQuoteSchema.safeParse({ ...quote, total: '1890000' }).success, false);
  assert.equal(feeQuoteSchema.safeParse({ ...quote, parts: [['tuition', -1]] }).success, false);
  assert.equal(feeOptionSchema.safeParse({ ...option, schedules: { 12: [13] } }).success, false);
  assert.equal(feeOptionSchema.safeParse({ ...option, source: { ...option.source, scope: 'visa' } }).success, false);
});

test('all locales keep the original copy keys and fee badge contract, without a second catalogue', () => {
  for (const language of ['ru', 'en', 'jp'] as const) {
    assert.deepEqual(Object.keys(studyFeesCopy[language]).sort(), Object.keys(studyFeesCopy.ru).sort());
    assert.equal(schoolFeeLabel('ISI Japanese Language School', language, model), `ISI Japanese Language School · ${studyFeesCopy[language].badge}`);
    assert.equal(schoolFeeLabel('No verified fees', language, model), 'No verified fees');
  }
});
