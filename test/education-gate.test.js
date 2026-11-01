import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import { runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const html = await read('personal-route.html');
const files = ['script','guide-catalog','institution-data','college-data','@react','english-programs','work-explorer','work-guide','route-matcher','route-path','school-fees','school-fees-ui','study-plan','housing-data','housing-guide','school-profiles','tuition-estimate','route-budget','school-inquiry','study-continuation','study-career','route-overview','route-affordability','trip-rates','trip-budget','trip-plan','work-budget','work-readiness','work-plan','school-compare','route-flow','route-quiz','personal-route'];
const scripts = await Promise.all(files.map(name => read(name === '@react' ? 'dist/client/assets/route-languages.js' : `assets/js/${name}.js`)));
async function fixture(draft = {}, lang = 'ru') {
  const dom = new JSDOM(html, {url:'https://guide.example/personal-route.html',runScripts:'outside-only',pretendToBeVisual:true});
  const w = dom.window, d = w.document, errors = [];
  w.localStorage.setItem('siteLanguage', lang);
  w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify({goal:'work',workTarget:'company',japanese:'n2',education:'school11',age:'20-29',experience:'none',city:'tokyo',companions:'solo',budgetUnknown:'true',targetUnknown:'true',__question:'education',...draft}));
  w.matchMedia = () => ({matches:false,addEventListener(){},removeEventListener(){}});
  w.HTMLElement.prototype.scrollIntoView = function(){};
  w.addEventListener('error', event => errors.push(event.error));
  for (const source of scripts) runInContext(source, dom.getInternalVMContext());
  for(let i=0;i<4;i++) await new Promise(setImmediate);
  assert.deepEqual(errors, []);
  return {w,d,errors,form:d.getElementById('routeForm'),next:()=>d.getElementById('routeNext').click()};
}
const change = (ctx, name, value) => {ctx.form.elements[name].value=value;ctx.form.elements[name].dispatchEvent(new ctx.w.Event('change',{bubbles:true}));};
const action = (ctx, name) => ctx.d.querySelector(`[data-education-action="${name}"]`).click();
const finish = ctx => {
  for(let i=0;i<10 && !ctx.form.hidden;i++) ctx.next();
  assert.equal(ctx.d.getElementById('routeResult').hidden,false);
  assert.deepEqual(ctx.errors,[]);
  return JSON.parse(ctx.w.localStorage.getItem('jsgPersonalRouteResultV1'));
};

for(const lang of ['ru','en','jp']) test(`education options, blocking and explicit alternative are translated (${lang})`, async()=>{
  const ctx=await fixture({},lang);
  try {
    const ids=[...ctx.form.elements.education.options].map(o=>o.value);
    for(const id of ['school9','school11','school12','school','college','bachelor','master','other','studying','unknown']) assert.ok(ids.includes(id));
    assert.equal(ctx.d.querySelector('[data-quiz-options="education"] [data-quiz-value="school"]'),null);
    for(const value of ['school9','school11','college','unknown','other','studying']) {
      change(ctx,'education',value);ctx.next();ctx.form.dispatchEvent(new ctx.w.Event('submit',{bubbles:true,cancelable:true}));
      assert.equal(ctx.form.dataset.quizQuestion,'education');
      assert.equal(ctx.d.getElementById('routeFormError').hidden,false);
      assert.ok(ctx.d.getElementById('routeEducationAdvice').classList.contains('route-choice-attention'));
      assert.ok(ctx.d.querySelector('#routeEducationAdvice .route-language-required'));
    }
    action(ctx,'review');ctx.next();assert.equal(ctx.form.dataset.quizQuestion,'experience');
    ctx.d.getElementById('routeBack').click();change(ctx,'education','school11');ctx.next();assert.equal(ctx.form.dataset.quizQuestion,'education');
    change(ctx,'education','bachelor');ctx.next();assert.equal(ctx.form.dataset.quizQuestion,'experience');
  } finally {ctx.w.close();}
});

for(const type of ['college','university']) test(`work -> ${type} opens real institutions and preserves future work`,async()=>{
  const ctx=await fixture();
  try {
    action(ctx,type);assert.equal(ctx.form.dataset.quizQuestion,'educationInstitution');
    assert.equal(ctx.form.elements.goal.value,'study');assert.equal(ctx.form.elements.education.value,'school11');
    for(const bad of ['', 'later', `${type}-999:Tokyo`]) {change(ctx,'educationInstitution',bad);ctx.next();assert.equal(ctx.form.dataset.quizQuestion,'educationInstitution');assert.equal(ctx.d.getElementById('routeFormError').hidden,false);}
    const button=ctx.d.querySelector(`[data-quiz-institution^="${type}-"]`), choice=button.dataset.quizInstitution;button.click();
    assert.equal(ctx.d.querySelector('.quiz-institution-step .quiz-school-grid').getAttribute('aria-invalid'),'false');
    ctx.w.appI18n.changeLanguage('en');assert.equal(ctx.form.elements.educationInstitution.value,choice);
    ctx.next();assert.equal(ctx.form.dataset.quizQuestion,'age');
    const saved=finish(ctx);
    assert.equal(saved.goal,'study');assert.equal(saved.education,'school11');assert.equal(saved.studyTarget,type);
    assert.equal(saved.studyPlan.school,choice.split(':')[0]);assert.equal(saved.studyPlan.city,choice.split(':')[1]);
    assert.equal(saved.careerPlan.enabled,true);assert.equal(saved.careerPlan.workTarget,'company');
    assert.equal(saved.studyPlan.months,type==='university'?48:24);
  } finally {ctx.w.close();}
});

test('language school remains first stage and college becomes continuation; no earned diploma is invented',async()=>{
  const ctx=await fixture({japanese:'n3',languagePath:'school',languageSchool:'language-10:Kyoto',city:'kyoto',education:'college'});
  try {
    action(ctx,'college');assert.equal(ctx.form.dataset.quizQuestion,'educationInstitution');
    assert.equal(ctx.form.elements.languageSchool.value,'language-10:Kyoto');
    const pick=ctx.d.querySelector('[data-quiz-institution^="college-"]');const value=pick.dataset.quizInstitution;pick.click();
    const draft=JSON.parse(ctx.w.localStorage.getItem('jsgPersonalRouteDraftV1'));
    const resumed=await fixture(draft);
    try {
      assert.equal(resumed.form.elements.educationInstitution.value,value);
      const saved=finish(resumed);
      assert.equal(saved.education,'college');assert.equal(saved.studyPlan.school,'language-10');assert.equal(saved.studyPlan.city,'Kyoto');
      assert.equal(saved.studyPlan.continuation.enabled,true);assert.equal(saved.studyPlan.continuation.school,value.split(':')[0]);
      assert.equal(saved.careerPlan.enabled,true);
    } finally {resumed.w.close();}
  } finally {ctx.w.close();}
});

test('9 grades block degree plans on Continue and restored late drafts, but not language-only or SSW',async()=>{
  for(const type of ['college','university']) {
    const ctx=await fixture({goal:'study',studyTarget:type,education:'school9',studyTeaching:'japanese',english:'unknown',__question:'companions'});
    try {
      assert.equal(ctx.form.dataset.quizQuestion,'education');ctx.next();assert.equal(ctx.form.dataset.quizQuestion,'education');
      assert.match(ctx.d.getElementById('routeFormError').textContent,/9 классов/);
      action(ctx,'review');ctx.next();assert.equal(ctx.form.dataset.quizQuestion,'age');
      const saved=finish(ctx);assert.equal(saved.education,'school9');assert.equal(saved.educationBasis,`admission:school9:${type}`);
      assert.match(ctx.d.getElementById('routeResult').textContent,/другое основание/);
    } finally {ctx.w.close();}
  }
  for(const draft of [{goal:'study',studyTarget:'language'}, {goal:'work',workTarget:'ssw',workSector:'accommodation',japanese:'n4'}]) {
    const ctx=await fixture({...draft,education:'school9'});
    try {ctx.next();assert.notEqual(ctx.form.dataset.quizQuestion,'education');}finally {ctx.w.close();}
  }
});

test('9-grade work handoff explains missing secondary education before institution choice',async()=>{
  const ctx=await fixture({education:'school9'});
  try {
    action(ctx,'university');assert.equal(ctx.form.dataset.quizQuestion,'education');ctx.next();assert.equal(ctx.form.dataset.quizQuestion,'education');
    change(ctx,'education','school11');ctx.next();assert.equal(ctx.form.dataset.quizQuestion,'educationInstitution');
  } finally {ctx.w.close();}
});

test('old school answers are preserved, not silently upgraded, and stale exception tokens do not unlock another path',async()=>{
  const ctx=await fixture({education:'school',__question:'companions'});
  try {
    assert.equal(ctx.form.elements.education.value,'school');assert.equal(ctx.form.dataset.quizQuestion,'education');
    assert.match(ctx.d.getElementById('routeEducationAdvice').textContent,/Старый ответ/);
    action(ctx,'review');const draft=JSON.parse(ctx.w.localStorage.getItem('jsgPersonalRouteDraftV1'));
    const resumed=await fixture({...draft,__question:'experience'});
    try {assert.equal(resumed.form.dataset.quizQuestion,'experience');}finally{resumed.w.close();}
    const stale=await fixture({...draft,education:'school9',__question:'experience'});
    try {assert.equal(stale.form.dataset.quizQuestion,'education');}finally{stale.w.close();}
  } finally {ctx.w.close();}
});

test('9-grade language-school result cannot silently enable degree continuation',async()=>{
  const ctx=await fixture({goal:'study',studyTarget:'language',education:'school9',languagePath:'school',languageSchool:'language-10:Kyoto',city:'kyoto'});
  try {
    finish(ctx);
    const toggle=ctx.d.querySelector('[name="continuation-enabled"]');
    assert.equal(toggle.disabled,true);assert.equal(toggle.checked,false);
    assert.match(ctx.d.querySelector('[data-continuation-education]').textContent,/9 классов/);
    ctx.d.querySelector('[data-continuation-education] [data-education-action="review"]').click();
    assert.equal(toggle.disabled,false);toggle.click();assert.equal(toggle.checked,true);
    let saved=JSON.parse(ctx.w.localStorage.getItem('jsgPersonalRouteResultV1'));
    assert.equal(saved.studyPlan.continuation.admissionBasis,'admission:school9:college');
    const type=ctx.d.querySelector('[name="continuation-type"]');type.value='university';type.dispatchEvent(new ctx.w.Event('change',{bubbles:true}));
    assert.equal(toggle.disabled,true);assert.equal(toggle.checked,false);
    saved=JSON.parse(ctx.w.localStorage.getItem('jsgPersonalRouteResultV1'));
    assert.equal(saved.studyPlan.continuation.enabled,false);
    assert.deepEqual(ctx.errors,[]);
  } finally {ctx.w.close();}
});

test('manual goal change clears education handoff and no phantom degree remains',async()=>{
  const ctx=await fixture();
  try {
    action(ctx,'college');ctx.d.querySelector('[data-quiz-institution]').click();
    ctx.d.querySelector('[name="goal"][value="travel"]').click();
    assert.equal(ctx.form.elements.educationWorkTarget.value,'');assert.equal(ctx.form.elements.educationInstitution.value,'');
    assert.equal(ctx.form.elements.educationInstitution.disabled,true);
    assert.deepEqual(ctx.errors,[]);
  } finally {ctx.w.close();}
});
