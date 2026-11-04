import type {HousingDataApi} from '../../frontend/housing/model';
export interface HousingDataCase {family:string;input:unknown;result:unknown}
export function housingDataCases(data:HousingDataApi):HousingDataCase[];
export function stableHousingValue(value:unknown):unknown;
