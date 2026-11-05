import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {datesFixture,datesSnapshot,closeDatesFixtures} from '../test/helpers/journey-dates-cases.js';
import type {Language} from '../frontend/route/languages';
const proof=JSON.parse(await readFile(new URL('../test/helpers/journey-dates-original.json',import.meta.url),'utf8')) as {cases:({kind:string;language:Language}&ReturnType<typeof datesSnapshot>)[]};
for(const row of proof.cases)test('original dates frame '+row.language+'/'+row.kind,async()=>{try{const ctx=await datesFixture(row.kind,row.language),{kind:_kind,language:_language,...expected}=row;assert.deepEqual(datesSnapshot(ctx),expected);}finally{closeDatesFixtures();}});
