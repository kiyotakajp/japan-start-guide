import type {AccountSyncNoticeWindow} from '../../frontend/account/sync-notice';
import type {AccountSync,SyncFetch} from '../../frontend/account/sync-model';
export type AccountCaseWindow=Window & AccountSyncNoticeWindow & {JapanStartAccount?:AccountSync;fetch:SyncFetch;eval:(source:string)=>unknown;PageTransitionEvent:typeof PageTransitionEvent};
export function accountSyncCases(initialize:(window:AccountCaseWindow,notice:boolean)=>void):Promise<{api:unknown;cases:unknown[];frames:unknown[]}>;
export function accountNoticeSemantic(node:Node|null):unknown;
