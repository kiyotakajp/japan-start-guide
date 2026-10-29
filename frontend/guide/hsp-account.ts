import type { Localized } from './content';
import { calculateHsp, initialHsp, hspChecked, hspCriteria, hspTracks, hspEducation, hspJapanese, hspInnovation, hspTraining, hspPositions, type HspAnswers, type HspCriterion } from './hsp-model';
import { findSavedItem, write, type ToolResult } from '../lib/account-api';

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
// Copy only known fields. Saved metadata is untrusted; stored scores are never used to calculate.
export function hspSnapshotValues(value: unknown): HspAnswers | null {
  if (!record(value)) return null;
  const answer = initialHsp();
  const enums = { track: hspTracks, education: hspEducation, japanese: hspJapanese, innovation: hspInnovation, training: hspTraining, position: hspPositions, qualifications: { '0': true, '1': true, '2': true } };
  for (const [key, options] of Object.entries(enums)) {
    const v = value[key];
    if (typeof v !== 'string' || !Object.hasOwn(options, v)) return null;
    Object.assign(answer, { [key]: v });
  }
  for (const [key, max] of [['age', 120], ['experience', 100], ['income', 1e10]] as const) {
    const v = value[key];
    const valid = typeof v === 'string' && v.length <= 20 && /^\d+$/.test(v.trim()) && Number.isSafeInteger(Number(v)) && Number(v) >= 0 && Number(v) <= max;
    if (!valid && !(key === 'age' && answer.track === 'business')) return null;
    answer[key] = valid ? String(Number(v)) : '';
  }
  for (const [key, defaultValue] of Object.entries(initialHsp())) {
    if (typeof defaultValue !== 'boolean') continue;
    if (typeof value[key] !== 'boolean') return null;
    Object.assign(answer, { [key]: value[key] });
  }
  return calculateHsp(answer).complete ? answer : null;
}

export function readHspSnapshot(metadata: unknown) {
  if (!record(metadata) || metadata.version !== 1 || metadata.kind !== 'guide-tool' || metadata.guideId !== 'hsp-calculator') return null;
  const values = hspSnapshotValues(metadata.values);
  if (!values || typeof metadata.savedAt !== 'string' || !Number.isFinite(Date.parse(metadata.savedAt))) return null;
  return { values, savedAt: metadata.savedAt, result: calculateHsp(values) };
}

export function saveHspSnapshot(values: HspAnswers, language: keyof Localized, signal?: AbortSignal): Promise<ToolResult> {
  const valid = hspSnapshotValues(values);
  if (!valid) return Promise.resolve('failed');
  const result = calculateHsp(valid), savedAt = new Date().toISOString();
  const points = {ru:'баллов · предварительно',en:'points · preliminary',jp:'点・予備計算'}[language];
  const disclaimer = {ru:'Снимок по введённым данным, не подтверждение права на статус. При открытии баллы пересчитываются.',en:'A snapshot of entered data, not confirmation of status eligibility. Points are recalculated on reopening.',jp:'入力値による保存結果であり、資格該当性の確認ではありません。再表示時に点数を再計算します。'}[language];
  return write('/api/saved-items', {
    itemType: 'study', itemKey: 'tool:hsp', title: `HSP · ${result.total} ${points}`,
    metadata: { kind: 'guide-tool', guideId: 'hsp-calculator', version: 1, values: valid, total: result.total, savedAt, rulesCheckedAt: hspChecked,
      note: `${hspTracks[valid.track][language]} · ${savedAt.slice(0, 10)}. ${disclaimer}` },
  }, signal);
}

export async function loadHspSnapshot(signal?: AbortSignal): Promise<{ status: ToolResult | 'loaded'; snapshot?: NonNullable<ReturnType<typeof readHspSnapshot>> }> {
  const found = await findSavedItem('study', 'tool:hsp', signal);
  if (found.status !== 'found') return found;
  const snapshot = readHspSnapshot(found.metadata);
  return snapshot ? { status: 'loaded', snapshot } : { status: 'failed' };
}

export function hspEvidenceTasks(values: HspAnswers, language: keyof Localized) {
  const valid = hspSnapshotValues(values);
  if (!valid) return [];
  const result = calculateHsp(valid);
  const code = {academic:'1号イ',professional:'1号ロ',business:'1号ハ'}[valid.track];
  return (Object.keys(hspCriteria) as HspCriterion[]).filter(key => result.points[key] > 0).map(key => {
    const title = `HSP ${code} · ${hspCriteria[key].evidence[language]}`;
    return { category: 'guide-tools', itemKey: `hsp-${valid.track}:${key}`, title: title.length > 200 ? `${title.slice(0, 199)}…` : title, completed: false, dueDate: null };
  });
}

export function saveHspEvidence(values: HspAnswers, language: keyof Localized, signal?: AbortSignal): Promise<ToolResult> {
  const items = hspEvidenceTasks(values, language);
  // Insert-only, with a stable track/criterion identity: no overwriting dates, titles or completion.
  return items.length ? write('/api/checklist-items/import', { items }, signal) : Promise.resolve('empty');
}
