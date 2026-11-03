import { createRoot } from 'react-dom/client';
import { Fragment, createElement } from 'react';
import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';

export interface TravelViewOwner {
  render: (view: ReactNode) => boolean;
  active: () => boolean;
  retire: () => void;
}
interface TravelTree {
  host: HTMLElement;
  root: ReturnType<typeof createRoot>;
  slots: Map<number, ReactNode>;
  next: number;
}
const trees = new WeakMap<Document, TravelTree>(), retiredDocuments = new WeakSet<Document>(), retiredScopes = new WeakSet<HTMLElement>();

/** One presentation tree per document. Clients retain their own validated models
 * and cached elements; a sibling update must not remount another client's UI. */
export function joinTravelTree(scope: HTMLElement, dispose: () => void): TravelViewOwner | null {
  const doc = scope.ownerDocument, win = doc.defaultView;
  if (!scope.isConnected || !win || !doc.body || scope.contains(doc.body) || retiredDocuments.has(doc) || retiredScopes.has(scope)) return null;
  let tree = trees.get(doc);
  if (tree && (!tree.host.isConnected || tree.host.contains(scope))) return null;
  if (!tree) {
    const host = doc.createElement('span'); host.hidden = true; host.dataset.travelReactRoot = ''; doc.body.append(host);
    tree = { host, root: createRoot(host), slots: new Map(), next: 0 };
    trees.set(doc, tree);
  }
  const current = tree, key = current.next++;
  let retired = false;
  const active = () => !retired && scope.isConnected && current.host.isConnected;
  const paint = () => flushSync(() => current.root.render([...current.slots.values()]));
  const owner: TravelViewOwner = {
    active,
    render(view) {
      if (!active()) return false;
      current.slots.set(key, createElement(Fragment, { key }, view)); paint(); return true;
    },
    retire() {
      if (retired) return;
      retired = true; retiredScopes.add(scope); current.slots.delete(key);
      win.removeEventListener('pagehide', hide);
      try { dispose(); } finally {
        if (current.slots.size) paint();
        else { flushSync(() => current.root.unmount()); current.host.remove(); trees.delete(doc); }
      }
    },
  };
  const hide = (event: PageTransitionEvent) => { if (!event.persisted) { retiredDocuments.add(doc); owner.retire(); } };
  current.slots.set(key, null); win.addEventListener('pagehide', hide);
  return owner;
}
