import { Script } from 'node:vm';

// Share compiled code, never a window or its mutable globals. Recompiling the
// planner bundle for every jsdom page needlessly multiplies the CI heap usage.
const scripts = new Map();
export function runBrowserScript(source, context) {
    let script = scripts.get(source);
    if (!script) { script = new Script(source); scripts.set(source, script); }
    return script.runInContext(context);
}

// Call closeAll from afterEach, including when setup/an assertion throws. Tests
// may still close a page early; closing twice must not unmount React twice.
export function browserFixtures() {
    const open = new Set();
    return {
        track(dom) {
            const window = dom.window, close = window.close.bind(window);
            let closed = false;
            window.close = () => {
                if (closed) return;
                closed = true; open.delete(window);
                try {
                    // Real navigation gives framework owners pagehide before
                    // destroying portal targets. jsdom.close does not emit it.
                    if (typeof window.PageTransitionEvent === 'function' && typeof window.dispatchEvent === 'function') {
                        window.dispatchEvent(new window.PageTransitionEvent('pagehide', { persisted: false }));
                    }
                    const bridge = window.JSGRouteLanguages;
                    bridge?.unmountSummaries(window.document);
                    window.document.querySelectorAll('[data-reset-dialog-root], [data-route-impact-root]').forEach(host => bridge?.unmount(host));
                } finally { close(); }
            };
            open.add(window);
            return dom;
        },
        closeAll() {
            const errors = [];
            for (const window of open) {
                try { window.close(); } catch (error) { errors.push(error); }
            }
            if (errors.length) throw new AggregateError(errors, 'Browser fixture cleanup failed');
        },
    };
}
