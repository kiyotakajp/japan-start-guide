import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {JSDOM} from 'jsdom';
import {configureHousingGuide,housingGuideSemantic} from '../test/helpers/housing-guide-cases.js';
import proof from '../test/helpers/housing-guide-original.json';
import type {HousingGuideApi} from '../frontend/housing/contract';
import type {browserReactRuntime} from '../frontend/lib/browser-react-runtime';
import type {Language} from '../frontend/lib/preferences';
const sources=await Promise.all(['dist/client/assets/route-languages.js','assets/js/guide-catalog.js','assets/js/housing-data.js','assets/js/housing-guide.js'].map(path=>readFile(path,'utf8')));
for(const row of proof.cases)test(`original housing guide DOM: ${row.language}/${row.kind}`,t=>{
 const dom=new JSDOM('<main id="housing"></main>',{url:'https://guide.example/',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window as unknown as Window & typeof globalThis & {JSGHousingGuide:HousingGuideApi;JSGRouteLanguages:{housingReactRuntime:typeof browserReactRuntime}};
 t.after(()=>{try{w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false}));}finally{w.close();}});
 w.Date.now=()=>Date.parse('2026-11-04T12:00:00Z');for(const source of sources)w.eval(source);
 // Original captures precede optional visitor decoration. Keep the actual
 // renderer/controller/model and substitute only its display-text port.
 w.JSGRouteLanguages={...w.JSGRouteLanguages,housingReactRuntime:Object.freeze({...w.JSGRouteLanguages.housingReactRuntime,readText:value=>value})};
 const host=w.document.getElementById('housing')!;configureHousingGuide(w,host,row.kind,row.language as Language);
 assert.equal(createHash('sha256').update(JSON.stringify(housingGuideSemantic(host))).digest('hex'),row.hash);
});
