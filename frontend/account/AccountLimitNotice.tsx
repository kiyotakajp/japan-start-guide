/** @jsxRuntime classic */
/** @jsx React.createElement */
import type { createElement } from 'react';
import type { AccountLimitCopy } from './sync-copy';
/** Borrow the page's already-installed renderer. The neutral aside is the
 * stable top-layer target; these three actual UI nodes belong only to JSX. */
export function renderAccountLimitNotice(React: { createElement: typeof createElement }, copy: AccountLimitCopy, close: () => void, revision: number) {
  return [<p key={`${revision}-message`}>{copy[0]}</p>,
    <a key={`${revision}-link`} href="account.html#saved">{copy[1]}</a>,
    <button key={`${revision}-close`} type="button" onClick={event => {
      const source = event.currentTarget;
      if (source.isConnected && !source.disabled && !source.matches(':disabled') && !source.closest('[hidden],[inert]')) close();
    }}>{copy[2]}</button>];
}
export interface AccountLimitView { update: (copy: AccountLimitCopy) => void; retire: () => void }
export type MountAccountLimitNotice = (host: HTMLElement, copy: AccountLimitCopy, close: () => void) => AccountLimitView;
