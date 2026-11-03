import test from 'node:test';
import type { TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { JSDOM } from 'jsdom';
import { act } from 'react';
import { landingCopy,landingDictionaryKeys } from '../frontend/travel/landing-copy';
import type { LandingDictionaryKey } from '../frontend/travel/landing-copy';
import type { TravelMode } from '../frontend/travel/modes';
import type { LandingPorts } from '../frontend/travel/landing-binding';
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
  const root=d.querySelector<HTMLElement>('.tl-landing')!;let language:unknown='ru',bad=false,currentMode:unknown='';
  const effects:string[]=[],map={present:false,explorer:false,route:false};
  w.HTMLElement.prototype.scrollIntoView=function(){effects.push('scroll:'+this.id);};
  const ports:LandingPorts={language:()=>language,translate:(key:LandingDictionaryKey):unknown=>bad?null:`${String(language)}:${key}`,modes:{
    getMode:()=>currentMode,setMode:(mode:TravelMode)=>{currentMode=mode;calls.push({mode,scroll:false});effects.push('commit:'+mode);},
    clearRoute:()=>{effects.push('clearRoute');},clearCities:()=>{effects.push('clearCities');},cancelFocus:()=>{effects.push('cancelFocus');},stopAdding:()=>{effects.push('stopAdding');},closePopup:()=>{effects.push('closePopup');},renderMap:()=>{effects.push('renderMap');},
    hasMap:()=>map.present,hasExplorer:()=>map.explorer,invalidate:()=>{effects.push('invalidate');},hasRoute:()=>map.route,redrawRoute:()=>{effects.push('redraw');}}};
  setup(w,d);let binding:ReturnType<typeof bindTravelLanding>=null;
  const bind=()=>{act(()=>{binding=bindTravelLanding(root,ports,runtime);});return binding;};if(mount)assert.ok(bind());
  t.after(async()=>{act(()=>binding?.retire());await new Promise(setImmediate);assert.deepEqual(errors,[]);assert.equal(w.localStorage.getItem('customJapanPlaces'),'keep-my-records');w.close();for(const{key,descriptor}of globals.reverse()){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}});
  const link=(href:string)=>root.querySelector<HTMLAnchorElement>(`.tl-shortcuts a[href="${href}"]`)!;
  const click=(node:HTMLElement,options:MouseEventInit={})=>act(()=>{node.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,...options}));});
  return{w,d,root,ports,calls,effects,map,bind,get binding(){return binding;},link,click,setMode:(value:unknown)=>{currentMode=value;},getMode:()=>currentMode,setLanguage:(value:unknown)=>{language=value;act(()=>w.dispatchEvent(new w.Event('languageChanged')));},bad:(value:boolean)=>{bad=value;}};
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
test('React mode buttons replace the native scaffold and keep identity, active state and accessible names on translation',t=>{
  let before:HTMLElement|null=null;
  const{d,setLanguage,click,calls}=fixture(t,(_w,d)=>{before=d.querySelector('[data-travel-target="readyRoutes"]');});
  const button=d.querySelector<HTMLButtonElement>('[data-travel-target="readyRoutes"]')!;assert.notEqual(button,before);click(button);setLanguage('jp');click(button);assert.equal(d.querySelector('[data-travel-target="readyRoutes"]'),button);assert.equal(calls.length,2);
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
test('one typed hash owner handles both modes and deduplicates the native event after a shortcut commit',t=>{
  const{w,calls,binding}=fixture(t,w=>w.history.replaceState(null,'','#buildTripSection'));assert.deepEqual(calls,[{mode:'build',scroll:false}]);
  act(()=>w.dispatchEvent(new w.HashChangeEvent('hashchange')));assert.equal(calls.length,1);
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

test('mode selection declaratively synchronizes both buttons, panels and the visible map without navigation',t=>{
  const{d,root,binding,click,getMode}=fixture(t),build=root.querySelector<HTMLButtonElement>('[data-travel-target="buildTripSection"]')!,routes=root.querySelector<HTMLButtonElement>('[data-travel-target="readyRoutes"]')!;
  assert.equal(build.getAttribute('aria-expanded'),'false');assert.equal(routes.getAttribute('aria-expanded'),'false');
  click(routes);assert.equal(getMode(),'routes');assert.equal(routes.getAttribute('aria-expanded'),'true');assert.equal(build.getAttribute('aria-expanded'),'false');assert.ok(routes.classList.contains('is-active'));assert.ok(d.getElementById('buildTripSection')!.classList.contains('hidden-content'));assert.equal(d.getElementById('readyRoutes')!.classList.contains('hidden-content'),false);assert.equal(d.getElementById('travelMapSection')!.dataset.travelMapMode,'routes');
  click(build);assert.equal(getMode(),'build');assert.equal(build.getAttribute('aria-expanded'),'true');assert.equal(routes.getAttribute('aria-expanded'),'false');assert.equal(d.getElementById('buildTripSection')!.classList.contains('hidden-content'),false);assert.ok(d.getElementById('readyRoutes')!.classList.contains('hidden-content'));assert.equal(d.getElementById('travelMapSection')!.dataset.travelMapMode,'build');assert.equal(binding!.active(),true);
});
test('typed mode effects retain the original order and scroll to the explorer rather than the hidden route list',t=>{
  const{root,map,click,effects}=fixture(t);map.explorer=true;click(root.querySelector('[data-travel-target="readyRoutes"]')!);
  assert.deepEqual(effects,['commit:routes','clearCities','cancelFocus','stopAdding','renderMap','scroll:travelMapSection']);
  effects.length=0;click(root.querySelector('[data-travel-target="buildTripSection"]')!);assert.deepEqual(effects,['commit:build','clearRoute','cancelFocus','renderMap','scroll:buildTripSection']);
});
test('external mode handoffs preserve calculator input identity, drafts and saved records',t=>{
  const{d,w,binding}=fixture(t),form=d.getElementById('tripBudgetForm'),people=d.getElementById('tripTravelers') as HTMLInputElement,date=d.getElementById('tripStartDate') as HTMLInputElement;
  people.value='4';date.value='2027-07-05';w.localStorage.setItem('jsg-travel-budget-draft-v1','exact-existing-draft');
  act(()=>{assert.equal(binding!.activate('routes',{scroll:false}),true);assert.equal(binding!.activate('build',{scroll:false}),true);});assert.equal(d.getElementById('tripBudgetForm'),form);assert.equal(people.value,'4');assert.equal(date.value,'2027-07-05');assert.equal(w.localStorage.getItem('jsg-travel-budget-draft-v1'),'exact-existing-draft');
});
test('programmatic route handoffs can suppress scrolling without requiring a visible landing card',t=>{
  const{binding,effects,map,root}=fixture(t);map.explorer=true;act(()=>binding!.activate('routes',{scroll:false}));assert.equal(effects.some(value=>value.startsWith('scroll:')),false);
  const grid=root.querySelector<HTMLElement>('.travel-mode-grid')!;grid.classList.add('hidden-content');act(()=>assert.equal(binding!.activate('build',{scroll:false}),true));assert.equal(effects.some(value=>value.startsWith('scroll:')),false);
});
test('invalid modes and unreadable canonical state fail before state, sections or map effects change',t=>{
  const{root,binding,ports,effects,calls}=fixture(t),before=root.innerHTML;
  for(const mode of ['wrong','',null,0,{},'<img>'])act(()=>assert.equal(binding!.activate(mode),false));assert.equal(calls.length,0);assert.equal(effects.length,0);assert.equal(root.innerHTML,before);
  ports.modes.getMode=()=>{throw Error('Unreadable model');};act(()=>assert.equal(binding!.activate('build'),false));assert.equal(root.innerHTML,before);assert.equal(calls.length,0);
});
test('replaced section targets invalidate old mode callbacks rather than mutating their replacements',t=>{
  const{d,root,binding,effects,click}=fixture(t),old=d.getElementById('readyRoutes')!,replacement=old.cloneNode(true) as HTMLElement;old.replaceWith(replacement);
  const before=replacement.outerHTML;click(root.querySelector('[data-travel-target="readyRoutes"]')!);assert.equal(binding!.activate('routes'),false);assert.equal(effects.length,0);assert.equal(replacement.outerHTML,before);replacement.replaceWith(old);
});
test('disabled, hidden, inert and detached React mode controls cannot select a mode',t=>{
  const{root,calls,click,binding}=fixture(t),button=root.querySelector<HTMLButtonElement>('[data-travel-target="readyRoutes"]')!;
  button.disabled=true;click(button);button.disabled=false;button.hidden=true;click(button);button.hidden=false;button.setAttribute('inert','');click(button);button.removeAttribute('inert');
  const parent=button.parentNode!,next=button.nextSibling;button.remove();click(button);parent.insertBefore(button,next);
  root.setAttribute('inert','');act(()=>assert.equal(binding!.activate('routes'),false));root.removeAttribute('inert');assert.equal(calls.length,0);click(button);assert.equal(calls.length,1);
});
function controlledClock(w:JSDOM['window']){
  const set=w.setTimeout,clear=w.clearTimeout,callbacks=new Map<number,()=>void>();let id=0;
  w.setTimeout=((callback:TimerHandler,delay?:number)=>{assert.equal(delay,120);assert.equal(typeof callback,'function');const next=++id;callbacks.set(next,()=>{(callback as ()=>void)();});return next;}) as typeof w.setTimeout;
  w.clearTimeout=(value:number)=>{callbacks.delete(value);};
  return{callbacks,restore:()=>{w.setTimeout=set;w.clearTimeout=clear;}};
}
test('mode timers survive bfcache but full navigation cancels every pending map callback',t=>{
  const{w,binding,map,effects}=fixture(t),clock=controlledClock(w);map.present=true;map.route=true;
  act(()=>binding!.activate('routes',{scroll:false}));assert.equal(clock.callbacks.size,1);act(()=>w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:true})));assert.equal(clock.callbacks.size,1);
  const late=[...clock.callbacks.values()][0]!;act(()=>w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:false})));assert.equal(clock.callbacks.size,0);const before=[...effects];late();assert.deepEqual(effects,before);clock.restore();
});
test('delayed mode repaint checks the current map and route instead of acting on an obsolete snapshot',t=>{
  const{w,binding,map,effects}=fixture(t),clock=controlledClock(w);map.present=true;
  act(()=>binding!.activate('routes',{scroll:false}));map.route=true;[...clock.callbacks.values()][0]!();assert.deepEqual(effects.slice(-2),['invalidate','redraw']);
  clock.callbacks.clear();act(()=>binding!.activate('build',{scroll:false}));const callback=[...clock.callbacks.values()][0]!;map.present=false;const count=effects.length;callback();assert.equal(effects.length,count);act(()=>binding!.retire());clock.restore();
});
test('the complete React mode button retains initial disabled and hidden constraints from its native scaffold',t=>{
  const{root,calls,click}=fixture(t,(_w,d)=>{const button=d.querySelector<HTMLButtonElement>('[data-travel-target="readyRoutes"]')!;button.disabled=true;button.hidden=true;});
  const button=root.querySelector<HTMLButtonElement>('[data-travel-target="readyRoutes"]')!;assert.equal(button.disabled,true);assert.equal(button.hidden,true);click(button);assert.equal(calls.length,0);
});
test('an early focused native mode button hands focus to its React replacement without choosing a mode',t=>{
  let old:HTMLElement|null=null;const{d,root,calls}=fixture(t,(_w,d)=>{old=d.querySelector('[data-travel-target="buildTripSection"]');old!.focus();});
  const button=root.querySelector('[data-travel-target="buildTripSection"]');assert.notEqual(button,old);assert.equal(d.activeElement,button);assert.equal(calls.length,0);
});
test('locale changes and compatibility remounts do not commit a mode, clear map selection or scroll again',t=>{
  const{root,binding,setLanguage,bind,effects,calls,click}=fixture(t),button=root.querySelector<HTMLButtonElement>('[data-travel-target="readyRoutes"]')!;
  click(button);button.focus();const before=[...effects];for(const language of ['jp','en','ru'])setLanguage(language);assert.equal(bind(),binding);assert.equal(calls.length,1);assert.deepEqual(effects,before);assert.equal(root.ownerDocument.activeElement,button);assert.equal(button.getAttribute('aria-expanded'),'true');
});
test('a missing optional map wrapper falls back to the selected route section for scrolling',t=>{
  const{root,binding,effects,map}=fixture(t,(_w,d)=>d.getElementById('travelMapSection')!.remove());map.explorer=true;
  act(()=>assert.equal(binding!.activate('routes'),true));assert.equal(effects.at(-1),'scroll:readyRoutes');assert.equal(root.querySelector('#readyRoutes')!.classList.contains('hidden-content'),false);
});
test('mode state can repaint using the last validated dictionary when translation temporarily fails',t=>{
  const{root,binding,bad}=fixture(t);bad(true);assert.equal(binding!.refresh(),false);act(()=>assert.equal(binding!.activate('routes',{scroll:false}),true));
  const button=root.querySelector<HTMLButtonElement>('[data-travel-target="readyRoutes"]')!;assert.equal(button.getAttribute('aria-expanded'),'true');assert.equal(button.querySelector('strong')!.textContent,'ru:readyRoutesCardTitle');
});

test('deferred initial build anchor retains the previous precedence after a recommended route and settles only once',t=>{
  const{ports,bind,w,calls,getMode}=fixture(t,w=>w.history.replaceState(null,'','?route=golden-10#buildTripSection'),false);ports.deferInitialBuild=true;
  const binding=bind()!;assert.equal(calls.length,0);act(()=>binding.activate('routes',{scroll:false}));assert.equal(getMode(),'routes');
  act(()=>binding.completeBootstrap());assert.equal(getMode(),'build');assert.deepEqual(calls.map(value=>value.mode),['routes','build']);
  act(()=>binding.activate('routes',{scroll:false}));act(()=>binding.completeBootstrap());assert.equal(getMode(),'routes');assert.equal(calls.length,3);assert.equal(w.location.hash,'#buildTripSection');
});
