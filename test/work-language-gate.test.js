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
  w.localStorage.setItem('jsgPersonalRouteDraftV1', JSON.stringify({goal:'work',workTarget:'company',japanese:'none',__question:'japanese',...draft}));
  w.matchMedia = () => ({matches:false,addEventListener(){},removeEventListener(){}});
  w.HTMLElement.prototype.scrollIntoView = function(){};
  w.addEventListener('error', event => errors.push(event.error));
  for (const source of scripts) runInContext(source, dom.getInternalVMContext());
  for(let i=0;i<4;i++) await new Promise(setImmediate);
  assert.deepEqual(errors, []);
  return {dom,w,d,errors,form:d.getElementById('routeForm'),next:()=>d.getElementById('routeNext').click()};
}
const change = (ctx, name, value) => {ctx.form.elements[name].value=value;ctx.form.elements[name].dispatchEvent(new ctx.w.Event('change',{bubbles:true}));};

for (const lang of ['ru','en','jp']) {
  test(`work language thresholds distinguish N5/N4 and N3/N2 (${lang})`, async () => {
    const ctx = await fixture({},lang);
    try {
      const options = [...ctx.form.elements.japanese.options].map(o=>o.value);
      assert.ok(options.includes('n4')); assert.ok(options.includes('n5'));
      for (const workTarget of ['company','ssw']) for (const japanese of ['none','n5','n4','n3','n2','unknown']) {
        change(ctx,'workTarget',workTarget);change(ctx,'japanese',japanese);
        // Editing the previous answer brings the current question back without changing the goal.
        ctx.form.querySelector('[data-quiz-edit="japanese"]')?.click();
        const blocked = workTarget === 'company' ? japanese !== 'n2' : ['none','n5','unknown'].includes(japanese);
        ctx.next();
        assert.equal(ctx.form.dataset.quizQuestion, blocked ? 'japanese' : 'education', `${workTarget}/${japanese}`);
        if(blocked) {
          assert.equal(ctx.d.getElementById('routeFormError').hidden,false);
          assert.ok(ctx.d.getElementById('routeLanguageAdvice').classList.contains('route-choice-attention'));
          assert.equal(ctx.d.querySelector('#routeLanguageAdvice [data-language-path="skip"]'),null);
          assert.match(ctx.d.getElementById('routeLanguageAdvice').textContent,workTarget==='company'?/N2–N1/:/N4/);
          ctx.next();assert.equal(ctx.form.dataset.quizQuestion,'japanese');
        } else ctx.d.getElementById('routeBack').click();
      }
      assert.deepEqual(ctx.errors,[]);
    } finally {ctx.w.close();}
  });
}

test('mandatory school choice rejects empty, later and invalid campus; selection persists across language and reload', async () => {
  const ctx = await fixture();
  try {
    ctx.next();
    ctx.d.querySelector('#routeLanguageAdvice [data-language-path="school"]').click();
    assert.equal(ctx.form.dataset.quizQuestion,'languageSchool');
    assert.equal(ctx.form.elements.goal.value,'work');
    const later=ctx.d.querySelector('[data-quiz-school-later]');assert.equal(later.hidden,true);assert.equal(later.disabled,true);
    for(const value of ['', 'later', 'language-10:Invalid']) {
      change(ctx,'languageSchool',value);
      ctx.form.dispatchEvent(new ctx.w.Event('submit',{bubbles:true,cancelable:true}));
      assert.equal(ctx.form.dataset.quizQuestion,'languageSchool');
      assert.ok(ctx.form.querySelector('.quiz-school-step').classList.contains('route-choice-attention'));
      assert.equal(ctx.d.activeElement.id,'quizSchoolCity');
      assert.equal(ctx.form.querySelector('.quiz-school-grid').getAttribute('aria-invalid'),'true');
    }
    ctx.d.querySelector('[data-quiz-school="language-10:Kyoto"]').click();
    for(const lang of ['en','jp','ru']) {
      ctx.w.appI18n.changeLanguage(lang);
      assert.equal(ctx.form.elements.languageSchool.value,'language-10:Kyoto');
      assert.equal(ctx.form.querySelector('.quiz-school-grid').getAttribute('aria-invalid'),'false');
      assert.equal(ctx.form.querySelector('.quiz-school-step').classList.contains('route-language-required'),false);
    }
    ctx.next();assert.equal(ctx.form.dataset.quizQuestion,'education');
    const draft=JSON.parse(ctx.w.localStorage.getItem('jsgPersonalRouteDraftV1'));
    const resumed=await fixture(draft,'en');
    try {assert.equal(resumed.form.dataset.quizQuestion,'education');assert.equal(resumed.form.elements.languageSchool.value,'language-10:Kyoto');assert.equal(resumed.form.elements.city.value,'kyoto');} finally{resumed.w.close();}
    assert.deepEqual(ctx.errors,[]);
  } finally {ctx.w.close();}
});

test('old drafts cannot bypass the gate, and raising the level or changing route removes it', async () => {
  for(const languagePath of ['skip','school']) {
    const ctx=await fixture({japanese:'n3',languagePath,languageSchool:'later',__question:'education'});
    try {
      assert.equal(ctx.form.dataset.quizQuestion,languagePath==='skip'?'japanese':'languageSchool');
      if(languagePath==='school')ctx.d.getElementById('routeBack').click();
      change(ctx,'japanese','n2');
      ctx.d.querySelector('#routeLanguageAdvice [data-language-path="skip"]').click();
      assert.equal(ctx.form.dataset.quizQuestion,'education');
      assert.equal(ctx.form.elements.languageSchool.disabled,true);
    } finally{ctx.w.close();}
  }
  for(const workTarget of ['undecided','transfer','hsp','baito']) {
    const ctx=await fixture({workTarget});
    try{ctx.next();assert.equal(ctx.form.dataset.quizQuestion,'education');}finally{ctx.w.close();}
  }
});

test('motion has a reduced-motion alternative and every changed asset has a cache revision', async () => {
  const css=await read('assets/css/route-quiz.css');
  assert.match(css, /@keyframes route-choice-attention/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.route-choice-attention \{ animation: none/);
  assert.match(css, /@media \(forced-colors: active\)/);
  assert.ok(html.includes('route-matcher.js?v=work-language-gate-v1'));
  assert.ok(html.includes('route-quiz.css?v=education-gate-v1'));
  assert.ok(html.includes('route-quiz.js?v=sakura-work-question-v1'));
  assert.ok(html.includes('route-path.js?v=language-duration-v1'));
  assert.ok(html.includes('route-languages.js?v=sakura-plan-v1'));
  assert.ok(html.includes('study-career.js?v=fixed-panels-v1'));
  assert.ok(html.includes('study-continuation.js?v=school-link-v1'));
  assert.ok(html.includes('journey-plan.js?v=step-current-v1'));
  for(const file of ['route-flow.css','journey-next.css','journey-housing.js','journey-housing.css']) assert.ok(html.includes(`${file}?v=split-work-v1`));
  for(const file of ['route-overview.js','journey-summary.js','journey-summary.css']) assert.ok(html.includes(`${file}?v=sakura-plan-v1`));
  for(const file of ['journey-school.js','journey-school.css','journey-next.js','route-flow.js']) assert.ok(html.includes(`${file}?v=sakura-school-v1`));
  for(const file of ['school-media.js','journey-dates.js']) assert.ok(html.includes(`${file}?v=school-photos-v1`));
  assert.ok(html.includes('journey-dates.css?v=school-photo-fill-v1'));
  for(const file of ['personal-route.js','study-plan.js']) assert.ok(html.includes(`${file}?v=auto-housing-v1`));
  assert.ok(html.includes('visitor-tools.js?v=sakura-housing-v1'));
});

test('N4 SSW route reaches a real result and saves the new level without adding a school', async () => {
  const ctx=await fixture({workTarget:'ssw',workSector:'accommodation',japanese:'n4',education:'school',age:'20-29',experience:'none',city:'tokyo',companions:'solo',budget:'1500000',targetDate:'2027-12',__question:'companions'});
  try {
    assert.equal(ctx.form.dataset.quizQuestion,'companions');ctx.next();
    assert.equal(ctx.d.getElementById('routeResult').hidden,false);
    const saved=JSON.parse(ctx.w.localStorage.getItem('jsgPersonalRouteResultV1'));
    assert.equal(saved.japanese,'n4');assert.equal(saved.goal,'work');assert.equal(saved.workTarget,'ssw');
    assert.equal(saved.studyPlan,undefined);assert.equal(ctx.d.querySelector('.study-plan'),null);
    assert.deepEqual(ctx.errors,[]);
  } finally{ctx.w.close();}
});
