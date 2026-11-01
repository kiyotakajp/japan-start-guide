import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import {runInContext} from 'node:vm';
import {JSDOM} from 'jsdom';
const read=path=>readFile(new URL(`../${path}`,import.meta.url),'utf8');
const html=await read('personal-route.html');
const files=['script','guide-catalog','institution-data','college-data','@react','english-programs','work-explorer','work-guide','route-matcher','route-path','school-fees','school-fees-ui','study-plan','housing-data','housing-guide','school-profiles','tuition-estimate','route-budget','school-inquiry','study-continuation','study-career','route-overview','route-affordability','trip-rates','trip-budget','trip-plan','work-budget','work-readiness','work-plan','school-compare','route-flow','work-quiz-design','route-quiz','personal-route'];
const scripts=await Promise.all(files.map(name=>read(name==='@react'?'dist/client/assets/route-languages.js':`assets/js/${name}.js`)));
const styles=await Promise.all(['personal-route','route-quiz','work-guide','work-quiz-design'].map(name=>read(`assets/css/${name}.css`)));
const tick=async()=>{for(let i=0;i<4;i++)await new Promise(setImmediate);};
async function fixture(lang='ru',value='company'){
  const dom=new JSDOM(html,{url:'https://guide.example/personal-route.html',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,d=w.document,errors=[];
  w.localStorage.setItem('siteLanguage',lang);
  w.localStorage.setItem('jsgPersonalRouteDraftV1',JSON.stringify({goal:'work',workTarget:value,japanese:'n2',__question:'workTarget'}));
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
  w.HTMLElement.prototype.scrollIntoView=function(){};
  w.addEventListener('error',event=>errors.push(event.error));
  for(const source of scripts)runInContext(source,dom.getInternalVMContext());
  for(const source of styles){const s=d.createElement('style');s.textContent=source;d.head.append(s);}
  await tick();assert.deepEqual(errors,[]);
  return {dom,w,d,errors,form:d.getElementById('routeForm'),group:()=>d.querySelector('[data-quiz-options=workTarget]')};
}
for(const lang of ['ru','en','jp'])test(`work-path design preserves selection, preview-only accordions and draft (${lang})`,async()=>{
  const {dom,w,d,group,form,errors}=await fixture(lang);
  try{
    assert.ok(d.getElementById('routeApp').classList.contains('work-path-quiz'));
    assert.equal(d.querySelector('.work-progress-percent').textContent,'20%');
    assert.equal(group().querySelectorAll('.work-explorer-paths > details').length,5);
    assert.equal(group().querySelectorAll('summary > .work-path-icon').length,5);
    assert.equal(group().querySelectorAll('.work-detail-icon').length,20);
    assert.ok(group().querySelector('[data-work-option=company]').open);
    const ssw=group().querySelector('[data-work-option=ssw]');ssw.open=true;ssw.dispatchEvent(new w.Event('toggle'));await tick();
    assert.equal(form.elements.workTarget.value,'company','reading another route must not select it');
    assert.ok(group().querySelector('.work-choice-detail strong').textContent.includes(w.JSGWorkExplorer.pathLabel('company',lang)));
    ssw.querySelector('[data-quiz-value]').click();await tick();
    assert.equal(form.elements.workTarget.value,'ssw');
    assert.equal(JSON.parse(w.localStorage.getItem('jsgPersonalRouteDraftV1')).workTarget,'ssw');
    assert.equal(group().querySelector('[data-work-option=ssw]').dataset.selected,'true');
    assert.equal(group().querySelector('[data-quiz-value=ssw]').getAttribute('aria-pressed'),'true');
    assert.match(group().querySelector('.work-glossary').textContent,/COE/);
    ssw.open=false;await tick();group().querySelector('.work-choice-edit').click();await tick();
    assert.equal(ssw.open,true);assert.equal(d.activeElement,ssw.querySelector('summary'));
    d.getElementById('routeNext').click();
    assert.equal(form.dataset.quizQuestion,'workSector');
    assert.equal(d.getElementById('routeApp').classList.contains('work-path-quiz'),false);
    assert.equal(form.contains(d.querySelector('.quiz-resume')),false);
    assert.equal(d.querySelectorAll('[data-quiz-options=workSector] .work-field-list [data-quiz-value]').length,19);
    d.getElementById('routeBack').click();
    assert.equal(form.dataset.quizQuestion,'workTarget');
    assert.equal(form.querySelectorAll('.work-choice-summary').length,1);
    assert.equal(d.querySelectorAll('.work-progress-percent').length,1);
    assert.equal(form.querySelectorAll('.route-form-actions .quiz-resume').length,1);
    assert.deepEqual(errors,[]);
  }finally{dom.window.close();}
});
test('undecided remains explicit and translation preserves the inspected route',async()=>{
  const {dom,w,d,group,form,errors}=await fixture('ru','undecided');
  try{
    assert.equal(group().querySelectorAll('.work-explorer-paths > details[open]').length,0);
    assert.equal(group().querySelector('[data-work-selection]').hidden,true);
    const company=group().querySelector('[data-work-option=company]');company.open=true;company.dispatchEvent(new w.Event('toggle'));await tick();
    for(const lang of ['en','jp','ru']){
      w.appI18n.changeLanguage(lang);await tick();
      assert.equal(form.elements.workTarget.value,'undecided');
      assert.equal(group().querySelector('[data-work-option=company]').open,true);
      assert.equal(group().querySelectorAll('.work-choice-summary').length,1);
      assert.equal(group().querySelectorAll('summary > .work-path-icon').length,5);
      if(lang!=='ru')assert.doesNotMatch(group().textContent,/[А-Яа-яЁё]/);
    }
    group().querySelector('[data-quiz-value=company]').click();
    group().querySelector('[data-quiz-value=undecided]').click();
    assert.equal(form.elements.workTarget.value,'undecided');
    assert.equal(group().querySelector('[data-work-selection]').hidden,true);
    d.getElementById('routeNext').click();assert.equal(form.dataset.quizQuestion,'japanese');
    assert.deepEqual(errors,[]);
  }finally{dom.window.close();}
});
test('work-path layout is scoped, responsive, accessible and cache-busted',async()=>{
  const {dom,w,d,group}=await fixture();
  try{
    assert.equal(w.getComputedStyle(group().querySelector('.work-explorer-body')).gridTemplateColumns,'repeat(2,minmax(0,1fr))');
    assert.equal(w.getComputedStyle(d.querySelector('.quiz-trail')).display,'none');
    assert.equal(w.getComputedStyle(group().querySelector('.work-choice-summary')).display,'grid');
    for(const svg of group().querySelectorAll('svg'))assert.equal(svg.parentElement.getAttribute('aria-hidden'),'true');
    const css=styles.at(-1);
    for(const text of ['@media(max-width:760px)','@media(max-width:480px)','prefers-reduced-motion','prefers-reduced-transparency','forced-colors','data-theme="light"',':focus-visible'])assert.ok(css.includes(text));
    for(const file of ['work-quiz-design.css','work-quiz-design.js','route-quiz.js'])assert.ok(html.includes(`${file}?v=sakura-work-question-v1`));
    assert.ok(html.indexOf('work-quiz-design.js')<html.indexOf('route-quiz.js'));
    assert.doesNotMatch(await read('assets/js/work-quiz-design.js'),/innerHTML|localStorage|setAttribute\("style"/);
  }finally{dom.window.close();}
});
