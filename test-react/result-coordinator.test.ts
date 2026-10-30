import test from 'node:test';
import assert from 'node:assert/strict';
import { createResultCoordinator, resultURL } from '../frontend/route/result-coordinator';
import type { ResultAnswers, ResultCoordinatorModels, ResultCoordinatorPorts, ResultJourneyState, EditedStudyState } from '../frontend/route/result-coordinator';
import { createSaveFeedback } from '../frontend/route/save-feedback';
import { normalize, exploresEnglish } from '../frontend/route/languages';
import { needsStudyChoice } from '../frontend/route/optional-answers';
import { draftKey, resultKey } from '../frontend/route/draft-store';

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const journey = (): ResultJourneyState => ({ first: { housing: 'dorm' }, second: { city: '', moving: 100, setup: 200 }, work: { city: 'Tokyo', moving: 300, rent: 400, setup: 500, living: 0 } });
const initial = (): ResultAnswers => ({ goal: 'study', city: 'tokyo', studyTarget: 'language', education: 'bachelor', targetDate: '2028-04', targetUnknown: false, budget: null,
  studyPlan: { city: 'Tokyo', start: '2028-04', school: 'language-0', rent: 0, tuition: 900000, feeMode: 'manual', continuation: { enabled: false, city: '' } }, careerPlan: { city: 'any' }, journeyPlan: journey(), custom: { keep: 'metadata' } });
const models: ResultCoordinatorModels = {
  JSGWorkGuide: { normalize: value => ({ workTarget: typeof value.workTarget === 'string' ? value.workTarget : 'undecided', workSector: typeof value.workSector === 'string' ? value.workSector : 'undecided' }) },
  JSGRouteMatcher: { languagePath: value => value.languagePath === 'school' || value.studyTarget === 'language' },
  JSGStudyCareer: { normalize: value => ({ ...(value && typeof value === 'object' ? clone(value) : {}), city: (value as { city?: string } | null)?.city ?? 'any' }) },
  JSGJourneyPlan: { normalize: value => clone(value as ResultJourneyState || journey()) },
};
function fixture(defer = false) {
  let current: ResultAnswers | null = null, busy = false, live = true, writable = true, preview: ResultAnswers | null = null;
  const feedback = createSaveFeedback(), writes: { key: string; value: ResultAnswers }[] = [], events: string[] = [], pending: (() => boolean)[] = [], urls: string[] = [];
  const ports: ResultCoordinatorPorts = {
    valid: (value): value is ResultAnswers => !!value && typeof value === 'object' && ['study','work','travel','move'].includes(String((value as ResultAnswers).goal)),
    live: () => live, busy: () => busy, read: () => current, commit: value => { current = value; events.push('commit'); },
    preview: () => preview, change: (_next, apply) => { events.push('request'); if (defer) pending.push(apply); else apply(); },
    before: () => { events.push('before'); }, feedback, write: (key,value) => { writes.push({ key, value: clone(value) }); events.push(key); return writable; },
    href: () => 'https://guide.example/personal-route.html?work=company&mapCity=kyoto&keep=one#old', replaceURL: path => urls.push(path),
  };
  const runtime = createResultCoordinator(ports, models);
  const begin = (data = initial(), persist = true) => { const session = runtime.begin(data,persist); assert.ok(session); return session; };
  return { runtime, feedback, ports, begin, writes, events, pending, urls, current: () => current!, busy: (value: boolean) => { busy = value; }, live: (value: boolean) => { live = value; }, writable: (value: boolean) => { writable = value; }, preview: (value: ResultAnswers | null) => { preview = value; } };
}
const messages = { saved: 'changed', storage: 'not stored' };

test('startup normalization matches the retired goal/target/language pipeline in 1152 combinations without mutating inputs', () => {
  let count = 0;
  for (const goal of ['study','work','move','travel'] as const) for (const studyTarget of ['undecided','language','college','university']) for (const studyTeaching of ['any','japanese','english','both']) for (const japanese of ['none','n5','n4','n3','n2','unknown']) for (const education of ['other','school12','bachelor']) {
    const value = { ...initial(), goal, studyTarget, studyTeaching, japanese, education }, before = clone(value), f = fixture(), expected: ResultAnswers = { ...value, ...normalize(value), ...models.JSGWorkGuide.normalize(goal === 'work' ? value : {}) };
    const english = exploresEnglish(expected), choice = needsStudyChoice(expected, models.JSGRouteMatcher.languagePath(expected));
    if (english || choice) delete expected.studyPlan;
    if (goal === 'study') { expected.careerPlan = models.JSGStudyCareer.normalize(expected.careerPlan); expected.journeyPlan = models.JSGJourneyPlan!.normalize(expected.journeyPlan); } else delete expected.careerPlan;
    const session = f.begin(value); assert.deepEqual(session.data, expected); assert.deepEqual(value,before); assert.equal(session.englishRoute,english); assert.equal(session.studyChoice,choice); assert.equal(f.writes.length,0); count++;
  }
  assert.equal(count,1152);
});
test('invalid/detached startup leaves a current result and feedback alone; valid replacement retires previous sessions', () => {
  const f = fixture(), first = f.begin(), before = clone(f.current()); f.feedback.notice('keep');
  assert.equal(f.runtime.begin(null),null); assert.equal(f.runtime.begin({ goal: 'bad' }),null); assert.equal(first.active(),true); assert.equal(f.feedback.snapshot().notice,'keep'); assert.deepEqual(f.current(),before);
  f.live(false); assert.equal(f.runtime.begin(initial()),null); assert.equal(first.finish(),false); f.live(true);
  f.begin({ ...initial(), goal: 'work' }); assert.equal(first.active(),false); assert.equal(first.preferences({ studyTarget: 'college' }),null); assert.equal(first.workChoice({ workTarget: 'ssw' }),null); assert.equal(first.finish(),false); assert.equal(f.writes.length,0);
});
test('deferred study edits commit one detached snapshot in facts/write/refresh order and preserve unknowns and zero amounts', () => {
  const f = fixture(true), session = f.begin(), before = clone(f.current()), state: EditedStudyState = { ...initial().studyPlan!, city: 'Osaka', start: '' };
  f.events.length = 0;
  assert.equal(session.study(state,messages,()=>f.events.push('facts'),()=>f.events.push('refresh')),true); assert.deepEqual(f.current(),before); assert.equal(f.writes.length,0);
  assert.equal(f.pending[0]!(),true); assert.deepEqual(f.events,['request','commit','facts',resultKey,draftKey,'refresh']);
  assert.equal(f.current().targetDate,''); assert.equal(f.current().targetUnknown,true); assert.equal(f.current().studyPlan?.rent,0); assert.equal(f.current().budget,null);
  assert.equal(f.current().journeyPlan?.second.moving,null); assert.equal(f.current().journeyPlan?.work.moving,null);
  state.tuition = 1; assert.equal(f.current().studyPlan?.tuition,900000); assert.deepEqual(f.writes.map(write=>write.key),[resultKey,draftKey]);
});
test('housing invalidation retains an explicit next-stage setup but clears an inherited one; an unchanged home keeps manual costs', () => {
  for (const explicit of [false,true]) {
    const value = initial(); value.studyPlan!.continuation = { enabled: true, city: 'Kyoto' }; value.journeyPlan!.second.city = explicit ? 'Nagoya' : '';
    const f = fixture(), session = f.begin(value);
    session.study({ ...value.studyPlan!, city: 'Tokyo', start: '2028-04', continuation: { enabled: true, city: 'Osaka' } },messages,()=>{},()=>{});
    assert.equal(f.current().journeyPlan?.second.setup,explicit ? 200 : null); assert.equal(f.current().journeyPlan?.work.moving,null);
  }
  const f = fixture(), session = f.begin(); session.study({ ...initial().studyPlan!, city: 'Tokyo', start: '2028-04' },messages,()=>{},()=>{});
  assert.equal(f.current().journeyPlan?.second.moving,100); assert.equal(f.current().journeyPlan?.work.moving,300);
});
test('replacement, reset and busy locks invalidate pending applications without persistence or stale UI refreshes', () => {
  for (const reason of ['replace','reset','busy','saving','detach']) {
    const f = fixture(true), session = f.begin(); let effects = 0;
    session.career({ city: 'Osaka' },messages,()=>effects++);
    if (reason === 'replace') f.begin({ ...initial(), city: 'kyoto' });
    else if (reason === 'reset') f.runtime.invalidate();
    else if (reason === 'busy') f.busy(true);
    else if (reason === 'saving') f.feedback.begin();
    else f.live(false);
    assert.equal(f.pending[0]!(),false); assert.equal(effects,0); assert.equal(f.writes.length,0);
  }
});
test('career and journey commits reuse normalizers, keep study fees, reset only dependent work housing and clone nested state', () => {
  const f = fixture(), session = f.begin(); let refresh = 0;
  session.career({ city: 'Osaka', workTarget: 'company' },messages,()=>refresh++);
  assert.equal(f.current().studyPlan?.tuition,900000); assert.equal(f.current().journeyPlan?.second.setup,200);
  assert.deepEqual(f.current().journeyPlan?.work,{ city:'', moving:null, rent:null, setup:null, living:0 });
  const state = journey(); session.journey(state,messages,()=>refresh++); state.second.setup = 999;
  assert.equal(f.current().journeyPlan?.second.setup,200); assert.equal(refresh,2); assert.equal(f.writes.length,4);
});
test('trip/work adoption is presentation-only; subsequent edits keep all stages and report storage failure without deleting records', () => {
  const f = fixture(), session = f.begin(), state = { city: 'Kyoto', funds: null, rent: 0 };
  session.adoptStudy(initial().studyPlan!); session.adopt('tripPlan',state); assert.equal(f.writes.length,0);
  f.writable(false); session.plan('workPlan',state,messages);
  assert.equal(f.feedback.snapshot().phase,'storage'); assert.equal(f.feedback.snapshot().notice,'not stored'); assert.deepEqual(f.current().tripPlan,state);
  assert.equal(f.current().studyPlan?.tuition,900000); assert.equal(f.writes.length,2);
  f.runtime.invalidate(); assert.equal(session.adopt('tripPlan',{}),false); assert.equal(session.plan('workPlan',{},messages),false);
});
test('preparation/preferences/work destinations are explicit proposals and never erase a retained school or financial metadata', () => {
  const f = fixture(), session = f.begin(), before = clone(f.current());
  assert.deepEqual(session.preparation('school'),{ kind:'inspect' });
  const action = session.preparation('skip'); assert.equal(action?.kind,'replace');
  if (action?.kind !== 'replace') throw new Error('Expected explicit replacement');
  assert.equal(action.answers.studyTarget,'undecided'); assert.equal(action.answers.studyPlan,undefined);
  const work = session.workChoice({ workTarget:'company' })!; assert.equal(work.studyPlan?.tuition,900000);
  assert.equal(session.preferences({ studyTeaching:'english' })?.studyTeaching,'english'); assert.deepEqual(f.current(),before); assert.equal(f.writes.length,0);
  const skipped = f.begin({ ...initial(), languagePath:'skip' }); assert.equal(skipped.preparation('skip'),null);
});
test('alternatives stay behind confirmation and keep unknown-date semantics distinct from ordinary manual date clearing', () => {
  const f = fixture(true), session = f.begin(); let next: ResultAnswers | null = null;
  session.alternative({ city:'Tokyo',start:'2029-04' },value=>{ next = value; }); assert.equal(next,null); assert.equal(f.writes.length,0);
  f.pending[0]!(); assert.equal((next as ResultAnswers | null)?.targetDate,'2029-04'); assert.equal((next as ResultAnswers | null)?.targetUnknown,false);
});
test('finish persists the latest adopted state using the existing keys and consumes only known entry hints; locale rebuild is read-only', () => {
  const f = fixture(), session = f.begin(); session.adopt('workPlan',{ city:'Kyoto', total:null }); assert.equal(session.finish(),true);
  assert.deepEqual(f.writes.map(write=>write.key),[resultKey,draftKey]); assert.deepEqual(f.writes[0]?.value.workPlan,{ city:'Kyoto', total:null });
  assert.equal(f.urls[0],'/personal-route.html?keep=one#result');
  f.feedback.begin(); f.feedback.finish('saved','study'); f.feedback.notice('localized'); f.writes.length = 0; f.urls.length = 0;
  const refresh = f.begin(f.current(),false); refresh.finish(); assert.equal(f.feedback.snapshot().phase,'saved'); assert.equal(f.feedback.snapshot().notice,null); assert.equal(f.writes.length,0); assert.equal(f.urls.length,0);
  assert.equal(resultURL('https://guide.example/personal-route.html?saved=study&mapPath=college&teaching=both&campaign=a%20b#old'),'/personal-route.html?saved=study&campaign=a+b#result');
});
