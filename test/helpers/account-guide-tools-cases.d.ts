import type {PlannerFixture} from './account-planner-fixture';
import type {Language} from '../../frontend/lib/preferences';
import type {AccountGuideTools} from '../../frontend/account/guide-tools-entry';
export interface SalaryFixture extends PlannerFixture {w:PlannerFixture['w'] & {JSGAccountGuideTools:AccountGuideTools}}
export const salaryKinds:readonly string[];
export function salaryOptions(kind:string):import('./account-planner-fixture').PlannerFixtureOptions;
export function installSalary(context:PlannerFixture,source:string,formatters:string):asserts context is SalaryFixture;
export function configureSalary(context:SalaryFixture,kind:string,language:Language):void;
export function salarySemantic(node:Node):unknown;
