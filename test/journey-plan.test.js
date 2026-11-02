import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readStudyFixtureFile as readFile } from './helpers/study-budget-source.js';
import {createContext} from 'node:vm';
import {browserFixtures,runBrowserScript as runInContext} from './helpers/browser-fixtures.js';
import {JSDOM} from 'jsdom';
const read=path=>readFile(new URL(`../${path}`,import.meta.url),'utf8');
const pages=browserFixtures();
afterEach(()=>pages.closeAll());
const modelRoot=createContext();
for(const name of ['guide-catalog','institution-data','college-data','school-fees','school-profiles','tuition-estimate','study-plan','route-budget','study-continuation','housing-data','work-explorer','work-guide','study-career','journey-plan'])runInContext(await read(`assets/js/${name}.js`),modelRoot);
const model=modelRoot.JSGJourneyPlan;
const first={confirmed:true,school:'language-5',city:'Kyoto',months:12,start:'2028-04',feeMode:'manual',tuition:800000,rent:41000,living:64000,flight:80000,setup:100000,reserve:15,funds:500000,continuation:{enabled:true,type:'college',city:'Kyoto',school:'college-0',months:24,start:'2029-04',fullTuition:2600000,rent:41000,living:64000,transition:100000}};
const plan={second:{city:'',moving:20000,setup:80000},work:{city:'',start:'2031-07',months:6,rent:70000,living:60000,moving:40000,setup:200000}};
const base={goal:'study',studyTarget:'language',languagePath:'school',japanese:'n3',education:'bachelor',english:'intermediate',age:'20-29',budget:1500000,targetDate:'2028-04',city:'kyoto',companions:'solo',studyPlan:first,careerPlan:{enabled:true,workTarget:'company',city:'nagoya',regions:{field:'software',specialty:'embedded'}},journeyPlan:plan};
// The browser bundle supplies this shared normalizer; the pure-model fixture uses its contract.
modelRoot.JSGRouteLanguages={normalizeWorkRegions:value=>value?.field?value:{field:'undecided',specialty:'any'}};
test('whole journey counts study, two moves, post-study gap and chosen living period exactly once',()=>{
  const value=model.calculate(base),path=modelRoot.JSGStudyContinuation.calculate(first);
  assert.equal(value.complete,true);assert.equal(value.work.start,'2031-07');assert.equal(value.work.end,'2032-01');
  assert.equal(value.work.gapMonths,3);assert.equal(value.work.gap,315000);assert.equal(value.months,45);
  assert.equal(value.extraBase,1435000);assert.equal(value.reserve,215250);assert.equal(value.total,path.total+1650250);
  assert.equal(value.transitions.length,2);assert.equal(value.transitions[1].from,'Kyoto');assert.equal(value.transitions[1].to,'Nagoya');
  assert.equal(value.budget.lines.filter(l=>l.key==='flight').length,1);
});
test('same-city transitions still require explicit fees, zero is known and blank is not',()=>{
  const zero={...base,careerPlan:{enabled:false},journeyPlan:{second:{moving:0,setup:0}}};
  assert.equal(model.calculate(zero).total,modelRoot.JSGStudyContinuation.calculate(first).total);assert.equal(model.calculate(zero).complete,true);
  const partial=model.calculate({...zero,journeyPlan:{}});assert.equal(partial.complete,false);assert.ok(partial.missing.some(i=>i.key==='moving'));
});
test('school only, direct university and work without a second study stage omit unselected costs',()=>{
  const only={...base,studyPlan:{...first,continuation:{enabled:false}},careerPlan:{enabled:false}};
  const value=model.calculate(only);assert.equal(value.transitions.length,0);assert.equal(value.lines.length,0);assert.equal(value.total,value.budget.total);
  const undated=model.calculate({...only,studyPlan:{...only.studyPlan,start:''}});assert.equal(undated.total,value.total);assert.equal(undated.end,null);
  const direct=model.calculate({...only,studyPlan:{...only.studyPlan,school:'university-12',city:'Kyoto',months:48},careerPlan:base.careerPlan,journeyPlan:{work:{...plan.work,start:''}}});
  assert.equal(direct.work.start,'2032-04');assert.equal(direct.transitions.length,1);assert.equal(direct.path,null);assert.equal(direct.work.end,'2032-10');
});
test('dates, overlaps and missing work cities never yield a complete combined total',()=>{
  for(const answers of [
    {...base,studyPlan:{...first,start:''}},
    {...base,studyPlan:{...first,continuation:{...first.continuation,start:'2028-10'}}},
    {...base,journeyPlan:{...plan,work:{...plan.work,start:'2030-12'}}},
    {...base,careerPlan:{...base.careerPlan,city:'any'}},
  ]){const value=model.calculate(answers);assert.equal(value.complete,false);assert.equal(value.total,null);}
  assert.equal(model.calculate({...base,journeyPlan:{...plan,work:{...plan.work,start:'2030-12'}}}).overlap,true);
});
test('residence cities are separate from campuses, and after-study gap uses the final study stage',()=>{
  const answers={...base,studyPlan:{...first,residenceCity:'Osaka',continuation:{...first.continuation,rent:90000}},journeyPlan:{...plan,second:{...plan.second,city:'Tokyo'},work:{...plan.work,city:'Yokohama'}}};
  const value=model.calculate(answers);assert.equal(value.transitions[0].from,'Osaka');assert.equal(value.transitions[0].to,'Tokyo');assert.equal(value.transitions[1].from,'Tokyo');assert.equal(value.transitions[1].to,'Yokohama');assert.equal(value.work.gap,462000);assert.equal(answers.studyPlan.city,'Kyoto');
});
test('normalization ignores saved totals and unsafe values; date overflow is unknown',()=>{
  const state=model.normalize({second:{city:'<script>',moving:-1,setup:0},work:{months:100,start:'bad',rent:'',living:Infinity},total:1});
  assert.equal(state.second.city,'');assert.equal(state.second.moving,null);assert.equal(state.second.setup,0);assert.equal(state.work.months,3);assert.equal(state.work.rent,null);
  assert.equal(model.addMonths('2099-12',3),null);assert.equal(model.calculate({...base,total:1}).total,model.calculate(base).total);
});
const html=await read('personal-route.html');
const files=['script','guide-catalog','institution-data','college-data','@react','english-programs','work-explorer','work-guide','route-matcher','route-path','school-fees','school-fees-ui','study-plan','housing-data','housing-guide','school-profiles','tuition-estimate','route-budget','school-inquiry','study-continuation','study-career','journey-plan','route-overview','route-affordability','trip-rates','trip-budget','trip-plan','work-budget','work-readiness','work-plan','school-compare','route-flow','route-quiz','personal-route'];
const scripts=await Promise.all(files.map(name=>read(name==='@react'?'dist/client/assets/route-languages.js':`assets/js/${name}.js`)));
const tick=async()=>{for(let i=0;i<5;i++)await new Promise(setImmediate);};
const automaticScript=await read('assets/js/journey-housing.js');
const nextDesignScript=await read('assets/js/journey-next.js');
const datesDesignScript=await read('assets/js/journey-dates.js');
const schoolMediaScript=await read('assets/js/school-media.js');
const summaryDesignScript=await read('assets/js/journey-summary.js');
const schoolDesignScript=await read('assets/js/journey-school.js');
async function fixture(answers=base,lang='ru',saveItem,automatic=false){
  const dom=pages.track(new JSDOM(html,{url:'https://guide.example/personal-route.html?saved=study#result',runScripts:'outside-only',pretendToBeVisual:true})),w=dom.window,d=w.document,errors=[],saved=[];
  w.localStorage.setItem('siteLanguage',lang);w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.addEventListener('error',event=>errors.push(event.error));w.JapanStartAccount={ready:Promise.resolve(true),loadPersonalRoute:async()=>answers,saveItem:async item=>{saved.push(item);return saveItem?saveItem(item):true;},saveChecklistItems:async()=>true};
  for(let i=0;i<scripts.length;i++){runInContext(scripts[i],dom.getInternalVMContext());if(automatic&&files[i]==='journey-plan'){runInContext(automaticScript,dom.getInternalVMContext());runInContext(nextDesignScript,dom.getInternalVMContext());runInContext(schoolMediaScript,dom.getInternalVMContext());runInContext(datesDesignScript,dom.getInternalVMContext());runInContext(summaryDesignScript,dom.getInternalVMContext());runInContext(schoolDesignScript,dom.getInternalVMContext());}}await tick();assert.deepEqual(errors,[]);
  return {dom,w,d,saved,errors,answers:()=>JSON.parse(w.localStorage.getItem('jsgPersonalRouteResultV1'))};
}
const set=(ctx,selector,value)=>{const input=ctx.d.querySelector(selector);assert.ok(input,selector);input.value=value;input.dispatchEvent(new ctx.w.Event('change',{bubbles:true}));};
const visible=el=>el&&!el.closest('.flow-off,[hidden]')&&!((el.closest('details:not([open])'))&&!el.matches('summary'));

test('school design relocates original controls and restores every later step without changing the budget',async()=>{
  const ctx=await fixture(base,'ru',undefined,true);
  try{
    const result=ctx.d.querySelector('#routeResult'),form=result.querySelector('.study-config'),city=form.elements.city,school=form.elements.school;
    const panel=result.querySelector('.next-route-panel'),left=result.querySelector('.next-left'),before=ctx.answers(),total=ctx.w.JSGJourneyPlan.calculate(before).total;
    for(let i=0;i<2;i++){
      ctx.w.JSGRouteFlow.goPage('school');
      assert.equal(visible(result.querySelector('.school-step-main')),true);
      assert.equal(panel.parentElement,result.querySelector('.school-step-side'));
      assert.equal(left.parentElement,result.querySelector('.school-step-main'));
      assert.equal(form.elements.city,city);assert.equal(form.elements.school,school);
      assert.equal(result.querySelector('[data-next-continue]').textContent,'К срокам →');
      assert.equal(panel.querySelector('[aria-current=step]').dataset.nextRoute,'first');
      for(const photo of result.querySelectorAll('.school-card-photo')){
        const card=photo.closest('article'),id=card.querySelector('[data-study-school]').dataset.studySchool;
        const selected=ctx.w.JSGStudyPlan.schools(ctx.w.JSGGuideCatalog).find(s=>s.id===id);
        const media=ctx.w.JSGSchoolMedia.get(selected.name,before.studyPlan.city);
        assert.equal(photo.querySelector('img').getAttribute('src'),media.src);assert.equal(photo.querySelector('a').href,media.source);
      }
      for(const page of ['dates','study','work','housing','plan']){
        ctx.w.JSGRouteFlow.goPage(page);
        assert.equal(result.dataset.flowPage,page);assert.equal(visible(result.querySelector('.school-step-main')),false);
        assert.equal(left.parentElement,result);assert.ok(panel.closest('.next-sidebar'));
        assert.equal(form.elements.city,city);assert.equal(form.elements.school,school);
      }
    }
    ctx.w.JSGRouteFlow.goPage('school');result.querySelector('[data-next-continue]').click();assert.equal(result.dataset.flowPage,'dates');
    assert.equal(result.querySelectorAll('.next-route-panel').length,1);assert.equal(result.querySelectorAll('.school-step-main').length,1);
    assert.deepEqual(ctx.answers(),before);assert.equal(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).total,total);
    ctx.w.JSGRouteFlow.goPage('school');result.querySelector('[data-next-save]').click();await tick();assert.equal(ctx.saved.length,1);
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('school catalogue refresh keeps campus photos, comparison and selection live',async()=>{
  const ctx=await fixture(base,'ru',undefined,true);
  try{
    const result=ctx.d.querySelector('#routeResult');ctx.w.JSGRouteFlow.goPage('school');
    const oldCatalog=result.querySelector('.route-catalog');set(ctx,'#study-city','Osaka');
    assert.equal(oldCatalog.isConnected,false);
    assert.equal(result.querySelectorAll('.route-catalog').length,1);
    assert.ok(result.querySelector('.school-step-main > .route-catalog'));
    assert.equal(ctx.answers().studyPlan.confirmed,false);
    const cards=[...result.querySelectorAll('.route-catalog-card')];assert.equal(cards.length,2);
    for(const card of cards){
      const id=card.querySelector('[data-study-school]').dataset.studySchool;
      const school=ctx.w.JSGStudyPlan.schools(ctx.w.JSGGuideCatalog).find(s=>s.id===id),media=ctx.w.JSGSchoolMedia.get(school.name,'Osaka');
      assert.equal(card.querySelector('.school-card-photo img').getAttribute('src'),media.src);
      card.querySelector('[data-compare-school]').click();assert.equal(card.querySelector('[data-compare-school]').checked,true);
    }
    const comparison=result.querySelector('#schoolCompare');assert.equal(comparison.querySelectorAll('.compare-selected button').length,2);
    const details=cards[0].querySelector('details');details.open=true;
    ctx.w.JSGRouteFlow.goPage('school');assert.equal(details.open,true);assert.equal(result.querySelectorAll('.school-card-photo').length,2);
    cards[0].querySelector('[data-study-school]').click();assert.equal(result.dataset.flowPage,'dates');
    const selected=ctx.answers().studyPlan.school;assert.equal(ctx.answers().studyPlan.city,'Osaka');assert.equal(ctx.answers().studyPlan.confirmed,true);
    assert.ok(result.querySelector(':scope > .route-catalog'));
    ctx.w.JSGRouteFlow.goPage('school');assert.equal(result.querySelector('.school-card-selected [data-study-school]').dataset.studySchool,selected);
    set(ctx,'#study-city','Nagano');assert.equal(result.querySelectorAll('.route-catalog-card').length,1);
    assert.match(result.querySelector('.school-card-photo img').alt,/Nagano|Нагано/);
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('school design survives language rerenders and does not choose a school for the user',async()=>{
  const ctx=await fixture({...base,studyPlan:{...first,school:'',city:'Osaka',confirmed:false}},'ru',undefined,true);
  try{
    for(const language of ['ru','en','jp','ru']){
      ctx.w.appI18n.changeLanguage(language);await tick();ctx.w.JSGRouteFlow.goPage('school');
      const result=ctx.d.querySelector('#routeResult');
      assert.equal(result.querySelectorAll('.school-step-main').length,1);assert.equal(result.querySelectorAll('.school-step-help').length,1);
      assert.equal(result.querySelectorAll('.school-step-side > .next-route-panel').length,1);
      assert.equal(visible(result.querySelector('.school-step-main .study-plan')),true);
      assert.equal(result.querySelector('[aria-current=step][data-next-route]').dataset.nextRoute,'first');
      assert.equal(result.querySelectorAll('.school-card-selected').length,0);
      result.querySelector('[data-next-continue]').click();assert.equal(result.dataset.flowPage,'school');
      assert.equal(ctx.answers().studyPlan.confirmed,false);
      if(language!=='ru')assert.doesNotMatch(result.querySelector('.school-step-help').textContent,/[А-Яа-яЁё]/);
    }
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('final plan design reads existing totals, photos and dates and retains live controls',async()=>{
  const ctx=await fixture(base,'ru',undefined,true);
  try{
    const before=ctx.answers(),value=ctx.w.JSGJourneyPlan.calculate(before),form=ctx.d.querySelector('.study-config'),flight=form.elements.flight;
    ctx.w.JSGRouteFlow.goPage('plan');
    const result=ctx.d.querySelector('#routeResult'),summary=result.querySelector('.plan-summary');
    assert.equal(result.dataset.flowPage,'plan');assert.equal(visible(summary),true);
    assert.equal(summary.querySelectorAll('.result-path li').length,3);
    const school=ctx.w.JSGStudyPlan.schools(ctx.w.JSGGuideCatalog).find(s=>s.id===before.studyPlan.school);
    const media=ctx.w.JSGSchoolMedia.get(school.name,before.studyPlan.city);
    assert.equal(summary.querySelector('.plan-stage-photo img').getAttribute('src'),media.src);
    assert.equal(summary.querySelector('.plan-stage-photo a').href,media.source);
    const money=n=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'JPY',maximumFractionDigits:0}).format(n);
    assert.equal(summary.querySelector('.result-total dd > span').textContent,money(value.total));
    assert.ok(summary.textContent.includes('2028'));assert.ok(summary.textContent.includes('2031'));
    assert.match(summary.querySelector('.plan-stage-intention').textContent,/не трудоустройство/);
    assert.equal(result.querySelectorAll('[data-plan-detail]').length,7);
    const print=result.querySelector('[data-print-plan]');assert.ok(result.querySelector('.route-result-actions').contains(print));
    let printed=0;ctx.w.print=()=>printed++;print.click();assert.equal(printed,1);
    const expense=result.querySelector('[data-plan-detail=expenses]');expense.open=true;
    for(let i=0;i<3;i++){ctx.w.JSGRouteFlow.goPage('dates');assert.equal(visible(summary),false);assert.equal(result.querySelector('.plan-heading-note').hidden,true);ctx.w.JSGRouteFlow.goPage('plan');}
    assert.equal(result.querySelectorAll('.plan-heading-note').length,1);assert.equal(result.querySelectorAll('[data-print-plan]').length,1);
    assert.equal(expense.open,true);assert.equal(flight.form,form);assert.equal(form.elements.flight,flight);
    assert.deepEqual(ctx.answers(),before);assert.equal(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).total,value.total);
    const rawFlight=Number(flight.value)||0;set(ctx,'[name=flight]',String(rawFlight+10000));
    assert.equal(ctx.answers().studyPlan.flight,rawFlight+10000);
    assert.notEqual(summary.querySelector('.result-total dd > span').textContent,money(value.total));
    ctx.d.querySelector('[data-save-route]').click();await tick();assert.equal(ctx.saved.length,1);assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('final summary omits unselected stages and keeps missing dates and tuition explicit in every language',async()=>{
  const unknownSchool=modelRoot.JSGStudyPlan.schools(modelRoot.JSGGuideCatalog).find(s=>s.name.startsWith('KCP International'));
  for(const lang of ['ru','en','jp']){
    const ctx=await fixture({...base,city:'tokyo',studyPlan:{...first,school:unknownSchool.id,city:'Tokyo',start:'',feeMode:'manual',tuition:null,continuation:{enabled:false}},careerPlan:{enabled:false}},lang,undefined,true);
    try{
      ctx.w.JSGRouteFlow.goPage('plan');const summary=ctx.d.querySelector('.plan-summary');
      assert.equal(summary.querySelectorAll('.result-path li').length,1);
      assert.equal(summary.querySelectorAll('.plan-stage-intention').length,0);
      const value=ctx.w.JSGRouteOverview.model(ctx.answers().studyPlan,ctx.answers());
      assert.equal(value.budget.dateKnown,false);assert.equal(value.budget.tuition.status,'unknown');
      assert.ok(summary.querySelector('.result-pending').textContent.includes(ctx.w.JSGRouteLanguages.resultCopy[lang].pending));
      assert.ok(summary.querySelector('.plan-estimate-note').textContent.length>20);
      assert.equal(summary.querySelectorAll('.result-next button').length,1);
      assert.deepEqual(ctx.errors,[]);
    }finally{ctx.dom.window.close();}
  }
});

test('dates redesign keeps live controls, fee provenance and saved dates without duplicate cards',async()=>{
  const ctx=await fixture({...base,studyTarget:'college',journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.JSGRouteFlow.goPage('dates');
    const form=ctx.d.querySelector('.study-config'),months=form.elements.months,start=form.elements.start;
    const before=ctx.answers(),total=ctx.w.JSGJourneyPlan.calculate(before).total;
    const receipt=ctx.d.querySelector('.study-quick-receipt');
    assert.equal(visible(ctx.d.querySelector('.dates-cost-card')),true);
    assert.equal(visible(ctx.d.querySelector('.route-academic-calendar')),true);
    assert.equal(ctx.d.querySelector('.dates-cost-title').textContent,'Ориентировочная стоимость');
    const school=ctx.w.JSGStudyPlan.schools(ctx.w.JSGGuideCatalog).find(s=>s.id===before.studyPlan.school);
    const media=ctx.w.JSGSchoolMedia.get(school.name,before.studyPlan.city);
    assert.ok(media.src);
    assert.equal(ctx.d.querySelector('.dates-school-photo img').getAttribute('src'),media.src);
    assert.equal(ctx.d.querySelector('.dates-school-photo a').href,media.source);
    assert.equal(ctx.d.querySelector('.study-school-link').href,media.programs);
    assert.equal(receipt.querySelectorAll('details').length,0);
    assert.match(ctx.d.querySelector('.study-school-link').textContent,/Программы и условия/);
    const original=ctx.d.createElement('div');
    ctx.w.JSGTuitionEstimate.receipt(original,school,before.studyPlan.city,before.studyPlan.months,'ru',before.studyPlan);
    assert.equal(receipt.querySelector('.tuition-amount')?.textContent,original.querySelector('.tuition-amount')?.textContent);
    for(const warning of original.querySelectorAll('.tuition-important,.tuition-caution'))assert.ok(receipt.textContent.includes(warning.textContent));
    assert.equal(receipt.querySelectorAll('.dates-receipt-body a').length,0);
    for(let i=0;i<3;i++){ctx.w.JSGRouteFlow.goPage('study');assert.equal(visible(ctx.d.querySelector('.dates-cost-card')),false);ctx.w.JSGRouteFlow.goPage('dates');}
    assert.equal(ctx.d.querySelectorAll('.dates-cost-card').length,1);
    assert.equal(ctx.d.querySelectorAll('.dates-receipt-body').length,1);
    assert.equal(ctx.d.querySelectorAll('.flow-course-status').length,1);
    assert.equal(form.elements.months,months);assert.equal(form.elements.start,start);
    assert.deepEqual(ctx.answers(),before);assert.equal(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).total,total);
    set(ctx,'#study-months','24');
    assert.equal(ctx.answers().studyPlan.months,24);
    assert.match(receipt.querySelector('.dates-receipt-body').textContent,/24/);
    assert.match(ctx.d.querySelector('.route-academic-calendar').textContent,/2030/);
    set(ctx,'#study-start','2029-04');
    assert.equal(ctx.answers().studyPlan.start,'2029-04');
    assert.match(ctx.d.querySelector('.route-academic-calendar').textContent,/2031/);
    ctx.d.querySelector('[data-date-later]').click();
    assert.equal(ctx.answers().studyPlan.start,'');assert.equal(ctx.d.querySelector('.route-academic-calendar').hidden,true);
    assert.equal(visible(ctx.d.querySelector('.dates-cost-card')),true);
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('dates photo follows the selected school and campus; missing quotes are never invented',async()=>{
  const ctx=await fixture({...base,journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.JSGRouteFlow.goPage('school');
    // Use a campus present in both the current catalogue and the pending catalogue edits.
    set(ctx,'#study-city','Nagano');
    const school=ctx.w.JSGStudyPlan.schools(ctx.w.JSGGuideCatalog).find(s=>s.name==='ISI Japanese Language School');
    set(ctx,'#study-school',school.id);ctx.w.JSGRouteFlow.goPage('dates');
    assert.equal(visible(ctx.d.querySelector('.dates-cost-card')),true);
    assert.ok(ctx.d.querySelector('.dates-receipt-body h3').textContent.includes(school.name));
    assert.equal(ctx.d.querySelector('.dates-school-photo img').getAttribute('src'),ctx.w.JSGSchoolMedia.get(school.name,'Nagano').src);
    const cost=ctx.d.querySelector('.dates-cost-card'),amount=cost.querySelector('.tuition-amount').textContent;
    assert.equal(amount.replace(/[^0-9]/g,''),'905000');
    ctx.w.JSGRouteFlow.goPage('school');set(ctx,'#study-city','Kyoto');
    assert.equal(visible(cost),false);
    const genki=ctx.w.JSGStudyPlan.schools(ctx.w.JSGGuideCatalog).find(s=>s.name.includes('Genki'));
    set(ctx,'#study-school',genki.id);set(ctx,'#study-months','24');ctx.w.JSGRouteFlow.goPage('dates');
    assert.equal(cost.querySelector('.tuition-amount'),null);
    assert.match(cost.textContent,/нет надёжной суммы/);
    assert.ok(!cost.textContent.includes(amount));
    assert.equal(cost.querySelector('.dates-school-photo img').getAttribute('src'),ctx.w.JSGSchoolMedia.get(genki.name,'Kyoto').src);
    assert.equal(cost.querySelector('.study-school-link').href,ctx.w.JSGSchoolMedia.get(genki.name,'Kyoto').programs);
    assert.equal(cost.querySelectorAll('details').length,0);
    for(const [lang,title]of [['en','Estimated tuition'],['jp','学費の目安'],['ru','Ориентировочная стоимость']]){
      ctx.w.appI18n.changeLanguage(lang);await tick();ctx.w.JSGRouteFlow.goPage('dates');
      assert.equal(ctx.d.querySelector('.dates-cost-title').textContent,title);
      assert.equal(ctx.d.querySelectorAll('.dates-cost-card').length,1);
    }
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('dates layout has scoped responsive styles, keeps controls visible and loads local artwork',async()=>{
  const ctx=await fixture({...base,journeyPlan:{}},'ru',undefined,true);
  try{
    for(const file of ['study-plan','personal-route','route-flow','journey-housing','journey-dates','journey-next']){
      const style=ctx.d.createElement('style');style.textContent=await read(`assets/css/${file}.css`);ctx.d.head.append(style);
    }
    ctx.w.JSGRouteFlow.goPage('dates');
    for(const selector of ['#study-months','#study-start','.dates-cost-card','.dates-receipt-body','.housing-answers > summary']){
      let el=ctx.d.querySelector(selector);assert.equal(visible(el),true,selector);
      for(;el&&el!==ctx.d.body;el=el.parentElement)assert.notEqual(ctx.w.getComputedStyle(el).display,'none',`${selector}: ${el.className}`);
    }
    assert.equal(ctx.w.getComputedStyle(ctx.d.querySelector('.next-left')).display,'block');
    assert.equal(ctx.w.getComputedStyle(ctx.d.querySelector('.study-config > fieldset')).display,'contents');
    for(const photo of ctx.w.JSGSchoolMedia.records.filter(record=>record.src))assert.ok((await readFile(new URL(`../${photo.src}`,import.meta.url))).length>0);
    const css=await read('assets/css/journey-dates.css');
    const photoStyle=ctx.w.getComputedStyle(ctx.d.querySelector('.dates-school-photo img'));
    assert.equal(photoStyle.objectFit,'cover');
    assert.equal(photoStyle.backgroundColor,'rgba(0, 0, 0, 0)');
    assert.equal(photoStyle.borderRadius,'14px');
    assert.match(css,/@media\(max-width:650px\)/);assert.match(css,/@media print/);assert.match(css,/data-theme="light"/);assert.match(css,/:focus-visible/);
    for(const asset of ['journey-calendar','journey-fees'])assert.match(await read(`assets/images/ui/${asset}.svg`),/<svg/);
    ctx.w.JSGRouteFlow.goPage('study');assert.equal(visible(ctx.d.querySelector('.dates-cost-card')),false);
    ctx.w.JSGRouteFlow.goPage('work');assert.equal(visible(ctx.d.querySelector('.dates-cost-card')),false);
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('school photos do not reuse a different campus, hide on image failure, and keep programme links',async()=>{
  const ctx=await fixture({...base,journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.JSGRouteFlow.goPage('dates');
    assert.equal(ctx.w.JSGSchoolMedia.get('Kyoto Minsai Japanese Language School','Tokyo'),null);
    assert.equal(ctx.w.JSGSchoolMedia.get('Unknown school','Kyoto'),null);
    const image=ctx.d.querySelector('.dates-school-photo img');
    image.dispatchEvent(new ctx.w.Event('error'));
    assert.equal(visible(ctx.d.querySelector('.dates-school-photo')),false);
    assert.equal(ctx.d.querySelector('.study-quick-receipt').classList.contains('dates-has-art'),false);
    assert.equal(visible(ctx.d.querySelector('.study-school-link')),true);
    const actual=ctx.w.JSGSchoolMedia;
    ctx.w.JSGSchoolMedia={get:()=>null};ctx.w.JSGRouteFlow.goPage('dates');
    assert.equal(ctx.d.querySelector('.dates-school-photo'),null);
    assert.equal(ctx.d.querySelector('.dates-city-art'),null);
    assert.equal(visible(ctx.d.querySelector('.study-school-link')),true);
    ctx.w.JSGSchoolMedia=actual;ctx.w.JSGRouteFlow.goPage('dates');
    assert.equal(visible(ctx.d.querySelector('.dates-school-photo')),true);
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('next-study footer shows only the selected official site and estimate note, without manual cost controls',async()=>{
  const ctx=await fixture({...base,journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.JSGRouteFlow.go(2);
    const before=ctx.answers(),total=ctx.w.JSGJourneyPlan.calculate(before).total;
    const checkContact=schoolId=>{
      const school=ctx.w.JSGStudyPlan.schools(ctx.w.JSGGuideCatalog).find(item=>item.id===schoolId);
      const card=ctx.d.querySelector('.continuation-contact'),link=card.querySelector('a');
      assert.equal(visible(card),true);assert.equal(card.querySelectorAll('a').length,1);
      assert.equal(link.href,new URL(school.url).href);assert.ok(link.textContent.includes(school.name));
      assert.equal(link.target,'_blank');assert.equal(link.rel,'noopener noreferrer');
      assert.equal(card.children.length,2);assert.equal(card.querySelectorAll('details,input,select,button').length,0);
      assert.equal(visible(ctx.d.querySelector('.continuation-costs')),false);
      assert.equal(visible(ctx.d.querySelector('.continuation-result')),false);
    };
    checkContact('college-0');assert.match(ctx.d.querySelector('.continuation-contact p').textContent,/примерная.*уточняйте/);
    for(const input of ctx.d.querySelectorAll('.continuation-costs input'))assert.equal(input.disabled,true);
    assert.equal(visible(ctx.d.querySelector('[data-housing-confirm-extras]')),false);
    assert.deepEqual(ctx.answers(),before);assert.equal(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).total,total);
    set(ctx,'[name=continuation-city]','Tokyo');
    assert.equal(visible(ctx.d.querySelector('.continuation-contact')),false,'no old school link after clearing a selection');
    assert.equal(ctx.d.querySelector('.continuation-contact a'),null);
    set(ctx,'[name=continuation-school]','college-1');checkContact('college-1');
    set(ctx,'[name=continuation-type]','university');set(ctx,'[name=continuation-city]','Kyoto');
    set(ctx,'[name=continuation-school]','university-12');checkContact('university-12');
    assert.equal(ctx.answers().studyPlan.continuation.months,48);
    // Removed manual inputs cannot mutate saved values or block validation.
    const stored=ctx.answers().studyPlan.continuation.fullTuition;
    set(ctx,'[name=continuation-fullTuition]','-1');assert.equal(ctx.answers().studyPlan.continuation.fullTuition,stored);
    set(ctx,'[name=continuation-start]','2020-01');
    assert.equal(visible(ctx.d.querySelector('.continuation-result')),true);assert.match(ctx.d.querySelector('.continuation-result').textContent,/пересекаются/);
    ctx.d.querySelector('[data-continuation-april]').click();checkContact('university-12');
    ctx.d.querySelector('[name=continuation-enabled]').click();assert.equal(visible(ctx.d.querySelector('.continuation-contact')),false);
    ctx.d.querySelector('[data-next-choice=study]').click();checkContact('university-12');
    ctx.w.JSGRouteFlow.goPage('housing');assert.equal(ctx.d.querySelector('#routeResult').dataset.flowStage,'4');
    ctx.w.JSGRouteFlow.goPage('plan');assert.equal(ctx.d.querySelector('#routeResult').dataset.flowStage,'5');
    ctx.d.querySelector('[data-save-route]').click();await tick();assert.equal(ctx.saved.length,1);
    for(const [language,word]of [['en','estimate'],['jp','概算'],['ru','примерная']]){
      ctx.w.appI18n.changeLanguage(language);await tick();ctx.w.JSGRouteFlow.go(2);checkContact('university-12');
      assert.ok(ctx.d.querySelector('.continuation-contact p').textContent.includes(word));
    }
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('main next-step panels are static and work explanations are direct guide links',async()=>{
  const ctx=await fixture({...base,journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.JSGRouteFlow.go(2);
    const before=ctx.answers(),total=ctx.w.JSGJourneyPlan.calculate(before).total;
    const panels=['.next-study-panel','#study-career'];
    for(const selector of panels){
      ctx.w.JSGRouteFlow.goPage(selector==='#study-career'?'work':'study');
      const panel=ctx.d.querySelector(selector),heading=panel.querySelector(':scope > .next-panel-heading');
      assert.equal(panel.tagName,'SECTION',selector);
      assert.equal(panel.querySelector(':scope > summary'),null);
      assert.ok(heading);assert.equal(heading.tabIndex,-1);assert.equal(heading.getAttribute('role'),null);
      heading.click();heading.dispatchEvent(new ctx.w.KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
      assert.equal(panel.hasAttribute('open'),false);assert.equal(visible(panel),true);
    }
    const links=ctx.d.querySelector('.next-work-links');assert.equal(links.tagName,'NAV');
    const checkLinks=()=>{
      assert.equal(ctx.d.querySelectorAll('.next-work-links').length,1);
      const nav=ctx.d.querySelector('.next-work-links');assert.ok(nav.getAttribute('aria-label'));
      assert.equal(nav.querySelectorAll('details,summary,button,input,select').length,0);
      assert.equal(nav.children.length,3);
      assert.deepEqual(Array.from(nav.querySelectorAll('a'),link=>link.getAttribute('href')),['guide.html#visa-work','guide.html#after-school','guide.html#job-search']);
      for(const link of nav.querySelectorAll('a')){assert.equal(link.target,'_blank');assert.equal(link.rel,'noopener noreferrer');assert.equal(link.hasAttribute('aria-expanded'),false);}
      for(const selector of ['.next-work-more','.career-choices','.career-context','.career-guide-details'])assert.equal(ctx.d.querySelector(selector),null);
    };
    checkLinks();
    assert.equal(ctx.d.querySelector('.housing-answers').tagName,'DETAILS','My answers remains collapsible');
    links.addEventListener('click',event=>event.preventDefault());
    for(const link of links.querySelectorAll('a'))link.click();
    assert.deepEqual(ctx.answers(),before);assert.equal(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).total,total);
    assert.equal(visible(ctx.d.querySelector('.continuation-costs')),false);
    assert.equal(ctx.d.querySelector('[name=continuation-fullTuition]').disabled,true);
    ctx.w.JSGRouteFlow.goPage('study');
    ctx.d.querySelector('[name=continuation-enabled]').click();assert.equal(ctx.answers().studyPlan.continuation.enabled,false);
    assert.equal(visible(ctx.d.querySelector('.next-study-panel')),true);
    ctx.d.querySelector('[data-next-choice=study]').click();assert.equal(ctx.answers().studyPlan.continuation.enabled,true);
    ctx.w.JSGRouteFlow.goPage('work');
    ctx.d.querySelector('[data-career-enabled]').click();assert.equal(ctx.answers().careerPlan.enabled,false);
    assert.equal(visible(ctx.d.querySelector('#study-career')),true);
    assert.equal(visible(links),false);
    ctx.d.querySelector('[data-next-choice=work]').click();assert.equal(ctx.answers().careerPlan.enabled,true);
    assert.equal(visible(links),true);checkLinks();
    // External guide navigation does not change the route or block the next step.
    ctx.w.JSGRouteFlow.goPage('housing');assert.equal(ctx.d.querySelector('#routeResult').dataset.flowStage,'4');
    for(const lang of ['en','jp','ru']){
      ctx.w.appI18n.changeLanguage(lang);await tick();ctx.w.JSGRouteFlow.go(2);
      for(const selector of panels){assert.equal(ctx.d.querySelectorAll(selector).length,1);assert.equal(ctx.d.querySelector(selector).tagName,'SECTION');}
      checkLinks();if(lang!=='ru')assert.doesNotMatch(ctx.d.querySelector('.next-work-links').textContent,/[А-Яа-яЁё]/);
    }
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('collapsing next-step sections keeps the left stack independent of the tall route sidebar',async()=>{
  const ctx=await fixture({...base,journeyPlan:{}},'ru',undefined,true);
  try{
    for(const file of ['route-flow','journey-housing','journey-school','journey-next']){
      const style=ctx.d.createElement('style');style.textContent=await read(`assets/css/${file}.css`);ctx.d.head.append(style);
    }
    ctx.w.JSGRouteFlow.go(2);
    const left=ctx.d.querySelector('.next-left');
    assert.ok(left,'headings, answers and forms need one natural-flow left column');
    const shared=['.flow-heading','.flow-hint','.flow-status','.housing-answers'];
    for(const selector of [...shared,'.next-main','.next-cities'])assert.equal(ctx.d.querySelector(selector).parentElement,left,selector);
    assert.equal(left.parentElement,ctx.d.querySelector('#routeResult'));
    assert.equal(ctx.d.querySelector('.next-cities').previousElementSibling,ctx.d.querySelector('.next-work-main'));
    assert.equal(ctx.d.querySelector('.next-inspiration'),null);
    assert.equal(ctx.w.getComputedStyle(left).display,'block');
    assert.equal(ctx.w.getComputedStyle(left).alignSelf,'start');
    assert.equal(ctx.w.getComputedStyle(ctx.d.querySelector('.next-sidebar')).gridArea,'2 / 2');
    assert.equal(ctx.w.getComputedStyle(ctx.d.querySelector('#routeResult')).gridTemplateRows,'auto auto auto');
    const before=ctx.answers(),budget=ctx.w.JSGJourneyPlan.calculate(before).total;
    const sections=['.housing-answers','.journey-profession details'];
    for(const open of [false,true,false,true]){
      for(const selector of sections){const detail=ctx.d.querySelector(selector);detail.open=open;detail.dispatchEvent(new ctx.w.Event('toggle'));}
      await tick();
      for(const selector of [...shared,'.next-main','.next-cities']){
        const element=ctx.d.querySelector(selector);assert.equal(element.parentElement,left);
        assert.equal(ctx.w.getComputedStyle(element).gridArea,'','children must not share grid rows with the sidebar');
      }
      assert.equal(ctx.w.getComputedStyle(left).display,'block');
      assert.deepEqual(ctx.answers(),before);assert.equal(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).total,budget);
    }
    ctx.d.querySelector('.next-sidebar [data-work-field=undecided]').click();
    ctx.w.JSGRouteFlow.goPage('housing');
    assert.match(ctx.d.querySelector('.flow-status').textContent,/сферу/);
    assert.equal(ctx.d.querySelector('.flow-status').parentElement,left);
    ctx.d.querySelector('.housing-answers').open=false;
    assert.equal(ctx.w.getComputedStyle(left).display,'block');
    ctx.d.querySelector('.next-sidebar [data-work-field=software]').click();
    ctx.d.querySelector('.next-sidebar [data-work-specialty=embedded]').click();
    // Shared heading and answers remain available outside the redesigned step.
    for(const stage of [0,1,4,5]){
      ctx.w.JSGRouteFlow.go(stage);
      assert.equal(ctx.w.getComputedStyle(left).display,'contents');
      for(const selector of shared)assert.equal(ctx.d.querySelector(selector).closest('[hidden],.flow-off'),null);
      assert.equal(ctx.w.getComputedStyle(ctx.d.querySelector('.next-main')).display,'none');
      assert.equal(ctx.w.getComputedStyle(ctx.d.querySelector('.next-cities')).display,'none');
    }
    ctx.w.JSGRouteFlow.go(2);assert.equal(ctx.w.getComputedStyle(left).display,'block');
    for(const lang of ['en','jp','ru']){
      ctx.w.appI18n.changeLanguage(lang);await tick();
      assert.equal(ctx.d.querySelectorAll('.next-left').length,1);
      assert.equal(ctx.d.querySelector('.next-inspiration'),null);
      assert.equal(ctx.d.querySelector('.next-cities').parentElement,ctx.d.querySelector('.next-left'));
      for(const selector of shared)assert.equal(ctx.d.querySelectorAll(selector).length,1);
    }
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('step-three panels remain CSS-visible outside the hidden first-study container',async()=>{
  const ctx=await fixture({...base,journeyPlan:{}},'ru',undefined,true);
  try{
    // DOM existence alone missed a real regression: .study-plan is hidden on
    // step 3, and originally still contained the entire redesigned next step.
    for(const file of ['route-flow','journey-housing','journey-next']){
      const style=ctx.d.createElement('style');style.textContent=await read(`assets/css/${file}.css`);ctx.d.head.append(style);
    }
    const cssVisible=selector=>{
      const element=ctx.d.querySelector(selector);assert.ok(element,selector);
      assert.ok(visible(element),`${selector}: hidden attribute, flow stage or closed details`);
      for(let node=element;node;node=node.parentElement){
        const css=ctx.w.getComputedStyle(node);
        assert.notEqual(css.display,'none',`${selector} hidden by ${node.className}`);
        assert.notEqual(css.visibility,'hidden',`${selector} invisible under ${node.className}`);
      }
    };
    const before=ctx.answers(),budget=ctx.w.JSGJourneyPlan.calculate(before).total;
    ctx.w.JSGRouteFlow.go(2);
    for(const selector of ['.next-study-main','.next-choices','[name=continuation-school]','.next-sidebar','.next-timeline'])cssVisible(selector);
    for(const selector of ['.next-work-main','.next-sidebar [data-work-field=software]','.next-cities'])assert.equal(visible(ctx.d.querySelector(selector)),false,selector);
    ctx.w.JSGRouteFlow.goPage('work');
    for(const selector of ['.next-work-main','#study-career','.next-sidebar','.next-timeline','.next-sidebar [data-work-field=software]','.next-cities [data-work-pick=kanagawa]'])cssVisible(selector);
    assert.equal(visible(ctx.d.querySelector('.next-study-main')),false);
    assert.equal(ctx.d.querySelector('.flow-future').parentElement,ctx.d.querySelector('#routeResult'));
    assert.equal(ctx.w.getComputedStyle(ctx.d.querySelector('#routeResult > .study-plan')).display,'none');
    ctx.w.JSGRouteFlow.goPage('housing');
    assert.equal(ctx.d.querySelector('#routeResult').dataset.flowStage,'4');cssVisible('.journey-auto-housing');
    assert.equal(ctx.w.getComputedStyle(ctx.d.querySelector('.flow-future')).display,'none');
    ctx.w.JSGRouteFlow.goPage('plan');cssVisible('#route-overview');
    ctx.w.JSGRouteFlow.go(2);cssVisible('.next-main');cssVisible('.next-sidebar');
    assert.deepEqual(ctx.answers(),before);assert.equal(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).total,budget);
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('step-three design renders one real picker, a live itinerary and cities without changing study choices',async()=>{
  const ctx=await fixture({...base,journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.JSGRouteFlow.go(2);
    const result=ctx.d.querySelector('#routeResult'),timeline=()=>ctx.d.querySelector('.next-timeline');
    assert.equal(result.dataset.flowStage,'2');
    assert.ok(result.classList.contains('journey-next-design'));
    assert.equal(ctx.d.querySelectorAll('[data-work-field=software]').length,1);
    assert.ok(ctx.d.querySelector('.next-sidebar [data-work-field=software]'));
    assert.ok(ctx.d.querySelector('.next-cities [data-work-pick=kanagawa]'));
    assert.equal(ctx.d.querySelector('[data-next-choice=study]').getAttribute('aria-pressed'),'true');
    assert.equal(ctx.d.querySelector('[data-next-choice=work]').getAttribute('aria-pressed'),'true');
    assert.deepEqual(Array.from(timeline().children,n=>n.dataset.nextRoute),['first','second','work','housing','plan']);
    const items=ctx.w.JSGJourneyPlan.itinerary(ctx.answers());
    for(const item of items){
      const row=timeline().querySelector(`[data-next-route=${item.key}]`);assert.ok(row);
      if(item.type!=='work')assert.ok(row.textContent.includes(item.title));
      assert.match(row.textContent,new RegExp(item.start.slice(0,4)));
    }
    const before=ctx.answers().studyPlan;
    ctx.d.querySelector('.next-cities [data-work-pick=kanagawa]').click();
    assert.equal(ctx.answers().careerPlan.city,'yokohama');assert.deepEqual(ctx.answers().studyPlan,before);
    assert.match(timeline().querySelector('[data-next-route=work]').textContent,/Йокогама/);
    ctx.d.querySelector('.next-sidebar [data-work-specialty=web]').click();
    assert.equal(ctx.d.querySelectorAll('.next-cities .wr-grid > .wr-card').length,3);
    assert.equal(ctx.d.querySelectorAll('.next-sidebar [data-work-field=software]').length,1);
    set(ctx,'[name=continuation-type]','university');
    set(ctx,'[name=continuation-city]','Kyoto');set(ctx,'[name=continuation-school]','university-12');
    assert.match(timeline().querySelector('[data-next-route=second]').textContent,/48 мес/);
    assert.match(timeline().querySelector('[data-next-route=work]').textContent,/2033/);
    assert.equal(ctx.d.querySelectorAll('.journey-path').length,1);
    ctx.w.JSGRouteFlow.goPage('housing');assert.equal(result.dataset.flowStage,'4');
    assert.equal(visible(ctx.d.querySelector('.next-sidebar')),false);
    assert.equal(visible(ctx.d.querySelector('.journey-auto-housing')),true);
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('split study and work pages navigate independently, highlight the current page and preserve the route',async()=>{
  const ctx=await fixture({...base,journeyPlan:{}},'ru',undefined,true);
  try{
    const current=key=>{
      const rows=ctx.d.querySelectorAll('.next-timeline [aria-current="step"]');
      assert.equal(rows.length,1);assert.equal(rows[0].dataset.nextRoute,key);
      assert.equal(ctx.d.querySelectorAll('.next-current-label').length,1);
    };
    const page=name=>{ctx.w.JSGRouteFlow.goPage(name);assert.equal(ctx.d.querySelector('#routeResult').dataset.flowPage,name);};
    assert.deepEqual(Array.from(ctx.d.querySelectorAll('.flow-step-label'),el=>el.textContent),['Учебное заведение','Сроки учёбы','Учёба','Работа','Жильё и переезды','Мой план']);
    const before=ctx.answers(),budget=ctx.w.JSGJourneyPlan.calculate(before).total;
    page('study');current('second');
    assert.equal(ctx.d.querySelector('[data-flow-target=study]').getAttribute('aria-label'),'3. Учёба');
    assert.equal(ctx.d.querySelector('[data-flow-target=work]').getAttribute('aria-label'),'4. Работа');
    assert.equal(visible(ctx.d.querySelector('[name=continuation-school]')),true);
    for(const selector of ['#study-career','.journey-profession','.next-work-links','.next-sidebar [data-work-field]','.next-cities'])assert.equal(visible(ctx.d.querySelector(selector)),false,selector);
    ctx.d.querySelector('[data-next-continue]').click();assert.equal(ctx.d.querySelector('#routeResult').dataset.flowPage,'work');current('work');
    for(const selector of ['#study-career','.journey-profession','.next-work-links','.next-sidebar [data-work-field]','.next-cities'])assert.equal(visible(ctx.d.querySelector(selector)),true,selector);
    assert.equal(visible(ctx.d.querySelector('[name=continuation-school]')),false);
    ctx.d.querySelector('[data-flow-back]').click();current('second');assert.equal(ctx.d.querySelector('#routeResult').dataset.flowPage,'study');
    ctx.d.querySelector('[data-flow-next]').click();current('work');
    assert.equal(ctx.d.querySelectorAll('[data-work-field=software]').length,1);
    assert.deepEqual(ctx.answers(),before);assert.equal(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).total,budget);
    ctx.d.querySelector('[data-next-continue]').click();assert.equal(ctx.d.querySelector('#routeResult').dataset.flowPage,'housing');current('housing');
    ctx.d.querySelector('[data-flow-next]').click();assert.equal(ctx.d.querySelector('#routeResult').dataset.flowPage,'plan');current('plan');
    ctx.d.querySelector('[data-overview-edit=career]').click();current('work');
    page('plan');ctx.d.querySelector('[data-overview-edit=second]').click();current('second');
    page('work');ctx.d.querySelector('[data-next-save]').click();await tick();assert.equal(ctx.saved.length,1);
    const restored=await fixture(ctx.saved[0].metadata.answers,'ru',undefined,true);
    try{restored.w.JSGRouteFlow.goPage('work');assert.equal(restored.d.querySelector('#routeResult').dataset.flowPage,'work');assert.equal(restored.w.JSGJourneyPlan.calculate(restored.answers()).total,budget);assert.deepEqual(restored.answers().studyPlan,ctx.answers().studyPlan);}finally{restored.dom.window.close();}
    for(const [language,studyTitle,workTitle]of [['en','Study','Work'],['jp','進学','就職'],['ru','Учёба','Работа']]){
      ctx.w.appI18n.changeLanguage(language);await tick();current('work');
      assert.equal(ctx.d.querySelector('[data-flow-target=study] .flow-step-label').textContent,studyTitle);
      assert.equal(ctx.d.querySelector('[data-flow-target=work] .flow-step-label').textContent,workTitle);
      if(language!=='ru')assert.doesNotMatch(ctx.d.querySelector('.next-current-label').textContent,/[А-Яа-яЁё]/);
    }
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('split pages validate only the completed stage and allow skipping optional study and work',async()=>{
  const ctx=await fixture({...base,studyPlan:{...first,continuation:{enabled:false}},careerPlan:{enabled:true,workTarget:'company',regions:{field:'undecided'}},journeyPlan:{}},'ru',undefined,true);
  try{
    const page=()=>ctx.d.querySelector('#routeResult').dataset.flowPage;
    const next=()=>ctx.d.querySelector('[data-next-continue]').click();
    ctx.w.JSGRouteFlow.goPage('study');next();
    assert.equal(page(),'work','an incomplete work choice must not block leaving study');
    next();assert.equal(page(),'work');assert.equal(ctx.d.activeElement,ctx.d.querySelector('[data-work-field=undecided]'));
    ctx.d.querySelector('[data-work-field=software]').click();
    ctx.d.querySelector('[data-flow-back]').click();assert.equal(page(),'study');
    ctx.d.querySelector('[data-next-choice=study]').click();next();
    assert.equal(page(),'study');assert.equal(ctx.d.activeElement,ctx.d.querySelector('[name=continuation-school]'));
    ctx.d.querySelector('[name=continuation-enabled]').click();next();assert.equal(page(),'work');
    ctx.d.querySelector('[data-career-enabled]').click();next();assert.equal(page(),'housing');
    assert.equal(ctx.d.querySelectorAll('.journey-auto-housing .journey-housing-card').length,1);
    assert.equal(ctx.w.JSGJourneyPlan.itinerary(ctx.answers()).length,1);
    ctx.d.querySelector('[data-flow-back]').click();assert.equal(page(),'work');
    assert.equal(ctx.d.querySelector('[data-career-enabled]').checked,false);
    assert.equal(ctx.d.querySelector('.next-timeline [aria-current=step]').dataset.nextRoute,'work');
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('next-stage selectors are additive and validation focuses the visible portal field',async()=>{
  const ctx=await fixture({...base,studyPlan:{...first,continuation:{enabled:false}},careerPlan:{enabled:false},journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.JSGRouteFlow.go(2);
    assert.equal(ctx.d.querySelector('.next-cities').hidden,true);
    assert.equal(ctx.d.querySelector('.next-timeline [data-next-route=second]'),null);
    ctx.w.JSGRouteFlow.goPage('work');
    ctx.d.querySelector('[data-next-choice=work]').click();
    assert.equal(ctx.answers().careerPlan.enabled,true);assert.equal(ctx.d.querySelector('.next-cities').hidden,false);
    ctx.w.JSGRouteFlow.goPage('housing');
    assert.equal(ctx.d.querySelector('#routeResult').dataset.flowStage,'3');
    assert.equal(ctx.d.activeElement,ctx.d.querySelector('.next-sidebar [data-work-field=undecided]'));
    ctx.d.querySelector('.next-sidebar [data-work-field=software]').click();
    ctx.w.JSGRouteFlow.goPage('study');
    ctx.d.querySelector('[data-next-choice=study]').click();
    assert.equal(ctx.answers().careerPlan.enabled,true);assert.equal(ctx.answers().studyPlan.continuation.enabled,true);
    ctx.w.JSGRouteFlow.goPage('housing');
    assert.equal(ctx.d.activeElement,ctx.d.querySelector('[name=continuation-school]'));
    assert.equal(ctx.d.querySelector('#routeResult').dataset.flowStage,'2');
    ctx.d.querySelector('[name=continuation-enabled]').click();ctx.d.querySelector('[data-career-enabled]').click();
    assert.equal(ctx.d.querySelector('.next-cities').hidden,true);
    assert.match(ctx.d.querySelector('.next-timeline [data-next-route=work]').textContent,/можно пропустить/);
    assert.equal(ctx.d.querySelector('.next-timeline [data-next-route=second]'),null);
    ctx.w.JSGRouteFlow.goPage('housing');assert.equal(ctx.d.querySelector('#routeResult').dataset.flowStage,'4');
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('sidebar save uses the existing account action, locks both portal sections and shows the result',async()=>{
  let finish;const pending=new Promise(resolve=>{finish=resolve;});
  const ctx=await fixture({...base,journeyPlan:{}},'ru',()=>pending,true);
  try{
    ctx.w.JSGRouteFlow.goPage('work');ctx.d.querySelector('[data-next-save]').click();await tick();
    assert.equal(ctx.saved.length,1);
    for(const selector of ['[data-next-save]','[data-next-continue]','[data-next-choice=study]','.next-cities [data-work-pick]'])assert.equal(ctx.d.querySelector(selector).disabled,true,selector);
    assert.equal(ctx.d.querySelector('.next-sidebar [data-work-field]').closest('fieldset').disabled,true);
    assert.match(ctx.d.querySelector('[data-next-save]').textContent,/Сохраняем/);
    finish(true);await tick();
    assert.equal(ctx.d.querySelector('[data-next-save]').disabled,true);
    assert.match(ctx.d.querySelector('[data-next-save]').textContent,/План сохранён/);
    assert.equal(ctx.d.querySelector('.next-login').hidden,false);
    assert.match(ctx.d.querySelector('.next-login').href,/account.html\?route=study/);
    assert.ok(ctx.d.querySelector('.next-save-status').textContent.length>10);
    ctx.d.querySelector('.next-sidebar [data-work-specialty=web]').click();
    assert.equal(ctx.d.querySelector('[data-next-save]').disabled,false);
    assert.deepEqual(ctx.errors,[]);
  }finally{finish(false);ctx.dom.window.close();}
});

test('portal city cards preserve currency tools, comparison state and clean unmount on language changes',async()=>{
  const ctx=await fixture({...base,journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.fetch=async()=>({ok:true,json:async()=>({base:'JPY',rates:{USD:{rate:0.006,date:'2026-10-21'}},stale:false})});
    runInContext(await read('assets/js/visitor-tools.js'),ctx.dom.getInternalVMContext());ctx.w.JSGRouteFlow.goPage('work');
    const checkboxes=ctx.d.querySelectorAll('.next-cities .wr-compare input');checkboxes[0].click();checkboxes[1].click();
    assert.equal(ctx.d.querySelectorAll('.next-cities .wr-comparison .wr-card').length,2);
    ctx.d.querySelector('.next-cities [data-work-pick=kanagawa]').click();
    assert.equal(ctx.d.querySelectorAll('.next-cities .wr-comparison .wr-card').length,2,'a city update must retain React comparison state');
    ctx.d.querySelector('.next-sidebar [data-work-specialty=web]').click();
    const card=ctx.d.querySelector('.next-cities [data-work-region=tokyo] .wr-card-details');card.open=true;
    const button=card.querySelector('.visitor-price');button.click();
    assert.equal(ctx.d.querySelector('#currencyConverter').open,true);ctx.d.querySelector('.visitor-close').click();
    for(const language of ['en','jp','ru']){
      ctx.w.appI18n.changeLanguage(language);await tick();
      assert.equal(ctx.d.querySelectorAll('.next-sidebar').length,1);
      assert.equal(ctx.d.querySelectorAll('.next-cities').length,1);
      assert.equal(ctx.d.querySelectorAll('[data-work-field=software]').length,1);
      if(language!=='ru')assert.doesNotMatch(ctx.d.querySelector('.next-route-panel').textContent,/[А-Яа-яЁё]/);
    }
    assert.equal(ctx.d.querySelector('.next-cities .visitor-term'),null);
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('sidebar does not claim an account save when sign-in is required',async()=>{
  const ctx=await fixture({...base,journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.JapanStartAccount.ready=Promise.resolve(false);ctx.w.JSGRouteFlow.goPage('work');
    ctx.d.querySelector('[data-next-save]').click();await tick();
    assert.equal(ctx.saved.length,0);
    assert.equal(ctx.d.querySelector('[data-next-save]').disabled,false);
    assert.match(ctx.d.querySelector('.next-save-status').textContent,/Войди/);
    assert.equal(ctx.d.querySelector('.next-login').hidden,false);
    assert.match(ctx.d.querySelector('.next-login').href,/account.html\?continue=route/);
    assert.doesNotMatch(ctx.d.querySelector('[data-next-save]').textContent,/План сохранён/);
  }finally{ctx.dom.window.close();}
});

test('direct university and undated routes do not invent further study or dates in the sidebar',async()=>{
  const ctx=await fixture({...base,japanese:'n2',languagePath:'skip',studyTarget:'university',studyPlan:{...first,school:'university-12',months:48,start:'',continuation:{enabled:false}},careerPlan:{enabled:false},journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.JSGRouteFlow.go(2);assert.equal(ctx.d.querySelector('[data-next-choice=study]').hidden,true);
    assert.equal(ctx.d.querySelector('.next-timeline [data-next-route=second]'),null);
    assert.match(ctx.d.querySelector('.next-timeline [data-next-route=work]').textContent,/можно пропустить/);
    assert.doesNotMatch(ctx.d.querySelector('.next-timeline [data-next-route=work]').textContent,/Ориентир старта/);
    assert.match(ctx.d.querySelector('.next-timeline [data-next-route=first]').textContent,/Нужно уточнить/);
    ctx.w.JSGRouteFlow.goPage('housing');assert.equal(ctx.d.querySelector('#routeResult').dataset.flowStage,'4');
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});
test('Osaka dormitory uses a labelled 40000 planning proxy instead of an ISI quote, including saved routes',async()=>{
  const answers={...base,city:'osaka',studyPlan:{...first,school:'language-0',city:'Osaka',months:24,rent:100000,continuation:{enabled:false}},careerPlan:{enabled:false},journeyPlan:{first:{housing:'dorm'}}};
  const ctx=await fixture(answers,'ru',undefined,true);
  try{
    ctx.w.JSGRouteFlow.goPage('housing');
    const stage=ctx.w.JSGJourneyPlan.calculate(ctx.answers()).housing[0];
    assert.equal(stage.rent,40000);assert.equal(stage.monthly,49000);
    assert.equal(stage.setup,105000);assert.equal(stage.upfront,154000);assert.equal(stage.total,1281000);
    assert.equal(stage.example,false);assert.equal(stage.rentBasis,'osaka-dorm-plan');
    assert.equal(stage.source,ctx.w.JSGHousingData.statisticsUrl);assert.equal(stage.checked,'2026-10-22');
    const card=()=>ctx.d.querySelector('.journey-auto-housing [data-housing-stage=first]');
    assert.equal(card().querySelector('[data-housing-cost=rent] button').dataset.yen,'40000');
    assert.match(card().querySelector('[data-housing-rent-note]').textContent,/плановый ориентир, не тариф/);
    assert.match(card().querySelector('.housing-stage-source').textContent,/не статистическая средняя/);
    assert.equal(ctx.w.JSGHousingData.get('Osaka','ISI Japanese Language School').examples.find(e=>e.type==='dorm').low,100000,'the real operator example must not be falsified');
    const compute=(city,type='dorm',school)=>ctx.w.JSGJourneyHousing.stage({key:'first',city,type,school,months:24,start:'2028-04'});
    assert.equal(compute('Osaka').rent,40000);
    const isi={name:'ISI Japanese Language School'};
    for(const [city,rent]of [['Tokyo',55000],['Kyoto',53000],['Nagano',32000]]){const h=compute(city,'dorm',isi);assert.equal(h.rent,rent);assert.equal(h.example,true);assert.equal(h.rentBasis,'');}
    assert.equal(compute('Osaka','apartment',isi).rent,64000);assert.equal(compute('Osaka','share',isi).rent,48000);
    for(const language of ['en','jp','ru']){ctx.w.appI18n.changeLanguage(language);assert.ok(card().querySelector('[data-housing-rent-note]'));assert.equal(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).housing[0].rent,40000);}
    set(ctx,'[data-housing-type=first]','apartment');assert.equal(card().querySelector('[data-housing-rent-note]'),null);
    set(ctx,'[data-housing-type=first]','dorm');ctx.w.JSGRouteFlow.goPage('plan');ctx.d.querySelector('[data-save-route]').click();await tick();
    assert.equal(ctx.saved.length,1);
    const restored=await fixture(ctx.saved[0].metadata.answers,'ru',undefined,true);
    try{assert.equal(restored.w.JSGJourneyPlan.calculate(restored.answers()).housing[0].total,1281000);}finally{restored.dom.window.close();}
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});
test('sakura housing presents derived amounts in two columns and converts the current amount without duplicate controls',async()=>{
  const ctx=await fixture({...base,journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.fetch=async()=>({ok:true,json:async()=>({base:'JPY',rates:{USD:{rate:0.006,date:'2026-10-21'}},stale:false})});
    runInContext(await read('assets/js/visitor-tools.js'),ctx.dom.getInternalVMContext());
    ctx.w.JSGRouteFlow.goPage('housing');
    const host=ctx.d.querySelector('.journey-auto-housing'),before=ctx.w.JSGJourneyPlan.calculate(ctx.answers());
    assert.equal(host.querySelectorAll('.housing-stage-header').length,3);
    assert.deepEqual(Array.from(host.querySelectorAll('.housing-stage-number'),n=>n.textContent),['01','02','03']);
    assert.equal(host.querySelectorAll('.housing-cost-columns').length,3);
    assert.equal(host.querySelectorAll('.housing-breakdown').length,6);
    assert.equal(host.querySelectorAll('[data-housing-cost]').length,24);
    assert.equal(host.querySelectorAll('.housing-moving').length,2);
    assert.equal(host.querySelectorAll('.journey-housing-card .housing-moving').length,0);
    assert.equal(host.querySelectorAll('.housing-cost-highlight').length,6);
    assert.equal(ctx.d.querySelectorAll('.flow-step-number').length,6);
    for(const h of before.housing){
      const card=host.querySelector(`[data-housing-stage="${h.key}"]`);
      assert.match(card.querySelector('.journey-period').textContent,new RegExp(h.start));
      for(const key of ['rent','utilities','management','setup','upfront','renewal']){
        const button=card.querySelector(`[data-housing-cost="${key}"] button`);
        assert.equal(Number(button.dataset.yen),h[key]);button.click();
        assert.equal(ctx.d.querySelector('#currencyConverter').open,true);
        assert.equal(Number(ctx.d.querySelector('[name=yen]').value),h[key]);
        ctx.d.querySelector('.visitor-close').click();assert.equal(ctx.d.activeElement,button);
      }
    }
    const total=before.housing.reduce((sum,h)=>sum+h.total+(h.moving?.total||0),0);
    const grand=host.querySelector('.housing-total-price button');assert.equal(Number(grand.dataset.yen),total);grand.click();assert.equal(Number(ctx.d.querySelector('[name=yen]').value),total);ctx.d.querySelector('.visitor-close').click();
    assert.equal(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).total,before.total);
    set(ctx,'[data-housing-type="first"]','apartment');
    const next=ctx.w.JSGJourneyPlan.calculate(ctx.answers()),rent=host.querySelector('[data-housing-stage=first] [data-housing-cost=rent] button');
    assert.notEqual(next.housing[0].rent,before.housing[0].rent);rent.click();assert.equal(Number(ctx.d.querySelector('[name=yen]').value),next.housing[0].rent);ctx.d.querySelector('.visitor-close').click();
    await new Promise(resolve=>setTimeout(resolve,30));
    assert.equal(host.querySelectorAll('.visitor-price').length,0,'automatic converter must not duplicate explicit buttons');
    assert.equal(ctx.d.querySelector('.journey-housing-report').querySelectorAll('button,select,input').length,0);
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('housing design keeps same-city moves at zero, localizes controls and preserves missing-date status',async()=>{
  for(const language of ['ru','en','jp']){
    const ctx=await fixture({...base,studyPlan:{...first,start:'',continuation:{enabled:false}},careerPlan:{...base.careerPlan,city:'kyoto'},journeyPlan:{}},language,undefined,true);
    try{
      const host=ctx.d.querySelector('.journey-auto-housing');
      assert.equal(host.querySelectorAll('[data-housing-stage]').length,2);
      assert.equal(host.querySelector('.housing-moving button'),null);
      assert.equal(host.querySelectorAll('.housing-stage-number')[1].textContent,'02');
      assert.match(host.querySelector('.housing-total-price strong').textContent,/≈/);
      const button=host.querySelector('.housing-convert');
      assert.equal(button.textContent,({ru:'В другой валюте',en:'In another currency',jp:'他の通貨で'})[language]);
      assert.ok(button.getAttribute('aria-label').includes(button.textContent));
      assert.equal(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).datesReady,false);
      assert.deepEqual(ctx.errors,[]);
    }finally{ctx.dom.window.close();}
  }
});
test('five-step route separates next choices, housing and final budget, then saves and restores the whole scenario',async()=>{
  const ctx=await fixture();try{
    assert.equal(ctx.d.querySelectorAll('[data-flow-step]').length,5);
    ctx.w.JSGRouteFlow.go(2);assert.equal(visible(ctx.d.querySelector('.journey-path')),true);assert.equal(visible(ctx.d.querySelector('#route-overview')),false);
    assert.equal(ctx.d.querySelector('.journey-path ol').children.length,3);
    ctx.w.JSGRouteFlow.go(3);assert.equal(ctx.d.getElementById('routeResult').dataset.flowStage,'3');
    assert.equal(visible(ctx.d.querySelector('.journey-work-home')),true);assert.equal(visible(ctx.d.querySelector('[name=continuation-rent]')),true);assert.equal(visible(ctx.d.querySelector('[name=continuation-school]')),false);
    set(ctx,'[data-journey-field="work.months"]','12');
    ctx.w.JSGRouteFlow.go(4);assert.equal(visible(ctx.d.querySelector('#route-overview')),true);assert.equal(visible(ctx.d.querySelector('.journey-work-home')),false);
    const data=ctx.w.JSGRouteOverview.model(ctx.answers().studyPlan,ctx.answers());assert.equal(data.total,ctx.w.JSGJourneyPlan.calculate(ctx.answers()).total);
    assert.match(ctx.d.querySelector('#route-overview').textContent,/ПО для оборудования/);
    assert.doesNotMatch(ctx.d.querySelector('#route-overview').textContent,/работодателю пока не рассчитаны/);
    for(const lang of ['en','jp','ru']){ctx.w.appI18n.changeLanguage(lang);assert.equal(ctx.d.getElementById('routeResult').dataset.flowStage,'4');assert.equal(ctx.d.querySelector('[data-journey-field="work.months"]').value,'12');}
    ctx.d.querySelector('[data-save-route]').click();await tick();assert.equal(ctx.saved.length,1);assert.equal(ctx.saved[0].metadata.journeyBudget.work.months,12);assert.equal(ctx.saved[0].metadata.answers.journeyPlan.work.months,12);
    assert.ok(Buffer.byteLength(JSON.stringify(ctx.saved[0]),'utf8')<32768,'complete route must fit the saved-item API limit');assert.equal(ctx.saved[0].metadata.journeyBudget.path,undefined);
    const restored=await fixture(ctx.saved[0].metadata.answers,'en');try{assert.equal(restored.d.querySelector('[data-journey-field="work.months"]').value,'12');assert.equal(restored.w.JSGJourneyPlan.calculate(restored.answers()).total,data.total);}finally{restored.dom.window.close();}
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('automatic housing inherits Tokyo → Kyoto → Tokyo and dates, offers housing types only, saves and restores',async()=>{
  const ctx=await fixture({...base,studyPlan:{...first,school:'language-0',city:'Tokyo',start:'2028-04',months:24,continuation:{...first.continuation,start:'',startMode:'auto'}},careerPlan:{...base.careerPlan,city:'tokyo'},journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.JSGRouteFlow.goPage('housing');const value=ctx.w.JSGJourneyPlan.calculate(ctx.answers());
    assert.deepEqual(Array.from(value.housing,h=>[h.city,h.months,h.start,h.end]),[['Tokyo',24,'2028-04','2030-04'],['Kyoto',24,'2030-04','2032-04'],['Tokyo',3,'2032-04','2032-07']]);
    assert.equal(ctx.d.querySelector('[data-journey-field="work.city"]'),null);assert.equal(ctx.d.querySelector('#study-residenceCity'),null);
    assert.equal(ctx.d.querySelectorAll('[data-housing-type]').length,3);
    assert.equal(visible(ctx.d.querySelector('[name=continuation-rent]')),false);
    for(const h of value.housing){assert.equal(h.total,h.setup+h.monthly*h.months+h.renewal);assert.equal(h.upfront,h.setup+h.monthly);}
    assert.ok(value.transitions.every(t=>t.moving>0));
    assert.equal(value.path.state.transition,null,'legacy transition may already include a move');
    assert.equal(visible(ctx.d.querySelector('[data-housing-confirm-extras]')),false);
    assert.equal(ctx.answers().studyPlan.continuation.transition,100000,'old input remains saved, not silently confirmed as a new cost');
    const previous=ctx.w.JSGJourneyPlan.calculate(ctx.answers()).total;set(ctx,'[data-housing-type="first"]','apartment');assert.notEqual(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).total,previous);
    ctx.w.JSGRouteFlow.goPage('plan');const overview=ctx.w.JSGRouteOverview.model(ctx.answers().studyPlan,ctx.answers());
    assert.equal(ctx.w.JSGRouteOverview.breakdown(overview).reduce((sum,row)=>sum+row.high,0),overview.total);
    ctx.d.querySelector('[data-save-route]').click();await tick();assert.equal(ctx.saved.length,1);
    assert.equal(ctx.saved[0].metadata.answers.journeyPlan.first.housing,'apartment');assert.equal(ctx.saved[0].metadata.journeyBudget.start,'2028-04');
    assert.equal(ctx.saved[0].metadata.studyBudget.total,overview.budget.total);
    assert.equal(ctx.saved[0].metadata.journeyBudget.housing.length,3);assert.equal(ctx.saved[0].metadata.journeyBudget.housing[0].months,24);
    assert.equal(ctx.d.querySelector('.journey-housing-report').querySelectorAll('select,input').length,0);
    assert.ok(Buffer.byteLength(JSON.stringify(ctx.saved[0]),'utf8')<32768);
    const restored=await fixture(ctx.saved[0].metadata.answers,'ru',undefined,true);try{assert.equal(restored.w.JSGJourneyPlan.calculate(restored.answers()).total,overview.total);assert.equal(restored.d.querySelector('[data-housing-type="first"]').value,'apartment');}finally{restored.dom.window.close();}
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('My answers contains the selected full dated itinerary; the empty future wrapper is absent on housing',async()=>{
  const ctx=await fixture({...base,studyPlan:{...first,school:'language-0',city:'Tokyo',start:'2028-04',months:24,continuation:{...first.continuation,start:'',startMode:'auto'}},careerPlan:{...base.careerPlan,city:'tokyo'},journeyPlan:{}},'ru',undefined,true);
  try{
    const answers=ctx.d.querySelector('.route-facts').closest('details');answers.open=true;
    const itinerary=ctx.d.querySelector('[data-answer-itinerary]');assert.ok(answers.contains(itinerary));
    assert.equal(ctx.d.querySelectorAll('.journey-path').length,1);
    ctx.w.JSGRouteFlow.goPage('housing');assert.equal(visible(ctx.d.querySelector('.flow-future')),false);assert.equal(visible(itinerary),true);
    assert.equal(visible(ctx.d.querySelector('.journey-auto-housing')),true);
    const rows=ctx.w.JSGJourneyPlan.itinerary(ctx.answers());
    assert.deepEqual(Array.from(rows,r=>[r.key,r.city,r.start,r.end]),[['first','Tokyo','2028-04','2030-04'],['second','Kyoto','2030-04','2032-04'],['work','Tokyo','2032-04',null]]);
    assert.match(itinerary.querySelector('[data-answer-stage=first]').textContent,/апрель 2028.*апрель 2030/s);
    assert.match(itinerary.querySelector('[data-answer-stage=second]').textContent,/Kyoto Computer Gakuin.*Киото.*апрель 2030.*апрель 2032/s);
    assert.match(itinerary.querySelector('[data-answer-stage=work]').textContent,/Токио.*начало работы: апрель 2032/s);
    ctx.w.JSGRouteFlow.go(2);assert.equal(visible(ctx.d.querySelector('.flow-future')),true);
    set(ctx,'[name=continuation-type]','university');set(ctx,'[name=continuation-city]','Tokyo');
    assert.equal(ctx.d.querySelector('[data-answer-stage=second]'),null,'not chosen means no empty institution card');
    const university=ctx.w.JSGStudyPlan.schools(ctx.w.JSGGuideCatalog).find(s=>s.type==='university'&&ctx.w.JSGStudyPlan.cities(s).includes('Tokyo'));
    set(ctx,'[name=continuation-school]',university.id);ctx.w.JSGRouteFlow.goPage('housing');
    assert.equal(ctx.w.JSGJourneyPlan.itinerary(ctx.answers())[1].end,'2034-04');assert.equal(ctx.w.JSGJourneyPlan.itinerary(ctx.answers())[2].start,'2034-04');
    assert.match(ctx.d.querySelector('[data-answer-stage=second]').textContent,/апрель 2030.*апрель 2034/s);
    for(const lang of ['en','jp','ru']){ctx.w.appI18n.changeLanguage(lang);assert.equal(ctx.d.querySelector('[data-answer-itinerary]').closest('details'),ctx.d.querySelector('.route-facts').closest('details'));assert.equal(visible(ctx.d.querySelector('.flow-future')),false);assert.equal(ctx.d.querySelectorAll('[data-answer-stage]').length,3);}
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('My answers omits disabled stages and recalculates dates after duration, arrival and restore',async()=>{
  const ctx=await fixture({...base,studyPlan:{...first,continuation:{...first.continuation,start:'',startMode:'auto'}},journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.JSGRouteFlow.go(1);set(ctx,'[name=months]','24');set(ctx,'[name=start]','2031-04');
    assert.equal(ctx.w.JSGJourneyPlan.itinerary(ctx.answers())[2].start,'2035-04');
    assert.match(ctx.d.querySelector('[data-answer-stage=first]').textContent,/апрель 2031.*апрель 2033/s);
    ctx.w.JSGRouteFlow.go(2);ctx.d.querySelector('[name=continuation-enabled]').click();assert.equal(ctx.d.querySelector('[data-answer-stage=second]'),null);
    assert.equal(ctx.w.JSGJourneyPlan.itinerary(ctx.answers())[1].start,'2033-04');
    ctx.d.querySelector('[data-career-enabled]').click();assert.equal(ctx.d.querySelector('[data-answer-stage=work]'),null);assert.equal(ctx.d.querySelectorAll('[data-answer-stage]').length,1);
    ctx.w.JSGRouteFlow.goPage('housing');assert.equal(visible(ctx.d.querySelector('.flow-future')),false);
    ctx.d.querySelector('[data-save-route]').click();await tick();assert.equal(ctx.saved.length,1);
    const restored=await fixture(ctx.saved[0].metadata.answers,'ru',undefined,true);try{assert.equal(restored.d.querySelectorAll('[data-answer-stage]').length,1);assert.equal(restored.w.JSGJourneyPlan.itinerary(restored.answers())[0].end,'2033-04');}finally{restored.dom.window.close();}
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});
test('automatic college/university periods and inherited dates recalculate after first-stage edit',async()=>{
  const ctx=await fixture({...base,studyPlan:{...first,continuation:{...first.continuation,start:'',startMode:'auto'}},journeyPlan:{}},'ru',undefined,true);
  try{
    ctx.w.JSGRouteFlow.go(1);set(ctx,'[name=months]','24');set(ctx,'[name=start]','2030-10');
    let value=ctx.w.JSGJourneyPlan.calculate(ctx.answers());assert.equal(value.housing[1].start,'2033-04');assert.equal(value.work.start,'2035-04');assert.equal(value.path.gapMonths,6);
    ctx.w.JSGRouteFlow.go(2);set(ctx,'[name=continuation-type]','university');set(ctx,'[name=continuation-city]','Tokyo');
    const institution=ctx.w.JSGStudyPlan.schools(ctx.w.JSGGuideCatalog).find(s=>s.type==='university'&&ctx.w.JSGStudyPlan.cities(s).includes('Tokyo'));
    set(ctx,'[name=continuation-school]',institution.id);value=ctx.w.JSGJourneyPlan.calculate(ctx.answers());
    assert.equal(value.housing[1].months,48);assert.equal(value.work.start,'2037-04');
    set(ctx,'[data-housing-type="second"]','apartment');value=ctx.w.JSGJourneyPlan.calculate(ctx.answers());assert.equal(value.housing[1].renewal,value.housing[1].rent+15000);
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});
test('automatic housing preserves manual intake exception, removes disabled stages and ignores old city/price overrides',async()=>{
  const ctx=await fixture({...base,studyPlan:{...first,residenceCity:'Osaka',continuation:{...first.continuation,start:'2030-10',startMode:'manual'}},journeyPlan:{second:{city:'Tokyo',setup:99999999},work:{city:'Yokohama',start:'2020-01',rent:99999999}}},'en',undefined,true);
  try{
    let value=ctx.w.JSGJourneyPlan.calculate(ctx.answers());assert.equal(value.housing[0].city,'Kyoto');assert.equal(value.housing[1].city,'Kyoto');assert.equal(value.housing[1].start,'2030-10');assert.equal(value.work.city,'Nagoya');assert.equal(value.work.start,'2032-10');assert.ok(value.work.rent<99999999);assert.equal(value.transitions[0].moving,0);
    for(const lang of ['jp','ru','en']){ctx.w.appI18n.changeLanguage(lang);assert.equal(ctx.d.querySelectorAll('[data-housing-type]').length,3);}
    ctx.w.JSGRouteFlow.go(2);ctx.d.querySelector('[data-career-enabled]').click();ctx.d.querySelector('[name=continuation-enabled]').click();
    value=ctx.w.JSGJourneyPlan.calculate(ctx.answers());assert.equal(value.housing.length,1);assert.equal(value.total,value.budget.total);assert.equal(ctx.d.querySelectorAll('[data-housing-type]').length,1);
    assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});

test('direct university uses four years, utilities are replaced once and housing choices lock while saving',async()=>{
  const university=modelRoot.JSGStudyPlan.schools(modelRoot.JSGGuideCatalog).find(s=>s.type==='university'&&modelRoot.JSGStudyPlan.cities(s).includes('Kyoto'));
  let finish;const ctx=await fixture({...base,japanese:'n2',languagePath:'skip',studyTarget:'university',studyPlan:{...first,school:university.id,city:'Kyoto',months:12,continuation:{enabled:false},budgetOptions:{livingParts:{food:32000,utilities:8000,transport:4000,health:3000,personal:17000}}},careerPlan:{enabled:false},journeyPlan:{first:{housing:'apartment'}}},'ru',()=>new Promise(resolve=>{finish=resolve;}),true);
  try{
    const value=ctx.w.JSGJourneyPlan.calculate(ctx.answers());assert.ok(value,JSON.stringify(ctx.answers()));assert.equal(ctx.answers().studyPlan.months,48);assert.equal(value.housing[0].months,48);assert.equal(value.housing[0].end,'2032-04');
    assert.equal(value.budget.lines.find(l=>l.key==='utilities').high,value.housing[0].utilities*48);
    assert.equal(value.budget.lines.find(l=>l.key==='rent').high,(value.housing[0].rent+value.housing[0].management)*48);
    assert.equal(value.budget.lines.find(l=>l.key==='setup').high,value.housing[0].setup+value.housing[0].renewal);
    assert.equal(ctx.w.JSGJourneyHousing.moving('Tokyo','Kyoto','2028-04').total,145000);
    assert.equal(ctx.w.JSGJourneyHousing.moving('Tokyo','Kyoto','2028-10').total,130000);
    assert.equal(ctx.w.JSGJourneyHousing.moving('Tokyo','Tokyo','2028-04').total,0);
    ctx.d.querySelector('[data-save-route]').click();await tick();assert.equal(ctx.saved.length,1);assert.equal(ctx.d.querySelector('[data-housing-type]').disabled,true);finish(true);await tick();assert.equal(ctx.d.querySelector('[data-housing-type]').disabled,false);
    assert.deepEqual(ctx.errors,[]);
  }finally{finish?.(true);ctx.dom.window.close();}
});
test('profession selection is required for the work stage, and overlapping work dates cannot advance',async()=>{
  const ctx=await fixture({...base,careerPlan:{...base.careerPlan,regions:{field:'undecided',specialty:'any'}}});try{
    ctx.w.JSGRouteFlow.go(3);assert.equal(ctx.d.getElementById('routeResult').dataset.flowStage,'2');assert.match(ctx.d.querySelector('.flow-status').textContent,/сферу/);
    ctx.d.querySelector('#study-career [data-work-field=software]').click();ctx.d.querySelector('#study-career [data-work-specialty=embedded]').click();
    ctx.w.JSGRouteFlow.go(3);set(ctx,'[data-journey-field="work.start"]','2030-01');ctx.w.JSGRouteFlow.go(4);assert.equal(ctx.d.getElementById('routeResult').dataset.flowStage,'3');assert.match(ctx.d.querySelector('.flow-status').textContent,/раньше/);
    set(ctx,'[data-journey-field="work.start"]','');ctx.w.JSGRouteFlow.go(4);assert.equal(ctx.d.getElementById('routeResult').dataset.flowStage,'4');assert.equal(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).work.start,'2031-04');assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});
test('housing city does not change the school and changing work city invalidates only local work costs',async()=>{
  const ctx=await fixture();try{
    ctx.w.JSGRouteFlow.go(3);set(ctx,'#study-residenceCity','Osaka');assert.equal(ctx.answers().studyPlan.city,'Kyoto');assert.equal(ctx.answers().studyPlan.school,'language-5');assert.equal(ctx.answers().studyPlan.rent,null);assert.equal(ctx.d.querySelector('[data-housing-city]').value,'Osaka');
    const before=ctx.answers().studyPlan;
    ctx.w.JSGRouteFlow.go(2);ctx.d.querySelector('#study-career [data-work-pick=kanagawa]').click();assert.equal(ctx.answers().careerPlan.city,'yokohama');assert.equal(ctx.answers().journeyPlan.work.rent,null);assert.equal(ctx.answers().journeyPlan.work.moving,null);assert.equal(ctx.answers().journeyPlan.work.living,60000);assert.deepEqual(ctx.answers().studyPlan,before);assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});
test('Kyoto school to Tokyo university resets move quotes, recalculates dates and uses two different housing cities',async()=>{
  const ctx=await fixture();try{
    ctx.w.JSGRouteFlow.go(2);set(ctx,'[name=continuation-type]','university');set(ctx,'[name=continuation-city]','Tokyo');
    const school=ctx.w.JSGStudyPlan.schools(ctx.w.JSGGuideCatalog).find(item=>item.type==='university'&&ctx.w.JSGStudyPlan.cities(item).includes('Tokyo'));
    set(ctx,'[name=continuation-school]',school.id);set(ctx,'[name=continuation-start]','2029-04');
    assert.equal(ctx.answers().journeyPlan.second.moving,null);assert.equal(ctx.answers().journeyPlan.second.setup,null);assert.equal(ctx.answers().journeyPlan.work.moving,null);
    assert.equal(ctx.answers().studyPlan.school,'language-5');assert.equal(ctx.answers().studyPlan.city,'Kyoto');
    ctx.w.JSGRouteFlow.goPage('housing');
    for(const [name,value]of Object.entries({fullTuition:4000000,transition:50000,rent:70000,living:64000}))set(ctx,`[name=continuation-${name}]`,String(value));
    for(const [name,value]of Object.entries({'second.moving':50000,'second.setup':180000,'work.moving':40000,'work.start':''}))set(ctx,`[data-journey-field="${name}"]`,String(value));
    const budget=ctx.w.JSGJourneyPlan.calculate(ctx.answers());assert.equal(budget.complete,true);assert.equal(budget.work.start,'2033-04');assert.equal(budget.work.end,'2033-10');
    assert.deepEqual(JSON.parse(JSON.stringify(budget.transitions.map(move=>[move.from,move.to]))),[['Kyoto','Tokyo'],['Tokyo','Nagoya']]);
    const overview=ctx.w.JSGRouteOverview.model(ctx.answers().studyPlan,ctx.answers());
    assert.equal(ctx.w.JSGRouteOverview.breakdown(overview).reduce((sum,line)=>sum+line.high,0),budget.total);
    ctx.w.JSGRouteFlow.goPage('plan');assert.match(ctx.d.querySelector('.journey-transitions').textContent,/Kyoto → Tokyo/);assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});
test('optional stages disappear from both displayed path and total without deleting their saved settings',async()=>{
  const ctx=await fixture();try{
    ctx.w.JSGRouteFlow.go(2);ctx.d.querySelector('[data-career-enabled]').click();ctx.d.querySelector('[name=continuation-enabled]').click();
    const budget=ctx.w.JSGJourneyPlan.calculate(ctx.answers());assert.equal(budget.transitions.length,0);assert.equal(budget.work,null);assert.equal(budget.total,budget.budget.total);
    assert.equal(ctx.answers().journeyPlan.work.rent,70000);
    ctx.w.JSGRouteFlow.go(3);assert.equal(visible(ctx.d.querySelector('.journey-work-home')),false);assert.equal(visible(ctx.d.querySelector('.continuation-costs')),false);
    ctx.w.JSGRouteFlow.go(4);assert.equal(ctx.d.querySelectorAll('.overview-legs > li').length,1);
    ctx.w.JSGRouteFlow.go(2);ctx.d.querySelector('[name=continuation-enabled]').click();ctx.d.querySelector('[data-career-enabled]').click();assert.equal(ctx.w.JSGJourneyPlan.calculate(ctx.answers()).total,model.calculate(base).total);assert.deepEqual(ctx.errors,[]);
  }finally{ctx.dom.window.close();}
});
test('invalid housing amounts cannot advance or save, and work inputs lock during an account save',async()=>{
  let finish;
  const ctx=await fixture(base,'ru',()=>new Promise(resolve=>{finish=resolve;}));try{
    ctx.w.JSGRouteFlow.go(3);set(ctx,'[data-journey-field="work.rent"]','-1');ctx.w.JSGRouteFlow.go(4);assert.equal(ctx.d.getElementById('routeResult').dataset.flowStage,'3');
    ctx.d.querySelector('[data-save-route]').click();await tick();assert.equal(ctx.saved.length,0);
    set(ctx,'[data-journey-field="work.rent"]','70000');ctx.w.JSGRouteFlow.go(4);ctx.d.querySelector('[data-save-route]').click();await tick();
    assert.equal(ctx.saved.length,1);assert.equal(ctx.d.querySelector('[data-journey-field="work.rent"]').disabled,true);assert.equal(ctx.d.querySelector('[data-flow-step="3"]').disabled,true);
    finish(true);await tick();assert.equal(ctx.d.querySelector('[data-journey-field="work.rent"]').disabled,false);assert.equal(ctx.d.querySelector('[data-flow-step="3"]').disabled,false);assert.deepEqual(ctx.errors,[]);
  }finally{finish?.(true);ctx.dom.window.close();}
});
