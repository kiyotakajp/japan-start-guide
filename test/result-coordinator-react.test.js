import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { browserFixtures, runBrowserScript } from './helpers/browser-fixtures.js';
const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [html, hostSource, coordinatorSource] = await Promise.all(['personal-route.html','frontend/route/planner-runtime.ts','frontend/route/result-coordinator.ts'].map(read));
const excluded = new Set(['theme-init.js','account-sync.js','site-ui.js','visitor-tools.js']);
const sources = await Promise.all([...html.matchAll(/<script src="([^"?]+)[^"]*"><\/script>/g)].map(match=>match[1]).filter(path=>!excluded.has(path.split('/').pop())).map(async path=>[path,await read(path.startsWith('/react-assets/') ? path.replace('/react-assets/','dist/client/') : path)]));
const pages = browserFixtures(); afterEach(()=>pages.closeAll());
const tick = async()=>{for(let i=0;i<4;i++)await new Promise(setImmediate);};
const base = { goal:'study', city:'tokyo', age:'20-29', education:'bachelor', japanese:'n3', experience:'none', companions:'solo', budget:2000000, targetDate:'2028-04', studyTarget:'language',
  studyPlan:{version:2,confirmed:true,school:'language-0',city:'Tokyo',months:12,start:'2028-04',housing:'dorm',tuition:900000,feeMode:'manual',rent:57000,living:64000,flight:100000,setup:200000,funds:2000000,reserve:15,budgetOptions:{extras:0},continuation:{enabled:false}},careerPlan:{enabled:false},journeyPlan:{first:{housing:'dorm'},work:{months:3}} };
async function fixture(language='en') {
  const dom=pages.track(new JSDOM(html,{url:'https://guide.example/personal-route.html#result',runScripts:'outside-only',pretendToBeVisual:true})),w=dom.window,errors=[],sessions=[],pending=[],proposals=[];
  w.localStorage.setItem('siteLanguage',language);w.localStorage.setItem('jsgPersonalRouteResultV1',JSON.stringify(base));
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.addEventListener('error',event=>errors.push(event.error));
  for(const [path,source] of sources) {
    if(path.startsWith('assets/js/personal-route.js')) {
      const original=w.JSGRouteLanguages;
      w.JSGRouteLanguages={...original,createResultCoordinator(ports){
        const runtime=original.createResultCoordinator({...ports,change(next,apply){pending.push(apply);proposals.push(JSON.parse(JSON.stringify(next)));return ports.change(next,apply);}});
        return {...runtime,begin(...args){const session=runtime.begin(...args);if(session)sessions.push(session);return session;}};
      }};
    }
    runBrowserScript(source,dom.getInternalVMContext());
  }
  await tick();assert.deepEqual(errors,[]);assert.ok(sessions.length);
  return {w,d:w.document,result:w.document.getElementById('routeResult'),sessions,pending,proposals,errors,saved:()=>w.localStorage.getItem('jsgPersonalRouteResultV1')};
}
for(const language of ['ru','en','jp'])test(`typed result sessions preserve confirmed edits and retire stale writes on locale replacement and reset (${language})`,async()=>{
  const f=await fixture(language),before=f.saved(),old=f.sessions.at(-1),date=f.d.getElementById('study-start');
  date.value='2029-04';date.dispatchEvent(new f.w.Event('change',{bubbles:true}));await tick();assert.equal(f.saved(),before);assert.ok(f.d.querySelector('[data-impact-apply]'));
  const proposed=f.proposals.at(-1);assert.ok(proposed);
  f.d.querySelector('[data-impact-apply]').click();await tick();assert.equal(JSON.parse(f.saved()).targetDate,'2029-04');assert.equal(JSON.parse(f.saved()).studyPlan.tuition,proposed.studyPlan.tuition);assert.equal(JSON.parse(f.saved()).studyPlan.rent,proposed.studyPlan.rent);
  assert.match(f.result.querySelector('[data-result-fact="date"] strong').textContent,/2029/);
  f.w.appI18n.changeLanguage(language==='jp'?'en':'jp');const saved=f.saved();assert.equal(old.active(),false);
  assert.equal(old.plan('tripPlan',{city:'forged'},{saved:'bad',storage:'bad'}),false);assert.equal(old.finish(),false);assert.equal(f.saved(),saved);
  assert.equal(f.result.querySelectorAll('[data-result-shell-root]').length,1);
  const latest=f.sessions.at(-1);f.result.querySelector('[data-restart-route]').click();f.d.querySelector('[data-confirm-reset]').click();await tick();
  assert.equal(latest.active(),false);assert.equal(latest.finish(),false);assert.equal(f.w.localStorage.getItem('jsgPersonalRouteResultV1'),null);assert.equal(f.result.childNodes.length,0);assert.equal(f.d.getElementById('routeForm').hidden,false);assert.deepEqual(f.errors,[]);
});
test('a captured pre-locale preview cannot commit or remember changes into the replacement result',async()=>{
  const f=await fixture(),before=f.saved(),date=f.d.getElementById('study-start');date.value='2030-04';date.dispatchEvent(new f.w.Event('change',{bubbles:true}));await tick();
  assert.ok(f.pending.length);assert.equal(f.saved(),before);const apply=f.pending.at(-1);f.w.appI18n.changeLanguage('jp');
  const root=f.result.querySelector('[data-result-shell-root]'),saved=f.saved(),facts=f.result.querySelector('.route-facts').textContent;
  assert.equal(apply(),false);assert.equal(f.saved(),saved);assert.equal(f.result.querySelector('[data-result-shell-root]'),root);assert.equal(f.result.querySelector('.route-facts').textContent,facts);assert.deepEqual(f.errors,[]);
});
test('legacy result host delegates normalization, state commits, browser writes and entry-hint consumption to the typed coordinator',()=>{
  const start=hostSource.indexOf('    function renderResult('),end=hostSource.indexOf('    async function saveToAccount()',start),body=hostSource.slice(start,end);
  assert.match(body,/resultCoordinator\.begin/);assert.match(body,/session\.finish\(/);
  assert.doesNotMatch(body,/currentAnswers\s*=|storeLocally\(resultKey|JSON\.parse\(JSON\.stringify|routeUrl\.searchParams\.delete/);
  assert.doesNotMatch(coordinatorSource,/document\.|window\.|localStorage|fetch\(|:\s*any\b|as any\b|@ts-nocheck/);
  for(const name of ['route-languages.js','personal-route.js'])assert.ok(html.split('\n').find(line=>line.includes(name)).includes('&amp;result-coordinator=typed-v1'),name);
});
