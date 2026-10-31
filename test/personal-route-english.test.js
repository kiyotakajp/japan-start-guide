import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { closeFixtures, tick, fixture, setValue, completeRoute } from "./helpers/personal-route-fixture.js";

// Keep every suite bounded: Node isolates test files, not individual cases.
afterEach(closeFixtures);

test('English preference, both proficiencies and exact-city programmes save and restore in every language', async t => {
    for (const lang of ['ru', 'en', 'jp']) {
        const saved = [], tasks = [];
        const account = { ready: Promise.resolve(true), saveItem: async item => { saved.push(item); return true; }, saveChecklistItems: async items => { tasks.push(items); return true; } };
        const ctx = await fixture(lang, { account }); t.after(() => ctx.dom.window.close());
        await completeRoute(ctx, { studyTarget: 'university', japanese: 'none', english: 'advanced', studyTeaching: 'english', city: 'kyoto' });
        const d = ctx.document, result = d.getElementById('routeResult');
        assert.equal(result.querySelector('.study-plan'), null);
        assert.equal(result.querySelectorAll('[data-result-block]').length, 4);
        assert.match(result.querySelector('[data-result-block=cost]').textContent, /Не рассчитано|Not calculated|未計算/);
        result.querySelector('[data-result-next]').click();
        assert.ok(d.activeElement.closest('[data-language-programmes]'));
        assert.deepEqual([...result.querySelectorAll('[data-english-programme]')].map(node => node.dataset.englishProgramme), ['ritsu-gs', 'doshisha-ila', 'kuas-engineering']);
        assert.equal(result.querySelectorAll('[data-study-school]').length, 0);
        assert.ok(result.querySelector('[data-language-programmes] a[href="https://en.ritsumei.ac.jp/e-ug/apply/howto.html/"]'));
        for (const nextLang of ['en', 'jp', 'ru']) {
            ctx.window.appI18n.changeLanguage(nextLang);
            const answers = JSON.parse(ctx.window.localStorage.getItem('jsgPersonalRouteResultV1'));
            assert.equal(answers.studyTeaching, 'english'); assert.equal(answers.japanese, 'none'); assert.equal(answers.english, 'advanced');
            if (nextLang !== 'ru') assert.doesNotMatch(result.querySelector('[data-language-programmes]').textContent, /[А-Яа-яЁё]/);
        }
        d.querySelector('[data-save-route]').click(); await tick();
        assert.equal(saved.length, 1); assert.equal(tasks[0].length, 3);
        assert.equal(saved[0].metadata.studyBudget, undefined);
        assert.equal(saved[0].metadata.studyFees, undefined);
        assert.equal(saved[0].metadata.answers.studyPlan, undefined);
        assert.equal(saved[0].metadata.planKey, 'studyEnglish');
        const restored = await fixture(lang, { url: 'https://guide.example/personal-route.html#result', storage: { jsgPersonalRouteResultV1: saved[0].metadata.answers } });
        t.after(() => restored.dom.window.close());
        assert.ok(restored.document.querySelector('[data-english-programme="ritsu-gs"]'));
        assert.equal(restored.document.querySelector('.study-plan'), null);
        assert.deepEqual(ctx.errors, []); assert.deepEqual(restored.errors, []);
        const accountRestore = await fixture(lang, { url: 'https://guide.example/personal-route.html?saved=study#result', account: { ready: Promise.resolve(true), loadPersonalRoute: async () => saved[0].metadata.answers } });
        t.after(() => accountRestore.dom.window.close());
        assert.equal(accountRestore.document.getElementById('routeForm').elements.studyTeaching.value, 'english');
        assert.equal(accountRestore.document.getElementById('routeForm').elements.english.value, 'advanced');
        assert.ok(accountRestore.document.querySelector('[data-english-programme="ritsu-gs"]'));
        assert.equal(accountRestore.document.querySelector('.study-plan'), null);
        assert.deepEqual(accountRestore.errors, []);
    }
});

test('English is not inferred from proficiency; unknown levels work and language-school preparation remains opt-in', async t => {
    const ctx = await fixture(); t.after(() => ctx.dom.window.close());
    await completeRoute(ctx, { studyTarget: 'university', japanese: 'unknown', english: 'beginner', studyTeaching: 'both', city: 'kyoto' });
    const d = ctx.document;
    assert.ok(d.querySelector('[data-english-programme="ritsu-gs"]'));
    d.querySelector('#routeResult [data-language-path=school]').click();
    assert.ok(d.querySelector('.study-plan'));
    assert.equal(d.querySelector('.study-continuation'), null);
    assert.equal(d.querySelector('[data-language-programmes]'), null);
    assert.ok([...d.getElementById('study-school').options].every(option => !option.value || option.value.startsWith('language-')));
    const choice = d.getElementById('study-school').options[1].value;
    setValue(ctx.window, d.getElementById('study-school'), choice);
    assert.equal(JSON.parse(ctx.window.localStorage.getItem('jsgPersonalRouteResultV1')).studyPlan.continuation.enabled, false);
    d.querySelector('#routeResult [data-language-path=skip]').click();
    assert.ok(d.querySelector('[data-english-programme="ritsu-gs"]'));
    const switchButton = [...d.querySelectorAll('[data-language-programmes] button')].find(button => button.textContent.includes('на японском'));
    switchButton.click();
    assert.equal(JSON.parse(ctx.window.localStorage.getItem('jsgPersonalRouteResultV1')).studyTeaching, 'japanese');
    assert.equal(d.querySelector('[data-language-programmes]'), null);
    assert.ok(d.querySelector('.study-plan'));
    assert.deepEqual(ctx.errors, []);
    const japanese = await fixture(); t.after(() => japanese.dom.window.close());
    await completeRoute(japanese, { studyTarget: 'university', japanese: 'n5', english: 'advanced', studyTeaching: 'japanese', city: 'kyoto' });
    assert.equal(japanese.document.querySelector('[data-language-programmes]'), null);
    assert.ok(japanese.window.JSGRouteMatcher.languagePath(JSON.parse(japanese.window.localStorage.getItem('jsgPersonalRouteResultV1'))));
});

test('English empty states do not substitute a city or university for a vocational college', async t => {
    for (const answers of [{ studyTarget: 'college', city: 'kyoto' }, { studyTarget: 'university', city: 'nagano' }]) {
        const ctx = await fixture(); t.after(() => ctx.dom.window.close());
        await completeRoute(ctx, { ...answers, studyTeaching: 'english', japanese: 'n2', english: 'unknown' });
        assert.equal(ctx.document.querySelectorAll('[data-english-programme]').length, 0);
        assert.equal(ctx.document.querySelector('.study-plan'), null);
        assert.match(ctx.document.querySelector('[data-language-programmes] [role=status]').textContent, /нет подтверждённого совпадения/);
        assert.deepEqual(ctx.errors, []);
    }
});
