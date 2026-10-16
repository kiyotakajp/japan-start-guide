import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateHsp, initialHsp, salaryPoints, hspCriteria, hspSources, hspTracks, type HspAnswers } from '../frontend/guide/hsp-model';
import { filterPlannerIds, isPlannerId } from '../frontend/guide/planning-documents';

const answers = (patch: Partial<HspAnswers> = {}): HspAnswers => ({ ...initialHsp(), age: '29', income: '6000000', experience: '5', education: 'master', ...patch });
test('HSP begins incomplete and never interprets an empty field as zero', () => {
  assert.equal(calculateHsp(initialHsp()).complete, false);
  assert.equal(calculateHsp(initialHsp()).thresholdMet, false);
  for (const key of ['age','income','experience'] as const) for (const value of ['', '-1', '2.5', 'Infinity', 'NaN', '1e7', '6,000,000', '６００００００', '<script>']) {
    const r = calculateHsp(answers({[key]:value}));
    assert.ok(r.missing.includes(key), `${key}=${value}`); assert.equal(r.thresholdMet,false); assert.ok(Number.isFinite(r.total));
  }
  for (const patch of [{age:'121'}, {income:'10000000001'}, {experience:'101'}, {education:'' as const}]) assert.equal(calculateHsp(answers(patch)).complete,false);
  assert.equal(calculateHsp(answers({age:'0',experience:'0',income:'0'})).complete,true);
  assert.equal(calculateHsp(answers({income:' 6000000 '})).points.income,20);
});
test('HSP academic and technical salary tables apply every age bracket and income boundary', () => {
  const salaries = [3999999,4000000,4999999,5000000,5999999,6000000,6999999,7000000,7999999,8000000,8999999,9000000,9999999,10000000];
  const matrix: [number, number[]][] = [
    [29,[0,10,10,15,15,20,20,25,25,30,30,35,35,40]],
    [30,[0,0,0,15,15,20,20,25,25,30,30,35,35,40]],
    [34,[0,0,0,15,15,20,20,25,25,30,30,35,35,40]],
    [35,[0,0,0,0,0,20,20,25,25,30,30,35,35,40]],
    [39,[0,0,0,0,0,20,20,25,25,30,30,35,35,40]],
    [40,[0,0,0,0,0,0,0,0,0,30,30,35,35,40]],
  ];
  for(const track of ['academic','professional'] as const) for(const [age,expected] of matrix) assert.deepEqual(salaries.map(s=>salaryPoints(track,s,age)),expected,`${track}, age ${age}`);
});
test('HSP business salary thresholds and age independence match the separate table', () => {
  for(const [income,points] of [[9999999,0],[10000000,10],[14999999,10],[15000000,20],[19999999,20],[20000000,30],[24999999,30],[25000000,40],[29999999,40],[30000000,50]]) {
    assert.equal(salaryPoints('business',income!,22),points); assert.equal(salaryPoints('business',income!,60),points);
  }
  const r = calculateHsp(answers({track:'business',age:''})); assert.equal(r.complete,true); assert.equal(r.points.age,0);
});
test('HSP education and relevant experience are track specific, not additive base credentials', () => {
  const expected = { academic:[0,10,20,30,20], professional:[0,10,20,30,25], business:[0,10,20,20,25] };
  const years = [0,2,3,4,5,6,7,9,10];
  const exp = {academic:[0,0,5,5,10,10,15,15,15],professional:[0,0,5,5,10,10,15,15,20],business:[0,0,10,10,15,15,20,20,25]};
  for(const track of Object.keys(hspTracks) as HspAnswers['track'][]) {
    assert.deepEqual((['none','bachelor','master','doctorate','mba'] as const).map(education=>calculateHsp(answers({track,education})).points.education),expected[track]);
    assert.deepEqual(years.map(y=>calculateHsp(answers({track,experience:String(y)})).points.experience),exp[track]);
  }
  assert.deepEqual([29,30,34,35,39,40].map(age=>calculateHsp(answers({age:String(age)})).points.age),[15,10,10,5,5,0]);
  assert.equal(calculateHsp(answers({multipleDegrees:true})).points.multipleDegrees,5);
  assert.equal(calculateHsp(answers({multipleDegrees:true,education:'bachelor'})).points.multipleDegrees,0);
});
test('HSP bonus exclusions prevent N2, training and degree contradictions from inflating the total', () => {
  let r = calculateHsp(answers({japanese:'n2',japanDegree:true,training:'university'}));
  assert.equal(r.points.japanDegree,10); assert.equal(r.points.japanese,0); assert.equal(r.points.training,0);
  assert.ok(r.warnings.includes('n2')); assert.ok(r.warnings.includes('training'));
  r = calculateHsp(answers({japanese:'n1',japanDegree:true,training:'other'}));
  assert.equal(r.points.japanese,15); assert.equal(r.points.training,5);
  assert.equal(calculateHsp(answers({japanese:'major'})).points.japanese,15);
  r = calculateHsp(answers({education:'none',japanDegree:true,listedUniversity:true,japanese:'major'}));
  assert.equal(r.points.japanDegree+r.points.listedUniversity+r.points.japanese,0); assert.ok(r.warnings.includes('degree'));
  assert.equal(calculateHsp(answers({innovation:'sme'})).points.innovation,20);
  assert.equal(calculateHsp(answers({innovation:'supported'})).points.innovation,10);
});
test('HSP research caps and track-specific qualifications, position and investment stay separate', () => {
  for(const track of Object.keys(hspTracks) as HspAnswers['track'][]) {
    assert.equal(calculateHsp(answers({track,patents:true})).points.research,track==='academic'?20:track==='professional'?15:0);
    assert.equal(calculateHsp(answers({track,patents:true,papers:true,grants:true,recognisedResearch:true})).points.research,track==='academic'?25:track==='professional'?15:0);
    const r = calculateHsp(answers({track,qualifications:'2',position:'representative',investmentServices:true,personalInvestment:true}));
    assert.equal(r.points.qualifications,track==='professional'?10:0); assert.equal(r.points.position,track==='business'?10:0);
    assert.equal(r.points.investmentServices,track==='academic'?0:10); assert.equal(r.points.personalInvestment,track==='business'?5:0);
  }
  assert.equal(calculateHsp(answers({qualifications:'1'})).points.qualifications,5);
  assert.equal(calculateHsp(answers({track:'business',position:'director'})).points.position,5);
});
test('HSP 70-point threshold and 3m income floor are independent, even with many bonuses', () => {
  const base = answers(); assert.equal(calculateHsp(base).total,65); assert.equal(calculateHsp(base).thresholdMet,false);
  const seventy = calculateHsp({...base,multipleDegrees:true}); assert.equal(seventy.total,70); assert.equal(seventy.thresholdMet,true);
  for(const track of ['professional','business'] as const) {
    const r = calculateHsp(answers({track,income:'2999999',education:'doctorate',japanese:'n1',innovation:'sme',listedUniversity:true,japanDegree:true,localSupport:true,growth:true}));
    assert.ok(r.total>=70); assert.equal(r.incomeBlocked,true); assert.equal(r.thresholdMet,false);
    assert.equal(calculateHsp(answers({track,income:'3000000'})).incomeBlocked,false);
  }
  assert.equal(calculateHsp(answers({track:'academic',income:'0'})).incomeBlocked,false);
});
test('HSP criteria are localized and reachable in visa/work filters with primary sources', () => {
  for(const c of Object.values(hspCriteria)) for(const value of [c.title,c.note,c.evidence]) for(const lang of ['ru','en','jp'] as const) assert.ok(value[lang].trim());
  for(const source of hspSources) assert.match(new URL(source.url).hostname,/(^|\.)go\.jp$/);
  assert.ok(isPlannerId('hsp-calculator'));
  for(const category of ['visa','work','all'] as const) assert.ok(filterPlannerIds('HSP',category).includes('hsp-calculator'));
  assert.ok(filterPlannerIds('баллы','visa','work').includes('hsp-calculator'));
  assert.ok(!filterPlannerIds('','visa','family').includes('hsp-calculator'));
  assert.ok(!filterPlannerIds('HSP','study').length);
});
