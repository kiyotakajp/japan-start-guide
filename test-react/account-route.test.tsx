import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {fixture,tick} from '../test/helpers/account-planner-fixture.js';
import {accountRouteOptions,configureAccountRouteFixture} from '../test/helpers/account-route-cases.js';
import {createAccountRoute} from '../frontend/account/route-controller';
import type {AccountRoutePorts} from '../frontend/account/route-contract';
import {accountCityPhoto,accountStepStates} from '../frontend/account/visuals-model';

test('the early classic route entry installs without a renderer, account globals, mutation or requests',()=>{
  const dom=new JSDOM('<article id="accountRoute"></article>',{url:'https://example.test/account.html?route=work',runScripts:'outside-only'}),w=dom.window;
  try{w.eval(readFileSync('assets/js/account-route.js','utf8'));assert.equal(w.eval('typeof JSGAccountRoute.render'),'function');w.eval('JSGAccountRoute.render()');assert.equal(w.document.getElementById('accountRoute')!.childNodes.length,0);assert.equal(w.eval('JSGAccountRoute.currentBudget()'),null);assert.equal(w.eval('typeof JSGAccountReact'),'undefined');w.eval('JSGAccountRoute.retire()');}finally{w.close();}
});

test('opening, querying and translating a saved route never trust serialized totals or change owned records',async t=>{
  const ctx=await fixture(t,accountRouteOptions('study')),route=configureAccountRouteFixture(ctx,'study','ru')!,before=JSON.stringify(ctx.w.testAccount.state),calls=ctx.calls.length;
  for(const language of ['ru','en','jp'] as const){ctx.w.testAccount.changeLanguage(language);ctx.w.JSGAccountRoute.render();const context=ctx.w.JSGAccountRoute.currentBudget()!;assert.equal(context.route,route);assert.notEqual(context.budget!.total,1);assert.equal(JSON.stringify(ctx.w.testAccount.state),before);}
  assert.equal(ctx.calls.length,calls);assert.equal(ctx.document.querySelectorAll('[data-account-route-owned]').length,1);assert.deepEqual(ctx.errors,[]);
});

test('stage previews preserve the same button and active stage across locale changes without altering costs',async t=>{
  const ctx=await fixture(t,accountRouteOptions('stage-work'));configureAccountRouteFixture(ctx,'stage-work','ru');const d=ctx.document,host=d.getElementById('accountRoute')!,button=host.querySelector<HTMLButtonElement>('[data-route-focus="stage-2"]')!,before=JSON.stringify(ctx.w.testAccount.state),total=host.querySelector('[data-fact="total"]')!.textContent;
  button.focus();button.click();for(const language of ['en','jp','ru'] as const){ctx.w.testAccount.changeLanguage(language);assert.equal(host.querySelector('[data-route-focus="stage-2"]'),button);assert.equal(d.activeElement,button);assert.equal(button.getAttribute('aria-pressed'),'true');assert.match(host.querySelector('img')!.src,/osaka-card/);}
  ctx.w.testAccount.changeLanguage('ru');assert.equal(host.querySelector('[data-fact="total"]')!.textContent,total);assert.equal(JSON.stringify(ctx.w.testAccount.state),before);
});

test('a late-added route does not override an existing selection; non-bubbling selection resets route disclosures',async t=>{
  const ctx=await fixture(t,accountRouteOptions('requested-travel'));configureAccountRouteFixture(ctx,'requested-travel','ru');assert.equal(ctx.w.JSGAccountRoute.currentBudget()!.route.itemKey,'personal:study');ctx.w.JSGAccountRoute.selectRoute('personal:travel');assert.equal(ctx.w.JSGAccountRoute.currentBudget()!.route.itemKey,'personal:travel');
  const host=ctx.document.getElementById('accountRoute')!,select=host.querySelector<HTMLSelectElement>('[data-route-focus="select"]')!;host.querySelector<HTMLDetailsElement>('[data-route-section="estimate"]')!.open=true;ctx.w.JSGAccountRoute.render();
  select.value='personal:study';select.dispatchEvent(new ctx.w.Event('change'));assert.equal(ctx.w.JSGAccountRoute.currentBudget()!.route.itemKey,'personal:study');assert.equal(host.querySelector<HTMLDetailsElement>('[data-route-section="estimate"]')!.open,false);assert.equal(host.querySelector('[data-route-focus="select"]'),select);
  const before=JSON.stringify(ctx.w.testAccount.state);ctx.w.JSGAccountRoute.selectRoute('personal:unknown');assert.equal(ctx.w.JSGAccountRoute.currentBudget()!.route.itemKey,'personal:study');assert.equal(JSON.stringify(ctx.w.testAccount.state),before);
});

test('a valid route query is applied on a cold load before an explicit selection exists',async t=>{
  const seed=await fixture(t,accountRouteOptions('multi-routes'));configureAccountRouteFixture(seed,'multi-routes','ru');
  const ctx=await fixture(t,{...accountRouteOptions('requested-travel'),savedItems:structuredClone(seed.w.testAccount.state.savedItems)});assert.equal(ctx.w.JSGAccountRoute.currentBudget()!.route.itemKey,'personal:travel');assert.equal(ctx.document.querySelector<HTMLSelectElement>('[data-route-focus="select"]')!.value,'personal:travel');
});

test('creating a savings goal only prefills the existing dialog for the current recalculated scenario',async t=>{
  for(const kind of ['study','work','trip']){const ctx=await fixture(t,accountRouteOptions(kind));configureAccountRouteFixture(ctx,kind,'ru');const context=ctx.w.JSGAccountRoute.currentBudget()!,before=JSON.stringify(ctx.w.testAccount.state),calls=ctx.calls.length;
    const estimate=ctx.document.querySelector<HTMLDetailsElement>('#accountRoute [data-route-section="estimate"]')!;estimate.open=true;ctx.document.querySelector<HTMLButtonElement>('[data-route-focus="goal"]')!.click();
    const form=ctx.document.getElementById('planForm') as HTMLFormElement;assert.equal((form.elements.namedItem('targetAmount') as HTMLInputElement).value,String(context.budget!.total));assert.equal((form.elements.namedItem('planType') as HTMLSelectElement).value,kind==='work'?'move':kind==='trip'?'travel':'study');assert.equal(ctx.calls.length,calls);assert.equal(JSON.stringify(ctx.w.testAccount.state),before);
  }
});

test('hidden, inert, disabled, readonly and wrong-view goal controls cannot open the ledger form',async t=>{
  const ctx=await fixture(t,accountRouteOptions('study'));configureAccountRouteFixture(ctx,'study','ru');const host=ctx.document.getElementById('accountRoute')!,goal=host.querySelector<HTMLButtonElement>('[data-route-focus="goal"]')!,dialog=ctx.document.getElementById('planDialog')!;
  for(const attribute of ['hidden','inert','disabled','readonly']){goal.setAttribute(attribute,'');goal.click();assert.equal(dialog.hasAttribute('open'),false);goal.removeAttribute(attribute);}
  ctx.w.testAccount.setPlannerView('tasks');goal.click();assert.equal(dialog.hasAttribute('open'),false);assert.equal(ctx.calls.filter(call=>call.method==='POST').length,0);
});

test('pending task intent is disabled and deduplicated, then failure restores confirmed state without losing next focus',async t=>{
  const ctx=await fixture(t,accountRouteOptions('study'));configureAccountRouteFixture(ctx,'study','ru');const d=ctx.document,host=d.getElementById('accountRoute')!;host.querySelector<HTMLDetailsElement>('[data-route-section="preparation"]')!.open=true;
  const input=host.querySelector<HTMLInputElement>('[data-route-focus="next"]')!,task=ctx.w.testAccount.state.checklistItems.find(task=>task.id===input.dataset.routeTask)!;
  let resolve!:(response:Response)=>void,writes=0;const original=ctx.w.fetch;ctx.w.fetch=(path,options)=>typeof path==='string'&&path.endsWith('/'+task.id)&&options?.method==='PATCH'?(writes++,new Promise(done=>{resolve=done;})):original(path,options);
  input.focus();input.checked=true;input.dispatchEvent(new ctx.w.Event('change'));input.dispatchEvent(new ctx.w.Event('change'));assert.equal(writes,1);assert.equal(input.disabled,true);assert.equal(input.checked,true);assert.equal(task.completed,false);
  resolve({ok:false,status:503,json:async()=>({error:{code:'TEST_OFFLINE'}})} as Response);await tick();assert.equal(input.disabled,false);assert.equal(input.checked,false);assert.equal(task.completed,false);assert.equal(d.activeElement?.getAttribute('data-route-focus'),'next');
});

test('a confirmed task advances the current next control while keeping the same task node and a single writer',async t=>{
  const ctx=await fixture(t,accountRouteOptions('study'));configureAccountRouteFixture(ctx,'study','ru');const d=ctx.document,host=d.getElementById('accountRoute')!;host.querySelector<HTMLDetailsElement>('[data-route-section="preparation"]')!.open=true;
  const input=host.querySelector<HTMLInputElement>('[data-route-focus="next"]')!,id=input.dataset.routeTask!,before=ctx.calls.length;input.focus();input.checked=true;input.dispatchEvent(new ctx.w.Event('change'));await tick();
  assert.equal(ctx.w.testAccount.state.checklistItems.find(task=>task.id===id)!.completed,true);assert.equal(host.querySelector(`[data-route-task="${id}"]`),input);assert.equal(d.activeElement?.getAttribute('data-route-focus'),'next');assert.equal(ctx.calls.slice(before).filter(call=>call.method==='PATCH').length,1);
});

test('a real checkbox click uses the checked intent before React controlled-value restoration and sends only one write',async t=>{
  const ctx=await fixture(t,accountRouteOptions('study'));configureAccountRouteFixture(ctx,'study','ru');const input=ctx.document.querySelector<HTMLInputElement>('#accountRoute [data-route-focus="next"]')!,id=input.dataset.routeTask!,before=ctx.calls.length;input.focus();input.click();await tick();
  assert.equal(ctx.w.testAccount.state.checklistItems.find(task=>task.id===id)!.completed,true);assert.equal(input.checked,true);const writes=ctx.calls.slice(before).filter(call=>call.method==='PATCH');assert.equal(writes.length,1);assert.deepEqual(writes[0]!.body,{completed:true});
});

test('late task acknowledgements cannot restore private route content or mutate a replacement account',async t=>{
  const ctx=await fixture(t,accountRouteOptions('study'));configureAccountRouteFixture(ctx,'study','ru');const host=ctx.document.getElementById('accountRoute')!,input=host.querySelector<HTMLInputElement>('[data-route-focus="next"]')!;
  let resolve!:(response:Response)=>void;const original=ctx.w.fetch;ctx.w.fetch=(path,options)=>typeof path==='string'&&path.endsWith('/'+input.dataset.routeTask)&&options?.method==='PATCH'?new Promise(done=>{resolve=done;}):original(path,options);
  input.checked=true;input.dispatchEvent(new ctx.w.Event('change'));ctx.w.JSGAccountRoute.reset();ctx.w.testAccount.state.user={id:'replacement-owner'};ctx.w.testAccount.state.savedItems=[];ctx.w.testAccount.state.checklistItems=[{id:input.dataset.routeTask!,itemKey:'foreign',category:'personal-route',title:'Replacement task',completed:false}];
  resolve({ok:true,status:204} as Response);await tick();assert.equal(host.textContent,'');assert.equal(ctx.w.testAccount.state.checklistItems[0]!.completed,false);assert.equal(ctx.w.JSGAccountRoute.currentBudget(),null);
});

test('an earlier route task acknowledgement does not steal focus after the user selects a different route',async t=>{
  const ctx=await fixture(t,accountRouteOptions('multi-routes'));configureAccountRouteFixture(ctx,'multi-routes','ru');const host=ctx.document.getElementById('accountRoute')!,input=host.querySelector<HTMLInputElement>('[data-route-focus="next"]')!,select=host.querySelector<HTMLSelectElement>('[data-route-focus="select"]')!;
  let resolve!:(response:Response)=>void;const original=ctx.w.fetch;ctx.w.fetch=(path,options)=>typeof path==='string'&&path.endsWith('/'+input.dataset.routeTask)&&options?.method==='PATCH'?new Promise(done=>{resolve=done;}):original(path,options);
  input.focus();input.checked=true;input.dispatchEvent(new ctx.w.Event('change'));select.focus();select.value='personal:travel';select.dispatchEvent(new ctx.w.Event('change'));resolve({ok:true,status:204} as Response);await tick();assert.equal(ctx.document.activeElement,select);assert.equal(ctx.w.JSGAccountRoute.currentBudget()!.route.itemKey,'personal:travel');
});

test('a task acknowledgement does not move focus away from another control in the same route',async t=>{
  const ctx=await fixture(t,accountRouteOptions('career'));configureAccountRouteFixture(ctx,'career','ru');const host=ctx.document.getElementById('accountRoute')!,input=host.querySelector<HTMLInputElement>('[data-route-focus="next"]')!,stage=host.querySelector<HTMLButtonElement>('[data-route-focus="stage-1"]')!;
  let resolve!:(response:Response)=>void;const original=ctx.w.fetch;ctx.w.fetch=(path,options)=>typeof path==='string'&&path.endsWith('/'+input.dataset.routeTask)&&options?.method==='PATCH'?new Promise(done=>{resolve=done;}):original(path,options);
  input.focus();input.checked=true;input.dispatchEvent(new ctx.w.Event('change'));stage.focus();stage.click();resolve({ok:true,status:204} as Response);await tick();assert.equal(ctx.document.activeElement,stage);assert.equal(stage.getAttribute('aria-pressed'),'true');
});

test('private route nodes are cleared by real sign-out and expired controls cannot write again',async t=>{
  const ctx=await fixture(t,accountRouteOptions('study'));configureAccountRouteFixture(ctx,'study','ru');const host=ctx.document.getElementById('accountRoute')!,goal=host.querySelector<HTMLButtonElement>('[data-route-focus="goal"]')!,calls=ctx.calls.length;
  ctx.document.getElementById('logoutBtn')!.click();await tick();assert.equal(host.textContent,'');const after=ctx.calls.length;assert.ok(after>=calls);goal.click();assert.equal(ctx.calls.length,after);assert.equal(ctx.w.JSGAccountRoute.currentBudget(),null);
});

test('bfcache keeps the same controls; full pagehide and detached hosts retire the route owner',async t=>{
  const ctx=await fixture(t,accountRouteOptions('multi-routes'));configureAccountRouteFixture(ctx,'multi-routes','ru');const host=ctx.document.getElementById('accountRoute')!,select=host.querySelector('[data-route-focus="select"]');ctx.w.dispatchEvent(new ctx.w.PageTransitionEvent('pagehide',{persisted:true}));ctx.w.JSGAccountRoute.render();assert.equal(host.querySelector('[data-route-focus="select"]'),select);
  ctx.w.dispatchEvent(new ctx.w.PageTransitionEvent('pagehide',{persisted:false}));assert.equal(ctx.w.JSGAccountRoute.active(),false);assert.equal(host.textContent,'');ctx.w.JSGAccountRoute.render();assert.equal(host.textContent,'');
  const other=await fixture(t,accountRouteOptions('study'));configureAccountRouteFixture(other,'study','ru');const old=other.document.getElementById('accountRoute')!;old.remove();await tick();assert.equal(other.w.JSGAccountRoute.active(),false);other.document.body.append(old);other.w.JSGAccountRoute.render();assert.equal(old.textContent,'');
});

test('the controller refuses foreign documents before reading ports or mutating either page',async t=>{
  const ctx=await fixture(t,accountRouteOptions('empty')),foreign=new JSDOM('<div id="accountRoute">Untouched</div>');try{assert.throws(()=>createAccountRoute(foreign.window.document,ctx.w,{} as AccountRoutePorts),/another document/);assert.equal(foreign.window.document.getElementById('accountRoute')!.textContent,'Untouched');}finally{foreign.window.close();}
});

test('unsafe saved titles remain text and display readings never rewrite saved metadata',async t=>{
  const ctx=await fixture(t,accountRouteOptions('untrusted-title')),route=configureAccountRouteFixture(ctx,'untrusted-title','ru')!;route.title='在留カード <script>not markup</script>';const before=JSON.stringify(route);ctx.w.JSGAccountRoute.render();const host=ctx.document.getElementById('accountRoute')!;assert.equal(host.querySelectorAll('script,[onerror]').length,0);assert.ok(host.querySelector('.visitor-term-original'));assert.match(host.textContent!,/not markup/);ctx.w.testAccount.changeLanguage('jp');assert.equal(host.querySelectorAll('.visitor-term-original').length,0);assert.equal(JSON.stringify(route),before);
});

test('visual projections retain the original local allowlist and pending versus missing task distinction',()=>{
  assert.equal(accountCityPhoto('javascript:alert(1)'),null);assert.equal(accountCityPhoto('../kyoto'),null);assert.deepEqual(accountCityPhoto(' KYOTO '),{src:'assets/images/travel/kyoto-card.webp',width:1200,height:800});assert.deepEqual(accountStepStates([true,undefined,false,false]),[{label:'✓',state:'done'},{label:'02',state:'pending'},{label:'03',state:'next'},{label:'04',state:'pending'}]);
});

test('the real shared reading port enhances public Japanese source labels without changing their URL or saved data',async t=>{
  const ctx=await fixture(t,accountRouteOptions('work'));configureAccountRouteFixture(ctx,'work','ru');const before=JSON.stringify(ctx.w.testAccount.state),source=ctx.document.querySelector<HTMLAnchorElement>('#accountRoute a[href="https://www.homes.co.jp/cont/money/money_00205/"]')!;
  assert.ok(source);assert.equal(source.querySelector('.visitor-term-original')!.textContent,'管理費');assert.equal(source.querySelector('.visitor-term-reading')!.textContent,'(kanrihi)');assert.equal(JSON.stringify(ctx.w.testAccount.state),before);assert.ok(Object.isFrozen(ctx.w.JSGAccountReact.react));
});

test('optional visitor readiness adds declarative price buttons and opens the one existing converter with the actual range',async t=>{
  const ctx=await fixture(t,accountRouteOptions('study'));configureAccountRouteFixture(ctx,'study','ru');const host=ctx.document.getElementById('accountRoute')!,before=JSON.stringify(ctx.w.testAccount.state);assert.equal(host.querySelectorAll('.visitor-price').length,0);
  const original=ctx.w.fetch;let requests=0;ctx.w.fetch=async(path,options)=>{if(path==='/api/exchange-rates'){requests++;return{ok:true,status:200,json:async()=>({base:'JPY',rates:{RUB:{rate:0.5,date:'2026-11-04'},USD:{rate:0.006,date:'2026-11-04'}}})} as Response;}return original(path,options);};
  ctx.w.eval(readFileSync('assets/js/visitor-tools.js','utf8'));assert.ok(host.querySelector('.visitor-price'));const button=host.querySelector<HTMLButtonElement>('[data-fact="total"] .visitor-price')!;button.dataset.amount='1';button.click();await tick();
  const dialog=ctx.document.getElementById('currencyConverter') as HTMLDialogElement;assert.equal(dialog.open,true);assert.equal(dialog.querySelector<HTMLInputElement>('[name="yen"]')!.value,String(ctx.w.JSGAccountRoute.currentBudget()!.budget!.total));assert.notEqual(dialog.querySelector('output')!.textContent,'—');assert.equal(requests,1);assert.equal(ctx.document.querySelectorAll('#currencyConverter').length,1);assert.equal(JSON.stringify(ctx.w.testAccount.state),before);
  ctx.w.testAccount.changeLanguage('jp');assert.equal(host.querySelector('[data-fact="total"] .visitor-price')!.textContent,'別の通貨で見る');assert.equal(requests,1);assert.equal(ctx.document.querySelectorAll('[data-account-route-owned]').length,1);
});

test('disabled, hidden, inert, readonly and expired route currency controls cannot dispatch a quote',async t=>{
  const ctx=await fixture(t,accountRouteOptions('study'));configureAccountRouteFixture(ctx,'study','ru');ctx.w.eval(readFileSync('assets/js/visitor-tools.js','utf8'));const host=ctx.document.getElementById('accountRoute')!,button=host.querySelector<HTMLButtonElement>('[data-fact="total"] .visitor-price')!;let quotes=0;ctx.w.addEventListener('jsg:convert-yen',()=>{quotes++;});
  for(const attribute of ['disabled','hidden','inert','readonly']){button.setAttribute(attribute,'');button.click();assert.equal(quotes,0);button.removeAttribute(attribute);}ctx.w.testAccount.state.user=null;ctx.w.JSGAccountRoute.reset();button.click();assert.equal(quotes,0);assert.equal(host.textContent,'');ctx.w.dispatchEvent(new ctx.w.Event('jsg:exchange-rates-updated'));assert.equal(host.querySelectorAll('.visitor-price').length,0);
});
