import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { act } from 'react';
import { landingCopy,landingDictionaryKeys } from '../frontend/travel/landing-copy';
import type { LandingDictionaryKey } from '../frontend/travel/landing-copy';
const bootstrap=new JSDOM('<!doctype html><body></body>');
Object.defineProperty(globalThis,'window',{configurable:true,value:bootstrap.window});Object.defineProperty(globalThis,'document',{configurable:true,value:bootstrap.window.document});
const runtime=await import('../frontend/travel-view');
const {bindTravelLanding}=await import('../frontend/travel/landing-binding');bootstrap.window.close();
const html=await readFile('travel.html','utf8');
function fixture(t:TestContext,setup:(w:JSDOM['window'],d:Document)=>void=()=>{},mount=true){
  const dom=new JSDOM(html,{url:'https://example.test/travel.html',pretendToBeVisual:true}),w=dom.window,d=w.document;
  const globals:{key:string;descriptor:PropertyDescriptor|undefined}[]=[],errors:unknown[]=[],calls:{mode:string;scroll:boolean}[]=[];
  for(const[key,value]of Object.entries({window:w,document:d,HTMLElement:w.HTMLElement,Node:w.Node,navigator:w.navigator,IS_REACT_ACT_ENVIRONMENT:true})){
    globals.push({key,descriptor:Object.getOwnPropertyDescriptor(globalThis,key)});Object.defineProperty(globalThis,key,{configurable:true,value});
  }
  w.addEventListener('error',event=>errors.push(event.error));w.localStorage.setItem('customJapanPlaces','keep-my-records');
  const root=d.querySelector<HTMLElement>('.tl-landing')!;let language:unknown='ru',bad=false;
  const ports={language:()=>language,translate:(key:LandingDictionaryKey):unknown=>bad?null:`${String(language)}:${key}`,activate:(mode:'build'|'routes',options:{scroll:false})=>{calls.push({mode,scroll:options.scroll});}};
  setup(w,d);let binding:ReturnType<typeof bindTravelLanding>=null;
  const bind=()=>{act(()=>{binding=bindTravelLanding(root,ports,runtime);});return binding;};if(mount)assert.ok(bind());
  t.after(async()=>{act(()=>binding?.retire());await new Promise(setImmediate);assert.deepEqual(errors,[]);assert.equal(w.localStorage.getItem('customJapanPlaces'),'keep-my-records');w.close();for(const{key,descriptor}of globals.reverse()){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}});
  const link=(href:string)=>root.querySelector<HTMLAnchorElement>(`.tl-shortcuts a[href="${href}"]`)!;
  const click=(node:HTMLElement,options:MouseEventInit={})=>act(()=>{node.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,...options}));});
  return{w,d,root,ports,calls,bind,get binding(){return binding;},link,click,setLanguage:(value:unknown)=>{language=value;act(()=>w.dispatchEvent(new w.Event('languageChanged')));},bad:(value:boolean)=>{bad=value;}};
}
test('landing copy retains every original Russian, English and Japanese string exactly',()=>{
  assert.equal(createHash('sha256').update(JSON.stringify(landingCopy)).digest('hex'),'cea2cdb0e495540fefc953a66059b25adfe8222ba6c54acd3573c9fa940db693');
  for(const values of Object.values(landingCopy)){assert.equal(values.length,3);for(const value of values)assert.ok(value.trim());assert.doesNotMatch(values[1]+values[2],/[А-Яа-яЁё]/);}
  assert.equal(new Set(landingDictionaryKeys).size,landingDictionaryKeys.length);
});
test('landing view retains the actual photos, icons, anchors and author video without an iframe',t=>{
  const{d,root}=fixture(t);assert.equal(d.querySelectorAll('[data-travel-react-root]').length,1);
  assert.equal(root.querySelector('#travelLandingTitle')!.textContent,landingCopy.title[0]);
  for(const node of root.querySelectorAll<HTMLAnchorElement>('.tl-hero a[href^="#"],.tl-shortcuts a[href^="#"]'))assert.ok(d.querySelector(node.getAttribute('href')!));
  assert.equal(root.querySelector('.tl-hero a[href="account.html#saved"]')!.textContent,'ru:uiSaved');
  assert.equal(root.querySelector('.tl-video-cover')!.getAttribute('href'),'videos.html?topic=travel#when-to-travel');
  const image=root.querySelector<HTMLImageElement>('[data-travel-video-poster]')!;assert.equal(image.width,1280);assert.equal(image.height,720);assert.equal(image.getAttribute('referrerpolicy'),'no-referrer');
  assert.equal(root.querySelector('.tl-video iframe'),null);assert.equal(root.querySelectorAll('.tl-shortcuts a').length,6);
  assert.equal(root.querySelector('.tl-hero img')!.getAttribute('src'),'assets/images/home/japan-dusk-v1.webp');
});
test('retained native mode buttons keep their handlers, active state and accessible identities',t=>{
  let button:HTMLElement|null=null,count=0;
  const{d,setLanguage,click}=fixture(t,(_w,d)=>{button=d.querySelector('[data-travel-target="readyRoutes"]');button!.classList.add('is-active');button!.setAttribute('aria-expanded','true');button!.addEventListener('click',()=>count++);});
  assert.equal(d.querySelector('[data-travel-target="readyRoutes"]'),button);click(button!);setLanguage('jp');click(button!);assert.equal(count,2);
  assert.equal(button!.getAttribute('aria-expanded'),'true');assert.ok(button!.classList.contains('is-active'));assert.equal(button!.getAttribute('aria-labelledby'),'travelRoutesTitle');assert.equal(d.getElementById('travelRoutesTitle')!.textContent,'jp:readyRoutesCardTitle');
});
test('locale refresh retains focused links, image identity, unrelated form values and one tree',t=>{
  const{d,root,setLanguage}=fixture(t),link=root.querySelector<HTMLAnchorElement>('.tl-hero a[href="#tripBudgetCalculator"]')!,image=root.querySelector('[data-travel-video-poster]'),form=d.getElementById('tripBudgetForm'),people=d.getElementById('tripTravelers') as HTMLInputElement,tree=d.querySelector('[data-travel-react-root]');
  people.value='3';link.focus();for(const language of ['en','jp','ru']){setLanguage(language);assert.equal(d.activeElement,link);assert.equal(root.querySelector('[data-travel-video-poster]'),image);assert.equal(d.getElementById('tripBudgetForm'),form);assert.equal(people.value,'3');assert.equal(d.querySelector('[data-travel-react-root]'),tree);assert.equal(root.querySelectorAll('[data-i18n]').length>0,true);assert.equal(root.querySelectorAll('.tl-hero [data-i18n],.tl-video [data-i18n],.travel-mode-card [data-i18n]').length,0);}
  assert.equal(root.querySelector('.tl-shortcuts')!.getAttribute('aria-label'),landingCopy.shortcuts[0]);
});
test('only explicit local shortcut clicks request the original mode port, including repeated anchors',t=>{
  const{calls,click,link}=fixture(t);click(link('#buildTripSection'));click(link('#buildTripSection'));click(link('#readyRoutes'));
  assert.deepEqual(calls,[{mode:'build',scroll:false},{mode:'build',scroll:false},{mode:'routes',scroll:false}]);
  click(link('#tripBudgetCalculator'));assert.equal(calls.length,3);
});
test('modified, hidden, inert and detached shortcuts never switch the live map mode',t=>{
  const{w,root,calls,link,click}=fixture(t),build=link('#buildTripSection');
  for(const key of ['ctrlKey','metaKey','shiftKey','altKey'])click(build,{[key]:true});click(build,{button:1});
  root.hidden=true;click(build);root.hidden=false;root.setAttribute('inert','');click(build);root.removeAttribute('inert');const parent=build.parentNode!,next=build.nextSibling;build.remove();click(build);parent.insertBefore(build,next);assert.equal(calls.length,0);
  const outside=w.document.createElement('a');outside.href='#buildTripSection';root.append(outside);click(outside);assert.equal(calls.length,0);
});
test('initial and later build hashes use the existing mode port; other hashes stay with their existing owners',t=>{
  const{w,calls,binding}=fixture(t,w=>w.history.replaceState(null,'','#buildTripSection'));assert.deepEqual(calls,[{mode:'build',scroll:false}]);
  act(()=>w.dispatchEvent(new w.HashChangeEvent('hashchange')));assert.equal(calls.length,2);
  w.history.replaceState(null,'','#readyRoutes');act(()=>w.dispatchEvent(new w.HashChangeEvent('hashchange')));assert.equal(calls.length,2);
  act(()=>binding!.retire());w.history.replaceState(null,'','#buildTripSection');w.dispatchEvent(new w.HashChangeEvent('hashchange'));assert.equal(calls.length,2);
});
test('poster errors and tiny YouTube placeholders fall back once and survive translation',t=>{
  const{w,root,setLanguage}=fixture(t),image=root.querySelector<HTMLImageElement>('[data-travel-video-poster]')!;assert.ok(image.src.endsWith('/maxresdefault.jpg'));
  Object.defineProperty(image,'naturalWidth',{value:120});act(()=>image.dispatchEvent(new w.Event('load')));assert.ok(image.src.endsWith('/hqdefault.jpg'));
  act(()=>image.dispatchEvent(new w.Event('error')));setLanguage('jp');assert.equal(root.querySelector('[data-travel-video-poster]'),image);assert.ok(image.src.endsWith('/hqdefault.jpg'));
});
test('a real poster error falls back but unrelated or removed image events cannot repaint the view',t=>{
  const{w,root}=fixture(t),image=root.querySelector<HTMLImageElement>('[data-travel-video-poster]')!;
  const other=w.document.createElement('img');root.append(other);act(()=>other.dispatchEvent(new w.Event('error')));assert.ok(image.src.endsWith('/maxresdefault.jpg'));
  act(()=>image.dispatchEvent(new w.Event('error')));assert.ok(image.src.endsWith('/hqdefault.jpg'));image.remove();act(()=>image.dispatchEvent(new w.Event('load')));assert.equal(root.querySelector('[data-travel-video-poster]'),null);
});
test('an early focused hero link hands focus to its exact replacement rather than losing it',t=>{
  let before:Element|null=null;const{d,root}=fixture(t,(_w,d)=>{before=d.querySelector('.tl-hero a[href="account.html#saved"]');(before as HTMLElement).focus();});
  assert.notEqual(d.activeElement,before);assert.equal(d.activeElement,root.querySelector('.tl-hero a[href="account.html#saved"]'));
});
test('early focus on the second budget shortcut is not confused with the first identical destination',t=>{
  const{d,root}=fixture(t,(_w,d)=>(d.querySelector('.tl-shortcuts a:nth-child(2)') as HTMLElement).focus());assert.equal(d.activeElement,root.querySelector('.tl-shortcuts a:nth-child(2)'));assert.notEqual(d.activeElement,root.querySelector('.tl-shortcuts a:first-child'));
});
test('mount paints the validated dictionary once even when later reads become unavailable',t=>{
  const{root,ports,bind}=fixture(t,()=>{},false);let reads=0;ports.translate=key=>{if(++reads>landingDictionaryKeys.length)throw Error('Dictionary temporarily unavailable');return`exact:${key}`;};
  const binding=bind();assert.ok(binding);assert.equal(reads,landingDictionaryKeys.length);assert.equal(root.querySelector('#travelBuildTitle')!.textContent,'exact:buildTripCardTitle');const before=root.querySelector('.tl-hero')!.innerHTML;assert.equal(binding.refresh(),false);assert.equal(root.querySelector('.tl-hero')!.innerHTML,before);
});
test('bfcache preserves the cohort; explicit retirement leaves sibling React clients and controls intact',t=>{
  const{w,d,root,binding,setLanguage}=fixture(t),scope=d.createElement('div');d.body.append(scope);let sibling:ReturnType<typeof runtime.joinTravelTree>=null;
  act(()=>{sibling=runtime.joinTravelTree(scope,()=>{});sibling!.render(runtime.createPortal(runtime.createElement('button',null,'Keep sibling'),scope));});
  const button=scope.querySelector('button')!;button.focus();act(()=>w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:true})));setLanguage('en');assert.equal(binding!.active(),true);
  act(()=>binding!.retire());assert.equal(scope.querySelector('button'),button);assert.equal(d.activeElement,button);assert.equal(d.querySelectorAll('[data-travel-react-root]').length,1);assert.equal(root.querySelector('#tripBudgetForm')!==null,true);
  act(()=>sibling!.retire());assert.equal(d.querySelector('[data-travel-react-root]'),null);
});
test('ambiguous or missing landing slots fail before changing any native content',t=>{
  const{root,ports}=fixture(t,(_w,d)=>d.querySelector('.tl-video')!.remove(),false),before=root.innerHTML;
  assert.equal(bindTravelLanding(root,ports,runtime),null);assert.equal(root.innerHTML,before);
  const grid=root.querySelector('.travel-mode-grid')!,button=root.querySelector('[data-travel-target="readyRoutes"]')!;grid.append(button.cloneNode(true));
  assert.equal(bindTravelLanding(root,ports,runtime),null);assert.equal(root.querySelector('[data-travel-react-root]'),null);
});
test('invalid translation refresh is atomic, then recovers without interpreting translated text as markup',t=>{
  const{root,ports,binding,bad,setLanguage}=fixture(t),title=root.querySelector('#travelLandingTitle')!,before=root.querySelector('.tl-hero')!.innerHTML;
  bad(true);assert.equal(binding!.refresh(),false);setLanguage('jp');assert.equal(root.querySelector('.tl-hero')!.innerHTML,before);bad(false);
  ports.translate=()=>'<img src=x onerror=bad()> & exact text';act(()=>{assert.equal(binding!.refresh(),true);});assert.equal(root.querySelector('#travelLandingTitle'),title);assert.equal(root.querySelector('#travelBuildTitle')!.textContent,'<img src=x onerror=bad()> & exact text');assert.equal(root.querySelector('[onerror]'),null);
});
test('mount is idempotent; full navigation or a detached host prevents further callbacks and remounts',t=>{
  const{w,d,root,ports,binding,bind,calls}=fixture(t),image=root.querySelector('[data-travel-video-poster]');assert.equal(bind(),binding);assert.equal(root.querySelector('[data-travel-video-poster]'),image);assert.equal(d.querySelectorAll('[data-travel-react-root]').length,1);
  root.remove();w.history.replaceState(null,'','#buildTripSection');w.dispatchEvent(new w.HashChangeEvent('hashchange'));assert.equal(calls.length,0);assert.equal(binding!.refresh(),false);
  act(()=>w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false})));d.body.append(root);assert.equal(bindTravelLanding(root,ports,runtime),null);assert.equal(d.querySelector('[data-travel-react-root]'),null);
});
