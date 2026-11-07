import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {installRouteMatcher} from '../frontend/route/matcher-model';
import {installRoutePath} from '../frontend/route/path-model';
import type {MatcherHost} from '../frontend/route/matcher-model';
import type {PathHost} from '../frontend/route/path-model';
import {createModelsFixture,collectModelFrames} from '../test/helpers/route-model-cases.js';
test('strict matcher/path owners retain all 608 independently captured API, locale, catalogue and calendar frames',()=>{
 const root=fileURLToPath(new URL('..',import.meta.url)).replace(/[\\/]$/,''),fixture=createModelsFixture(root);
 try{installRouteMatcher(fixture.win as unknown as MatcherHost);installRoutePath(fixture.win as unknown as PathHost);const packet=JSON.parse(readFileSync(new URL('../test/helpers/route-models-native.json',import.meta.url),'utf8')) as {frames:unknown[]};assert.equal(packet.frames.length,608);assert.deepEqual(collectModelFrames(fixture.win),packet.frames);assert.deepEqual(fixture.errors,[]);}finally{fixture.dom.window.close();}
});
