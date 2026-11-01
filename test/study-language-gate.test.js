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
  w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify({goal:'study',studyTarget:'college',studyTeaching:'japanese',japanese:'n4',__question:'japanese',...draft}));
  w.matchMedia = () => ({matches:false,addEventListener(){},removeEventListener(){}});
  w.HTMLElement.prototype.scrollIntoView = function(){};
  w.addEventListener('error', event => errors.push(event.error));
  for (const source of scripts) runInContext(source, dom.getInternalVMContext());
  for(let i=0;i<4;i++) await new Promise(setImmediate);
  assert.deepEqual(errors, []);
  return {w,d,errors,form:d.getElementById('routeForm'),next:()=>d.getElementById('routeNext').click()};
}
const change = (ctx, name, value) => {ctx.form.elements[name].value=value;ctx.form.elements[name].dispatchEvent(new ctx.w.Event('change',{bubbles:true}));};

for (const lang of ['ru','en','jp']) test(`study language warning uses N3 for college and N2 for university (${lang})`, async () => {
  const ctx = await fixture({},lang);
  try {
    for (const studyTarget of ['college','university']) for (const japanese of ['none','n5','n4','n3','n2','unknown']) {
      change(ctx,'studyTarget',studyTarget); change(ctx,'japanese',japanese);
      const blocked = studyTarget === 'college' ? !['n3','n2'].includes(japanese) : japanese !== 'n2';
      const advice = ctx.d.getElementById('routeLanguageAdvice');
      assert.equal(advice.hidden,false);
      assert.equal(advice.classList.contains('quiz-off'),false);
      assert.equal(advice.classList.contains('route-language-required'),blocked,`${studyTarget}/${japanese}`);
      assert.equal(ctx.w.JSGRouteMatcher.needsLanguage({goal:'study',studyTarget,japanese,studyTeaching:'japanese'}),blocked && japanese!=='unknown','Unknown level is not silently assigned a course');
      if(studyTarget==='university') {
        assert.match(advice.querySelector('[data-study-language-target] strong').textContent,/N1/);
        assert.equal(advice.querySelector('[data-study-language-target]').closest('details'),null,'N1 target must stay visible');
      }
      ctx.next();
      assert.equal(ctx.form.dataset.quizQuestion,blocked?'japanese':'studyTeaching');
      if(blocked) {
        assert.ok(advice.classList.contains('route-choice-attention'));
        assert.equal(ctx.d.getElementById('routeFormError').hidden,false);
        assert.equal(advice.querySelector('[data-language-path="skip"]'),null);
        assert.equal(ctx.d.activeElement.dataset.languagePath,'school');
      } else ctx.d.getElementById('routeBack').click();
    }
    assert.deepEqual(ctx.errors,[]);
  } finally {ctx.w.close();}
});

test('university N1 target is visible before answering without treating a blank level as a chosen answer', async () => {
  const ctx = await fixture({studyTarget:'university',japanese:''});
  try {
    const advice = ctx.d.getElementById('routeLanguageAdvice');
    assert.equal(advice.hidden,false);
    assert.match(advice.querySelector('[data-study-language-target] strong').textContent,/N1/);
    assert.equal(advice.classList.contains('route-language-required'),false);
    ctx.next();
    assert.equal(ctx.form.dataset.quizQuestion,'japanese');
    assert.equal(ctx.form.elements.japanese.value,'');
    assert.equal(ctx.d.getElementById('routeFormError').hidden,false);
  } finally {ctx.w.close();}
});

test('college selection is followed by Japanese level and language-school preparation keeps the final goal', async () => {
  const ctx = await fixture({japanese:'',studyTeaching:'',__question:'studyTarget'});
  try {
    ctx.d.querySelector('[data-quiz-options="studyTarget"] [data-quiz-value="college"]').click();
    ctx.next(); assert.equal(ctx.form.dataset.quizQuestion,'japanese');
    ctx.d.querySelector('[data-quiz-options="japanese"] [data-quiz-value="n4"]').click();
    ctx.d.querySelector('#routeLanguageAdvice [data-language-path="school"]').click();
    assert.equal(ctx.form.dataset.quizQuestion,'languageSchool');
    assert.equal(ctx.form.elements.studyTarget.value,'college');
    assert.equal(ctx.form.elements.languagePath.value,'school');
    const later=ctx.d.querySelector('[data-quiz-school-later]'); assert.equal(later.hidden,true); assert.equal(later.disabled,true);
    ctx.next(); assert.equal(ctx.form.dataset.quizQuestion,'languageSchool');
    ctx.d.querySelector('[data-quiz-school="language-10:Kyoto"]').click();
    ctx.next();
    assert.notEqual(ctx.form.dataset.quizQuestion,'languageSchool');
    const values = {english:'unknown',education:'bachelor',age:'20-29',targetDate:'2027-04',budget:'1500000',companions:'solo',studyTeaching:'japanese'};
    for(let n=0;n<12 && ctx.d.getElementById('routeResult').hidden;n++) {
      const question=ctx.form.dataset.quizQuestion;
      assert.ok(Object.hasOwn(values,question),question);
      change(ctx,question,values[question]); ctx.next();
    }
    assert.equal(ctx.d.getElementById('routeResult').hidden,false);
    const saved=JSON.parse(ctx.w.localStorage.getItem('jsgPersonalRouteResultV1'));
    assert.equal(saved.studyTarget,'college');
    assert.equal(saved.studyPlan.school,'language-10');
    assert.equal(saved.studyPlan.city,'Kyoto');
    assert.deepEqual(ctx.errors,[]);
  } finally {ctx.w.close();}
});

test('restored study drafts cannot bypass preparation, while N3 college and N2 university remain direct routes', async () => {
  for(const studyTarget of ['college','university']) {
    for(const languagePath of ['skip','school']) {
      const ctx=await fixture({studyTarget,japanese:'n4',languagePath,languageSchool:'later',__question:'budget'});
      try {assert.equal(ctx.form.dataset.quizQuestion,languagePath==='skip'?'japanese':'languageSchool');} finally {ctx.w.close();}
    }
    const ctx=await fixture({studyTarget,japanese:studyTarget==='college'?'n3':'n2',languagePath:'skip',__question:'budget'});
    try {assert.equal(ctx.form.dataset.quizQuestion,'budget');} finally {ctx.w.close();}
  }
});

test('English programme choice stays available without losing the selected institution type', async () => {
  const ctx=await fixture({studyTarget:'university'});
  try {
    ctx.d.querySelector('#routeLanguageAdvice [data-language-path="english"]').click();
    assert.equal(ctx.form.dataset.quizQuestion,'studyTeaching');
    assert.equal(ctx.form.elements.studyTeaching.value,'english');
    assert.equal(ctx.form.elements.studyTarget.value,'university');
    assert.equal(ctx.d.getElementById('routeLanguageAdvice').classList.contains('route-language-required'),false);
    ctx.next(); assert.equal(ctx.form.dataset.quizQuestion,'english');
    change(ctx,'studyTeaching','japanese');
    assert.equal(ctx.form.dataset.quizQuestion,'japanese');
    assert.ok(ctx.d.getElementById('routeLanguageAdvice').classList.contains('route-language-required'));
  } finally {ctx.w.close();}
});

test('changing college to university rechecks the same N3 answer', async () => {
  const ctx=await fixture({studyTarget:'college',japanese:'n3',languagePath:'skip',__question:'budget'});
  try {
    change(ctx,'studyTarget','university');
    assert.equal(ctx.form.dataset.quizQuestion,'japanese');
    assert.equal(ctx.form.elements.japanese.value,'n3');
    assert.ok(ctx.d.getElementById('routeLanguageAdvice').classList.contains('route-language-required'));
    change(ctx,'japanese','n2');
    assert.equal(ctx.d.getElementById('routeLanguageAdvice').classList.contains('route-language-required'),false);
    ctx.next(); assert.equal(ctx.form.dataset.quizQuestion,'studyTeaching');
  } finally {ctx.w.close();}
});
