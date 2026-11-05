export interface ComparisonFixture {errors:unknown[];snapshot:(step:string)=>unknown}
export function comparisonModels():Promise<unknown[]>;
export function comparisonFixture(language:'ru'|'en'|'jp'):Promise<ComparisonFixture>;
export function comparisonSteps(fixture:ComparisonFixture,check:(step:string)=>void):void;
export function comparisonTick():Promise<void>;
export function closeComparisonFixtures():void;
