import test from 'node:test';
import assert from 'node:assert/strict';
import {act} from 'react';
import {overviewOwnerFixture as fixture} from './helpers/overview-owner';
test('inspection and cancellation preserve the canonical plan; confirm uses one fresh cloned candidate',async t=>{
 const f=await fixture(t),before=JSON.stringify(f.state());f.click('.afford-toggle');f.click('.afford-review');assert.equal(f.d.activeElement?.className,'afford-confirm');assert.equal(f.changes.length,0);f.click('.afford-confirm .btn-secondary');assert.equal(JSON.stringify(f.state()),before);assert.equal(f.d.activeElement?.classList.contains('afford-review'),true);
 f.click('.afford-review');f.click('.afford-confirm .btn-primary');assert.equal(f.changes.length,1);assert.equal(f.changes[0]!.months,12);assert.equal(f.changes[0]!.funds,1000000);assert.equal(f.changes[0]!.reserve,15);assert.notEqual(f.changes[0],f.owner.snapshot().affordability!.snapshot().view.review!.item.next);
});
test('stale review cannot apply; hidden, inert, disabled, detached and retired alternatives cannot write',async t=>{
 const f=await fixture(t),a=f.owner.snapshot().affordability!;f.click('.afford-toggle');f.click('.afford-review');f.state().rent=0;f.click('.afford-confirm .btn-primary');assert.equal(f.changes.length,0);assert.equal(a.snapshot().view.review,null);
 for(const attribute of ['hidden','inert']){f.scope.setAttribute(attribute,'');act(()=>a.snapshot().actions.inspect('same'));assert.equal(f.changes.length,0);assert.equal(a.snapshot().view.review,null);f.scope.removeAttribute(attribute);}
 f.setState({...f.state(),rent:100000});act(()=>f.owner.update());f.click('.afford-review');f.setBusy(true);act(()=>f.owner.update());f.click('.afford-confirm .btn-primary');assert.equal(f.changes.length,0);f.setBusy(false);act(()=>f.owner.update());const section=a.snapshot().elements.section!,parent=section.parentElement!;section.remove();act(()=>a.snapshot().actions.confirm());assert.equal(f.changes.length,0);parent.append(section);act(()=>a.retire());act(()=>a.snapshot().actions.confirm());assert.equal(f.changes.length,0);assert.equal(a.update(),false);
});
for(const language of ['ru','en','jp'] as const)test('undated alternatives can be inspected without inventing a date or throwing a formatting error '+language,async t=>{
 const f=await fixture(t,language);f.setState({...f.state(),start:''});act(()=>f.owner.update());f.click('.afford-toggle');f.click('.afford-review');assert.ok(f.scope.querySelector('.afford-confirm'));assert.equal(f.owner.snapshot().affordability!.snapshot().view.cards.some(card=>card.item.kind==='later'),false);assert.equal(f.state().start,'');assert.equal(f.changes.length,0);
});
