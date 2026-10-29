export type SaveGoal = 'study' | 'work' | 'move' | 'travel';
export type SaveKind = 'general' | 'study' | 'career' | 'work' | 'travel';
export type SavePhase = 'local' | 'storage' | 'saving' | 'saved' | 'login' | 'failed' | 'partial';
export interface SaveFeedbackState { readonly goal: SaveGoal | null; readonly phase: SavePhase; readonly kind: SaveKind; readonly notice: string | null }

/** Presentation state only. Account writes/locking remain in route-account-save.ts. */
export function createSaveFeedback() {
  let state: SaveFeedbackState = Object.freeze({ goal: null, phase: 'local', kind: 'general', notice: null });
  const listeners = new Set<() => void>();
  const commit = (next: SaveFeedbackState) => {
    if (state.goal === next.goal && state.phase === next.phase && state.kind === next.kind && state.notice === next.notice) return;
    state = Object.freeze(next); for (const listener of [...listeners]) listener();
  };
  return {
    snapshot: () => state,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    reset(goal: SaveGoal) { if (state.phase === 'saving') return false; commit({ goal, phase: 'local', kind: 'general', notice: null }); return true; },
    localize() { commit({ ...state, notice: null }); },
    dirty(message: string | null, stored = true) { if (state.phase === 'saving') return false; commit({ ...state, phase: stored ? 'local' : 'storage', notice: message }); return true; },
    notice(message: string) { if (state.phase !== 'saving') commit({ ...state, notice: message }); },
    begin() { if (state.phase === 'saving' || state.phase === 'saved' || !state.goal) return false; commit({ ...state, phase: 'saving', notice: null }); return true; },
    finish(phase: Exclude<SavePhase, 'local' | 'storage' | 'saving'>, kind: SaveKind = 'general') {
      if (state.phase !== 'saving') return false;
      commit({ ...state, phase, kind, notice: null }); return true;
    },
  };
}
export type SaveFeedback = ReturnType<typeof createSaveFeedback>;
