import { fields, normalizePreferences, specialties } from '../work/regions';
import type { Language } from './languages';

export function workLabel(value: unknown, language: Language): string {
  const prefs = normalizePreferences(value);
  return prefs.field === 'undecided' ? '' : `${fields[prefs.field][language]}${prefs.specialty === 'any' ? '' : ` · ${specialties[prefs.specialty][language]}`}`;
}
