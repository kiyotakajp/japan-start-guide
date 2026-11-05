import {installPlannerEntry} from './planner-runtime';
import type {PlannerRuntime} from './planner-types';
installPlannerEntry(globalThis as unknown as PlannerRuntime);
