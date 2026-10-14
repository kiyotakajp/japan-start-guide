import { practicalMoney } from './practical-money';
import { practicalLife } from './practical-life';
import { practicalTransitions } from './practical-transitions';
import { asPracticalGuide, asPracticalReading, type PracticalId } from './practical-model';
import type { GuideReading } from './reference-model';

export const practicalEntries = [...practicalMoney, ...practicalLife, ...practicalTransitions];
export const practicalGuides = practicalEntries.map(asPracticalGuide);
export const practicalReading = Object.fromEntries(practicalEntries.map(e => [e.id, asPracticalReading(e)])) as Record<PracticalId, GuideReading>;
