export interface RestoreClock { set: (callback: () => void, delay: number) => number; clear: (handle: number) => void }
const browserClock: RestoreClock = { set: (callback, delay) => window.setTimeout(callback, delay), clear: handle => window.clearTimeout(handle) };
/** Generation checks apply to resolve, reject and finally, including timed-out work. */
export function createSavedRouteRestore(clock: RestoreClock = browserClock) {
  let generation = 0, pending = false, timer: number | null = null;
  const stopTimer = () => { if (timer !== null) { clock.clear(timer); timer = null; } };
  const accepts = (token: number) => pending && token === generation;
  return Object.freeze({
    pending: () => pending, accepts,
    begin(onTimeout: () => void) {
      stopTimer(); const token = ++generation; pending = true;
      const handle = clock.set(() => {
        if (!accepts(token)) return;
        try { onTimeout(); } finally { if (accepts(token)) { pending = false; generation++; stopTimer(); } }
      }, 8000);
      if (accepts(token)) timer = handle; else clock.clear(handle);
      return token;
    },
    cancel() { if (!pending) return false; pending = false; generation++; stopTimer(); return true; },
    finish(token: number) { if (!accepts(token)) return false; pending = false; stopTimer(); return true; },
  });
}
