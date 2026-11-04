import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {housingData} from '../frontend/housing/model';
import proof from '../test/helpers/housing-data-original.json';
import {housingDataCases,stableHousingValue} from '../test/helpers/housing-data-cases.js';
const rows=housingDataCases(housingData);
for(const group of proof.families)test(`original housing calculations: ${group.family} (${group.count} inputs)`,()=>{
 assert.equal(rows.length,proof.count);
 const values=rows.filter(row=>row.family===group.family);assert.equal(values.length,group.count);
 assert.equal(createHash('sha256').update(JSON.stringify(stableHousingValue(values))).digest('hex'),group.hash);
});
