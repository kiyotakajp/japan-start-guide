import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { studyPlanText } from '../frontend/route/study-plan-copy';
import { createStudyPresentation } from '../frontend/route/study-presentation';
import type { StudyPresentationState } from '../frontend/route/study-presentation';
import { studyPlanShellSchema } from '../frontend/route/StudyPlanShell';
import { studyMoneySchema } from '../frontend/route/StudyMoneyFields';
import { studyTimelineSchema } from '../frontend/route/StudyCalendar';

const fingerprints = {
  ru: '5e3a5d391c97b067dd30a11fa661b3ea376b9c0ad8608c0f5bc6702c5142b3a1',
  en: '3c10274243fdb2f544f846106d4d28093279ee16ee06c8ea7635778225de1a48',
  jp: '4fe660925b345f56dd879c868b33c4fc7ddd02e82e8e8f95ea14de35d8e178bb',
};
const base = (): StudyPresentationState => ({ school: '', confirmed: false, months: 12, tuition: null, rent: 57000, living: 64000, flight: null, setup: null, funds: 0, reserve: 15 });

test('every RU/EN/JP message, order and override matches the pre-migration fingerprint', () => {
  for (const language of ['ru', 'en', 'jp'] as const) {
    const data = studyPlanText(language);
    assert.equal(createHash('sha256').update(JSON.stringify(data)).digest('hex'), fingerprints[language]);
    assert.equal(data.c.duration, data.timing.duration); assert.equal(data.c.period, data.timing.period); assert.equal(data.c.courseNote, data.timing.courseNote);
    assert.equal(data.c.stages.length, 6); assert.equal(data.c.stageNotes.length, 6);
    assert.equal(studyPlanShellSchema.safeParse({ language, copy: data.c, housing: 'dorm', residence: null }).success, true);
    assert.deepEqual(Object.keys(data.c).sort(), Object.keys(studyPlanText('ru').c).sort());
  }
});
test('unsupported language names retain the old Russian fallback, without inherited object keys', () => {
  for (const language of ['', 'ja', 'RU', 'fr', '__proto__', 'constructor', 'toString']) assert.deepEqual(studyPlanText(language), studyPlanText('ru'));
  const first = studyPlanText('jp'), second = studyPlanText('jp');
  assert.notEqual(first.c, second.c); assert.equal(first.timing, second.timing);
});
test('initial money fields, six-stage timeline and live metadata preserve 648 old projections', () => {
  let checked = 0;
  for (const language of ['ru', 'en', 'jp']) for (const school of ['', 'language-0', 'college-0', 'retired-999']) for (const confirmed of [false, true]) for (const months of [null, 12, 48]) for (const amount of [null, 0, 100000000]) for (const name of ['', 'ISI 京都 — exact campus', '日本語学校'.repeat(80)]) {
    const state = Object.freeze({ ...base(), school, confirmed, months, tuition: amount, rent: amount, funds: amount });
    const c = studyPlanText(language).c, before = JSON.stringify(state), view = createStudyPresentation(state, c, 100000000, () => name);
    const fields = Object.fromEntries(['tuition', 'rent', 'living', 'flight', 'setup', 'funds', 'reserve'].map(key => {
      const name = key as keyof Pick<StudyPresentationState, 'tuition' | 'rent' | 'living' | 'flight' | 'setup' | 'funds' | 'reserve'>;
      return [name, { label: c[name], initial: state[name], help: name === 'tuition' ? c.tuitionNote : '' }];
    }));
    assert.deepEqual(view.money, { limit: 100000000, placeholder: c.unknown, fields });
    assert.deepEqual(view.timeline, { title: c.timeline, note: c.timelineNote, stages: c.stages.map((title, index) => ({ title, note: c.stageNotes[index] })) });
    assert.equal(view.selected(), Boolean(state.school && state.confirmed));
    assert.equal(view.title(), `${name} · ${state.months} ${c.month}`.slice(0, 180));
    assert.deepEqual(view.tasks(), c.stages.map(title => `${title} — ${name}`.slice(0, 200)));
    assert.equal(studyMoneySchema.safeParse(view.money).success, true); assert.equal(studyTimelineSchema.safeParse(view.timeline).success, true);
    assert.equal(JSON.stringify(state), before); checked++;
  }
  assert.equal(checked, 648);
});
test('metadata borrows the live state and campus name; generating it never changes money or confirms a school', () => {
  const state = base(), copy = studyPlanText('en').c; let name = 'Unselected';
  const view = createStudyPresentation(state, copy, 100000000, () => name);
  const initial = JSON.stringify(view.money); assert.equal(view.selected(), false);
  state.school = 'language-10'; state.confirmed = true; state.months = 24; state.tuition = 123456; name = 'ISI Kyoto';
  assert.equal(view.selected(), true); assert.equal(view.title(), 'ISI Kyoto · 24 months');
  assert.ok(view.tasks().every(task => task.endsWith('ISI Kyoto'))); assert.equal(JSON.stringify(view.money), initial);
  assert.equal(state.tuition, 123456); state.confirmed = false; assert.equal(view.selected(), false);
  const tasks = view.tasks(); tasks.pop(); assert.equal(view.tasks().length, 6); assert.equal(copy.stages.length, 6);
});
