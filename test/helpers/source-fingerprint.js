import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Git checkouts may use LF or CRLF. Retain the original SHA-256 fingerprint
// and accept only those line-ending representations, never other text edits.
export function assertSourceFingerprint(value,expected){
  const text=Buffer.isBuffer(value)?value.toString('utf8'):String(value);
  const lf=text.replaceAll('\r\n','\n');
  const variants=[text,lf,lf.replaceAll('\n','\r\n')];
  const hashes=variants.map(source=>createHash('sha256').update(source).digest('hex'));
  assert.ok(hashes.includes(expected),`Source fingerprint changed: expected ${expected}; actual ${hashes[0]}`);
}
