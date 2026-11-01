import test from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import {runInContext} from 'node:vm';
import {JSDOM} from 'jsdom';

const read=path=>readFile(new URL(`../${path}`,import.meta.url),'utf8');
test('production builder includes the shared stylesheet imported by the work map', async () => {
  const docker = await read('Dockerfile');
  const builder = docker.split('AS builder')[1].split('AS runtime')[0];
  assert.match(await read('frontend/map-main.tsx'), /import '\.\.\/assets\/css\/work-regions\.css'/);
  assert.match(builder, /COPY assets\/css \.\/assets\/css[\s\S]*RUN pnpm build/);
});
const html=await read('personal-route.html');
const files=['script','guide-catalog','institution-data','college-data','@react','english-programs','work-explorer','work-guide','route-matcher','route-path','school-fees','school-fees-ui','study-plan','housing-data','housing-guide','school-profiles','tuition-estimate','route-budget','school-inquiry','study-continuation','study-career','route-overview','route-affordability','trip-rates','trip-budget','trip-plan','work-budget','work-readiness','work-plan','school-compare','route-flow','route-quiz','personal-route'];
const scripts=await Promise.all(files.map(name=>read(name==='@react'?'dist/client/assets/route-languages.js':`assets/js/${name}.js`)));
const tick=async()=>{for(let i=0;i<5;i++)await new Promise(setImmediate);};
const base={goal:'work',workTarget:'company',workSector:'undecided',age:'20-29',education:'bachelor',japanese:'n2',english:'intermediate',studyTeaching:'japanese',experience:'3plus',studyTarget:'language',languagePath:'skip',travelStyle:'classic',tripDays:8,budget:1500000,targetDate:'2027-04',city:'kyoto',companions:'solo'};
async function fixture(answers=base,language='ru'){
  const dom=new JSDOM(html,{url:`https://guide.example/personal-route.html?saved=${answers.goal}#result`,runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,d=w.document,saved=[],errors=[];
  w.localStorage.setItem('siteLanguage',language);
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
  w.HTMLElement.prototype.scrollIntoView=function(){};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;};
  w.addEventListener('error',event=>errors.push(event.error));
  w.JapanStartAccount={ready:Promise.resolve(true),loadPersonalRoute:async()=>answers,saveItem:async item=>{saved.push(item);return true;},saveChecklistItems:async()=>true};
  for(const source of scripts)runInContext(source,dom.getInternalVMContext());
  await tick();assert.deepEqual(errors,[]);assert.equal(d.getElementById('routeResult').hidden,false);
  return {dom,w,d,saved,errors,answers:()=>JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1'))};
}
const set=(ctx,selector,value)=>{const el=ctx.d.querySelector(selector);assert.ok(el,selector);el.value=value;el.dispatchEvent(new ctx.w.Event('change',{bubbles:true}));};
const click=(ctx,selector)=>{const el=ctx.d.querySelector(selector);assert.ok(el,selector);el.click();};

test('work region selection clears only city-specific housing, saves profession and survives account/language restoration',async()=>{
  const ctx=await fixture();
  try{
    set(ctx,'#work-plan-housingMode','manual');set(ctx,'#work-plan-rent','80000');set(ctx,'#work-plan-flight','150000');
    click(ctx,'[data-work-field=engineering]');click(ctx,'[data-work-specialty=chips]');click(ctx,'[data-work-pick=kumamoto]');
    const state=ctx.answers();assert.equal(state.workPlan.city,'Kumamoto');assert.equal(state.workPlan.rent,null);assert.equal(state.workPlan.flight,150000);assert.equal(state.city,'kyoto');
    assert.deepEqual(state.workPlan.regions,{field:'engineering',specialty:'chips'});
    for(const lang of ['en','jp','ru']){ctx.w.appI18n.changeLanguage(lang);assert.equal(ctx.d.getElementById('work-plan-city').value,'Kumamoto');assert.equal(ctx.d.querySelector('[data-work-specialty=chips]').getAttribute('aria-pressed'),'true');}
    click(ctx,'[data-save-route]');await tick();assert.equal(ctx.saved.length,1);assert.equal(ctx.saved[0].metadata.answers.workPlan.city,'Kumamoto');assert.match(ctx.saved[0].title,/Инженерия/);
    const restored=await fixture(ctx.saved[0].metadata.answers,'en');try{assert.equal(restored.d.querySelector('[data-work-specialty=chips]').getAttribute('aria-pressed'),'true');assert.equal(restored.d.getElementById('work-plan-city').value,'Kumamoto');}finally{restored.dom.window.close();}
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});
test('post-study work choice preserves the school, tuition, date and original study city',async()=>{
  const ctx=await fixture({...base,goal:'study',japanese:'n3',languagePath:'school'});
  try{
    set(ctx,'#study-school','language-5');
    const toggle=ctx.d.querySelector('[data-career-enabled]');toggle.checked=true;toggle.dispatchEvent(new ctx.w.Event('change',{bubbles:true}));
    const before=ctx.answers().studyPlan;
    assert.equal(ctx.d.querySelector('[data-career-city]'),null);
    click(ctx,'#study-career [data-work-field=software]');click(ctx,'#study-career [data-work-specialty=embedded]');click(ctx,'#study-career [data-work-pick=aichi]');
    assert.deepEqual(ctx.answers().studyPlan,before);assert.equal(ctx.answers().city,'kyoto');assert.equal(ctx.answers().careerPlan.city,'nagoya');
    click(ctx,'[data-save-route]');await tick();assert.equal(ctx.saved[0].metadata.answers.careerPlan.regions.specialty,'embedded');assert.match(ctx.saved[0].metadata.note,/ПО для оборудования/);
    for(const lang of ['en','jp','ru']){
      ctx.w.appI18n.changeLanguage(lang);
      assert.equal(ctx.d.querySelector('[data-career-city]'),null);
      assert.equal(ctx.answers().careerPlan.city,'nagoya');
      assert.equal(ctx.d.querySelector('#study-career [data-work-region=aichi]').dataset.selected,'true');
      assert.equal(ctx.d.querySelector('#study-career [data-work-specialty=embedded]').getAttribute('aria-pressed'),'true');
    }
    const restored=await fixture(ctx.saved[0].metadata.answers,'en');
    try{
      assert.equal(restored.d.querySelector('[data-career-city]'),null);
      assert.equal(restored.d.querySelector('#study-career [data-work-region=aichi]').dataset.selected,'true');
      assert.deepEqual(restored.answers().studyPlan,before);
      assert.deepEqual(restored.errors,[]);
    }finally{restored.dom.window.close();}
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});
test('legacy post-study city stays saved while activity changes recommendations without a duplicate dropdown',async()=>{
  const ctx=await fixture({...base,goal:'study',japanese:'n3',languagePath:'school',careerPlan:{enabled:true,workTarget:'company',city:'nagoya'}});
  try{
    set(ctx,'#study-school','language-5');
    const before=ctx.answers().studyPlan;
    assert.equal(ctx.d.querySelector('[data-career-city]'),null);
    assert.equal(ctx.answers().careerPlan.city,'nagoya');
    assert.ok(ctx.d.querySelector('#study-career .wr-empty'));
    click(ctx,'#study-career [data-work-field=creative]');
    const candidates=()=>[...ctx.d.querySelectorAll('#study-career [data-work-region]')].map(el=>el.dataset.workRegion);
    assert.deepEqual(candidates(),['fukuoka','kyoto']);
    assert.equal(ctx.answers().careerPlan.city,'nagoya','changing the activity must not silently change a saved city');
    click(ctx,'#study-career [data-work-pick=kyoto]');
    assert.equal(ctx.answers().careerPlan.city,'kyoto');
    assert.equal(ctx.d.querySelector('#study-career [data-work-region=kyoto]').dataset.selected,'true');
    click(ctx,'#study-career [data-work-field=engineering]');click(ctx,'#study-career [data-work-specialty=chips]');
    assert.ok(candidates().includes('kumamoto'));
    assert.equal(candidates().includes('kyoto'),false);
    assert.equal(ctx.answers().careerPlan.city,'kyoto');
    click(ctx,'#study-career [data-work-pick=kumamoto]');
    assert.equal(ctx.answers().careerPlan.city,'kumamoto');
    assert.deepEqual(ctx.answers().studyPlan,before);
    click(ctx,'[data-save-route]');await tick();
    assert.equal(ctx.saved[0].metadata.answers.careerPlan.city,'kumamoto');
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});
test('work via language school also gets regional guidance without changing the preparation budget',async()=>{
  const ctx=await fixture({...base,japanese:'n3',languagePath:'school'});
  try{
    set(ctx,'#study-school','language-5');const before=ctx.answers().studyPlan;
    click(ctx,'[data-work-field=creative]');click(ctx,'[data-work-pick=fukuoka]');
    assert.equal(ctx.answers().workPlan.city,'Fukuoka');assert.deepEqual(ctx.answers().studyPlan,before);
    click(ctx,'[data-save-route]');await tick();assert.equal(ctx.saved.length,1);assert.equal(ctx.saved[0].metadata.workBudget,undefined);assert.match(ctx.saved[0].metadata.note,/Фукуока/);
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});
test('map choice requires confirmation in the route, visitor decorators do not mutate React-owned costs',async()=>{
  const ctx=await fixture();
  try{
    ctx.w.localStorage.setItem('jsg.work-region-choice.v1',JSON.stringify({region:'sapporo',preferences:{field:'software',specialty:'data'},savedAt:Date.now()}));
    ctx.w.dispatchEvent(new ctx.w.Event('focus'));await tick();
    assert.equal(ctx.answers().workPlan.city,'Kyoto');
    const apply=[...ctx.d.querySelectorAll('.wr-pending button')].find(b=>b.textContent==='Применить выбор с карты');assert.ok(apply);apply.click();await tick();
    assert.equal(ctx.answers().workPlan.city,'Sapporo');assert.equal(ctx.w.localStorage.getItem('jsg.work-region-choice.v1'),null);
    runInContext(await read('assets/js/visitor-tools.js'),ctx.dom.getInternalVMContext());await tick();
    assert.equal(ctx.d.querySelector('[data-work-regions-root] .visitor-term'),null);
    const currency=ctx.d.querySelector('[data-work-regions-root] .visitor-price');assert.ok(currency);currency.click();
    assert.equal(ctx.d.getElementById('currencyConverter').open,true);
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});
