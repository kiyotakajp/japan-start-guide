import { accountLimitCopy } from './sync-copy';
import type { MountAccountLimitNotice, AccountLimitView } from './AccountLimitNotice';
export interface AccountSyncNoticeWindow {
  document: Document; location: Pick<Location, 'pathname'>;
  appI18n?: { getLanguage: () => unknown };
  JSGRouteLanguages?: { mountAccountLimitNotice?: MountAccountLimitNotice };
  JSGTravelView?: { mountAccountLimitNotice?: MountAccountLimitNotice };
  JSGMoveView?: { mountAccountLimitNotice?: MountAccountLimitNotice };
  addEventListener: Window['addEventListener']; removeEventListener: Window['removeEventListener'];
}
/** Only host placement and lifetime live here. No native message/link/button
 * builder, second React runtime, account data, or storage is owned by this port. */
export function createAccountSyncNotice(win: AccountSyncNoticeWindow) {
  const doc = win.document;
  let notice: HTMLElement | null = null, view: AccountLimitView | null = null, retired = false, loader: HTMLScriptElement | null = null, waiting: HTMLScriptElement | null = null;
  const dialogs = new Map<HTMLDialogElement, () => void>();
  const live = () => !retired && win.document === doc;
  function clearDialogs() { for (const [dialog, close] of dialogs) dialog.removeEventListener('close', close); dialogs.clear(); }
  function dismiss() {
    if (!live()) return;
    view?.retire(); view = null; notice?.remove(); notice = null; clearDialogs();
  }
  function show() {
    if (!live() || !doc.body) return;
    if (!notice) { notice = doc.createElement('aside'); notice.className = 'account-sync-notice'; notice.setAttribute('role', 'alert'); }
    const dialog = doc.querySelector<HTMLDialogElement>('dialog[open]'), parent = dialog || doc.body;
    if (notice.parentElement !== parent) {
      parent.append(notice);
      if (dialog && !dialogs.has(dialog)) {
        const close = () => { dialogs.delete(dialog); if (live() && notice?.parentElement === dialog) doc.body.append(notice); };
        dialogs.set(dialog, close); dialog.addEventListener('close', close, { once: true });
      }
    }
    const lang = win.appI18n?.getLanguage(), copy = accountLimitCopy[lang === 'en' || lang === 'jp' ? lang : 'ru'];
    if (view) { view.update(copy); return; }
    const mount = win.JSGMoveView?.mountAccountLimitNotice || win.JSGRouteLanguages?.mountAccountLimitNotice || win.JSGTravelView?.mountAccountLimitNotice;
    if (mount) { view = mount(notice, copy, dismiss); return; }
    // A page with its own pending renderer waits for that owner. Other retained
    // native documents may still borrow the existing route chunk once.
    const pending = doc.querySelector<HTMLScriptElement>('script[src*="/assets/route-languages.js"],script#travelReactEntry,script[src*="/assets/travel-view.js"],script#moveReactEntry');
    if (pending && waiting !== pending) { waiting?.removeEventListener('load', refresh); waiting = pending; pending.addEventListener('load', refresh, { once: true }); }
    if (!loader && !pending && !/travel\.html$/i.test(win.location.pathname)) {
      loader = doc.createElement('script'); loader.src = '/react-assets/assets/route-languages.js';
      loader.addEventListener('load', refresh, { once: true }); doc.body.append(loader);
    }
  }
  function refresh() { if (notice && live()) show(); }
  const hide = (event: PageTransitionEvent) => { if (!event.persisted) retire(); };
  function retire() {
    if (retired) return;
    dismiss(); retired = true; clearDialogs(); loader?.removeEventListener('load', refresh); loader?.remove(); waiting?.removeEventListener('load', refresh);
    win.removeEventListener('languageChanged', refresh); win.removeEventListener('jsg:account-limit-ready', refresh); win.removeEventListener('pagehide', hide);
  }
  win.addEventListener('languageChanged', refresh); win.addEventListener('jsg:account-limit-ready', refresh); win.addEventListener('pagehide', hide);
  return { show, retire, active: live };
}
