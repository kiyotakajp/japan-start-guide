import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {assertSourceFingerprint} from './helpers/source-fingerprint.js';

test('frozen text fingerprints accept LF and CRLF without accepting content changes',()=>{
  const lf='const value = 1;\n// 保存した元の内容\n',crlf=lf.replaceAll('\n','\r\n');
  for(const original of [lf,crlf]){
    const expected=createHash('sha256').update(original).digest('hex');
    for(const value of [lf,crlf,Buffer.from(lf),Buffer.from(crlf)])assertSourceFingerprint(value,expected);
    for(const changed of [lf.replace('1','2'),lf+'\n',lf.trimEnd(),lf.replace(' = ','='),lf.replace('元','別')]){
      assert.throws(()=>assertSourceFingerprint(changed,expected),/Source fingerprint changed/);
    }
  }
});
