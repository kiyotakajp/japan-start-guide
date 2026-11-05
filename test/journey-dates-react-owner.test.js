import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {measureIslands,islandBudgets,gzipBudgets} from '../scripts/frontend-budget.js';
const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
test('dates card and course status have actual strict JSX in the existing shell, not native builders',async()=>{
 const[view,shell,binding,entry,flow]=await Promise.all(['frontend/route/StudyDatesCard.tsx','frontend/route/StudyPlanShell.tsx','frontend/route/study-plan-shell-binding.tsx','frontend/route/journey-dates-entry.ts','assets/js/route-flow.js'].map(read));
 assert.match(view,/<section ref=\{ref\} className=\{'dates-cost-card'/);assert.match(view,/<h3 ref=\{title\}/);assert.match(view,/<p ref=\{elementRef\}/);assert.match(view,/createPortal/);assert.match(view,/useLayoutEffect/);assert.match(shell,/<StudyDatesCard/);assert.match(shell,/<StudyCourseQuote/);assert.match(binding,/datesCardSchema.parse\(value\)/);assert.match(binding,/courseQuoteSchema.parse\(value\)/);
 assert.doesNotMatch(view+entry,/innerHTML|dangerouslySetInnerHTML|replaceChildren|document\.createElement|\.textContent\s*=|@ts-nocheck|@ts-ignore|:\s*any\b|fetch\(|localStorage|sessionStorage/);
 assert.doesNotMatch(entry,/createRoot|new WeakMap|calculate\(/);assert.doesNotMatch(flow,/quoteStatus\.textContent|quoteStatus = node\(/);assert.match(flow,/studyShell\?\.courseQuote/);assert.match(flow,/data-study-dates-owned/);assert.match(entry,/shell\.dates/);assert.match(entry,/shell\.schoolLink/);assert.match(entry,/tuitionReceiptFor\(receipt\)\?\.dates/);
});
test('the classic dates URL is an exact generated strict projection and contains no additional renderer',async()=>{
 const[built,mirror,shared,helper]=await Promise.all(['dist/client/assets/journey-dates-compat.js','assets/js/journey-dates.js','dist/client/assets/route-languages.js','scripts/account-arrival-compat.ts'].map(read));assert.equal(mirror.replaceAll('\r\n','\n'),'/* GENERATED from frontend/route/journey-dates-entry.ts. Edit TypeScript/React sources; see docs/REACT_MIGRATION.md. */\n'+built.replaceAll('\r\n','\n').trimEnd()+'\n');assert.doesNotMatch(built,/rendererPackageName|react-dom.production/);assert.equal((shared.match(/rendererPackageName/g)||[]).length,1);assert.match(helper,/journey-dates-compat.js/);const sizes=await measureIslands();assert.ok(sizes.journeyDates.bytes<=4350);assert.ok(sizes.journeyDates.gzip<=1891);assert.equal(islandBudgets.journeyDates.bytes,4350);assert.equal(gzipBudgets.guide,300000);assert.equal(islandBudgets.accountCore.bytes,65000);
});
test('the independent 24 pre-migration frames and every original journey integration body stay frozen',async()=>{
 for(const[file,sha]of [['test/helpers/journey-dates-original.json','4fd1ed41fbd10a35f65fdfdf418477517a3dac58d81a0a366710567b9e764dce'],['test/journey-plan.test.js','4143780a70bfe15cf277dfab5400865132600d6a88941343aa2b222005c6ab4c']])assert.equal(createHash('sha256').update((await read(file)).replaceAll('\r\n','\n')).digest('hex'),sha,file);assert.equal(JSON.parse(await read('test/helpers/journey-dates-original.json')).cases.length,24);
});
test('both dates script URLs keep the owner-only GET/HEAD gate without database access',async()=>{
 const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]);const calls=[],app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Private static dates must not query records');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});for(const path of ['/react-assets/assets/journey-dates-compat.js','/assets/js/journey-dates.js','/personal-route.html'])for(const method of ['get','head']){const response=await request(app)[method](path).expect(503);assert.match(response.headers['cache-control'],/private, no-store/);if(method==='get')assert.doesNotMatch(response.text,/JSGJourneyDates|dates-cost-title|courseQuote/);}assert.deepEqual(calls,[]);
});
