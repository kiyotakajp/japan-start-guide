import type { ReactNode } from 'react';

export interface StudyPortalPorts {
  render(host: HTMLElement, content: ReactNode): void;
  unmount(host: HTMLElement): void;
  cleanup(host: HTMLElement, retire: () => void): void;
}

/** Lifetime/whole-target adoption only. JSX creates the semantic targets.
 * An external layout may move those exact targets but never owns their children. */
export function createStudyPortalLifetime(doc: Document, ports: StudyPortalPorts, clear: () => void, retire: () => void) {
  const owner = doc.createElement('span');
  let retired = false;
  const targets: { node: HTMLElement; parent: Node }[] = [];
  const dispose = () => {
    if (retired) return;
    retired = true; retire(); clear();
    for (const { node, parent } of targets) if (node.parentNode !== parent) parent.appendChild(node);
  };
  ports.cleanup(owner, dispose);
  return {
    owner,
    bind(nodes: readonly HTMLElement[]) {
      for (const node of nodes) {
        if (!node.parentNode) throw Error('Uncommitted study portal target');
        targets.push({ node, parent: node.parentNode });
        ports.cleanup(node, () => { dispose(); ports.unmount(owner); });
      }
    },
  };
}
