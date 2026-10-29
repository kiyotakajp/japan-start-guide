import { createSavedRouteRestore } from './saved-route-restore';
import type { RestoreClock } from './saved-route-restore';
import { read as readStudyContext, answers as studyAnswers } from './study-context';
import { draftKey, resultKey } from './draft-store';

export interface PlannerRestorePorts {
  href: () => string; replaceURL: (path: string) => void; workTargets: () => readonly string[];
  readLocal: (key: typeof draftKey | typeof resultKey) => unknown; restoreForm: (value: unknown) => void;
  profile: () => void; question: (value: unknown) => void; patch: (values: Readonly<Record<string, string>>) => void;
  valid: (value: unknown) => boolean; result: (value: unknown, persist: boolean) => void;
  localStage: () => void; accountStage: (editStudy: boolean) => void; load: (goal: string) => Promise<unknown> | unknown;
  loading: (pending: boolean) => void; ready: () => void; notice: (kind: 'timeout' | 'login' | 'failed') => void;
  localFocused: () => boolean; focusQuestion: () => void;
}
/** URL preferences only; saved answers, budgets and account data never enter a URL. */
export function plannerEntry(href: string, workTargets: readonly string[]) {
  const url = new URL(href), params = url.searchParams, saved = params.get('saved'), work = params.get('work');
  const context = readStudyContext(url.search), mapEntry = !!context && !params.has('saved') && !params.has('work');
  const workEntry = work !== null && workTargets.includes(work) && !params.has('saved');
  return { map: mapEntry && context ? studyAnswers(context) : null, work: workEntry ? work : null,
    account: saved !== null && ['study', 'work', 'move', 'travel'].includes(saved) ? saved : null,
    localResult: !mapEntry && !workEntry && url.hash === '#result' && !params.has('saved'), editStudy: params.get('edit') === 'study' };
}
export function localDraftURL(href: string) {
  const url = new URL(href); url.searchParams.delete('saved'); url.searchParams.delete('edit'); if (url.hash === '#result') url.hash = '';
  return url.pathname + url.search + url.hash;
}
/** One boot operation, reusing the existing generation/timeout guard. No second answer store or API client. */
export function createPlannerRestore(ports: PlannerRestorePorts, clock?: RestoreClock) {
  const session = createSavedRouteRestore(clock); let retired = false, ready = false, execution: Promise<void> | null = null;
  const finish = () => { if (!retired && !ready) { ready = true; ports.ready(); } };
  function continueLocal() {
    if (retired || !session.cancel()) return false;
    const focused = ports.localFocused(); ports.replaceURL(localDraftURL(ports.href())); finish();
    if (focused) ports.focusQuestion(); return true;
  }
  async function restore() {
    const entry = plannerEntry(ports.href(), ports.workTargets());
    try {
      const draft = ports.readLocal(draftKey); if (draft) ports.restoreForm(draft);
      ports.profile(); ports.question(draft && typeof draft === 'object' && !Array.isArray(draft) ? (draft as Record<string, unknown>).__question : undefined);
      if (entry.map) { ports.patch(entry.map); ports.profile(); ports.question('japanese'); }
      if (entry.work) {
        ports.patch({ goal: 'work', workTarget: entry.work, workSector: 'undecided', languagePath: '', languageSchool: '' });
        ports.profile(); ports.question(entry.work === 'ssw' ? 'workSector' : 'workTarget');
      }
      const result = ports.readLocal(resultKey);
      if (entry.localResult && ports.valid(result)) { ports.result(result, false); ports.localStage(); }
    } catch { /* Preserve both local records if a presenter or local restore fails. */ }
    if (!entry.account || retired) return;
    const token = session.begin(() => { if (retired) return; continueLocal(); ports.notice('timeout'); });
    ports.loading(session.pending());
    if (retired || !session.accepts(token)) return;
    try {
      const answers = await ports.load(entry.account);
      if (retired || !session.accepts(token)) return;
      if (ports.valid(answers)) { ports.restoreForm(answers); ports.profile(); ports.result(answers, true); ports.accountStage(entry.editStudy); }
      else ports.notice('login');
    } catch {
      if (!retired && session.accepts(token)) ports.notice('failed');
    } finally { session.finish(token); }
  }
  return Object.freeze({
    run() { if (retired) return Promise.resolve(); execution ??= restore().finally(finish); return execution; },
    continueLocal, pending: () => !retired && session.pending(),
    refresh() { if (!retired) ports.loading(session.pending()); },
    destroy() { if (retired) return; retired = true; session.cancel(); },
  });
}
