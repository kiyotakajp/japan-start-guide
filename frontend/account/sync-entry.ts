import { createAccountSync } from './sync-model';
import type { AccountSync, SyncFetch } from './sync-model';
import { createAccountSyncNotice } from './sync-notice';
import type { AccountSyncNoticeWindow } from './sync-notice';
const root = globalThis as unknown as AccountSyncNoticeWindow & { fetch: SyncFetch; JapanStartAccount?: AccountSync };
if (!root.JapanStartAccount) {
  const notice = createAccountSyncNotice(root);
  root.JapanStartAccount = createAccountSync((path, options) => root.fetch(path, options), notice.show);
}
