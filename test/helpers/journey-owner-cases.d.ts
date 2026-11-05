import type {FlowFixture} from './flow-layout-cases.js';
export {flowFixture as journeyFixture,flowTick as journeyTick,closeFlowFixtures as closeJourneyFixtures} from './flow-layout-cases.js';
export function journeyHash(value:unknown):string;
export function journeyModels(f:FlowFixture,kind:string,language:string):Record<string,unknown>;
export function journeySnapshot(f:FlowFixture,kind:string,language:string,page:string):Record<string,unknown>;
