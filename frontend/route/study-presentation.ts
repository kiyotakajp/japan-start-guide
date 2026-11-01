import type { StudyPlanCopy } from './study-plan-copy';
import type { StudyMoneyData, StudyMoneyName } from './StudyMoneyFields';
import type { StudyTimelineData } from './StudyCalendar';

export interface StudyPresentationState extends Record<StudyMoneyName, number | null> {
  school: string; confirmed: boolean; months: number | null;
}

/** Read-only presentation of the canonical model. No totals, persistence or default choices. */
export function createStudyPresentation(state: StudyPresentationState, copy: StudyPlanCopy, limit: number, displayName: () => string) {
  const field = (name: StudyMoneyName) => ({ label: copy[name], initial: state[name], help: name === 'tuition' ? copy.tuitionNote : '' });
  const timeline: StudyTimelineData = {
    title: copy.timeline, note: copy.timelineNote,
    stages: copy.stages.map((title, index) => ({ title, note: copy.stageNotes[index]! })),
  };
  const money: StudyMoneyData = { limit, placeholder: copy.unknown, fields: {
    tuition: field('tuition'), rent: field('rent'), living: field('living'), flight: field('flight'),
    setup: field('setup'), funds: field('funds'), reserve: field('reserve'),
  } };
  return {
    timeline, money,
    selected: () => Boolean(state.school && state.confirmed),
    title: () => `${displayName()} · ${state.months} ${copy.month}`.slice(0, 180),
    tasks: () => copy.stages.map(title => `${title} — ${displayName()}`.slice(0, 200)),
  };
}
