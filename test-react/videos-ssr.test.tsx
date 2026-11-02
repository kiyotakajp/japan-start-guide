import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
import { act, StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from '../frontend/App';
import { videoCopy } from '../frontend/videos/copy';
import { messages } from '../frontend/content/messages';

test('videos are a real prerendered page without account reads, legacy renderers or an automatic iframe',async()=>{
  let reads=0;const previous=globalThis.fetch;globalThis.fetch=async()=>{reads++;throw Error('Unexpected prerender request');};
  try{
    const markup=renderToString(<App page="videos"/>),dom=new JSDOM(markup),d=dom.window.document;
    assert.equal(reads,0);assert.equal(d.querySelectorAll('main').length,1);assert.equal(d.querySelector('h1')?.textContent,videoCopy.ru.heading);assert.equal(d.querySelector('iframe'),null);
    assert.equal(d.querySelector('#videoEditor')?.hasAttribute('hidden'),true);assert.equal(d.querySelector('#videoEditor')?.children.length,0);
    const ids=Array.from(d.querySelectorAll('[id]'),node=>node.id);assert.equal(new Set(ids).size,ids.length);
    const root=d.createElement('div');root.id='react-root';const main=d.querySelector('main')!;main.before(root);root.append(main);const style=d.createElement('style');style.textContent=await readFile('frontend/react.css','utf8');d.head.append(style);
    const forcedWidth=Array.from(style.sheet!.cssRules).some(rule=>'selectorText' in rule&&'style' in rule&&main.matches(String(rule.selectorText))&&(rule.style as CSSStyleDeclaration).width==='100%');assert.equal(forcedWidth,false,'The shared React root must not override the video container width');
    const fallback=new JSDOM(await readFile('videos.html','utf8'));for(const link of fallback.window.document.querySelectorAll('#siteNavigation a'))assert.ok(d.querySelector(`#siteNavigation a[href="${link.getAttribute('href')}"]`));fallback.window.close();dom.window.close();
    const built=new JSDOM(await readFile('dist/pages/videos.html','utf8'));assert.equal(built.window.document.querySelector('#react-root')?.getAttribute('data-page'),'videos');
    assert.equal(built.window.document.querySelector('link[rel="canonical"]')?.getAttribute('href'),'https://japan-start-guide-ru.onrender.com/videos.html');
    assert.equal(built.window.document.querySelector('script[type="module"]')?.getAttribute('src')?.startsWith('/react-assets/'),true);
    assert.equal(built.window.document.querySelector('script[src*="assets/js/videos.js"],script[src*="assets/js/script.js"],script[src*="site-ui.js"],script[src*="visitor-tools.js"]'),null);built.window.close();
  }finally{globalThis.fetch=previous;}
});
test('the actual prerendered video document hydrates in Japanese/dark mode without recoverable errors or account writes',async()=>{
  const dom=new JSDOM(await readFile('dist/pages/videos.html','utf8'),{url:'https://guide.example/videos.html',pretendToBeVisual:true,runScripts:'outside-only'}),w=dom.window;
  for(const key of ['window','document','HTMLElement','Node','Event','CustomEvent','MouseEvent','navigator'] as const)Object.defineProperty(globalThis,key,{value:key==='window'?w:w[key],configurable:true});Object.assign(globalThis,{IS_REACT_ACT_ENVIRONMENT:true});
  w.localStorage.setItem('siteLanguage','jp');w.localStorage.setItem('siteTheme','dark');w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}}) as unknown as MediaQueryList;
  const requests:{path:string;method:string}[]=[],recoverable:unknown[]=[];
  w.fetch=async(input,options={})=>{const path=String(input);requests.push({path,method:options.method||'GET'});return new Response(JSON.stringify(path==='/api/videos'?{items:[]}:{error:{code:'AUTH_REQUIRED'}}),{status:path==='/api/videos'?200:401});};
  w.eval(await readFile('assets/js/theme-init.js','utf8'));
  const {hydrateRoot}=await import('react-dom/client');let root:ReturnType<typeof hydrateRoot>|null=null;
  try{
    await act(async()=>{root=hydrateRoot(w.document.querySelector('#react-root')!,<StrictMode><App page="videos"/></StrictMode>,{onRecoverableError:error=>recoverable.push(error)});for(let i=0;i<8;i++)await new Promise(setImmediate);});
    assert.deepEqual(recoverable,[]);assert.equal(w.document.documentElement.lang,'ja');assert.equal(w.document.documentElement.dataset.theme,'dark');assert.equal(w.document.title,messages.jp.pageTitleVideos);assert.equal(w.document.querySelector('h1')?.textContent,videoCopy.jp.heading);
    assert.equal(w.document.querySelector('iframe'),null);assert.equal(w.document.querySelector('#videoEditor')?.children.length,0);assert.ok(requests.every(request=>request.method==='GET'));assert.ok(!requests.some(request=>request.path==='/api/video-editor'));
  }finally{act(()=>{root?.unmount();});w.close();}
});
