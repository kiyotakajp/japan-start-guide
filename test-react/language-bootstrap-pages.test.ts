import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {JSDOM} from 'jsdom';
import {LanguageStartup,startupCopy} from '../frontend/bootstrap/LanguageStartup';
import {composeLanguageStartup} from '../scripts/language-bootstrap';
import {measureLanguageBootstrap,languageBootstrapBudget} from '../scripts/frontend-budget.js';
const read=(path:string)=>readFile(path,'utf8');
test('all nine actual application documents contain the same framework-SSR recovery view before the main UI, with their original boot ordering intact',async()=>{
 const markup=renderToStaticMarkup(createElement(LanguageStartup));assert.equal(markup,await read('dist/data/language-startup.html'));
 for(const file of ['index','guide','services','videos','map','travel','move','account','personal-route']){
  const dom=new JSDOM(await read('dist/pages/'+file+'.html')),d=dom.window.document;
  try{
   const sections=[...d.querySelectorAll<HTMLElement>('.language-startup[data-language-startup]')];assert.equal(sections.length,3,file);
   assert.equal(d.body.firstElementChild,sections[0]);assert.ok(sections.every(node=>node.parentElement===d.body));
   assert.deepEqual(sections.map(node=>node.lang),['ru','en','ja']);
   for(const[language,node]of sections.map((node,index)=>[(['ru','en','jp'] as const)[index]!,node] as const)){
    assert.equal(node.querySelector('[data-startup-copy="waiting"]')!.textContent,startupCopy[language][0]);
    assert.equal(node.querySelector('[data-startup-copy="failed"]')!.textContent,startupCopy[language][1]);
    assert.equal(node.querySelector('button')!.textContent,startupCopy[language][2]);assert.equal(node.querySelector('p')!.getAttribute('role'),'status');
   }
   const boot=d.head.querySelector<HTMLScriptElement>('script[src*="theme-init.js"]');assert.ok(boot,file);assert.match(boot.src,/bootstrap=react-ssr-v1/);
   const ready=d.querySelector<HTMLScriptElement>('script[src*="language-ready.js"]');if(ready)assert.equal([...d.body.querySelectorAll('script[src]')].at(-1),ready);
   const ids=[...d.querySelectorAll('[id]')].map(node=>node.id);assert.equal(new Set(ids).size,ids.length,file);
  }finally{dom.window.close();}
 }
});
test('startup composition preserves the original source document except declared SSR nodes and stable-script cache tags, and refuses duplicate/missing bodies',async()=>{
 const source=await read('account.html'),markup=await read('dist/data/language-startup.html'),composed=composeLanguageStartup(source,markup),old=new JSDOM(source),next=new JSDOM(composed);
 try{
  next.window.document.querySelectorAll('[data-language-startup]').forEach(node=>node.remove());
  for(const script of next.window.document.querySelectorAll<HTMLScriptElement>('script[src]'))script.setAttribute('src',script.getAttribute('src')!.replace(/&bootstrap=react-ssr-v1/,''));
  const clean=(value:string)=>value.replace(/>\s+</g,'><');assert.equal(clean(next.window.document.documentElement.outerHTML),clean(old.window.document.documentElement.outerHTML));
  assert.throws(()=>composeLanguageStartup(composed,markup),/already composed/);
  assert.throws(()=>composeLanguageStartup(source.replace('<body','<invalid'),markup),/boundary/);
  assert.throws(()=>composeLanguageStartup(source.replace('</body>','<body></body></body>'),markup),/boundary/);
 }finally{old.window.close();next.window.close();}
});
test('the actually served head/readiness chain stays within its complete frozen native raw and gzip limits',async()=>{
 const measured=await measureLanguageBootstrap();assert.equal(languageBootstrapBudget.bytes,4501);assert.equal(languageBootstrapBudget.gzip,2016);
 assert.ok(measured.bytes<=4501);assert.ok(measured.gzip<=2016);
});
