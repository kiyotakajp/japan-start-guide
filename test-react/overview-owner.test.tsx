import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {overviewOwnerFixture as fixture} from './helpers/overview-owner';
import {parseVisitorYen} from '../frontend/visitor/model';
for(const language of ['ru','en','jp'] as const)test('the detailed overview, compact summary and alternatives use one existing result root '+language,async t=>{
 const f=await fixture(t,language),host=f.scope.querySelector<HTMLElement>('#route-overview')!,detail=host.querySelector<HTMLDetailsElement>('.result-details')!,afford=f.owner.snapshot().affordability!,section=afford.snapshot().elements.section!;
 assert.equal(f.roots.size,1);assert.equal(host.parentElement!.firstElementChild,host);assert.equal(host.querySelectorAll('.route-summary').length,1);assert.equal(f.scope.querySelectorAll('#afford-options').length,1);assert.equal(section.parentElement,host.querySelector('.overview-content'));detail.open=true;
 act(()=>f.owner.mark(host,'5'));act(()=>f.owner.stage(0));assert.ok(host.classList.contains('flow-off'));act(()=>f.owner.stage(5));assert.equal(host.classList.contains('flow-off'),false);act(()=>f.owner.planDetail(detail,'stages'));assert.equal(detail.dataset.planDetail,'stages');
 f.click('.afford-toggle');const sources=section.querySelector<HTMLDetailsElement>('.afford-sources')!;sources.open=true;act(()=>f.owner.update());assert.equal(afford.snapshot().elements.section,section);assert.equal(sources.open,true);assert.equal(detail.open,true);assert.equal(f.roots.size,1);assert.equal(f.changes.length,0);
});
test('native navigation, compact next and printing retain focus targets and live locks',async t=>{
 const f=await fixture(t);f.click('[data-overview-edit="first"]');assert.deepEqual(f.navigation,[0]);assert.equal(f.d.activeElement?.id,'study-school');f.click('[data-result-next]');assert.equal(f.owner.snapshot().view.presentation!.data.action,'request');assert.equal(f.d.activeElement,f.scope.querySelector('.school-inquiry button'));assert.equal(f.scope.querySelector<HTMLDetailsElement>('.result-details')!.open,false);
 f.click('[data-overview-print]');assert.equal(f.prints(),1);assert.ok(f.d.body.classList.contains('route-summary-print'));f.setPrintFailure(true);f.click('[data-overview-print]');assert.equal(f.prints(),2);assert.equal(f.d.body.classList.contains('route-summary-print'),false);
 f.setBusy(true);act(()=>f.owner.update());f.click('[data-result-next]');f.click('[data-overview-print]');assert.equal(f.prints(),2);assert.ok([...f.scope.querySelectorAll<HTMLButtonElement>('#route-overview button')].every(node=>node.disabled));assert.equal(f.changes.length,0);
});
test('hidden overview print proxy is read-only; inert, detached and retired commands cannot revive it',async t=>{
 const f=await fixture(t);f.setSelected(false);act(()=>f.owner.update());f.click('[data-overview-print]');assert.equal(f.prints(),1);assert.equal(f.changes.length,0);
 f.scope.setAttribute('inert','');act(()=>f.owner.snapshot().actions.print());assert.equal(f.prints(),1);f.scope.removeAttribute('inert');const host=f.scope.querySelector<HTMLElement>('#route-overview')!,parent=host.parentElement!;host.remove();act(()=>f.owner.snapshot().actions.print());assert.equal(f.prints(),1);assert.equal(f.owner.update(),false);parent.append(host);act(()=>f.owner.retire());act(()=>f.owner.snapshot().actions.print());assert.equal(f.prints(),1);assert.equal(f.owner.update(),false);
});
test('duplicate mounts are atomic, text stays escaped, links stay safe, and root retirement removes moved JSX',async t=>{
 const f=await fixture(t),before=f.scope.innerHTML;assert.throws(()=>act(()=>f.shell.attachOverview(f.config)));assert.equal(f.scope.innerHTML,before);f.config.copy={...f.config.copy,title:'<img src=x onerror=bad()>'};act(()=>f.owner.update());assert.match(f.scope.textContent!,/<img src=x/);assert.equal(f.scope.querySelector('img[src="x"],script,a[href^="javascript:"]'),null);f.retire();assert.equal(f.scope.querySelector('#route-overview,.route-affordability'),null);assert.equal(f.roots.size,0);
});
test('late visitor readiness adds one canonical conversion action and readings without rewriting the plan',async t=>{
 const f=await fixture(t),before=JSON.stringify(f.state()),events:CustomEvent[]=[];
 f.config.copy={...f.config.copy,title:'確認: 留学'};act(()=>f.owner.update());
 assert.equal(f.scope.querySelector('#route-overview-heading .visitor-term'),null);
 f.w.addEventListener('jsg:convert-yen',event=>events.push(event as CustomEvent));
 await act(async()=>{f.setVisitor({parseYen:parseVisitorYen,priceLabel:()=>'Convert'});f.d.body.append(f.d.createComment('visitor ready'));await new Promise(resolve=>setTimeout(resolve,0));});
 assert.ok(f.scope.querySelector('#route-overview-heading .visitor-term'));
 const selector='.overview-money .visitor-price',price=f.scope.querySelector<HTMLButtonElement>(selector)!;assert.ok(price);assert.equal(price.textContent,'Convert');
 f.click(selector);assert.equal(events.length,1);assert.equal(events[0]!.detail.trigger,price);assert.ok(parseVisitorYen(events[0]!.detail.text));
 act(()=>f.owner.update());assert.equal(f.scope.querySelectorAll('.overview-money dd .visitor-price').length,f.scope.querySelectorAll('.overview-money dd').length);
 assert.equal(JSON.stringify(f.state()),before);assert.equal(f.changes.length,0);assert.equal(f.roots.size,1);
 f.setBusy(true);act(()=>f.owner.update());f.click(selector);assert.equal(events.length,1);
});
