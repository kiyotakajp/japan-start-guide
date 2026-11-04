import {housingData} from './model';
import type {HousingDataApi} from './model';
const host=globalThis as typeof globalThis & {JSGHousingData?:HousingDataApi};
if(host.JSGHousingData)throw Error('Housing data is already installed');
host.JSGHousingData=housingData;
