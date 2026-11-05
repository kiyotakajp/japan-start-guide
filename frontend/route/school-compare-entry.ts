import {createSchoolComparisonController} from './school-comparison-controller';
import type {ComparisonModels} from './school-comparison-controller';
const root=globalThis as unknown as ComparisonModels&{JSGSchoolCompare?:unknown};
root.JSGSchoolCompare=Object.freeze(createSchoolComparisonController(root));
