import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { bindStudyRuntime } from '../frontend/route/study-runtime';
import type { StudyRuntimeConfig, StudyRuntimeHooks, StudyRuntimeModels, StudyRuntimeState, StudyRuntimeViews } from '../frontend/route/study-runtime';
import { createStudyPresentation } from '../frontend/route/study-presentation';
import { createStudyFields } from '../frontend/route/study-fields-data';
import { studyPlanText } from '../frontend/route/study-plan-copy';
import { considersEnglish } from '../frontend/route/languages';
import type { Language } from '../frontend/route/languages';

function fixture(language: Language = 'en') {
  const dom = new JSDOM('<main><section><form></form><div class="study-timeline"></div></section></main>');
  const d = dom.window.document, container = d.querySelector('main')!, section = d.querySelector('section')!, form = d.querySelector('form')!;
  const calls: string[] = [], notifications: unknown[] = [];
  const state: StudyRuntimeState = { school: 'language-0', city: 'Tokyo', confirmed: true, months: 12, start: '', housing: 'dorm', residenceCity: '', tuition: null, rent: 57000, living: 64000, flight: null, setup: null, funds: 0, reserve: 15 };
  const config: StudyRuntimeConfig = { ...studyPlanText(language), schoolType: 'language', list: [{ id: '', name: 'Choose' }, { id: 'language-0', name: 'Exact school' }], availableCities: ['Tokyo'], limit: 100000000 };
  let viewPorts: Parameters<StudyRuntimeViews['mountStudyView']>[3] | undefined;
  let later: () => void = () => assert.fail('No duration callback');
  let housing: (value: unknown) => boolean = () => assert.fail('No housing callback');
  let tariff: () => void = () => assert.fail('No tariff callback');
  const contexts: unknown[] = [];
  const views: StudyRuntimeViews = {
    createStudyPresentation, createStudyFields, considersEnglish,
    mountStudyPlanShell(host, packet) {
      calls.push('shell'); assert.equal(host, container); contexts.push(packet);
      return { section, form, receipt: d.createElement('div'), calendar: d.createElement('section'), housingHost: d.createElement('div'), active: () => true,
        onRetire: () => () => {}, placeHousing: () => { calls.push('placeHousing'); return true; }, update: () => true, basicTitle: () => true,
        dates: () => true, courseQuote: () => true, inquiry: () => null,
        schoolLink: value => { calls.push('link'); contexts.push(value); return true; },
      };
    },
    renderStudyTimeline() { calls.push('timeline'); return true; },
    mountStudyMoneyFields() { calls.push('money'); return { refresh: () => true, hint: () => true, readOnly: () => true }; },
    mountStudyTiming(_form, _data, actions) { calls.push('timing'); later = actions.onLater; return { update: () => true }; },
    mountStudySchool() { calls.push('school'); return { update: () => true, notice: () => {} }; },
    mountStudyEdits(_form, borrowed) { calls.push('edits'); assert.equal(borrowed, state); return { change: field => field.name === 'flight', destroy() {} }; },
    mountStudyActions(_form, borrowed) { calls.push('actions'); assert.equal(borrowed, state); return {
      confirmSchool: () => true, applyHousing: value => value === 'explicit', selectSchool: id => id === 'language-0', deferArrival: () => { calls.push('later'); return true; }, setDuration: () => true, destroy() {},
    }; },
    mountStudyView(_form, borrowed, _config, ports) { calls.push('view'); assert.equal(borrowed, state); viewPorts = ports; return { update: () => { calls.push('refresh'); return true; }, destroy() {} }; },
    guideLinks() { calls.push('guides'); },
  };
  const budget = { dateKnown: false, end: null };
  const legacy = { ...budget, complete: false, missing: [], total: 0, rentTotal: 0, livingTotal: 0, contingency: 0, monthly: 0, gap: 0, monthsLeft: null, monthlySavings: null };
  const hooks: StudyRuntimeHooks = {
    cities: () => ['Tokyo'], languageStage: id => id.startsWith('language-'), durationOptions: () => [12, 24], numeric: value => Number(value), referenceRent: () => 57000,
    calculate: borrowed => { calls.push('legacyBudget'); assert.equal(borrowed, state); return legacy; }, schoolData: () => ({ status: 'Borrowed recovery policy' }),
    changed: () => true, onChange: (...args) => { notifications.push(args); },
  };
  const root: StudyRuntimeModels = {
    JSGRouteLanguages: views, JSGGuideCatalog: { campusName: school => school.name, campusUrl: () => 'https://school.example/programmes', cityLabel: city => city },
    JSGHousingData: { cities: ['Tokyo'], reference: value => value },
    JSGSchoolInquiry: { mount: (_host, getState) => { calls.push('inquiry'); assert.equal(getState(), state); return { update() {} }; } },
    JSGStudyContinuation: { mount: (_host, borrowed) => { calls.push('continuation'); assert.equal(borrowed, state); return { update() {} }; } },
    JSGRouteBudget: {
      controls: (_form, borrowed) => { calls.push('budgetControls'); assert.equal(borrowed, state); return null; },
      calculate: (borrowed, school) => { assert.equal(borrowed, state); assert.equal(school.id, state.school); return budget; }, render() {},
    },
    JSGHousingGuide: { mount: (_host, options) => { calls.push('housing'); housing = options.onApply; contexts.push(options); return { update: context => { contexts.push(context); } }; } },
    JSGSchoolFeesUI: { schoolLabel: name => name, mount: (_form, borrowed, _name, _lang, onChange) => { calls.push('tariff'); assert.equal(borrowed, state); tariff = onChange; return null; } },
  };
  return { dom, state, config, root, hooks, calls, notifications, contexts, container, budget, legacy,
    ports() { assert.ok(viewPorts); return viewPorts; }, later: () => later(), housing: (value: unknown) => housing(value), tariff: () => tariff(),
  };
}

test('typed composition preserves the old mount order and one canonical state without saving during construction', () => {
  const f = fixture(), before = JSON.stringify(f.state);
  try {
    const binding = bindStudyRuntime(f.container, f.state, { goal: 'study' }, 'en', f.config, f.hooks, f.root);
    assert.deepEqual(f.calls, ['shell', 'timeline', 'money', 'timing', 'school', 'inquiry', 'continuation', 'budgetControls', 'placeHousing', 'housing', 'tariff', 'edits', 'actions', 'view', 'guides', 'link', 'refresh']);
    assert.equal(JSON.stringify(f.state), before); assert.equal(f.notifications.length, 0);
    assert.notEqual(binding.controller.state(), f.state); assert.deepEqual(binding.controller.state(), f.state);
    assert.equal(binding.controller.selected(), true); assert.equal(binding.controller.title(), 'Exact school · 12 months'); assert.equal(binding.controller.tasks().length, 6);
    assert.equal(binding.change({ name: 'flight', value: '0' }), true); assert.equal(binding.controller.selectSchool('foreign'), false);
    f.later(); assert.equal(f.calls.at(-1), 'later'); assert.equal(f.housing('explicit'), true); assert.equal(f.housing('not an action'), false);
  } finally { f.dom.window.close(); }
});
test('unified and legacy budgets retain exact borrowed results; housing context reads live residence without changing campus', () => {
  const f = fixture();
  try {
    bindStudyRuntime(f.container, f.state, { goal: 'study' }, 'en', f.config, f.hooks, f.root);
    const unified = f.ports().budget(); assert.equal(unified?.kind, 'unified'); assert.equal(unified?.value, f.budget);
    delete f.root.JSGRouteBudget;
    const legacy = f.ports().budget(); assert.equal(legacy?.kind, 'legacy'); assert.equal(legacy?.value, f.legacy);
    f.state.residenceCity = 'Kyoto'; f.ports().housing();
    assert.deepEqual(f.contexts.at(-1), { city: 'Kyoto', months: 12, housing: 'dorm', rent: 57000, school: null }); assert.equal(f.state.city, 'Tokyo');
    f.state.residenceCity = 'Tokyo'; f.ports().housing(); assert.equal((f.contexts.at(-1) as { school: { id: string } }).school.id, 'language-0');
    assert.equal(f.ports().hasReceipt(), false); assert.equal(f.notifications.length, 0);
    f.tariff(); assert.equal(f.calls.at(-1), 'refresh'); assert.equal(f.notifications.length, 1);
    const notice = f.notifications[0] as [StudyRuntimeState, string, string]; assert.notEqual(notice[0], f.state); assert.deepEqual(notice[0], f.state); assert.equal(notice[1], f.config.c.changed); assert.equal(notice[2], f.config.c.storage);
  } finally { f.dom.window.close(); }
});
test('all locales retain optional-model fallback, English separation and the existing residence-picker branch', () => {
  for (const language of ['ru', 'en', 'jp'] as const) for (const english of [false, true]) {
    const f = fixture(language);
    try {
      f.root.JSGJourneyPlan = { copy: { ru: { home: 'RU home', follow: 'RU follow' }, en: { home: 'EN home', follow: 'EN follow' }, jp: { home: 'JP home', follow: 'JP follow' } } };
      delete f.root.JSGHousingGuide; delete f.root.JSGSchoolFeesUI; delete f.root.JSGSchoolInquiry;
      const controller = bindStudyRuntime(f.container, f.state, { goal: 'study', studyTarget: 'university', studyTeaching: english ? 'english' : 'japanese' }, language, f.config, f.hooks, f.root).controller;
      assert.equal(f.calls.includes('continuation'), !english); assert.equal(controller.label, f.config.c.choose);
      assert.ok((f.contexts[0] as { residence: unknown }).residence); assert.equal(f.notifications.length, 0);
    } finally { f.dom.window.close(); }
  }
});
