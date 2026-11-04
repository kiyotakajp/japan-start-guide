import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fixture,original,semantic} from './helpers/account-admissions-fixture';

assert.equal(original.base,'66710ff6a73900aab528f937e1ab9134709e5e8e');
assert.equal(original.cases.length,36);
for(const item of original.cases)test('admissions original '+item.lang+'/'+item.kind,async t=>{
  const f=await fixture(t,item.kind,item.lang),value=JSON.stringify(Array.from(f.host.childNodes,semantic));
  assert.equal(createHash('sha256').update(value).digest('hex'),item.hash);f.close();
});
