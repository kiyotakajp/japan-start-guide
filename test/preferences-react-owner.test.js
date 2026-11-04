import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {measureIslands,islandBudgets,measureFrontend} from '../scripts/frontend-budget.js';
test('React and classic preferences share the strict document service, and the old script URL is a build-verified generated mirror',async()=>{
  const[provider,core,adapter,copy,builder,helper,docker,mirror,bundle]=await Promise.all(['frontend/lib/i18n.tsx','frontend/lib/preferences.ts','frontend/preferences/legacy.ts','frontend/preferences/legacy-copy.ts','scripts/build-frontend.ts','scripts/preferences-compat.ts','Dockerfile','assets/js/script.js','dist/client/assets/preferences-compat.js'].map(path=>readFile(path,'utf8')));
  assert.match(provider,/useSyncExternalStore/);assert.match(provider,/sitePreferences\(window\)/);assert.doesNotMatch(provider,/localStorage|readStorage|writeStorage|updateLanguage|updateTheme|addEventListener/);assert.match(core,/WeakMap<Document,SitePreferences>/);assert.match(core,/win\.JSGSitePreferences/);assert.match(core,/if\(!event\.persisted\)retire\(\)/);
  assert.match(adapter,/sitePreferences\(win\)/);assert.match(adapter,/#react-root,\[data-travel-react-root\],\[data-travel-chrome-owned\]/);assert.match(copy,/messages\.ru\[/);assert.match(copy,/messages\.en\[/);assert.match(copy,/messages\.jp\[/);assert.doesNotMatch(core+adapter,/createRoot|hydrateRoot|innerHTML|dangerouslySetInnerHTML|fetch\(|:\s*any\b|@ts-ignore|@ts-nocheck/);
  assert.match(builder,/await verifyPreferencesCompatibility\(\)/);assert.match(helper,/built!==mirror/);assert.match(docker,/COPY scripts\/preferences-compat\.ts/);
  const header='/* GENERATED from frontend/preferences/entry.ts. Edit TypeScript sources; see docs/REACT_MIGRATION.md. */\n';assert.equal(mirror.replaceAll('\r\n','\n'),header+bundle.replaceAll('\r\n','\n').trimEnd()+'\n');assert.doesNotMatch(bundle,/rendererPackageName|react\.transitional\.element|react-dom-client/);
  const islands=await measureIslands();assert.ok(islands.preferencesCompat.bytes<=210000);assert.ok(islands.preferencesCompat.gzip<=60000);assert.equal(islandBudgets.travelCurrency.bytes,260000);assert.equal(islandBudgets.travelEngine.gzip,10000);
  const{pages}=await measureFrontend();assert.ok(pages.travel.bytes<=478000);assert.ok(pages.travel.gzip<=145000);
});
test('preference compatibility asset and its classic URL remain owner-only for GET/HEAD without database access',async()=>{
  const[{default:request},{createApp}]=await Promise.all([import('supertest'),import('../server/app.js')]);const calls=[];
  const app=createApp({database:{query:async(...args)=>{calls.push(args);throw Error('Static preferences must not access accounts');}},config:{isProduction:true,trustProxy:0,appOrigin:'http://localhost:3000',sessionDays:30,bcryptRounds:10,verificationHours:24,passwordResetMinutes:30,siteAccess:{mode:'owner-only',ownerEmail:'owner@example.test'}}});
  for(const path of ['/react-assets/assets/preferences-compat.js','/assets/js/script.js','/travel.html'])for(const method of ['get','head']){const response=await request(app)[method](path).expect(503);assert.match(response.headers['cache-control'],/private, no-store/);if(method==='get')assert.doesNotMatch(response.text,/JSGSitePreferences|legacyMessages/);}assert.deepEqual(calls,[]);
});
