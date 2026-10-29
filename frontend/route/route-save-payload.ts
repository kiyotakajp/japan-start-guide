import { z } from 'zod';
import { exploresEnglish } from './languages';
import { workLabel } from './work-label';
import type { Language } from './languages';

const state = z.object({}).passthrough();
const saveAnswersSchema = z.object({
  goal: z.enum(['study', 'work', 'move', 'travel']),
  studyPlan: z.object({ school: z.string(), feeMode: z.string().optional() }).passthrough().optional(),
  careerPlan: z.object({ enabled: z.boolean().optional() }).passthrough().optional(),
  workPlan: z.object({ city: z.string().optional(), regions: z.unknown().optional() }).passthrough().optional(),
  tripPlan: state.optional(),
}).passthrough();
export type SaveAnswers = z.infer<typeof saveAnswersSchema>;
export interface ChecklistItem { category: string; itemKey: string; title: string; completed: boolean; dueDate: string | null }
export interface PreparedRouteSave {
  item: { itemType: 'route'; itemKey: string; title: string; metadata: { goal: SaveAnswers['goal']; answers: SaveAnswers; [key: string]: unknown } };
  tasks: ChecklistItem[];
}
interface School { id: string; name: string; [key: string]: unknown }
interface Journey extends Record<string, unknown> { budget: unknown; path: unknown; housing?: Record<string, unknown>[] }
interface ShortBudget { version: unknown; total: unknown; totalLow: unknown; complete: unknown; missing: unknown }
/** Data-only boundary to the checked-in JS calculators; no second price/date formula. */
export interface RouteSaveModels {
  JSGGuideCatalog: { cityLabel: (city: string, language: Language) => string };
  JSGStudyPlan: { schools: (catalogue: unknown) => School[]; calculate: (state: SaveAnswers['studyPlan']) => unknown };
  JSGRouteBudget?: { calculate: (state: SaveAnswers['studyPlan'], school: School | undefined) => unknown };
  JSGStudyContinuation?: { calculate: (state: SaveAnswers['studyPlan']) => unknown };
  JSGJourneyPlan?: { calculate: (answers: SaveAnswers) => Journey | null };
  JSGSchoolFees?: { quote: (name: string, state: SaveAnswers['studyPlan']) => { status: string; option: { source: unknown }; version: unknown; parts: unknown; total: unknown; low: unknown } };
  JSGRouteMatcher?: { match: (answers: SaveAnswers, catalogue: unknown) => { items: { id: string; kind: string }[] } };
  JSGStudyCareer: { accountNote: (answers: SaveAnswers, language: Language) => string; tasks: (answers: SaveAnswers, language: Language) => ChecklistItem[]; copy: Record<Language, { budget: string }> };
  JSGTripBudget: { calculate: (state: SaveAnswers['tripPlan']) => ShortBudget & { route?: { id: string } | null } };
  JSGWorkBudget: { calculate: (state: SaveAnswers['workPlan']) => ShortBudget };
}
export interface RouteSaveContext {
  recommendation: { title: string; planKey: string; actions: readonly (readonly [string, string])[] };
  study: { title: string; tasks: string[] } | null;
  trip: { title: string; tasks: ChecklistItem[] } | null;
  work: { title: string; tasks: ChecklistItem[] } | null;
}
const journeyKeys = ['version', 'total', 'totalLow', 'complete', 'datesReady', 'start', 'end', 'months', 'work', 'transitions', 'missing', 'fundingGap', 'monthlySavings'] as const;
const housingKeys = ['key', 'city', 'type', 'start', 'end', 'months', 'rent', 'utilities', 'management', 'monthly', 'setup', 'upfront', 'renewal', 'total'] as const;
const shortBudget = (budget: ShortBudget) => ({ version: budget.version, total: budget.total, totalLow: budget.totalLow, complete: budget.complete, missing: budget.missing });
const pick = (value: Record<string, unknown>, keys: readonly string[]) => Object.fromEntries(keys.filter(key => value[key] !== undefined).map(key => [key, value[key]]));
// Same JSON representation as the API and old drafts; callers never lend live answers to a calculator/request.
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export function prepareRouteSave(value: unknown, language: Language, context: RouteSaveContext, models: RouteSaveModels, now = new Date().toISOString()): PreparedRouteSave {
  const answers = saveAnswersSchema.parse(clone(value)), { recommendation: rec, study, trip, work } = context;
  const metadata: PreparedRouteSave['item']['metadata'] = { url: `personal-route.html?saved=${answers.goal}#result`, goal: answers.goal, planKey: rec.planKey, answers, generatedAt: now };
  if (answers.goal === 'study' && answers.careerPlan?.enabled) metadata.note = models.JSGStudyCareer.accountNote(answers, language);
  if (answers.goal === 'work' && study && answers.workPlan?.city) metadata.note = [workLabel(answers.workPlan.regions, language), models.JSGGuideCatalog.cityLabel(answers.workPlan.city, language), models.JSGStudyCareer.copy[language].budget].filter(Boolean).join(' · ');
  const school = study ? models.JSGStudyPlan.schools(models.JSGGuideCatalog).find(item => item.id === answers.studyPlan?.school) : undefined;
  if (study) metadata.studyBudget = models.JSGRouteBudget ? models.JSGRouteBudget.calculate(answers.studyPlan, school) : models.JSGStudyPlan.calculate(answers.studyPlan);
  if (study && models.JSGStudyContinuation) metadata.studyPathBudget = models.JSGStudyContinuation.calculate(answers.studyPlan);
  if (study && answers.goal === 'study' && models.JSGJourneyPlan) {
    const journey = models.JSGJourneyPlan.calculate(answers);
    if (journey) {
      metadata.studyBudget = journey.budget; metadata.studyPathBudget = journey.path;
      // Keep the existing <=32 KB projection: do not duplicate catalogues and source records.
      const budget = pick(journey, journeyKeys);
      if (journey.housing?.length) budget.housing = journey.housing.map(item => pick(item, housingKeys));
      metadata.journeyBudget = budget;
    }
  }
  if (study && school && models.JSGSchoolFees) {
    const fees = models.JSGSchoolFees.quote(school.name, answers.studyPlan);
    if (answers.studyPlan?.feeMode === 'official' && fees.status === 'available') metadata.studyFees = { source: fees.option.source, version: fees.version, parts: fees.parts, total: fees.total, low: fees.low };
  }
  if (models.JSGRouteMatcher) metadata.recommendations = models.JSGRouteMatcher.match(answers, models.JSGGuideCatalog).items.map(({ id, kind }) => ({ id, kind }));
  if (study && answers.studyPlan) metadata.recommendations = [{ id: answers.studyPlan.school, kind: 'school' }];
  if (exploresEnglish(answers)) metadata.recommendations = [];
  if (trip) {
    const budget = models.JSGTripBudget.calculate(answers.tripPlan);
    metadata.tripBudget = shortBudget(budget); metadata.recommendations = budget.route ? [{ id: budget.route.id, kind: 'route' }] : [];
  }
  if (work) { metadata.workBudget = shortBudget(models.JSGWorkBudget.calculate(answers.workPlan)); metadata.recommendations = []; }
  const tasks = work?.tasks ?? trip?.tasks ?? (study?.tasks ?? rec.actions.map(([title]) => title)).map((title, index) => ({ category: 'personal-route', itemKey: study ? `personal-route:${answers.goal}:${answers.studyPlan?.school}:stage:${index + 1}` : `personal-route:${answers.goal}:${rec.planKey}:${index + 1}`, title, completed: false, dueDate: null }));
  return clone({ item: { itemType: 'route', itemKey: `personal:${answers.goal}`, title: work?.title ?? trip?.title ?? study?.title ?? rec.title, metadata }, tasks: [...tasks, ...models.JSGStudyCareer.tasks(answers, language)] });
}
