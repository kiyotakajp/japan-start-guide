import type {TestContext} from 'node:test';
import type {Language} from '../../frontend/lib/preferences';
import type {AccountRoute,AccountRouteState,PersonalRoute,RouteModels} from '../../frontend/account/route-contract';
import type {AccountReactRuntime} from '../../frontend/account/runtime';
import type {AccountSaved} from '../../frontend/account/saved-contract';
import type {AccountDashboard,DashboardState} from '../../frontend/account/dashboard-contract';

export interface PlannerFixtureOptions {signedIn?:boolean;empty?:boolean;failLoad?:boolean;savedItems?:unknown[];url?:string;fixedNow?:string;plainReadings?:boolean;beforeStart?:(window:Window & typeof globalThis)=>void}
export interface PlannerFixture {
  w:Window & typeof globalThis & {
    JSGAccountRoute:AccountRoute;JSGAccountReact:AccountReactRuntime;JSGAccountSaved:AccountSaved;JSGAccountDashboard:AccountDashboard;
    JSGWorkBudget:NonNullable<RouteModels['workBudget']>;JSGTripBudget:NonNullable<RouteModels['tripBudget']>;
    testAccount:{state:AccountRouteState & DashboardState;changeLanguage:(language:Language)=>void;renderAccount:()=>void;setPlannerView:(view:string)=>void;loadAccountData:()=>Promise<void>};
  };
  document:Document;calls:{path:string;method?:string;body?:unknown}[];data:Record<string,unknown>;errors:unknown[];
  retry:()=>void;submit:(id:string)=>Promise<void>;
}
export function fixture(t:TestContext,options?:PlannerFixtureOptions):Promise<PlannerFixture>;
export function tick():Promise<void>;
export function addPersonalRoute(context:PlannerFixture,options?:{missing?:boolean}):PersonalRoute;
