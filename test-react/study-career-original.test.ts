import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {careerFixture,careerSnapshot,careerTick,closeCareerFixtures} from '../test/helpers/study-career-cases.js';
const raw=(await readFile(new URL('../test/helpers/study-career-original.json',import.meta.url),'utf8')).replaceAll('\r\n','\n');
assert.equal(createHash('sha256').update(raw).digest('hex'),'9737e2b06a5c1163ba6d841fc42b6a3cea00e876059a7e7f203fbb45dbbd3a62');
const proof=JSON.parse(raw) as {frames:Record<string,unknown>[]};
for(const language of ['ru','en','jp'] as const)for(const mode of ['modern','legacy'] as const)test('original career frames '+language+'/'+mode,async()=>{
 try{const f=await careerFixture(mode,language),check=(step:string)=>assert.deepEqual(careerSnapshot(f,mode,language,step),proof.frames.find(row=>row.language===language&&row.mode===mode&&row.step===step),step);
  check('initial');f.d.querySelector<HTMLInputElement>('[data-career-enabled]')!.click();await careerTick();check('disabled');f.d.querySelector<HTMLInputElement>('[data-career-enabled]')!.click();await careerTick();check('enabled');
  if(mode==='legacy'){f.d.querySelector<HTMLButtonElement>('#study-career [data-quiz-value="ssw"]')!.click();await careerTick();check('ssw');const sector=f.d.querySelector<HTMLSelectElement>('#study-career [data-work-sector]')!;sector.value='rail';sector.dispatchEvent(new f.w.Event('change',{bubbles:true}));await careerTick();check('rail');}
  f.w.JSGRouteFlow.goPage('school');await careerTick();check('school');assert.equal(f.saves.length,0);assert.deepEqual(f.errors,[]);
 }finally{closeCareerFixtures();}
});
