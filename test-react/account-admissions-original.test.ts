import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fixture,original,semantic} from './helpers/account-admissions-fixture';
import type {Kind} from './helpers/account-admissions-fixture';

assert.equal(original.base,'66710ff6a73900aab528f937e1ab9134709e5e8e');
assert.equal(original.cases.length,36);
for(const item of original.cases)test('admissions original '+item.lang+'/'+item.kind,async t=>{
  const f=await fixture(t,item.kind,item.lang,true,'ru-RU'),value=JSON.stringify(Array.from(f.host.childNodes,semantic));
  assert.equal(createHash('sha256').update(value).digest('hex'),item.hash);f.close();
});

// Independent native-code captures from the same immutable 66710ff sources,
// with en-US default collation (Linux CI). They match the five CI-observed hashes
// exactly. Keep all 36 original ru-RU captures above unchanged as well.
const linuxOriginal:readonly (readonly [Kind,string])[]=[
  ['edit','e2d1c5178ab4243c02e36f260c7480e7cc17ee9652cc10dd780fd0a9fa1b993d'],
  ['catalogue','971b4d273af102693516a11da7c3ef716bf8e34ddf9995333bdb5e12ee2ba5a6'],
  ['filtered','25e6cd9ffb15386a1485ffc050a5d6f2384d306bce14ee2ea487421ae92f53ab'],
  ['conflict','a3b06752ff12326cce4113ba52c452d03764deaf1c4ca46fdc9ecd6ae2918b7c'],
  ['busy','ee776b94ef9df8426534574cc850fcba0ee177d60394e7b3ee041f0615009c66']
];
for(const[kind,hash]of linuxOriginal)test('admissions original en-US collation ru/'+kind,async t=>{
  const f=await fixture(t,kind,'ru',true,'en-US'),value=JSON.stringify(Array.from(f.host.childNodes,semantic));
  assert.equal(Math.sign(f.w.eval("'Айти'.localeCompare('Beppu')")),1);
  assert.equal(Math.sign(f.w.eval("'Айти'.localeCompare('Beppu','ru-RU')")),-1);
  assert.equal(createHash('sha256').update(value).digest('hex'),hash);f.close();
});
