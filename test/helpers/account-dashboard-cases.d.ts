import type {PlannerFixture} from './account-planner-fixture';
import type {Language} from '../../frontend/lib/preferences';
export const dashboardKinds:readonly string[];
export function dashboardOptions(kind:string):import('./account-planner-fixture').PlannerFixtureOptions;
export function configureDashboard(context:PlannerFixture,kind:string,language:Language):void;
export function dashboardSemantic(node:Node):unknown;
export function dashboardSnapshot(document:Document):unknown;
