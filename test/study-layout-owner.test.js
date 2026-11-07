import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const read=async f=>(await readFile(new URL('../'+f,import.meta.url),'utf8')).replace(/\r\n/g,'\n');
test('study scaffold and all five field wrappers are complete JSX with neutral lifetime effects only',async()=>{
 const [scaffold,shell,entry,lifetime]=await Promise.all(['frontend/route/StudyPlanScaffold.tsx','frontend/route/study-plan-shell-binding.tsx','frontend/route/language-entry.tsx','frontend/route/study-portal-lifetime.ts'].map(read));
 for(const tag of ['section','header','form','fieldset','legend','label','p','a','div','span'])assert.ok(scaffold.includes('<'+tag),tag);
 assert.doesNotMatch(shell,/innerHTML|\.createElement\('(section|header|form|fieldset|legend|label|div|p|a)'\)/);assert.equal([...shell.matchAll(/\.createElement\('span'\)/g)].length,1);
 const fields=entry.slice(entry.indexOf('export function mountStudyMoneyFields'),entry.indexOf("export {type FlowNavigationBinding"));
 assert.doesNotMatch(fields,/createElement|createRoot|innerHTML|new Option/);for(const name of ['mountStudyMoneyFields','mountBudgetControls','mountStudyFees','mountStudySchool','mountStudyTiming'])assert.ok(fields.includes(name));
 assert.match(fields,/createPortal\(<StudyFeeDetails/);assert.match(fields,/paint\(false\)/);assert.match(shell,/form\.addEventListener\('submit', prevent\)/);
 assert.equal([...lifetime.matchAll(/\.createElement\('span'\)/g)].length,1);assert.doesNotMatch(lifetime,/innerHTML|textContent|createRoot|fetch|localStorage/);
});
test('only synchronous render and disposal prerequisites changed in the three entire original fixture files',async()=>{
 const files=['test-react/study-plan-shell.test.tsx','test-react/study-actions.test.tsx','test-react/study-view.test.tsx'];
 const hashes=['d1420f4deb9ab772ce7ad12fc4250a5c6e4ad7fcd6b25b4f146a3963ba92e663','b788469bcb17e9dad2d22578c2f19023bdedfba3d7807c1b7c3a875f2d891f6a','eda6d677d3806fbd540b8f38066b4b68dff18dd724072ce5bf852f8161be8e83'];
 for(let i=0;i<files.length;i++){
  let source=await read(files[i]);assert.equal(source.split("import { flushSync } from 'react-dom';\n").length,2);source=source.replace("import { flushSync } from 'react-dom';\n",'');
  assert.equal(source.split('flushSync(() => root.render(content));').length,2);source=source.replace('flushSync(() => root.render(content));','root.render(content);');
  const remove=i===0?'unmount(host: HTMLElement) { cleanup.get(host)?.(); cleanup.delete(host); roots.get(host)?.unmount(); roots.delete(host); }, ':i===1?'unmount(host) { cleanups.get(host)?.(); cleanups.delete(host); roots.get(host)?.unmount(); roots.delete(host); }, ':'unmount(host) { cleanup.get(host)?.(); cleanup.delete(host); roots.get(host)?.unmount(); roots.delete(host); }, ';
  assert.equal(source.split(remove).length,2);source=source.replace(remove,'');assert.equal(createHash('sha256').update(source).digest('hex'),hashes[i],files[i]);
 }
});
