export type HousingType='dorm'|'share'|'apartment';
export type HousingField='months'|'rent'|'utilities'|'management'|'fees'|'deposit';
export type HousingCostKey=Exclude<HousingField,'months'|'rent'>;
export type HousingMethod='homes'|'wards'|'yahoo'|'room'|'school';
export type LocalizedHousing=readonly [string,string,string];
export interface HousingExample {id:string;city:string;type:HousingType;low:number;high:number|null;area:LocalizedHousing;url:string;method:HousingMethod;utilities:number|null;checked:string;school?:string}
export interface HousingPlatform {name:string;kind:'operator'|'portal';cities:string[];url:string;checked:string}
export interface HousingSource {name:string;url:string}
export interface HousingStatistic {amount:number;area:string;ja:string;year:number;checked:string;url:string}
export interface HousingCollection {city:string;statistic:HousingStatistic|null;examples:(HousingExample & {applicable:boolean})[];platforms:HousingPlatform[]}
export type HousingBasis='utilitiesPlan'|'managementPlan'|'feesPlan'|'depositPlan'|'roomUtilities'|'shareUtilities'|'shareIncluded'|'shareFees'|'shareDeposit'|'dormUtilities'|'dormManagement'|'dormFees'|'dormDeposit';
export interface HousingCost {low:number;high:number;value:number;basis:HousingBasis}
export interface HousingPlan {type:HousingType;rent:number|null;costs:Record<HousingCostKey,HousingCost|null>;sources:HousingSource[];checked:string}
export interface HousingPlanningInput {type?:unknown;rent?:unknown;city?:unknown;school?:unknown}
export interface HousingRange {low:number;high:number}
export type HousingPlanningTotal=Record<'monthly'|'upfront'|'total',HousingRange>;
export type HousingValues=Partial<Record<HousingField,unknown>>;
export interface HousingCalculation {months:number;missing:Exclude<HousingField,'months'>[];monthly:number|null;subtotal:number;complete:boolean;total:number|null;upfront:number|null}
export interface HousingReference {id:string;rent:number|null;checked:string}
