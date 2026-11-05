import type {PlannerFixture,PlannerFixtureOptions} from './account-planner-fixture.js';
import type {Language} from '../../frontend/lib/preferences';
export function navigationSemantic(node:Node):unknown;
export function navigationOptions(kind:string):PlannerFixtureOptions;
export function configureNavigation(ctx:PlannerFixture,kind:string,language:Language):Promise<void>;
