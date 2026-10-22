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

test('third step uses the existing study icon and the current route has a static accessible green highlight',async()=>{
  const housingUrl=new URL('../assets/css/journey-housing.css',import.meta.url);
  const css=await readFile(new URL('../assets/css/journey-next.css',import.meta.url),'utf8');
  const housing=await readFile(housingUrl,'utf8'),dom=new JSDOM(`<style>${housing}</style><style>${css}</style>`);
  try{
    const rules=Array.from(dom.window.document.styleSheets[0].cssRules);
    const number=rules.find(rule=>rule.selectorText==='.route-journey .flow-progress [data-flow-target="study"] .flow-step-number');
    assert.equal(parseFloat(number.style.getPropertyValue('font-size')),0);
    const icon=rules.find(rule=>rule.selectorText==='.route-journey .flow-progress [data-flow-target="study"] .flow-step-number::before');
    assert.ok(icon.style.getPropertyValue('mask').includes('journey-study.svg'));
    await access(new URL('../images/ui/journey-study.svg',housingUrl));
    assert.ok(css.includes('--next-current: #67ffa8'));
    assert.ok(css.includes('.next-timeline li[aria-current="step"]::before'));
    assert.ok(css.includes('.next-timeline li[aria-current="step"] > div'));
    assert.ok(css.includes('.next-timeline .next-current-label'));
    assert.ok(css.includes('--next-current: #12673b'),'light theme needs dark readable green');
    assert.ok(css.includes('--next-current: Highlight'),'system high-contrast colour must remain visible');
    assert.ok(!css.includes('li[data-active]'),'selected future stages must not all look current');
    assert.ok(!css.includes('@keyframes'),'the neon state must not blink or pulse');
  }finally{dom.window.close();}
});

test('city recommendations follow the left content and mobile controls precede the results',async()=>{
  const css=await readFile(new URL('../assets/css/journey-next.css',import.meta.url),'utf8');
  const dom=new JSDOM(`<style>${css}</style>`);
  try{
    const rules=Array.from(dom.window.document.styleSheets[0].cssRules);
    assert.ok(!css.includes('.next-inspiration'),'removed promotional card must not leave layout rules behind');
    const grid=rules.find(rule=>rule.selectorText==='.journey-next-design .next-region-results .wr-grid');
    assert.equal(grid.style.getPropertyValue('grid-template-columns'),'repeat(2,minmax(0,1fr))');
    const mobile=rules.find(rule=>rule.conditionText==='(max-width:820px)');assert.ok(mobile);
    const nested=Array.from(mobile.cssRules),find=selector=>nested.find(rule=>rule.selectorText===selector).style;
    assert.equal(find('.route-journey.journey-next-design:is([data-flow-page="study"],[data-flow-page="work"])').getPropertyValue('display'),'flex');
    assert.equal(find('.journey-next-design:is([data-flow-page="study"],[data-flow-page="work"]) .next-sidebar').getPropertyValue('order'),'1');
    assert.equal(find('.journey-next-design:is([data-flow-page="study"],[data-flow-page="work"]) .next-cities').getPropertyValue('order'),'2');
    assert.equal(find('.journey-next-design:is([data-flow-page="study"],[data-flow-page="work"]) > .flow-controls').getPropertyValue('order'),'3');
    const phone=rules.find(rule=>rule.conditionText==='(max-width:540px)');
    assert.ok(Array.from(phone.cssRules).some(rule=>rule.selectorText?.includes('.next-region-results .wr-grid')&&rule.style.getPropertyValue('grid-template-columns')==='minmax(0,1fr)'));
  }finally{dom.window.close();}
});
