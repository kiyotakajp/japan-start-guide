import type {fixture} from './account-planner-fixture.js';
import type {Language} from '../../frontend/lib/preferences';
export const accountHousingKinds:string[];
export function configureAccountHousing(ctx:Awaited<ReturnType<typeof fixture>>,kind:string,language:Language):void;
export function accountHousingSemantic(node:Node):unknown;
