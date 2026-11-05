import { normalize, exploresEnglish } from './languages';
import type { Answers } from './languages';
import { needsStudyChoice } from './optional-answers';
import type { SaveFeedback } from './save-feedback';
import { draftKey, resultKey } from './draft-store';
import type { PreparationAction } from './LanguageAdvice';
import type {WorkBudgetState} from './work-budget-model';
import type {TripPlanState} from '../travel/trip-plan-model';

type State = Record<string, unknown>;
export interface ResultStudyState extends State {
  city?: string; residenceCity?: string; start?: string;
  continuation?: State & { city?: string; enabled?: boolean };
}
export interface EditedStudyState extends ResultStudyState { city: string; start: string }
export interface ResultCareerState extends State { city: string }
export interface ResultJourneyStage extends State { city?: string }
export interface ResultJourneyState extends State { first: ResultJourneyStage; second: ResultJourneyStage; work: ResultJourneyStage }
export interface ResultAnswers extends Answers, State {
  goal: 'study' | 'work' | 'move' | 'travel'; education?: string; targetDate?: string; targetUnknown?: boolean;
  studyPlan?: ResultStudyState; careerPlan?: ResultCareerState; journeyPlan?: ResultJourneyState;
}
export interface ResultCoordinatorModels {
  JSGWorkGuide: { normalize: (value: Partial<ResultAnswers>) => State & { workTarget: string; workSector: string } };
  JSGRouteMatcher: { languagePath: (value: ResultAnswers) => boolean };
  JSGStudyCareer: { normalize: (value: unknown) => ResultCareerState };
  JSGJourneyPlan?: { normalize: (value: unknown) => ResultJourneyState };
}
export interface ResultCoordinatorPorts {
  valid: (value: unknown) => value is ResultAnswers;
  live: () => boolean; busy: () => boolean;
  read: () => ResultAnswers | null; commit: (value: ResultAnswers) => void;
  preview: () => ResultAnswers | null; change: (value: ResultAnswers, apply: () => boolean) => void;
  before: () => void; feedback: SaveFeedback;
  write: (key: string, value: ResultAnswers) => boolean;
  href: () => string; replaceURL: (path: string) => void;
}
interface StudyCommit { answers: ResultAnswers; state: EditedStudyState; cityChanged: boolean; dateChanged: boolean }
type Messages = { saved: string; storage: string };
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const homes = (state: ResultStudyState) => [state.residenceCity || state.city, state.continuation?.city];

export function resultURL(href: string): string {
  const url = new URL(href);
  for (const key of ['work','mapCity','mapPath','mapTeaching','path','teaching','city','goal','preparation']) url.searchParams.delete(key);
  url.hash = 'result';
  return url.pathname + url.search + url.hash;
}

/** One lifecycle, not another answer store. The host lends its canonical state and unchanged models. */
export function createResultCoordinator(ports: ResultCoordinatorPorts, models: ResultCoordinatorModels) {
  let generation = 0;
  return {
    invalidate() { generation++; },
    begin(value: unknown, persist = true) {
      if (!ports.live() || !ports.valid(value)) return null;
      const token = ++generation;
      ports.before();
      if (persist || ports.feedback.snapshot().goal !== value.goal) ports.feedback.reset(value.goal);
      else ports.feedback.localize();
      const data: ResultAnswers = { ...value, ...normalize(value), ...models.JSGWorkGuide.normalize(value.goal === 'work' ? value : {}) };
      const englishRoute = exploresEnglish(data), studyChoice = needsStudyChoice(data, models.JSGRouteMatcher.languagePath(data));
      if (englishRoute || studyChoice) delete data.studyPlan;
      if (data.goal === 'study') {
        data.careerPlan = models.JSGStudyCareer.normalize(data.careerPlan);
        if (models.JSGJourneyPlan) data.journeyPlan = models.JSGJourneyPlan.normalize(data.journeyPlan);
      } else delete data.careerPlan;
      ports.commit(data);
      let previousHomes = data.studyPlan ? homes(data.studyPlan) : [];
      const active = () => token === generation && ports.live();
      const editable = () => active() && !ports.busy() && ports.feedback.snapshot().phase !== 'saving';
      const request = (next: ResultAnswers, apply: () => void) => {
        if (!editable()) return false;
        ports.change(next, () => { if (!editable()) return false; apply(); return true; });
        return true;
      };
      const save = (messages: Messages) => {
        const current = ports.read(); if (!current) return;
        const stored = ports.write(resultKey, current);
        ports.write(draftKey, current);
        ports.feedback.dirty(stored ? messages.saved : messages.storage, stored);
      };
      return {
        data, englishRoute, studyChoice, active,
        adoptStudy(state: ResultStudyState) {
          if (!active()) return false;
          ports.commit({ ...data, studyPlan: clone(state) }); return true;
        },
        adopt(kind: 'tripPlan' | 'workPlan', state: State | WorkBudgetState | TripPlanState) {
          const current = ports.read(); if (!active() || !current) return false;
          ports.commit({ ...current, [kind]: state }); return true;
        },
        plan(kind: 'tripPlan' | 'workPlan', state: State | WorkBudgetState | TripPlanState, messages: Messages, after: () => void = () => {}) {
          const current = ports.read(); if (!editable() || !current) return false;
          ports.commit({ ...current, [kind]: state }); save(messages); after(); return true;
        },
        study(state: EditedStudyState, messages: Messages, beforeSave: (value: StudyCommit) => void, afterSave: () => void) {
          const current = ports.read(), previous = ports.preview() || current;
          if (!editable() || !current || !previous) return false;
          const cityChanged = current.studyPlan?.city !== state.city, dateChanged = current.studyPlan?.start !== state.start;
          let next: ResultAnswers = { ...previous, studyPlan: state };
          const nextHomes = homes(state);
          if (data.goal === 'study' && models.JSGJourneyPlan) {
            const journey = models.JSGJourneyPlan.normalize(previous.journeyPlan);
            if (previousHomes.length && nextHomes[0] !== previousHomes[0]) {
              journey.second.moving = null; if (!state.continuation?.enabled) journey.work.moving = null;
            }
            if (previousHomes.length && nextHomes[1] !== previousHomes[1]) {
              journey.second.moving = null; journey.work.moving = null;
              if (!journey.second.city) journey.second.setup = null;
            }
            next = { ...next, journeyPlan: journey };
          }
          if (dateChanged) { next.targetDate = state.start; next.targetUnknown = !state.start; }
          next = clone(next);
          return request(next, () => {
            ports.commit(next); previousHomes = nextHomes;
            // Facts/catalogue still update before the two existing browser writes.
            beforeSave({ answers: next, state, cityChanged, dateChanged });
            if (!active()) return;
            save(messages); afterSave();
          });
        },
        career(state: unknown, messages: Messages, after: () => void) {
          const previous = ports.preview() || ports.read(); if (!editable() || !previous) return false;
          const career = models.JSGStudyCareer.normalize(state);
          let next: ResultAnswers = { ...previous, careerPlan: career };
          if (models.JSGJourneyPlan && previous.careerPlan?.city !== career.city) {
            const journey = models.JSGJourneyPlan.normalize(previous.journeyPlan);
            journey.work = { ...journey.work, city: '', rent: null, setup: null, moving: null };
            next = { ...next, journeyPlan: journey };
          }
          return request(next, () => { ports.commit(clone(next)); save(messages); after(); });
        },
        journey(state: ResultJourneyState, messages: Messages, after: () => void) {
          const previous = ports.preview() || ports.read(); if (!editable() || !previous) return false;
          const next = { ...previous, journeyPlan: state };
          return request(next, () => { ports.commit(clone(next)); save(messages); after(); });
        },
        alternative(state: EditedStudyState, apply: (next: ResultAnswers) => void) {
          const current = ports.read(); if (!editable() || !current?.studyPlan) return false;
          const next: ResultAnswers = { ...current, studyPlan: state };
          if (state.start !== current.studyPlan.start) { next.targetDate = state.start; next.targetUnknown = false; }
          return request(next, () => apply(next));
        },
        preparation(action: PreparationAction) {
          const current = ports.read(); if (!editable() || !current) return null;
          if (action === 'school' && models.JSGRouteMatcher.languagePath(current)) return { kind: 'inspect' as const };
          if (action === 'skip' && current.languagePath === 'skip') return null;
          const next: ResultAnswers = { ...current, languagePath: action };
          if (action === 'skip' && next.studyTarget === 'language') next.studyTarget = 'undecided';
          delete next.studyPlan; delete next.languageSchool;
          return { kind: 'replace' as const, answers: next };
        },
        preferences(patch: Partial<Pick<ResultAnswers, 'studyTarget' | 'studyTeaching' | 'languagePath'>>) {
          const current = ports.read(); return editable() && current ? { ...current, ...patch } : null;
        },
        workChoice(patch: State) {
          const current = ports.read(); if (!editable() || !current) return null;
          const next = { ...current, ...patch };
          return { ...next, ...models.JSGWorkGuide.normalize(next) };
        },
        finish() {
          const current = ports.read(); if (!active() || !current) return false;
          if (persist) {
            const stored = ports.write(resultKey, current); ports.write(draftKey, current);
            if (!stored) ports.feedback.dirty(null, false);
            ports.replaceURL(resultURL(ports.href()));
          }
          return true;
        },
      };
    },
  };
}
