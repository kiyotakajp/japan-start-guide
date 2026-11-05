import {plannerModel} from './planner-model';
(globalThis as typeof globalThis & {JSGPlanner?:typeof plannerModel}).JSGPlanner=plannerModel;
