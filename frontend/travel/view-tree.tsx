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
const trees = new WeakMap<Document, TravelTree>(), retiredNodes = new WeakSet<Document | HTMLElement>();

/** One presentation tree per document. Clients retain their own validated models
 * and cached elements; a sibling update must not remount another client's UI. */
export function joinTravelTree(scope: HTMLElement, dispose: () => void): TravelViewOwner | null {
  const doc = scope.ownerDocument, win = doc.defaultView;
  if (!scope.isConnected || !win || !doc.body || scope.contains(doc.body) || retiredNodes.has(doc) || retiredNodes.has(scope)) return null;
  let tree = trees.get(doc);
  if (tree && (!tree.host.isConnected || tree.host.hidden && tree.host.contains(scope))) return null;
  if (!tree) {
    const host = scope.matches('[data-travel-page]') ? scope : doc.createElement('span');
    host.hidden = host !== scope; host.dataset.travelReactRoot = ''; if (host.hidden) doc.body.append(host);
    tree = { host, root: createRoot(host), slots: new Map(), next: 0 };
    trees.set(doc, tree);
  }
  const key = tree.next++, {host,root,slots} = tree;
  let retired = false;
  const active = () => !retired && scope.isConnected && host.isConnected;
  const paint = () => flushSync(() => root.render([...slots.values()]));
  const owner: TravelViewOwner = {
    active,
    render(view) {
      if (!active()) return false;
      slots.set(key, createElement(Fragment, { key }, view)); paint(); return true;
    },
    retire() {
      if (retired) return;
      retired = true; retiredNodes.add(scope);
      win.removeEventListener('pagehide', hide);
      try { dispose(); } finally {
        slots.delete(key);
        if (slots.size) paint();
        else { flushSync(() => root.unmount()); host.remove(); trees.delete(doc); }
      }
    },
  };
  const hide = (event: PageTransitionEvent) => { if (!event.persisted) { retiredNodes.add(doc); owner.retire(); } };
  slots.set(key, null); win.addEventListener('pagehide', hide);
  return owner;
}
