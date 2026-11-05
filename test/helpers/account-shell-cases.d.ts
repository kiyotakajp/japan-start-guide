import type {PlannerFixture,PlannerFixtureOptions} from './account-planner-fixture';
import type {Language} from '../../frontend/lib/preferences';
export const accountShellKinds:readonly string[];
export const accountShellIds:readonly string[];
export function accountShellOptions(kind:string):PlannerFixtureOptions;
export function accountShellSemantic(node:Element|null):unknown;
export function configureAccountShell(ctx:PlannerFixture,kind:string,language:Language):Promise<void>;
