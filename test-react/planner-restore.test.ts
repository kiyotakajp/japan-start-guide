import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlannerRestore, localDraftURL, plannerEntry } from '../frontend/route/planner-restore';
import type { PlannerRestorePorts } from '../frontend/route/planner-restore';
import { draftKey, resultKey } from '../frontend/route/draft-store';
import { read, answers as studyAnswers, studyPaths } from '../frontend/route/study-context';

const targets = ['undecided', 'company', 'ssw', 'transfer', 'hsp', 'student'];
function fixture(href = 'https://guide.example/personal-route.html') {
  const records = new Map<string, unknown>([[draftKey, { goal: 'work', __question: 'workTarget', nested: { keep: true } }]]), calls: string[] = [], applied: unknown[] = [], results: { value: unknown; persist: boolean }[] = [], patches: Readonly<Record<string, string>>[] = [], timers = new Map<number, () => void>();
  let resolve: (value: unknown) => void = () => {}, reject: (error: Error) => void = () => {}, sequence = 0;
  const request = new Promise<unknown>((yes, no) => { resolve = yes; reject = no; }), state = { href, focused: false, valid: true };
  const ports: PlannerRestorePorts = {
    href: () => state.href, replaceURL: value => { calls.push(`url:${value}`); state.href = new URL(value, state.href).href; }, workTargets: () => targets,
    readLocal: key => records.get(key) ?? null, restoreForm: value => { applied.push(value); }, profile: () => { calls.push('profile'); }, question: value => { calls.push(`question:${String(value)}`); }, patch: value => { patches.push(value); },
    valid: value => state.valid && value !== null && typeof value === 'object', result: (value, persist) => { results.push({ value, persist }); }, localStage: () => { calls.push('local-stage'); }, accountStage: edit => { calls.push(`account-stage:${edit}`); },
    load: goal => { calls.push(`load:${goal}`); return request; }, loading: pending => { calls.push(`loading:${pending}`); }, ready: () => { calls.push('ready'); }, notice: kind => { calls.push(`notice:${kind}`); }, localFocused: () => state.focused, focusQuestion: () => { calls.push('focus'); },
  };
  const restore = createPlannerRestore(ports, { set(callback, delay) { assert.equal(delay, 8000); timers.set(++sequence, callback); return sequence; }, clear(handle) { timers.delete(handle); } });
  return { restore, ports, records, calls, applied, results, patches, timers, state, resolve, reject, timeout() { const callback = [...timers.values()][0]; assert.ok(callback); callback(); } };
}

test('entry projection matches the previous map/work/saved precedence without guessing schools, dates or money', () => {
  let checked = 0;
  for (const path of [...studyPaths, 'bad']) for (const work of [undefined, 'company', 'ssw', 'bad']) for (const saved of [undefined, 'study', 'travel', 'bad']) for (const city of ['kyoto', 'any', 'bad-city']) {
    const url = new URL('https://guide.example/personal-route.html#result'); url.searchParams.set('path', path); url.searchParams.set('city', city); if (work !== undefined) url.searchParams.set('work', work); if (saved !== undefined) url.searchParams.set('saved', saved);
    const context = read(url.search), map = !!context && !url.searchParams.has('saved') && !url.searchParams.has('work'), hasWork = work !== undefined && targets.includes(work) && !url.searchParams.has('saved'), entry = plannerEntry(url.href, targets);
    assert.deepEqual(entry.map, map && context ? studyAnswers(context) : null); assert.equal(entry.work, hasWork ? work : null); assert.equal(entry.localResult, !map && !hasWork && !url.searchParams.has('saved'));
    assert.equal(entry.account, saved === 'study' || saved === 'travel' ? saved : null); assert.equal(entry.editStudy, false); checked++;
  }
  assert.equal(checked, 384); assert.equal(plannerEntry('https://guide.example/?saved=work&edit=study', targets).editStudy, true);
});

test('continuing locally removes only saved/edit and the result hash, never leaks an origin or answers into the URL', () => {
  assert.equal(localDraftURL('https://guide.example/personal-route.html?saved=work&edit=study&keep=yes#result'), '/personal-route.html?keep=yes');
  assert.equal(localDraftURL('https://guide.example/personal-route.html?saved=work&city=kyoto#routeApp'), '/personal-route.html?city=kyoto#routeApp');
});

test('one local boot restores the draft question and result without writing or mutating either record', async () => {
  const f = fixture('https://guide.example/personal-route.html#result'), result = { goal: 'travel', tripDays: null, budget: 0, nested: { keep: true } }; f.records.set(resultKey, result);
  const before = structuredClone([...f.records]), first = f.restore.run(); assert.equal(f.restore.run(), first); await first;
  assert.equal(f.applied.length, 1); assert.deepEqual(f.results, [{ value: result, persist: false }]); assert.equal(f.calls.filter(value => value === 'ready').length, 1); assert.ok(f.calls.includes('question:workTarget')); assert.ok(f.calls.includes('local-stage')); assert.equal(f.timers.size, 0); assert.deepEqual([...f.records], before);
});

test('map and explicit work handoffs use validated patches and suppress stale saved local results', async () => {
  const map = fixture('https://guide.example/personal-route.html?path=university&city=any&teaching=english#result'); map.records.set(resultKey, { goal: 'travel' }); await map.restore.run();
  assert.equal(map.results.length, 0); assert.deepEqual(map.patches[0], { goal: 'study', city: 'any', studyTeaching: 'english', studyTarget: 'university', languagePath: 'skip' }); assert.ok(map.calls.includes('question:japanese'));
  const work = fixture('https://guide.example/personal-route.html?path=university&work=ssw#result'); await work.restore.run(); assert.equal(work.patches.length, 1); assert.equal(work.patches[0]!.goal, 'work'); assert.equal(work.patches[0]!.languageSchool, ''); assert.ok(work.calls.includes('question:workSector'));
});

test('account boot remains pending until its single load completes, keeps edit intent and clears the timer', async () => {
  const f = fixture('https://guide.example/personal-route.html?saved=study&edit=study'), answers = { goal: 'study', city: 'kyoto', budget: null };
  const run = f.restore.run(); assert.equal(f.restore.pending(), true); assert.ok(f.calls.includes('loading:true')); assert.equal(f.calls.includes('ready'), false);
  f.resolve(answers); await run; assert.deepEqual(f.results, [{ value: answers, persist: true }]); assert.equal(f.applied.at(-1), answers); assert.ok(f.calls.includes('account-stage:true')); assert.equal(f.restore.pending(), false); assert.equal(f.timers.size, 0); assert.equal(f.calls.filter(value => value.startsWith('load:')).length, 1);
});

test('explicit local continuation retains the question, restores focus and invalidates late success or failure', async () => {
  for (const outcome of ['resolve', 'reject']) {
    const f = fixture('https://guide.example/personal-route.html?saved=travel&edit=study&keep=yes#result'); f.state.focused = true; const run = f.restore.run();
    assert.equal(f.restore.continueLocal(), true); assert.equal(f.restore.continueLocal(), false); assert.equal(f.calls.filter(value => value === 'ready').length, 1); assert.ok(f.calls.includes('focus')); assert.equal(f.timers.size, 0);
    const before = [...f.calls]; if (outcome === 'resolve') f.resolve({ goal: 'travel' }); else f.reject(Error('late failure')); await run;
    assert.deepEqual(f.calls, before); assert.equal(f.results.length, 0); assert.equal(f.applied.length, 1); assert.equal(new URL(f.state.href).search, '?keep=yes');
  }
});

test('timeout opens the draft, shows a notice and ignores a later account response', async () => {
  const f = fixture('https://guide.example/personal-route.html?saved=travel'), run = f.restore.run(); f.timeout(); assert.equal(f.restore.pending(), false); assert.ok(f.calls.includes('notice:timeout')); assert.equal(f.timers.size, 0);
  const before = [...f.calls]; f.resolve({ goal: 'travel' }); await run; assert.deepEqual(f.calls, before); assert.equal(f.results.length, 0);
});

test('invalid or failed account reads unlock the questionnaire without deleting its draft', async () => {
  for (const outcome of ['invalid', 'failed']) {
    const f = fixture('https://guide.example/personal-route.html?saved=work'), before = structuredClone([...f.records]), run = f.restore.run();
    if (outcome === 'invalid') f.resolve(null); else f.reject(Error('offline')); await run;
    assert.ok(f.calls.includes(`notice:${outcome === 'invalid' ? 'login' : 'failed'}`)); assert.ok(f.calls.includes('ready')); assert.deepEqual([...f.records], before); assert.equal(f.results.length, 0);
  }
});

test('retiring during a pending read cancels its timer and prevents every late UI outcome', async () => {
  const f = fixture('https://guide.example/personal-route.html?saved=work'), run = f.restore.run(); f.restore.destroy(); f.restore.destroy(); const before = [...f.calls];
  f.resolve({ goal: 'work' }); await run; await f.restore.run(); f.restore.refresh(); assert.equal(f.restore.continueLocal(), false); assert.deepEqual(f.calls, before); assert.equal(f.results.length, 0); assert.equal(f.timers.size, 0);
});

test('a synchronously firing deadline does not start a now-obsolete account request', async () => {
  const f = fixture('https://guide.example/personal-route.html?saved=work'); const restore = createPlannerRestore(f.ports, { set(callback) { callback(); return 17; }, clear() {} });
  await restore.run(); assert.ok(f.calls.includes('notice:timeout')); assert.equal(f.calls.some(value => value.startsWith('load:')), false); assert.equal(f.calls.filter(value => value === 'ready').length, 1);
});
