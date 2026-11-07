import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {composeMovePage,moveBootSources} from '../scripts/move-page';
import {composeLanguageStartup} from '../scripts/language-bootstrap';
import {composeVisitorDocument} from '../scripts/visitor-compat';
const source=await readFile(new URL('../move.html',import.meta.url),'utf8');
test('move composition changes only declared boot scripts, retaining the complete fallback document, design, URLs and catalogue dependency order',async()=>{
 const html=composeMovePage(source),a=new JSDOM(source),b=new JSDOM(html);
 try{
  for(const script of a.window.document.querySelectorAll<HTMLScriptElement>('script[src]'))if(moveBootSources.some(path=>path===script.getAttribute('src')!.split('?')[0]))script.remove();
  const entry=b.window.document.getElementById('moveReactEntry');assert.ok(entry);assert.equal(entry.getAttribute('src'),'assets/js/move.js?v=react-move-v1');entry.remove();
  assert.equal(b.window.document.documentElement.outerHTML,a.window.document.documentElement.outerHTML);
  const startup=await readFile(new URL('../dist/data/language-startup.html',import.meta.url),'utf8');
  assert.equal(composeVisitorDocument(composeLanguageStartup(html,startup)),await readFile(new URL('../dist/pages/move.html',import.meta.url),'utf8'));
 }finally{a.window.close();b.window.close();}
});
test('missing, duplicated and already composed move boot input fail rather than silently restoring a native owner',()=>{
 assert.throws(()=>composeMovePage(source.replace(/<script src="assets\/js\/move-landing[^>]+><\/script>/,'')),/Missing/);
 assert.throws(()=>composeMovePage(source+source.match(/<script src="assets\/js\/move-landing[^>]+><\/script>/)![0]),/Duplicate/);
 assert.throws(()=>composeMovePage(composeMovePage(source)),/already composed/);
});
