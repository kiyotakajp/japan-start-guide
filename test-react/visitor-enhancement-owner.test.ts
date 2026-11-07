import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM,VirtualConsole} from 'jsdom';
import type {VisitorRuntime} from '../frontend/visitor/view';
import type {VisitorEnhancementRuntime} from '../frontend/visitor/enhancement-view';
const compiled=await readFile(new URL('../dist/client/assets/route-languages.js',import.meta.url),'utf8');
test('borrowed enhancement JSX preserves sibling drafts, adopted nodes, edited sources and one renderer',()=>{
 const errors:string[]=[],console=new VirtualConsole();for(const type of ['error','warn'] as const)console.on(type,value=>errors.push(String(value)));console.on('jsdomError',value=>errors.push(String(value)));
 const dom=new JSDOM('<body><main><p id="price">900 JPY</p><aside id="adopt"></aside></main><section id="sibling"></section></body>',{url:'https://guide.example',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console}),w=dom.window,d=w.document;
 const foreign=new JSDOM('<p>foreign</p>');let retire=()=>{};
 try{
  w.eval(compiled);const runtime=(w as unknown as {JSGRouteLanguages:{housingReactRuntime:{documentChromeRuntime:VisitorRuntime&VisitorEnhancementRuntime}}}).JSGRouteLanguages.housingReactRuntime.documentChromeRuntime;
  const scope=d.getElementById('sibling')!,sibling=runtime.joinTravelTree(scope,()=>{});assert.ok(sibling);sibling.render(runtime.createPortal(runtime.createElement('input',{defaultValue:'original'}),scope));retire=sibling.retire;
  const input=scope.querySelector('input')!;input.value='uncommitted 日本';input.focus();input.setSelectionRange(2,6);
  const view=runtime.createVisitorEnhancements!(d.querySelector('main')!);assert.ok(view);const parent=d.getElementById('price')!,adopt=d.getElementById('adopt')!;
  assert.equal(view.price(foreign.window.document.querySelector('p')! as unknown as HTMLElement,{label:'foreign',amount:1,low:1,title:''}),null);
  const price=view.price(parent,{label:'literal <img>',amount:900,low:800,title:'Original'});assert.ok(price);adopt.append(price.node);price.update({label:'Updated',amount:1000,low:900,title:'New'});assert.equal(adopt.firstChild,price.node);assert.equal(price.node.textContent,'Updated');assert.equal(price.node.dataset.amount,'1000');
  const term=view.term('<script>','reading');assert.ok(term);adopt.append(term.node);assert.equal(term.node.querySelector('.visitor-term-original')?.textContent,'<script>');assert.equal(d.querySelector('script'),null);
  term.node.textContent='external authored edit';term.retire(true);assert.equal(term.node.parentElement,adopt);assert.equal(term.node.textContent,'external authored edit');
  price.retire();assert.equal(price.active(),false);assert.equal(price.node.isConnected,false);price.update({label:'late',amount:0,low:0,title:''});assert.equal(price.node.textContent,'Updated');
  view.retire();assert.equal(sibling.active(),true);assert.equal(scope.querySelector('input'),input);assert.equal(input.value,'uncommitted 日本');assert.equal(input.selectionStart,2);assert.equal(input.selectionEnd,6);assert.equal(d.activeElement,input);assert.equal(d.querySelectorAll('[data-travel-react-root]').length,1);assert.equal(d.querySelector('[data-visitor-enhancements-root]'),null);
  assert.equal(view.term('late','late'),null);assert.equal(view.price(parent,{label:'late',amount:1,low:1,title:''}),null);assert.deepEqual(errors,[]);
 }finally{retire();w.dispatchEvent(new w.PageTransitionEvent('pagehide'));foreign.window.close();w.close();}
});
