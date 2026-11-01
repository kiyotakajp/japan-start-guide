import { isStudyStartMonth } from './study-rules';
import type { HousingStage, HousingType } from './journey-housing';

export interface JourneyMoving { total: number; shipment: number; ticket: number; peak: boolean; source: string }
export interface JourneyMovingPolicy { groups: Readonly<Record<string, number>>; source: string }
export interface HousingStageInput {
  key: HousingStage; city: string; type?: unknown; months: number; start: string | null;
  school?: { name?: string } | null | undefined; previousCity?: string | null | undefined;
}
interface HousingExample { type: string; applicable: boolean; low: number; url: string; checked?: string }
interface HousingPlanningCost { value: number }
export interface HousingStageModels {
  JSGHousingData: {
    get: (city: string, school?: string) => { examples: HousingExample[]; statistic?: { amount: number } | null };
    planning: (input: { type: HousingType; rent: number; city: string; school: string | undefined }) => { costs: { utilities: HousingPlanningCost; management: HousingPlanningCost; fees: HousingPlanningCost; deposit: HousingPlanningCost } };
    statisticsUrl: string; checked: string;
  };
  JSGJourneyPlan: { addMonths: (start: string | null, months: number) => string | null };
}
export interface HousingStagePolicy {
  osakaDorm: { rent: number; checked: string };
  moving: (from: string, to: string, start: string | null) => JourneyMoving | null;
}
export interface HousingStageResult {
  key: HousingStage; city: string; type: HousingType; months: number; start: string; end: string | null;
  rent: number; utilities: number; management: number; fees: number; deposit: number; setup: number;
  monthly: number; renewal: number; upfront: number; total: number; moving: JourneyMoving | null;
  source: string; example: boolean; regional: boolean; rentBasis: string; checked: string;
}
export const journeyHousingMonth = (value: unknown): boolean => isStudyStartMonth(value || '');
/** Planning defaults only; preserve the original identity/coercion order, not a programme eligibility rule. */
export function journeyHousingDuration(school: unknown): number | null {
  return String((school as { id?: unknown } | null | undefined)?.id || school).startsWith('college-') ? 24
    : String((school as { id?: unknown } | null | undefined)?.id || school).startsWith('university-') ? 48 : null;
}
export function calculateJourneyMoving(from: string | null | undefined, to: string | null | undefined, start: string | null, policy: JourneyMovingPolicy): JourneyMoving | null {
  if (!from || !to) return null;
  if (from === to) return { total: 0, shipment: 0, ticket: 0, peak: false, source: policy.source };
  const near = policy.groups[from] && policy.groups[from] === policy.groups[to];
  const peak = !journeyHousingMonth(start) || [2, 3, 4].includes(Number(start!.slice(5)));
  const shipment = near ? (peak ? 60000 : 50000) : (peak ? 115000 : 100000), ticket = near ? 5000 : 30000;
  return { total: shipment + ticket, shipment, ticket, peak, source: policy.source };
}
/** Borrow the current housing catalogue/planning and calendar models; never mutate answers or choose dates. */
export function calculateJourneyHousingStage(input: HousingStageInput, models: HousingStageModels, policy: HousingStagePolicy): HousingStageResult {
  const { key, city, type: requestedType, months, start, school, previousCity } = input;
  const data = models.JSGHousingData.get(city, school?.name);
  const type = (['dorm', 'share', 'apartment'].includes(requestedType as string) ? requestedType : 'apartment') as HousingType;
  const cityDormPlan = city === 'Osaka' && type === 'dorm';
  const example = cityDormPlan ? null : data.examples.find(item => item.type === type && item.applicable);
  const baseline = data.statistic?.amount ?? 41000;
  const rent = cityDormPlan ? policy.osakaDorm.rent : example && type !== 'apartment' ? example.low : Math.ceil(baseline * ({ dorm: 1, share: 1.2, apartment: 1.6 }[type]) / 1000) * 1000;
  const costs = models.JSGHousingData.planning({ type, rent, city, school: school?.name }).costs;
  const utilities = costs.utilities.value, management = costs.management.value, fees = costs.fees.value, deposit = costs.deposit.value, setup = fees + deposit;
  const monthly = rent + utilities + management;
  const renewals = type === 'apartment' ? Math.max(0, Math.ceil(months / 24) - 1) : 0, renewal = renewals * (rent + 15000);
  const move = previousCity ? policy.moving(previousCity, city, start) : null;
  return { key, city, type, months, start: journeyHousingMonth(start) ? start! : '', end: models.JSGJourneyPlan.addMonths(start, months),
    rent, utilities, management, fees, deposit, setup, monthly, renewal, upfront: setup + monthly, total: setup + monthly * months + renewal,
    moving: move, source: example && type !== 'apartment' ? example.url : models.JSGHousingData.statisticsUrl,
    example: Boolean(example && type !== 'apartment'), regional: Boolean(data.statistic), rentBasis: cityDormPlan ? 'osaka-dorm-plan' : '',
    checked: cityDormPlan ? policy.osakaDorm.checked : example?.checked || models.JSGHousingData.checked,
  };
}
