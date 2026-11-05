import { createElement } from 'react';
import { createPortal } from 'react-dom';
import { joinTravelTree } from '../travel/view-tree';
import { renderAccountLimitNotice } from './AccountLimitNotice';
import type { AccountLimitCopy } from './sync-copy';
export function mountAccountLimitNotice(host: HTMLElement, copy: AccountLimitCopy, close: () => void) {
  const owner = joinTravelTree(host, () => {});
  let revision = 0;
  const update = (value: AccountLimitCopy) => {
    if (!owner?.active()) return;
    const current = ++revision;
    owner.render(createPortal(renderAccountLimitNotice({ createElement }, value, () => {
      if (owner.active() && current === revision) close();
    }, current), host));
  };
  update(copy);
  return { update, retire() { owner?.retire(); } };
}
