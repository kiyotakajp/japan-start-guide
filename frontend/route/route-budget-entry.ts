import {installRouteBudget} from './route-budget-bridge';
import type {RouteBudgetBridgeHost} from './route-budget-bridge';
installRouteBudget(globalThis as unknown as RouteBudgetBridgeHost);
