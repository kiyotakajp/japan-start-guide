import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {housingOwnerFixture,housingOwnerTick as tick,closeHousingOwnerFixtures} from '../test/helpers/journey-housing-owner-cases.js';
const raw=(await readFile(new URL('../test/helpers/journey-housing-owner-original.json',import.meta.url),'utf8')).replaceAll('\r\n','\n');
assert.equal(createHash('sha256').update(raw).digest('hex'),'1c58b07183d7e084399e96e489f503c71ce3ccf4f2c0b2700ff41c91eb5a69ba');
const proof=JSON.parse(raw) as {frames:Record<string,unknown>[]};
for(const language of ['ru','en','jp'] as const)test('all nine original housing owner frames '+language,async()=>{
 try{const f=await housingOwnerFixture(language),check=(step:string)=>assert.deepEqual(f.snapshot(step),proof.frames.find(row=>row.language===language&&row.step===step),step);f.page('housing');await tick();check('initial');
  f.d.querySelector<HTMLDetailsElement>('.housing-stage-source')!.open=true;f.d.querySelector<HTMLSelectElement>('[data-housing-type="first"]')!.focus();check('inspected');
  f.change('[data-housing-type="first"]','share');await tick();check('type-preview');f.click('[data-impact-cancel]');await tick();check('type-cancel');
  f.d.querySelector<HTMLSelectElement>('[data-housing-type="first"]')!.focus();f.change('[data-housing-type="first"]','apartment');await tick();f.click('[data-impact-apply]');await tick();check('type-applied');
  const buffer=f.d.querySelector<HTMLSelectElement>('[data-housing-buffer]')!;buffer.closest('details')!.open=true;buffer.focus();f.change('[data-housing-buffer]','12');await tick();check('buffer-preview');f.click('[data-impact-apply]');await tick();check('buffer-applied');
  f.page('plan');await tick();check('plan');f.d.querySelector<HTMLDetailsElement>('.journey-housing-report')!.open=true;check('report-open');assert.deepEqual(f.errors,[]);
 }finally{closeHousingOwnerFixtures();}
});
test('real result teardown retires its owning root before child housing markers, without a redundant live repaint',async()=>{
 try{const f=await housingOwnerFixture('en'),host=f.d.querySelector('.journey-auto-housing')!,Observer=f.d.defaultView!.MutationObserver,observer=new Observer(()=>{});observer.observe(host,{childList:true});
  f.unmount();const redundant=observer.takeRecords().filter(record=>record.target===host&&record.removedNodes.length);observer.disconnect();assert.equal(redundant.length,0);assert.deepEqual(f.errors,[]);
 }finally{closeHousingOwnerFixtures();}
});
