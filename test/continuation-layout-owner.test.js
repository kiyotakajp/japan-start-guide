import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=name=>readFileSync(new URL('../'+name,import.meta.url)),sha=value=>createHash('sha256').update(value).digest('hex');
test('the independent native continuation layout, case generator and all original controller assertions remain fixed',()=>{
 const bytes=read('test/helpers/continuation-layout-native.json'),packet=JSON.parse(bytes);
 assert.equal(sha(bytes),'fcd1f62f2db27ac3881ec520aa5593de83a5594d61eaa1f718db26896356aa80');
 assert.equal(sha(read('test/helpers/continuation-layout-native-source.txt')),packet.sourceSha256);
 assert.equal(sha(read('test/helpers/continuation-layout-cases.js')),'96d405e949d8c3a6d19e2e46bf20b532aff8b32522c7885af00d5c05cc198283');
 const original=read('test-react/study-continuation-view.test.tsx').toString().replace('unmount(host){cleanup.get(host)?.();cleanup.delete(host);roots.get(host)?.unmount();roots.delete(host);},','');
 assert.equal(sha(original),'be43c9b9953a423e080910c5ae9f9aeb425dad0e905fd586eeea16023904c327');
});
test('JSX owns the complete continuation target and content; its adapter only places committed whole nodes and retires its owner',()=>{
 const adapter=read('frontend/route/study-continuation-binding.tsx').toString(),view=read('frontend/route/StudyContinuation.tsx').toString();
 assert.doesNotMatch(adapter,/createElement\(['"]section|innerHTML|createRoot/);assert.match(view,/<section className="study-continuation"/);assert.match(adapter,/createPortal\(<StudyContinuation/);assert.match(adapter,/ports\.unmount\(owner\)/);
});
