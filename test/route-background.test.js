import test from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import {runInContext} from 'node:vm';
import {JSDOM} from 'jsdom';

const read=path=>readFile(new URL(`../${path}`,import.meta.url),'utf8');
const html=await read('personal-route.html'),css=await read('assets/css/route-background.css');
const files=['script','guide-catalog','institution-data','college-data','@react','english-programs','work-explorer','work-guide','route-matcher','route-path','school-fees','school-fees-ui','study-plan','housing-data','housing-guide','school-profiles','tuition-estimate','route-budget','school-inquiry','study-continuation','study-career','route-overview','route-affordability','trip-rates','trip-budget','trip-plan','work-budget','work-readiness','work-plan','school-compare','route-flow','work-quiz-design','route-quiz','personal-route'];
const scripts=await Promise.all(files.map(name=>read(name==='@react'?'dist/client/assets/route-languages.js':`assets/js/${name}.js`)));
const tick=async()=>{for(let i=0;i<4;i++)await new Promise(setImmediate);};

test('route background is page-wide, viewport-sized, theme-aware and independent of quiz cards',async()=>{
  assert.match(html,/route-background\.css\?v=sakura-route-background-v1/);
  assert.ok(html.indexOf('route-background.css')>html.indexOf('journey-housing.css'));
  const dom=new JSDOM(`<style>${css}</style>`),rules=[...dom.window.document.styleSheets[0].cssRules];
  try{
    const backdrop=rules.find(rule=>rule.selectorText==='html body.site-refresh.personal-route-page::before');
    assert.ok(backdrop);
    for(const [key,value] of Object.entries({display:'block',position:'fixed',inset:'0px','z-index':'-1','pointer-events':'none','background-size':'cover','background-repeat':'no-repeat'}))assert.equal(backdrop.style.getPropertyValue(key),value);
    assert.match(backdrop.style.getPropertyValue('background-image'),/japan-dusk-v1\.webp/);
    assert.doesNotMatch(css,/:has\(|data-quiz|work-path-quiz|\.route-app|animation|backdrop-filter/);
    assert.match(css,/data-theme="dark"/);
    assert.match(css,/max-width:600px/);
    assert.match(css,/forced-colors:active/);
    assert.match(css,/@media print/);
    await access(new URL('../assets/images/home/japan-dusk-v1.webp',import.meta.url));
  }finally{dom.window.close();}
});

for(const goal of ['study','work','move','travel'])test(`${goal}: background scope survives every question, back navigation and language/theme changes`,async()=>{
  const dom=new JSDOM(html,{url:'https://preview.example/personal-route.html',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,d=w.document,errors=[];
  try{
    w.localStorage.setItem('jsgPersonalRouteDraftV1',JSON.stringify({goal,studyTarget:'language',workTarget:'undecided',japanese:'n2',education:'bachelor',experience:'none',age:'20-29',travelStyle:'classic',city:'any',targetUnknown:true,budgetUnknown:true,tripDaysUnknown:true,companions:'solo',__question:'goal'}));
    w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
    w.HTMLElement.prototype.scrollIntoView=function(){};
    w.addEventListener('error',event=>errors.push(event.error));
    for(const source of scripts)runInContext(source,dom.getInternalVMContext());
    const style=d.createElement('style');style.textContent=css;d.head.append(style);
    await tick();
    const form=d.getElementById('routeForm'),visited=[];
    const assertBackground=()=>{
      assert.ok(d.body.matches('body.site-refresh.personal-route-page'));
      assert.equal(w.getComputedStyle(d.body).isolation,'isolate');
      assert.equal(d.querySelectorAll('link[href*="route-background.css"]').length,1);
    };
    for(let step=0;step<20;step++){
      const question=form.dataset.quizQuestion;visited.push(question);assertBackground();
      if(question==='companions')break;
      d.getElementById('routeNext').click();await tick();
      assert.notEqual(form.dataset.quizQuestion,question,`blocked at ${question}`);
    }
    assert.equal(visited.at(-1),'companions');
    if(goal!=='travel'){assert.ok(visited.includes('age'));assert.ok(visited.includes('education'));}
    for(const theme of ['light','dark']){
      d.documentElement.dataset.theme=theme;assertBackground();
      for(const language of ['en','jp','ru']){w.appI18n.changeLanguage(language);await tick();assertBackground();assert.equal(form.dataset.quizQuestion,'companions');}
    }
    for(const expected of visited.slice(0,-1).reverse()){
      d.getElementById('routeBack').click();await tick();assert.equal(form.dataset.quizQuestion,expected);assertBackground();
    }
    assert.equal(form.elements.goal.value,goal);assert.deepEqual(errors,[]);
  }finally{dom.window.close();}
});
