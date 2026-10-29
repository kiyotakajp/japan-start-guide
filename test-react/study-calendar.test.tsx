import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createContext, runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';
import { StudyCalendar, StudyTimeline, studyCalendarSchema, studyCalendarModelSchema, studyTimelineSchema } from '../frontend/route/StudyCalendar';
import type { StudyCalendarData } from '../frontend/route/StudyCalendar';
import { considersEnglish } from '../frontend/route/languages';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://guide.example' });
for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : dom.window[key], configurable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const { render, fireEvent, cleanup } = await import('@testing-library/react');
const data = (): StudyCalendarData => ({ language: 'en', model: { end: '2030-01', april: '2030-04', gap: 3, shorter: 15 }, source: 'https://www.studyinjapan.go.jp/en/planning/flow-chart/schedule.html', copy: { calendar: 'Check admission dates', finish: 'End boundary', intake: 'Typical April intake', gap: 'Possible gap', months: 'months', warning: 'Check graduation and gap arrangements', aligned: 'Aligned, not confirmed admission', deadlines: 'Check deadlines with both schools', shorter: 'A shorter period', availability: 'Not a confirmed course', apply: 'Choose this duration', dates: 'The school confirms the actual graduation date', timetable: 'Official preparation schedule' } });

test('calendar displays all three model facts, caveats and explicit duration choice without auto-applying it', () => {
  let chosen = 0, duration = 0; const value = data(), before = structuredClone(value), ui = render(<StudyCalendar data={value} onDuration={months => { chosen++; duration = months; }} />);
  try {
    assert.equal(chosen, 0); assert.equal(ui.container.querySelectorAll('.route-path-dates > div').length, 3);
    assert.match(ui.container.textContent!, /January 2030/); assert.match(ui.container.textContent!, /April 2030/); assert.match(ui.container.textContent!, /3 months/); assert.match(ui.container.textContent!, /Not a confirmed course/);
    const button = ui.container.querySelector<HTMLButtonElement>('[data-calendar-duration]')!; assert.equal(button.dataset.calendarDuration, '15'); fireEvent.click(button); assert.equal(chosen, 1); assert.equal(duration, 15); assert.deepEqual(value, before);
  } finally { cleanup(); }
});

test('aligned/no-alternative states do not offer unnecessary duration changes; hidden model has no invented dates', () => {
  const value = data(), ui = render(<StudyCalendar data={{ ...value, model: { end: '2029-04', april: '2029-04', gap: 0, shorter: 12 } }} onDuration={() => assert.fail('No automatic action')} />);
  try {
    assert.equal(ui.container.querySelector('button'), null); assert.match(ui.container.textContent!, /Aligned, not confirmed admission/);
    ui.rerender(<StudyCalendar data={{ ...value, model: { ...value.model!, shorter: null } }} onDuration={() => assert.fail('No action without a suggestion')} />); assert.equal(ui.container.querySelector('button'), null); assert.match(ui.container.textContent!, /Check graduation/);
    ui.rerender(<StudyCalendar data={{ ...value, model: null }} onDuration={() => assert.fail('No default date')} />); assert.equal(ui.container.childElementCount, 0);
  } finally { cleanup(); }
});

test('the explicit action respects inherited fieldset locking', () => {
  let chosen = 0; const ui = render(<fieldset><StudyCalendar data={data()} onDuration={() => { chosen++; }} /></fieldset>);
  try { const fieldset = ui.container.querySelector('fieldset')!, button = ui.container.querySelector('button')!; fieldset.disabled = true; fireEvent.click(button); assert.equal(chosen, 0); fieldset.disabled = false; fireEvent.click(button); assert.equal(chosen, 1); }
  finally { cleanup(); }
});

test('native disclosure inspection and source focus survive live calendar updates', () => {
  const value = data(), ui = render(<StudyCalendar data={value} onDuration={() => {}} />);
  try {
    const details = ui.container.querySelector('details')!, source = ui.container.querySelector('a')!; details.open = true; source.focus();
    ui.rerender(<StudyCalendar data={{ ...value, model: { end: '2029-04', april: '2029-04', gap: 0, shorter: null } }} onDuration={() => {}} />);
    assert.equal(ui.container.querySelector('details'), details); assert.equal(details.open, true); assert.equal(document.activeElement, source);
    assert.equal(source.rel, 'noopener noreferrer'); assert.equal(source.href, value.source);
  } finally { cleanup(); }
});

test('translated copy is text and unsafe/credentialed source URLs are never clickable', () => {
  const value = data(), ui = render(<StudyCalendar data={value} onDuration={() => {}} />);
  try {
    for (const source of ['javascript:alert(1)', 'http://example.com', '//example.com', 'https://user:password@example.com']) {
      ui.rerender(<StudyCalendar data={{ ...value, source, copy: { ...value.copy, warning: '<img src=x>' } }} onDuration={() => {}} />);
      assert.equal(ui.container.querySelector('a,img,script'), null); assert.match(ui.container.textContent!, /<img src=x>/);
    }
  } finally { cleanup(); }
});

test('preparation stages retain order, full notes and accessible decorative numbering', () => {
  const value = studyTimelineSchema.parse({ title: 'Preparation', note: 'Confirm school deadlines', stages: Array.from({ length: 6 }, (_, index) => ({ title: `Stage ${index + 1}`, note: `Full note ${index + 1}` })) });
  const ui = render(<StudyTimeline data={value} />);
  try {
    assert.equal(ui.container.querySelectorAll('ol > li').length, 6); assert.deepEqual([...ui.container.querySelectorAll('li > span')].map(node => [node.textContent, node.getAttribute('aria-hidden')]), Array.from({ length: 6 }, (_, index) => [`0${index + 1}`, 'true']));
    assert.deepEqual([...ui.container.querySelectorAll('li h4')].map(node => node.textContent), value.stages.map(stage => stage.title));
    assert.deepEqual([...ui.container.querySelectorAll('li p')].map(node => node.textContent), value.stages.map(stage => stage.note));
    ui.rerender(<StudyTimeline data={{ ...value, title: '<script>bad</script>' }} />); assert.equal(ui.container.querySelector('script'), null);
  } finally { cleanup(); }
});

test('runtime contracts require valid months/typed gaps and complete stage notes, including years after 2099', () => {
  const value = data(); assert.equal(studyCalendarSchema.safeParse(value).success, true);
  assert.equal(studyCalendarModelSchema.safeParse({ end: '2101-12', april: '2102-04', gap: 4, shorter: null }).success, true);
  for (const end of ['2030-13', 'bad', '2030-00']) assert.equal(studyCalendarModelSchema.safeParse({ ...value.model, end }).success, false);
  assert.equal(studyCalendarModelSchema.safeParse({ ...value.model, gap: '3' }).success, false); assert.equal(studyCalendarModelSchema.safeParse({ ...value.model, gap: 12 }).success, false);
  assert.equal(studyCalendarModelSchema.safeParse({ ...value.model, shorter: 16 }).success, false);
  assert.equal(studyTimelineSchema.safeParse({ title: 'Preparation', note: 'Keep', stages: [] }).success, false); assert.equal(studyTimelineSchema.safeParse({ title: 'Preparation', note: 'Keep', stages: [{ title: 'Missing note' }] }).success, false);
});

test('all existing period-boundary results remain valid view data without mutating answers or periods', async () => {
  const context = createContext({ JSGRouteLanguages: { considersEnglish } }); runInContext(await readFile(new URL('../assets/js/route-path.js', import.meta.url), 'utf8'), context);
  const calendar = context.JSGRoutePath.calendar as (answers: object, state: object) => unknown; let checked = 0;
  for (const year of [2026, 2027, 2028, 2099]) for (let month = 1; month <= 12; month++) for (const months of [6, 12, 15, 18, 21, 24]) {
    const answers = { goal: 'study', studyTarget: 'university' }, state = { school: 'language-0', start: `${year}-${String(month).padStart(2, '0')}`, months }, before = structuredClone({ answers, state });
    const result = studyCalendarModelSchema.parse(calendar(answers, state)); assert.equal(result.april.endsWith('-04'), true); assert.deepEqual({ answers, state }, before); checked++;
  }
  assert.equal(checked, 288);
});
