import type { PreparedRouteSave } from './route-save-payload';

export interface RouteAccount {
  ready: PromiseLike<unknown>;
  saveItem: (item: PreparedRouteSave['item']) => PromiseLike<boolean>;
  saveChecklistItems: (tasks: PreparedRouteSave['tasks']) => PromiseLike<boolean>;
}
export type RouteSaveOutcome = { status: 'saved' | 'partial'; payload: PreparedRouteSave } | { status: 'login' | 'failed' | 'busy' };

/** One explicit save, not an atomic transaction across the two existing endpoints. */
export function createRouteAccountSave() {
  let busy = false;
  return {
    get busy() { return busy; },
    async save(account: RouteAccount | null | undefined, prepare: () => PreparedRouteSave): Promise<RouteSaveOutcome> {
      if (busy) return { status: 'busy' };
      busy = true;
      let payload: PreparedRouteSave | undefined, routeSaved = false;
      try {
        // Capture before awaiting auth; later typing/locale/DOM replacement cannot change this request.
        payload = prepare();
        if (!account || !await account.ready) return { status: 'login' };
        routeSaved = await account.saveItem(payload.item);
        if (!routeSaved) return { status: 'failed' };
        return { status: await account.saveChecklistItems(payload.tasks) ? 'saved' : 'partial', payload };
      } catch {
        return routeSaved && payload ? { status: 'partial', payload } : { status: 'failed' };
      } finally { busy = false; }
    },
  };
}
