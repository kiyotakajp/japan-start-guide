import type {PlannerFixture,PlannerFixtureOptions} from './account-planner-fixture.js';
import type {Language} from '../../frontend/lib/preferences';
import type {PersonalRoute} from '../../frontend/account/route-contract';
export const accountRouteKinds:readonly string[];
export function accountRouteOptions(kind:string):PlannerFixtureOptions;
export function configureAccountRouteFixture(context:PlannerFixture,kind:string,language:Language):PersonalRoute|undefined;
export function accountRouteSemantic(node:Node):unknown;
