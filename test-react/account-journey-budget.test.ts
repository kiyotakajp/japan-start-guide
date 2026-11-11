import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readStudyFixtureFile as readFile} from '../test/helpers/study-budget-source.js';
import {fixture} from '../test/helpers/account-planner-fixture.js';
import {calculateSavedJourneyBudget} from '../frontend/route/saved-journey-budget';
import type {JourneyResult} from '../frontend/route/journey-plan-model';
import {readFileSync} from 'node:fs';
import {composeSavedJourneyDocument} from '../scripts/saved-journey-document';

// The separate planner window installs the actual public classic facades in
// production order. It does not call the new saved-account adapter to obtain
// the expected value, nor trust a serialized total.
const scripts=await Promise.all(['guide-catalog','institution-data','college-data','school-fees','school-profiles','tuition-estimate','study-plan','route-budget','study-continuation','housing-data','work-explorer','work-guide','study-career','journey-plan','journey-housing'].map(name=>readFile(new URL(`../assets/js/${name}.js`,import.meta.url),'utf8')));
const base=()=>({
  goal:'study',studyTarget:'college',languagePath:'school',japanese:'n4',education:'bachelor',age:'20-29',english:'intermediate',budget:3000000,targetDate:'2027-04',city:'kyoto',companions:'solo',
  studyPlan:{school:'language-0',feeMode:'official',version:2,confirmed:true,city:'Kyoto',months:24,start:'2027-04',housing:'dorm',reserve:15,tuition:1890000,rent:41000,living:64000,flight:123456,setup:null,funds:3000000,residenceCity:'',feeOption:'isi-kyoto',feeVersion:'isi-kyoto:2027-04:2026-09-05',budgetOptions:{version:1,startupMonths:3,extras:null,livingParts:null},housingReference:null,continuation:{version:1,enabled:true,type:'college',city:'Kyoto',school:'college-0',months:24,start:'2029-04',startMode:'auto',fullTuition:null,laterAnnual:null,rent:41000,living:64000,transition:null}},
  careerPlan:{enabled:false,version:1,workTarget:'undecided',workSector:'undecided',city:'any',regions:{field:'undecided',specialty:'any'}},
  journeyPlan:{version:2,first:{housing:''},second:{city:'',housing:'dorm',moving:null,setup:null},work:{city:'',housing:'apartment',moving:null,setup:null,start:'',months:3,rent:null,living:null}},
});
const plain=<T>(value:T):T=>value===undefined?value:JSON.parse(JSON.stringify(value)) as T;
function expected(answers:unknown){
  const dom=new JSDOM('',{url:'https://planner.example/',runScripts:'outside-only'});
  try{
    for(const script of scripts)dom.window.eval(script);
    // The actual planner renderer exposes this canonical normalizer.
    dom.window.eval("JSGRouteLanguages={normalizeWorkRegions:v=>v?.field?v:{field:'undecided',specialty:'any'}}");
    const planner=dom.window.eval('JSGJourneyPlan') as {calculate:(value:unknown)=>JourneyResult};
    return plain(planner.calculate(answers));
  }finally{dom.window.close();}
}

test('saved v2 journey reproduces the planner total, housing and manual flight in all account languages without writes',async t=>{
  const answers=base(),planner=expected(answers);
  assert.equal(planner.total,10478750);
  const item={id:'journey-v2',itemType:'route',itemKey:'personal:study',title:'ISI Kyoto → KCG',metadata:{goal:'study',planKey:'studyLanguage',answers,journeyBudget:{total:1},studyBudget:{total:1}}};
  const ctx=await fixture(t,{savedItems:[item]}),before=JSON.stringify(ctx.w.testAccount.state),calls=ctx.calls.length;
  assert.equal(ctx.w.eval('typeof JSGJourneyHousing'),'undefined');
  for(const lang of ['ru','en','jp'] as const){
    ctx.w.testAccount.changeLanguage(lang);ctx.w.JSGAccountRoute.render();
    const current=ctx.w.JSGAccountRoute.currentBudget()!;
    assert.ok(current.budget);assert.ok(current.state);
    assert.equal(current.budget.total,planner.total);assert.equal(current.budget.totalLow,planner.totalLow);
    assert.equal(current.budget.complete,planner.complete);assert.equal(current.budget.gap,planner.fundingGap);
    assert.equal(current.state.rent,53000);assert.equal(current.state.living,65000);assert.equal(current.state.flight,123456);
    const rendered=ctx.document.querySelector('#accountRoute [data-fact="total"]')!.textContent!.replace(/\D/g,'');
    assert.equal(rendered,'10478750');
    // Unknown college tuition must not become an apparently confirmed goal.
    assert.equal(planner.complete,false);
    assert.equal(ctx.document.querySelector('#accountRoute [data-route-focus="goal"]'),null);
    assert.equal(JSON.stringify(ctx.w.testAccount.state),before);
  }
  assert.equal(ctx.calls.length,calls);assert.deepEqual(ctx.errors,[]);
});

test('saved-account adapter matches independent planner across housing, school-only, work and incomplete scenarios',async t=>{
  const ctx=await fixture(t,{empty:true});
  const cases=[base(),base(),base(),base(),base()];
  cases[0]!.studyPlan.continuation.enabled=false;
  cases[1]!.journeyPlan.first.housing='apartment';cases[1]!.journeyPlan.second.housing='share';cases[1]!.studyPlan.continuation.city='Tokyo';
  cases[2]!.careerPlan={...cases[2]!.careerPlan,enabled:true,workTarget:'company',city:'nagoya',regions:{field:'software',specialty:'embedded'}};
  cases[2]!.journeyPlan.work.months=6;
  cases[3]!.studyPlan.start='';
  cases[4]!.careerPlan.enabled=true; // An unknown work city remains incomplete.
  for(const answers of cases){
    const original=JSON.stringify(answers),planner=expected(answers),account=calculateSavedJourneyBudget(answers,ctx.w)!;
    assert.ok(account);
    for(const key of ['total','totalLow','complete','knownTotal','fundingGap','end','months','housing','transitions','missing'] as const)assert.deepEqual(plain(account[key]),plain(planner[key]),key);
    assert.equal(JSON.stringify(answers),original);
  }
});

test('saved-account adapter is opt-in for complete v2 inputs and never changes legacy routes or globals',async t=>{
  const ctx=await fixture(t,{empty:true}),answers=base(),globals=Object.keys(ctx.w).sort();
  for(const input of [null,{}, {...answers,goal:'work'}, {...answers,journeyPlan:{}}, {...answers,journeyPlan:{version:3}}, {...answers,journeyPlan:null,studyPlan:{...answers.studyPlan,version:undefined}}, {...answers,studyPlan:{...answers.studyPlan,confirmed:false}}, {...answers,studyPlan:{...answers.studyPlan,months:NaN}}])assert.equal(calculateSavedJourneyBudget(input,ctx.w),null);
  assert.equal(calculateSavedJourneyBudget(answers,{}),null);
  assert.equal(calculateSavedJourneyBudget({...answers,studyPlan:{...answers.studyPlan,school:'not-in-catalogue'}},ctx.w),null);
  assert.deepEqual(Object.keys(ctx.w).sort(),globals);
});

test('v2 study settings saved before the journey envelope include housing setup without resaving or mutating the account',async t=>{
  const {journeyPlan:_envelope,...answers}=base();
  Object.assign(answers.studyPlan,{city:'Osaka',months:12,start:'2028-10',tuition:null,feeOption:'isi-osaka',feeVersion:'',flight:null,funds:null,continuation:{...answers.studyPlan.continuation,enabled:false,type:'university',city:'Osaka',school:'',months:48,start:''}});
  const planner=expected(answers);assert.equal(planner.total,2737000);
  const route={id:'pre-journey-study',itemType:'route',itemKey:'personal:study',title:'Versioned study settings',metadata:{goal:'study',planKey:'studyLanguage',answers,studyBudget:{total:2616250}}};
  const ctx=await fixture(t,{savedItems:[route]}),before=JSON.stringify(ctx.w.testAccount.state),calls=ctx.calls.length;
  for(const language of ['ru','en','jp'] as const){
    ctx.w.testAccount.changeLanguage(language);ctx.w.JSGAccountRoute.render();
    const current=ctx.w.JSGAccountRoute.currentBudget()!;assert.ok(current.budget);assert.ok(current.state);
    assert.equal(current.budget.total,planner.total);assert.equal(current.budget.complete,false);
    assert.equal(current.state.setup,105000);assert.equal(current.state.flight,null);
    assert.equal(ctx.document.querySelector('#accountRoute [data-fact="total"]')!.textContent!.replace(/\D/g,''),'2737000');
    assert.equal(JSON.stringify(ctx.w.testAccount.state),before);
  }
  assert.equal(calculateSavedJourneyBudget({...answers,journeyPlan:null},ctx.w)!.total,planner.total);
  assert.equal(ctx.calls.length,calls);assert.deepEqual(ctx.errors,[]);
});

test('account-only calculator loads exactly once before its revised consumer, with no async first-paint race',()=>{
  const native=readFileSync('account.html','utf8'),built=readFileSync('dist/pages/account.html','utf8');
  const composed=composeSavedJourneyDocument(native);
  for(const source of [built,composed]){
    assert.equal(source.split('saved-journey-budget.js?v=canonical-v1').length,2);
    assert.ok(source.indexOf('saved-journey-budget.js')<source.indexOf('assets/js/account-route.js'));
    assert.match(source,/account-route\.js[^"\n]*journey-budget=canonical-v1/);
    assert.doesNotMatch(source.match(/<script[^>]*saved-journey-budget[^>]*>/)![0],/async|defer|type=/);
  }
  assert.throws(()=>composeSavedJourneyDocument(composed));
  assert.throws(()=>composeSavedJourneyDocument(native.replace('assets/js/account-route.js','missing.js')));
  assert.throws(()=>composeSavedJourneyDocument(native+native));
  for(const page of ['personal-route','travel'])assert.doesNotMatch(readFileSync('dist/pages/'+page+'.html','utf8'),/saved-journey-budget\.js/);
});
