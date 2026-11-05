import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runAccessCases} from '../test/helpers/site-access-cases.js';
import {renderAccessDocument} from '../scripts/site-access-page';
const read=(path:string)=>readFile(new URL('../'+path,import.meta.url),'utf8');
type ElementFrame={tag?:string;attributes?:[string,string][];children?:ElementFrame[]};
test('every original owner-access form, error, lock, secret clearing, focus, URL and HTTP packet remains identical',async()=>{
 const proof=JSON.parse(await read('test/helpers/site-access-native.json')) as {frames:{tree:ElementFrame}[]};
 const html=renderAccessDocument();
 const frames=await runAccessCases({html,script:await read('assets/js/site-access.js')});
 // The sole intentional native delta closes a pre-hydration credential leak:
 // every original form gains its exact POST action. No original attribute,
 // field value, validity, focus, status, payload or navigation is omitted.
 const expected=structuredClone(proof.frames),actions:Record<string,string>={accessLogin:'/api/auth/login',accessRecovery:'/api/auth/password-reset/request',accessReset:'/api/auth/password-reset/complete'};
 for(const frame of expected){let forms=0;function walk(node:ElementFrame){if(node.tag==='form'){forms++;const attributes=node.attributes!,id=attributes.find(([name])=>name==='id')![1];assert.ok(Object.hasOwn(actions,id));assert.ok(!attributes.some(([name])=>name==='method'||name==='action'));attributes.push(['method','post'],['action',actions[id]!]);attributes.sort(([a],[b])=>a.localeCompare(b));}node.children?.forEach(walk);}walk(frame.tree);assert.equal(forms,3);}
 assert.deepEqual(JSON.parse(JSON.stringify(frames)),expected);
});
