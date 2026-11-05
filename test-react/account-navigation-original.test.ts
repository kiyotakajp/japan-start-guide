import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fixture} from '../test/helpers/account-planner-fixture.js';
import {navigationOptions,navigationSemantic,configureNavigation} from '../test/helpers/account-navigation-cases.js';
import type {Language} from '../frontend/lib/preferences';
interface ControlCase {kind:string;language:Language;sidebarHash:string;headingHash:string;noticeHash:string;noticeParent:string;hash:string;visibleViews:string[]}
const proof=JSON.parse(await readFile(new URL('../test/helpers/account-navigation-original.json',import.meta.url),'utf8')) as {cases:ControlCase[]};
for(const row of proof.cases)test('original navigation '+row.language+'/'+row.kind,async t=>{
 const ctx=await fixture(t,navigationOptions(row.kind));await configureNavigation(ctx,row.kind,row.language);const d=ctx.document,notice=d.getElementById('accountNotice')!;
 for(const[key,node]of [['sidebarHash',d.querySelector('.planner-sidebar')],['headingHash',d.querySelector('.planner-page-heading')],['noticeHash',notice]] as const)assert.equal(createHash('sha256').update(JSON.stringify(navigationSemantic(node!))).digest('hex'),row[key],key);
 assert.equal(notice.parentElement?.id,row.noticeParent);assert.equal(ctx.w.location.hash,row.hash);assert.deepEqual([...d.querySelectorAll<HTMLElement>('.planner-view')].filter(node=>!node.hidden).map(node=>node.id),row.visibleViews);
});
