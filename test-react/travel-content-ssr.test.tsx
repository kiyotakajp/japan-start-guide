import test from'node:test';
import assert from'node:assert/strict';
import{createHash}from'node:crypto';
import{JSDOM}from'jsdom';
import{act,createElement}from'react';
import{createPortal}from'react-dom';
import{renderToString}from'react-dom/server';
import{BudgetCurrency,currencyContent}from'../frontend/travel/BudgetCurrency';
import type{CurrencyTargets}from'../frontend/travel/BudgetCurrency';
import{renderTripCalculator,renderTripCalculatorSummary}from'../frontend/travel/TripCalculator';
import{renderTravelLanding,renderTravelLandingContent}from'../frontend/travel/TravelLanding';
import{renderTripAccount,renderTripAccountContent}from'../frontend/travel/TripAccount';
import{budgetText}from'../frontend/travel/budget-currency';
import{calculatorDefaults}from'../frontend/travel/calculator-copy';
import type{TripCalculatorRuntime}from'../frontend/travel/calculator';
import type{Language}from'../frontend/lib/i18n';
import{languages,currencyVariants,currencyState,summaryVariants,summaryState,landingVariants,landingState,accountVariants,accountState,semantic}from'./helpers/travel-content';
import type{Content}from'./helpers/travel-content';

const bootstrap=new JSDOM('<!doctype html><body>');
Object.defineProperty(globalThis,'window',{configurable:true,value:bootstrap.window});Object.defineProperty(globalThis,'document',{configurable:true,value:bootstrap.window.document});
const{createRoot,hydrateRoot}=await import('react-dom/client');bootstrap.window.close();Reflect.deleteProperty(globalThis,'window');Reflect.deleteProperty(globalThis,'document');
const runtime:TripCalculatorRuntime={createElement,createPortal,budgetText,joinTravelTree(){assert.fail('A presentation must not create another root');}};
const amountIds=['tripTotalRange','tripFlightRange','tripStayRange','tripFoodRange','tripTransportRange','tripActivitiesRange','tripExtrasRange','tripReserveRange','tripRouteRange'];
const families=['currency','summary','landing','account']as const;
type Family=typeof families[number];
const variants={currency:currencyVariants,summary:summaryVariants,landing:landingVariants,account:accountVariants};
function summaryParts(language:Language,variant:typeof summaryVariants[number]):Content{
  const parts=renderTripCalculatorSummary({createElement},summaryState(language,variant));
  return{...Object.fromEntries(amountIds.map(id=>['amount:'+id,parts.amount(id)])),status:parts.status,route:parts.route,tips:parts.tips};
}
function contentCases(language:Language):Record<Family,Content[]>{
  return{currency:currencyVariants.map(variant=>currencyContent(currencyState(language,variant))),summary:summaryVariants.map(variant=>summaryParts(language,variant)),
    landing:landingVariants.map(variant=>renderTravelLandingContent({createElement},landingState(language,variant))),account:accountVariants.map(variant=>renderTripAccountContent({createElement},accountState(language,variant)))};
}
const children=(parts:Content)=>Object.entries(parts).map(([key,child])=>createElement('div',{'data-part':key,key},child));
const renderParts=(parts:Content)=>createElement('div',{id:'content'},children(parts));
const hash=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
// Captured from the actual b829085 portal renderers BEFORE extraction: all
// 23 variants per language, with real catalogue/rate/yen/account models.
const golden={
  'currency:ru':'558b5dfc47483a4f50a7afe5e6ba8481415ecc649837bd99712a2c236d14483e',
  'currency:en':'d127719d8955bfc65b73494129362b8c5f909d37f2360b5a79d118de9cac286d',
  'currency:jp':'dd1283dac0d6ba0b8591b8da311cc91ee6993e4e6cf1d21840533ab199e5bb81',
  'summary:ru':'1b4664b7c2a9f58fd92173200edff5f84770b0e208f7cbedef0de7c166ff46d6',
  'summary:en':'6d7d245d11638fe5ffcf9769846eca66bfa4b40e66b0272554da1780effa3390',
  'summary:jp':'f307e0e5123adf6812a5f59de54a48f28f1f00413a430500a53787f9b4029454',
  'landing:ru':'934ddf8694ec95ce103a875ebd385b68a39ff5ec3ab186fc5e01d37fbc519aea',
  'landing:en':'fbfbe70ec2d5b407d4ae7c1a67a5860ebe5efb44accb8dd35d18f81bcbb26faf',
  'landing:jp':'4b2768f255696fefd7192020c90c8756f89d0aed42e45d8d1a601fbe3639e0d9',
  'account:ru':'ec87e41db96df6f5526424610d586a55bfc8a424fe8f4b958096fa082997eb1e',
  'account:en':'fecd574afbb55ed3287bf1a5197d28e226e39aef401413e67c1f9898fe976478',
  'account:jp':'25bb869b1771e4fef59a8f9e8ca34295265324acebf6101e65d1bbedc8f1b99e',
};
function withDOM<T>(html:string,run:(d:Document,w:JSDOM['window'],roots:ReturnType<typeof createRoot>[])=>T):T{
  const dom=new JSDOM('<!doctype html><body><div id="view">'+html+'</div></body>',{url:'https://example.test/travel.html',pretendToBeVisual:true}),w=dom.window,d=w.document;
  const globals:{key:string;descriptor:PropertyDescriptor|undefined}[]=[],errors:unknown[]=[],roots:ReturnType<typeof createRoot>[]=[];
  for(const[key,value]of Object.entries({window:w,document:d,HTMLElement:w.HTMLElement,Node:w.Node,navigator:w.navigator,IS_REACT_ACT_ENVIRONMENT:true})){
    globals.push({key,descriptor:Object.getOwnPropertyDescriptor(globalThis,key)});Object.defineProperty(globalThis,key,{configurable:true,value});
  }
  w.addEventListener('error',event=>errors.push(event.error));
  try{return run(d,w,roots);}finally{act(()=>{for(const root of roots)root.unmount();});assert.deepEqual(errors,[]);w.close();for(const{key,descriptor}of globals.reverse()){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}}
}
function targets(d:Document){
  const content=d.createElement('div');content.id='content';d.body.append(content);
  const target=(key:string)=>{const node=d.createElement('div');node.dataset.part=key;content.append(node);return node;};
  return{content,target};
}
function currencyTargets(target:(key:string)=>HTMLElement):CurrencyTargets{
  return{labels:[],amounts:[],icons:[],controls:{currency:target('currency'),'manual-summary':target('manual-summary'),'manual-label':target('manual-label'),'manual-hint':target('manual-hint'),status:target('status'),retry:target('retry'),date:target('date')}};
}

for(const family of families)for(const language of languages){
  test(`direct SSR ${family} matches pre-extraction live UI for every variant (${language})`,()=>{
    assert.equal(typeof window,'undefined');assert.equal(typeof document,'undefined');
    const values=contentCases(language)[family].map(parts=>{const dom=new JSDOM(renderToString(renderParts(parts)));try{return semantic(dom.window.document.getElementById('content')!);}finally{dom.window.close();}});
    assert.equal(hash(values),golden[`${family}:${language}`]);
  });
  test(`real portal adapter ${family} matches pre-extraction live UI for every variant (${language})`,()=>{
    const values=variants[family].map(variant=>withDOM('',(d,_w,roots)=>{
      const{content,target}=targets(d);let node;
      if(family==='currency')node=createElement(BudgetCurrency,{...currencyState(language,variant as typeof currencyVariants[number]),targets:currencyTargets(target)});
      else if(family==='summary'){
        const form=d.createElement('form');d.body.append(form);
        node=renderTripCalculator(runtime,{...summaryState(language,variant as typeof summaryVariants[number]),values:calculatorDefaults,initial:calculatorDefaults,disabled:new Set(),readOnly:new Set(),invalidDates:false,invalidPeople:false,edit(){},action(){},register(){},
          form,amounts:new Map(amountIds.map(id=>[id,target('amount:'+id)])),statusHost:target('status'),routeHost:target('route'),tipsHost:target('tips')});
      }else if(family==='landing')node=renderTravelLanding(runtime,{...landingState(language,variant as typeof landingVariants[number]),hosts:{hero:target('hero'),planning:target('planning'),modes:target('modes'),video:target('video'),shortcuts:target('shortcuts')}});
      else node=renderTripAccount(runtime,{...accountState(language,variant as typeof accountVariants[number]),panelHost:target('panel'),root:target('review')});
      const root=createRoot(d.getElementById('view')!);roots.push(root);act(()=>root.render(node));return semantic(content);
    }));
    assert.equal(hash(values),golden[`${family}:${language}`]);
  });
}

for(const language of languages)test(`all four authored content sets hydrate in one tree and retain early currency choice/focus (${language})`,()=>{
  const dashboard=(language:Language)=>createElement('div',null,...families.map(family=>createElement('section',{'data-family':family,key:family},children(contentCases(language)[family][0]!))));
  withDOM(renderToString(dashboard(language)),(d,_w,roots)=>{
    const select=d.getElementById('tripCurrencySelect')as HTMLSelectElement,retry=d.getElementById('tripCurrencyRetry'),save=d.getElementById('tripSaveAccountBtn'),errors:unknown[]=[];
    select.value='RUB';select.focus();let root!:ReturnType<typeof hydrateRoot>;act(()=>{root=hydrateRoot(d.getElementById('view')!,dashboard(language),{onRecoverableError:error=>errors.push(error)});});roots.push(root);
    for(const next of languages){act(()=>root.render(dashboard(next)));assert.equal(d.getElementById('tripCurrencySelect'),select);assert.equal(select.value,'RUB');assert.equal(d.activeElement,select);
      assert.equal(d.getElementById('tripCurrencyRetry'),retry);assert.equal(d.getElementById('tripSaveAccountBtn'),save);assert.equal(d.querySelectorAll('section[data-family]').length,4);
      assert.equal(d.querySelector('[data-part="manual-summary"]')!.textContent,budgetText('ownRate',next));
    }
    assert.deepEqual(errors,[]);
  });
});

test('currency portal keys retain actual controls and selection through locale/rate updates',()=>withDOM('',(d,_w,roots)=>{
  const{target}=targets(d),ports=currencyTargets(target),root=createRoot(d.getElementById('view')!);roots.push(root);
  act(()=>root.render(createElement(BudgetCurrency,{...currencyState('ru'),targets:ports})));
  const select=d.getElementById('tripCurrencySelect')as HTMLSelectElement,retry=d.getElementById('tripCurrencyRetry');select.value='EUR';select.focus();
  for(const language of languages)for(const variant of currencyVariants){act(()=>root.render(createElement(BudgetCurrency,{...currencyState(language,variant),targets:ports})));assert.equal(d.getElementById('tripCurrencySelect'),select);assert.equal(d.getElementById('tripCurrencyRetry'),retry);assert.equal(select.value,'EUR');}
}));

test('direct SSR never executes browser refs/commands, and unsafe account titles stay text',()=>{
  const forbidden=()=>assert.fail('Server rendering invoked a browser action/ref'),landing=landingState('jp'),account=accountState('jp','replace');
  Object.assign(landing,{modeRef:forbidden,chooseMode:forbidden,activate:forbidden,posterRef:forbidden,posterCheck:forbidden});
  Object.assign(account,{save:forbidden,confirm:forbidden,cancel:forbidden,dialogRef:forbidden,cancelRef:forbidden,saveRef:forbidden});
  const parts={...renderTravelLandingContent({createElement},landing),...renderTripAccountContent({createElement},account)};
  const dom=new JSDOM(renderToString(renderParts(parts))),d=dom.window.document;
  try{assert.equal(d.querySelectorAll('[onerror],script,.trip-save-dialog img').length,0);assert.ok(d.querySelector('.trip-save-comparison')!.textContent!.includes('Old <img src=x onerror=alert(1)>'));}finally{dom.window.close();}
});

test('direct landing and account content retain real React event/ref bindings',()=>withDOM('',(d,w,roots)=>{
  const landing=landingState('en'),account=accountState('en','review'),actions:string[]=[],modeNodes=new Map<string,HTMLElement>();
  landing.modeRef=(mode,node)=>{if(node)modeNodes.set(mode,node);else modeNodes.delete(mode);};landing.chooseMode=(node,mode)=>actions.push(mode+':'+node.dataset.travelTarget);landing.posterCheck=(_node,error)=>actions.push(error?'poster-error':'poster-load');
  account.save=source=>actions.push(source.id);account.confirm=()=>actions.push('confirm');account.cancel=()=>actions.push('cancel');
  const root=createRoot(d.getElementById('view')!);roots.push(root);act(()=>root.render(renderParts({...renderTravelLandingContent({createElement},landing),...renderTripAccountContent({createElement},account)})));
  act(()=>{modeNodes.get('build')!.click();d.getElementById('tripSaveAccountBtn')!.click();d.querySelector<HTMLButtonElement>('.trip-save-dialog .btn-primary')!.click();d.querySelector<HTMLButtonElement>('.trip-save-dialog .btn-secondary')!.click();d.querySelector('[data-travel-video-poster]')!.dispatchEvent(new w.Event('error'));});
  assert.deepEqual(actions,['build:buildTripSection','tripSaveAccountBtn','confirm','cancel','poster-error']);assert.equal(modeNodes.size,2);
}));
