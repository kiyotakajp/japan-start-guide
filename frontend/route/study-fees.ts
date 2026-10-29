import { z } from 'zod';
import type { Language } from './languages';
import { studyFeesCopy } from './study-fees-copy';

const moneySchema = z.number().finite().nonnegative();
const feePartSchema = z.enum(['application', 'admission', 'tuition', 'materials', 'facilities', 'activities', 'package']);
export const feeOptionSchema = z.object({
  id: z.string().min(1), campus: z.string(), program: z.enum(['academic', 'career', 'culture', 'general']), group: z.string(),
  schedules: z.record(z.string(), z.array(z.number().int().min(1).max(12))),
  source: z.object({ url: z.string(), checked: z.string(), scope: z.enum(['intake', 'study']), from: z.string(), until: z.string() }),
});
export const feeQuoteSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('unsupported') }),
  z.object({ status: z.literal('date'), option: feeOptionSchema }),
  z.object({ status: z.literal('schedule'), option: feeOptionSchema }),
  z.object({ status: z.literal('available'), option: feeOptionSchema,
    parts: z.array(z.union([z.tuple([feePartSchema, moneySchema]), z.tuple([feePartSchema, moneySchema, moneySchema])])),
    total: moneySchema, version: z.string(), estimatedMaterials: z.boolean().optional(), derived: z.boolean().optional(),
  }),
]);
export const studyFeesSchema = z.object({
  language: z.enum(['ru', 'en', 'jp']), selected: z.string(), official: z.boolean(),
  options: z.array(z.object({ value: z.string().min(1), label: z.string() })), quote: feeQuoteSchema,
});
export type StudyFeesData = z.infer<typeof studyFeesSchema>;
export interface StudyFeeState {
  city: string; months: number | null; start: string; feeOption: string; feeMode: string; tuition: number | null; feeVersion?: string;
}
/** Compatibility contract only. The JS fee catalogue remains the price/schedule calculator. */
export interface StudyFeesModel {
  list: (school: string, city?: string) => unknown;
  quote: (school: string, state: StudyFeeState) => unknown;
}
interface Effects {
  paint: (data: StudyFeesData) => void;
  tuition: (amount: number | null) => void;
  notify: () => void;
  locked: () => boolean;
}
export const feeLanguage = (language: string): Language => language === 'en' || language === 'jp' ? language : 'ru';
export function schoolFeeLabel(name: string, language: string, model: StudyFeesModel) {
  return name + (z.array(z.unknown()).parse(model.list(name)).length ? ` · ${studyFeesCopy[feeLanguage(language)].badge}` : '');
}

/** One existing mutable study state; no second budget store, date rules or fee formulas. */
export function createStudyFees(state: StudyFeeState, schoolName: () => string, language: string, model: StudyFeesModel, effects: Effects) {
  const lang = feeLanguage(language), c = studyFeesCopy[lang];
  let available: z.infer<typeof feeOptionSchema>[] = [], retired = false;
  const quote = () => feeQuoteSchema.parse(model.quote(schoolName(), state));
  const paint = () => effects.paint({ language: lang, selected: state.feeOption, official: state.feeMode === 'official',
    options: available.map(option => ({ value: option.id, label: `${option.campus} · ${c[option.program]}` })), quote: quote() });
  function syncOptions(auto = false) {
    available = z.array(feeOptionSchema).parse(model.list(schoolName(), state.city));
    const matching = available.filter(option => feeQuoteSchema.parse(model.quote(schoolName(), { ...state, feeOption: option.id })).status === 'available');
    if (!available.some(option => option.id === state.feeOption) || auto && !matching.some(option => option.id === state.feeOption) && matching.length === 1) {
      state.feeOption = matching[0]?.id || available[0]?.id || '';
    }
  }
  function apply() {
    const current = quote();
    state.feeMode = 'official'; state.tuition = current.status === 'available' ? current.total : null;
    state.feeVersion = current.status === 'available' ? current.version : '';
    effects.tuition(state.tuition); paint();
  }
  syncOptions();
  // Preserve existing manual invoices on restore and locale refresh.
  if (state.feeMode === 'official' || state.tuition === null && !state.feeMode) apply();
  else { state.feeMode = 'manual'; paint(); }
  return {
    change(key: string) {
      if (retired) return;
      if (key === 'tuition') { state.feeMode = 'manual'; state.feeVersion = ''; paint(); }
      else if (['school', 'city', 'months', 'start', 'feeOption'].includes(key)) { syncOptions(key !== 'feeOption'); apply(); }
    },
    useOfficial() {
      if (retired || effects.locked() || state.feeMode === 'official') return false;
      // A retained button cannot apply an obsolete quote or clear a manual invoice.
      if (quote().status !== 'available') { paint(); return false; }
      apply(); effects.notify(); return true;
    },
    destroy() { retired = true; },
  };
}
