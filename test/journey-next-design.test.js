import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {JSDOM,VirtualConsole} from 'jsdom';

test('next-stage design has responsive scoped layout, accessible states and valid local assets',async()=>{
  const url=new URL('../assets/css/journey-next.css',import.meta.url),css=await readFile(url,'utf8');
  const errors=[],vc=new VirtualConsole();vc.on('jsdomError',error=>errors.push(error.message));
  const dom=new JSDOM(`<style>${css}</style>`,{virtualConsole:vc});
  try{
    assert.deepEqual(errors,[]);assert.ok(dom.window.document.styleSheets[0].cssRules.length>70);
    for(const [,asset]of css.matchAll(/url\("([^\"]+)"\)/g))await access(new URL(asset,url));
    for(const rule of ['max-width:820px','max-width:540px','prefers-reduced-motion','forced-colors','@media print','focus-visible','[hidden]','[aria-pressed="true"]'])assert.ok(css.includes(rule),rule);
    const html=await readFile(new URL('../personal-route.html',import.meta.url),'utf8');
    assert.ok(html.indexOf('journey-next.css')>html.indexOf('journey-housing.css'));
    assert.ok(html.indexOf('journey-next.js')<html.indexOf('study-career.js'));
  }finally{dom.window.close();}
});
