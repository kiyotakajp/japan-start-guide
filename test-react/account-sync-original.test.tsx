import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {accountSyncCases} from '../test/helpers/account-sync-cases.js';
import {createAccountSync} from '../frontend/account/sync-model';
import {createAccountSyncNotice} from '../frontend/account/sync-notice';
const read=(file:string)=>readFile(new URL('../'+file,import.meta.url),'utf8');
const [raw,renderer,entry]=await Promise.all([read('test/helpers/account-sync-original.json'),read('dist/client/assets/route-languages.js'),read('assets/js/account-sync.js')]);
assert.equal(createHash('sha256').update(raw.replaceAll('\r\n','\n')).digest('hex'),'a0a40f0d48b83be2ece7d900a4dfdb3980ab85fdfd6062f127a1f0657e60fe21');
const original=JSON.parse(raw) as {cases:unknown[];frames:unknown[];api:unknown};
for(const mode of ['typed-model','classic-facade'] as const)test(`account-sync ${mode} preserves all 261 native API and 33 complete notice frames`,async()=>{
 const observed=await accountSyncCases((w,notice)=>{
  if(notice)w.eval(renderer);
  if(mode==='classic-facade')w.eval(entry);
  else{const owner=createAccountSyncNotice(w);w.JapanStartAccount=createAccountSync((...args)=>w.fetch(...args),owner.show);}
 });
 assert.equal(observed.cases.length,261);assert.equal(observed.frames.length,33);
 assert.deepEqual(observed.api,original.api);assert.deepEqual(observed.cases,original.cases);assert.deepEqual(observed.frames,original.frames);
});
