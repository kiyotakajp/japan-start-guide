import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {plannerModel} from '../frontend/account/planner-model';
import {plannerOriginalCases} from '../test/helpers/planner-model-cases.js';
import proof from '../test/helpers/planner-model-original.json';
const groups=plannerOriginalCases(plannerModel);
for(const row of proof.groups)test(`original planner model: ${row.name} (${row.count} cases)`,()=>{const cases=groups[row.name]!;assert.equal(cases.length,row.count);assert.equal(createHash('sha256').update(JSON.stringify(cases)).digest('hex'),row.hash);});
