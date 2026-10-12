import test from 'node:test';
import assert from 'node:assert/strict';
import * as context from '../frontend/route/study-context';
import { cities, normalize, queryString, readLocation, routeUrl } from '../frontend/map/model';

test('study handoff round-trips each language, path and city through the map', () => {
  for (const teaching of ['any', 'japanese', 'english', 'both'] as const) for (const path of context.studyPaths) {
    const c = context.normalize({ path, teaching, city: 'Kyoto' });
    const map = readLocation(new URL(context.mapUrl(c), 'https://example.test').search);
    assert.equal(map.filters.path, path); assert.equal(map.filters.teaching, teaching); assert.equal(map.selected, 'kyoto');
    const route = context.read(new URL(routeUrl(cities.find(city => city.id === 'kyoto')!, map.filters), 'https://example.test').search);
    assert.deepEqual(route, c);
    assert.deepEqual(context.read(new URL(context.catalogueUrl(c, 'university-11'), 'https://example.test').search), c);
  }
});
test('undecided city remains undecided and calculator city is authoritative, even when cleared', () => {
  const a = { goal: 'study', studyTarget: 'university', studyTeaching: 'english', city: 'any' };
  assert.equal(new URL(context.mapUrl(context.fromAnswers(a)), 'https://example.test').searchParams.has('city'), false);
  assert.equal(context.fromAnswers({ ...a, city: 'tokyo', studyPlan: { city: 'Kyoto' } }).city, 'kyoto');
  assert.equal(context.fromAnswers({ ...a, city: 'tokyo', studyPlan: { city: '' } }).city, 'any');
});
test('preparatory and direct choices and work goal survive navigation', () => {
  for (const target of ['university', 'college']) for (const languagePath of ['school', 'skip']) {
    const c = context.fromAnswers({ goal: 'study', studyTarget: target, languagePath, city: 'kyoto', studyTeaching: 'both' });
    const a = context.answers(c); assert.equal(a.studyTarget, target); assert.equal(a.languagePath, languagePath);
  }
  const c = context.fromAnswers({ goal: 'work', languagePath: 'school', city: 'any' });
  const state = readLocation(new URL(context.mapUrl(c), 'https://example.test').search);
  const restored = readLocation(queryString(state.filters, state.selected));
  assert.equal(restored.filters.goal, 'work'); assert.equal(restored.filters.preparation, 'school');
  assert.equal(context.answers(c).languagePath, 'school');
});
test('only whitelisted public preferences go into a handoff URL', () => {
  const value = { path: 'university', teaching: 'english', city: 'kyoto', budget: 999, email: 'private@example.test', saved: 'study', url: 'https://evil.test' };
  const url = context.catalogueUrl(context.normalize(value), '"><script>');
  assert.equal(url, '/move.html?path=university&teaching=english&city=kyoto#study');
  assert.equal(context.read('?path=evil&city=kyoto'), null);
  assert.equal(context.read('?mapPath=university&mapCity=not-a-city'), null);
  assert.equal(context.read('?path=college&teaching=bad')?.teaching, 'any');
  assert.deepEqual(context.normalize(), { path: 'all', teaching: 'any', city: 'any' });
});
test('map reset removes transferred preferences; no city is invented for a multi-campus school', () => {
  assert.equal(queryString(normalize(), null), '');
  const q = new URL(context.routeUrl(context.normalize({ path: 'language' }), 'language-10'), 'https://example.test').searchParams;
  assert.equal(q.get('quickCity'), ''); assert.equal(q.has('city'), false);
});
test('context city list covers every map location and Japanese matching stays shared', () => {
  assert.deepEqual([...context.studyCities].sort(), cities.map(city => city.key).sort());
  assert.equal(context.hasJapanese('university', 'English only'), false);
  assert.equal(context.hasJapanese('university', 'Обучение на японском'), true);
  assert.equal(context.languageFirst('language', 'language-university'), true);
  assert.equal(context.languageFirst('language', 'language'), false);
});
