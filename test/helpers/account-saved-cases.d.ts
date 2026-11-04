import type {PlannerFixture} from './account-planner-fixture';
import type {Language} from '../../frontend/lib/preferences';
import type {SavedRecord} from '../../frontend/account/saved-contract';
export const savedKinds:readonly string[];
export function savedFixtures():SavedRecord[];
export function configureSaved(context:PlannerFixture,kind:string,language:Language):Promise<void>;
export function savedSemantic(node:Node):unknown;
export function savedSnapshot(document:Document):unknown[];
