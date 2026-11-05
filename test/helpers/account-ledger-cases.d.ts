import type {PlannerFixture} from './account-planner-fixture.js';
import type {LedgerState,AccountLedger} from '../../frontend/account/ledger-contract';
import type {Language} from '../../frontend/lib/preferences';
export type LedgerFixture=PlannerFixture & {w:PlannerFixture['w'] & {JSGAccountLedger:AccountLedger;testAccount:{state:LedgerState}}};
export const accountLedgerKinds:readonly string[];
export function ledgerSemantic(node:Node):unknown;
export function configureAccountLedger(ctx:LedgerFixture,kind:string,language:Language):Promise<void>;
