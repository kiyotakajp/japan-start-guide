import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {productionMoveFixture,moveProductionScripts,settleMove} from '../test/helpers/move-production-fixture.js';

async function fixture(t:TestContext,options:Parameters<typeof productionMoveFixture>[0]={}){
 const f=await productionMoveFixture(options);t.after(()=>f.close());return f;
}
const languages=['ru','en','jp']as const;

test('the production boot has one renderer, no native move/work controllers and no test-only inspection bundle',async t=>{
 const f=await fixture(t),w=f.window,d=f.document;
 assert.ok(d.querySelector('[data-move-page-owned]'));assert.ok(d.querySelector('[data-move-dialog-owned]'));
 assert.equal(d.querySelectorAll('[data-travel-react-root]').length,1);
 assert.ok(Object.isFrozen(w.JSGMoveView));assert.equal(w.JSGRouteLanguages,undefined);assert.equal(w.JSGWorkGuide,undefined);assert.equal(w.JSGWorkExplorer,undefined);assert.equal(w.JSGMoveInspectionModule,undefined);
 assert.ok(moveProductionScripts.includes('assets/js/move.js'));
 assert.ok(!moveProductionScripts.some(path=>/work-guide|work-explorer|move-landing|inspection/.test(path)));
 const ids=[...d.querySelectorAll('[id]')].map(node=>node.id);assert.equal(new Set(ids).size,ids.length);
});
test('reevaluating the real entry and bfcache suspension keep the same controls and user search',async t=>{
 const f=await fixture(t),w=f.window,d=f.document;f.click('[data-goal="study"]');f.click('[data-study="university"]');
 const search=d.getElementById('institutionSearchInput')as HTMLInputElement;search.value='G30';search.focus();search.setSelectionRange(1,2);
 f.reevaluate();assert.equal(d.getElementById('institutionSearchInput'),search);assert.equal(search.value,'G30');assert.equal(search.selectionStart,1);assert.equal(search.selectionEnd,2);
 w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:true}));w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:true}));
 search.dispatchEvent(new w.InputEvent('input',{bubbles:true}));assert.equal(d.querySelectorAll('.institution-tile').length,1);assert.equal(d.querySelectorAll('[data-travel-react-root]').length,1);
});
test('full navigation retires page, converter and stale controls without late repaint or storage writes',async t=>{
 const f=await fixture(t),w=f.window,d=f.document;f.click('[data-goal="work"]');f.click('[data-work-path="career"]');
 const stale=d.querySelector<HTMLButtonElement>('.work-checklist-button')!,before=w.localStorage.length;
 w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));stale.click();w.dispatchEvent(new w.Event('languageChanged'));f.reevaluate();await settleMove();
 assert.equal(d.querySelectorAll('[data-travel-react-root]').length,0);assert.equal(d.querySelector('#currencyConverter'),null);assert.equal(d.querySelector('main')!.children.length,0);assert.equal(w.localStorage.length,before);
});
test('detached hosts retire their owned presentation and ignore late locale callbacks',async t=>{
 const f=await fixture(t),d=f.document,w=f.window;d.querySelector('main')!.remove();await settleMove();
 w.dispatchEvent(new w.Event('languageChanged'));await settleMove();
 assert.equal(d.querySelector('[data-move-page-owned]'),null);assert.equal(d.querySelector('#currencyConverter'),null);
 // Main-page retirement must not retire its independent shared chrome sibling.
 assert.equal(d.querySelectorAll('[data-travel-react-root]').length,1);assert.ok(d.querySelector('.header[data-travel-chrome-owned]'));
});
for(const language of languages)test(`invalid school links preserve recovery and never substitute a different school: ${language}`,async t=>{
 for(const requested of ['language-999','college-999','university-999','<img src=x onerror=alert(1)>','']){
  const f=await fixture(t,{language,suffix:'?school='+encodeURIComponent(requested)+'#study'}),d=f.document;
  assert.ok(d.querySelector('#institutionLinkNotice[role="status"]'));assert.ok(d.getElementById('institutionLinkNotice')!.textContent!.length>30);assert.equal(d.querySelector('#institutionLinkNotice img'),null);
  assert.equal((d.getElementById('institutionDialog')as HTMLDialogElement).open,false);assert.ok(!d.getElementById('studyOptions')!.classList.contains('hidden-content'));
  assert.equal(f.window.localStorage.getItem('jsgSelectedStudyOption'),null);if(language!=='ru')assert.doesNotMatch(d.getElementById('institutionLinkNotice')!.textContent!,/[А-Яа-яЁё]/);
 }
});
test('dialog locale refresh preserves focus and scroll, stale close events cannot dismiss a reopened school, and backdrop needs both events',async t=>{
 const f=await fixture(t),w=f.window,d=f.document;f.click('[data-goal="study"]');f.click('[data-study="college"]');f.click('[data-institution-toggle]');
 const dialog=d.getElementById('institutionDialog')as HTMLDialogElement;
 dialog.scrollTop=123;dialog.querySelector<HTMLElement>('[data-institution-focus="favorite"]')!.focus();w.appI18n.changeLanguage('jp');assert.equal(dialog.scrollTop,123);assert.equal((d.activeElement as HTMLElement).dataset.institutionFocus,'favorite');
 dialog.close();f.click('[data-institution-toggle]');dialog.dispatchEvent(new w.Event('close'));assert.equal(dialog.open,true);
 dialog.dispatchEvent(new w.MouseEvent('click',{bubbles:true,clientX:-2,clientY:-2}));assert.equal(dialog.open,true);
 dialog.dispatchEvent(new w.MouseEvent('pointerdown',{bubbles:true,clientX:-2,clientY:-2}));dialog.dispatchEvent(new w.MouseEvent('click',{bubbles:true,clientX:-2,clientY:-2}));assert.equal(dialog.open,false);
 assert.ok((d.activeElement as HTMLElement).dataset.institutionId);
});
test('blocked storage is optional and valid legacy/unknown favourite records are retained on explicit edits',async t=>{
 const denied=await fixture(t,{setup:w=>{Object.defineProperty(w,'localStorage',{get(){throw Error('Synthetic denied storage');}});}});
 denied.click('[data-goal="study"]');denied.click('[data-study="language"]');denied.click('[data-institution-toggle]');denied.click('#institutionDialog [data-select-study-index]');denied.click('#institutionDialog [data-favorite-index]');
 assert.equal(denied.document.querySelector('.institution-select-study-btn')!.textContent,denied.window.appI18n.t('selectedStudyChosenBtn'));
 const records=[null,42,{legacy:'retained',name:'old-school'}];
 const f=await fixture(t,{setup:w=>w.localStorage.setItem('japanFavoriteInstitutions',JSON.stringify(records))});
 f.click('[data-goal="study"]');f.click('[data-study="language"]');f.click('[data-institution-toggle]');f.click('#institutionDialog [data-favorite-index]');
 const saved=JSON.parse(f.window.localStorage.getItem('japanFavoriteInstitutions')!);assert.deepEqual(saved.slice(0,records.length),records);assert.equal(saved.length,records.length+1);
});
test('the real shared converter and account limit notice join the move renderer without losing page controls or loading another runtime',async t=>{
 const f=await fixture(t,{language:'en',accountLimit:true}),d=f.document,w=f.window;
 f.click('[data-goal="work"]');f.click('[data-work-path="career"]');await settleMove();
 // Native salary strings include units and deliberately fail the bounded yen
 // parser. Exercise the existing quote-event contract with an owned trigger;
 // do not invent salary amounts or introduce a second currency parser.
 const opener=d.querySelector<HTMLButtonElement>('#startGoalBtn')!;
 w.dispatchEvent(new w.CustomEvent('jsg:convert-yen',{detail:{text:'5000–10000 ¥',trigger:opener}}));await settleMove();
 const dialog=d.getElementById('currencyConverter')as HTMLDialogElement;assert.equal(dialog.open,true);assert.equal(f.requests.filter(request=>request.path==='/api/exchange-rates').length,1);
 const yen=dialog.querySelector<HTMLInputElement>('[name="yen"]')!;yen.value='123456';yen.dispatchEvent(new w.Event('input',{bubbles:true}));w.appI18n.changeLanguage('jp');assert.equal(dialog.querySelector('[name="yen"]'),yen);assert.equal(yen.value,'123456');
 f.click('.visitor-close');assert.equal(dialog.open,false);
 f.click('[data-goal="study"]');f.click('[data-study="language"]');f.click('[data-institution-toggle]');const search=d.getElementById('institutionSearchInput');
 f.click('#institutionDialog [data-select-study-index]');await settleMove();assert.ok(d.querySelector('#institutionDialog .account-sync-notice'));
 assert.equal(d.getElementById('institutionSearchInput'),search);assert.equal(d.querySelectorAll('[data-travel-react-root]').length,1);assert.equal(w.JSGRouteLanguages,undefined);assert.equal(d.querySelectorAll('script[src*="route-languages"]').length,0);
});
