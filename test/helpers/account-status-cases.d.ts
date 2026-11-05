import type {PlannerFixture,PlannerFixtureOptions} from './account-planner-fixture.js';
import type {Language} from '../../frontend/lib/preferences';
export function statusSemantic(node:Node):unknown;
export function statusScenario(kind:string):{options:PlannerFixtureOptions;configure:(context:PlannerFixture,language:Language)=>Promise<void>;release:()=>Promise<void>};
