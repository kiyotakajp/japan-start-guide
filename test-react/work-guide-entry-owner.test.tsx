import test from 'node:test';
import type {TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM,VirtualConsole} from 'jsdom';
import {createGuideEntryBinding} from '../frontend/work/guide-entry-binding';
import type {WorkGuideEntryWindow} from '../frontend/work/guide-entry-binding';
import type {WorkGuideEntryData} from '../frontend/work/WorkGuideEntry';
const renderer=await readFile(new URL('../dist/client/assets/route-languages.js',import.meta.url),'utf8');
function fixture(t:TestContext,ready=true){
 const errors:unknown[]=[],console=new VirtualConsole();console.on('jsdomError',error=>errors.push(error));console.on('error',error=>errors.push(error));
 const dom=new JSDOM('<!doctype html><body><section id="one"></section><section id="two"></section></body>',{url:'https://guide.example/move.html',runScripts:'outside-only',virtualConsole:console}),w=dom.window,d=w.document,win=w as unknown as WorkGuideEntryWindow;
 if(ready)w.eval(renderer);const binding=createGuideEntryBinding(win);
 t.after(()=>{binding.retire();assert.deepEqual(errors,[]);w.close();});
 const one=d.getElementById('one')!,two=d.getElementById('two')!;
 return{w,d,win,binding,one,two};
}
const packet=(target='company',heading='Heading'):WorkGuideEntryData=>({target,heading,note:'Note',choose:'Choose',sswLanguage:'Language',foodWarning:'Warning',source:['Official','https://example.test/official']});
test('entry paints exact native tags, escaped text, chosen URL and SSW source without a wrapper',t=>{
 const f=fixture(t),data=packet('ssw','<img src=x onerror=alert(1)>');f.binding.entry(f.one,data);
 assert.equal(f.one.querySelector('img'),null);assert.equal(f.one.children.length,6);assert.equal(f.one.querySelector('h3')?.textContent,data.heading);assert.equal(f.one.querySelector('a')?.getAttribute('href'),'personal-route.html?work=ssw');assert.equal(f.one.querySelector('a[target]')?.getAttribute('rel'),'noopener noreferrer');
 f.binding.entry(f.one,packet('hsp'));assert.equal(f.one.children.length,3);assert.equal(f.one.querySelector('a[target]'),null);
});
test('a still-detached native compatibility entry can be prepared synchronously without another renderer',t=>{
 const f=fixture(t),host=f.d.createElement('section');f.binding.entry(host,packet());assert.equal(host.querySelector('a')?.getAttribute('href'),'personal-route.html?work=company');f.one.append(host);assert.equal(host.parentElement,f.one);
});
test('late loading keeps only each host latest choice and uses one existing route renderer URL',t=>{
 const f=fixture(t,false);f.binding.entry(f.one,packet('company','Old'));f.binding.entry(f.one,packet('ssw','Latest'));f.binding.entry(f.two,packet('transfer','Second'));
 const loader=f.d.querySelector<HTMLScriptElement>('script')!;assert.equal(f.d.querySelectorAll('script').length,1);assert.equal(loader.getAttribute('src'),'/react-assets/assets/route-languages.js');
 f.w.eval(renderer);loader.dispatchEvent(new f.w.Event('load'));assert.equal(f.one.querySelector('h3')?.textContent,'Latest');assert.equal(f.two.querySelector('h3')?.textContent,'Second');assert.equal(f.one.querySelector('a')?.getAttribute('href'),'personal-route.html?work=ssw');
});
test('an externally pending route chunk is borrowed and never removed by entry retirement',t=>{
 const f=fixture(t,false),external=f.d.createElement('script');external.src='/react-assets/assets/route-languages.js?v=existing';f.d.body.append(external);f.binding.entry(f.one,packet());assert.equal(f.d.querySelectorAll('script').length,1);
 f.w.eval(renderer);external.dispatchEvent(new f.w.Event('load'));assert.equal(f.one.children.length,3);f.binding.retire();assert.equal(external.isConnected,true);assert.equal(f.one.children.length,0);
});
test('failed own renderer loading permits a later choice to retry without reviving the old choice',t=>{
 const f=fixture(t,false);f.binding.entry(f.one,packet('company','Old'));const old=f.d.querySelector('script')!;old.dispatchEvent(new f.w.Event('error'));assert.equal(old.isConnected,false);
 f.binding.entry(f.one,packet('ssw','New'));const loader=f.d.querySelector('script')!;assert.notEqual(loader,old);f.w.eval(renderer);loader.dispatchEvent(new f.w.Event('load'));assert.equal(f.one.querySelector('h3')?.textContent,'New');
});
test('removed hosts and full-navigation pending frames cannot be revived by late load events',t=>{
 const f=fixture(t,false);f.binding.entry(f.one,packet());f.binding.entry(f.two,packet('ssw'));const loader=f.d.querySelector('script')!;f.one.remove();f.w.eval(renderer);loader.dispatchEvent(new f.w.Event('load'));assert.equal(f.one.children.length,0);assert.equal(f.two.children.length,6);
 f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide'));assert.equal(f.two.children.length,0);f.binding.entry(f.two,packet());loader.dispatchEvent(new f.w.Event('load'));assert.equal(f.two.children.length,0);assert.equal(loader.isConnected,false);
});
test('bfcache suspension retains entries, explicit retirement clears only its own hosts and rejects foreign documents',t=>{
 const f=fixture(t),other=new JSDOM('<body><section></section></body>');try{
  const foreign=other.window.document.querySelector('section')!;f.binding.entry(foreign,packet());assert.equal(foreign.children.length,0);f.binding.entry(f.one,packet());
  f.two.textContent='Unrelated';f.w.dispatchEvent(new f.w.PageTransitionEvent('pagehide',{persisted:true}));assert.equal(f.one.children.length,3);f.binding.entry(f.one,packet('transfer'));assert.equal(f.one.children.length,3);
  f.binding.retire();f.binding.retire();assert.equal(f.one.children.length,0);assert.equal(f.two.textContent,'Unrelated');f.binding.entry(f.one,packet());assert.equal(f.one.children.length,0);
 }finally{other.window.close();}
});
