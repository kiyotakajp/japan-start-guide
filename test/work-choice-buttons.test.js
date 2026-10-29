import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInContext } from 'node:vm';
import { JSDOM } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const css = await read('assets/css/work-guide.css');
const sources = await Promise.all(['dist/client/assets/route-languages.js', 'assets/js/work-explorer.js', 'assets/js/work-guide.js'].map(read));
const choice = '.work-explorer-body > button[data-quiz-value], .work-route-options button[data-work-choose]';
const styledChoice = `html body.site-refresh :is(${choice})`;

function fixture() {
  const dom = new JSDOM('<!doctype html><body class="site-refresh"><main></main></body>', { runScripts: 'outside-only' });
  for (const source of sources) runInContext(source, dom.getInternalVMContext());
  const style = dom.window.document.createElement('style');
  style.textContent = css;
  dom.window.document.head.append(style);
  return dom;
}

for (const lang of ['ru', 'en', 'jp']) {
  test(`shared choice styling covers every route and SSW field, including post-study choices (${lang})`, () => {
    const dom = fixture(), w = dom.window, d = w.document;
    try {
      for (const [name, count, settings] of [['workTarget', 5, {}], ['workSector', 19, {}], ['workTarget', 4, { excludeTargets: ['baito'] }]]) {
        const group = d.createElement('div'), select = d.createElement('select'), picked = [];
        group.className = 'quiz-options';
        select.name = name;
        for (const [id, title] of w.JSGWorkGuide.options(lang)[name]) select.add(new w.Option(title, id));
        w.JSGRouteLanguages.unmountSummaries(d.querySelector('main'));
        d.querySelector('main').replaceChildren(group);
        assert.equal(w.JSGWorkExplorer.quizOptions(group, select, lang, id => picked.push(id), settings), true);
        const buttons = [...group.querySelectorAll(choice)];
        assert.equal(buttons.length, count);
        assert.equal(group.querySelector('.work-undecided button').matches(choice), false, 'undecided stays a secondary choice');
        for (const button of buttons) {
          assert.equal(button.matches(styledChoice), true);
          assert.equal(button.type, 'button');
          assert.equal(button.tabIndex, 0);
          assert.ok(button.textContent.trim());
          button.click();
          assert.equal(picked.at(-1), button.dataset.quizValue);
          const last = picked.length;
          button.disabled = true;
          button.click();
          assert.equal(picked.length, last);
          button.disabled = false;
          button.setAttribute('aria-pressed', 'true');
          assert.equal(button.matches(`${styledChoice}[aria-pressed="true"]`), true);
        }
      }
    } finally { w.close(); }
  });
}

test('work comparison uses the same CTA without highlighting unrelated guide links', () => {
  const dom = fixture(), w = dom.window, d = w.document, main = d.querySelector('main');
  try {
    const picked = [];
    const host = w.JSGWorkGuide.mount(main, { goal: 'work', workTarget: 'company', education: 'bachelor', japanese: 'n2' }, 'ru', patch => picked.push(patch), () => false, { container: main });
    const buttons = [...host.querySelectorAll(choice)];
    assert.equal(buttons.length, 5);
    assert.ok(buttons.every(button => button.matches(styledChoice)));
    assert.equal(buttons.filter(button => button.getAttribute('aria-pressed') === 'true').length, 1);
    assert.equal(host.querySelector('a.btn-secondary').matches(styledChoice), false);
    for (const button of buttons) {
      button.click();
      assert.equal(picked.at(-1).workTarget, button.dataset.workChoose);
    }
    const disabled = w.JSGWorkGuide.mount(main, { goal: 'work' }, 'ru', () => assert.fail('busy choice must not activate'), () => true, { container: main });
    for (const button of disabled.querySelectorAll(choice)) {
      assert.equal(button.disabled, true);
      button.click();
    }
  } finally { w.close(); }
});

test('CTA styles include visible selection, focus, wrapping, disabled and accessibility fallbacks', () => {
  const dom = fixture();
  try {
    const rules = [...dom.window.document.styleSheets[0].cssRules];
    const base = rules.find(rule => rule.selectorText === styledChoice);
    assert.ok(base, 'the shared selector must be valid CSS');
    assert.equal(base.style.getPropertyValue('min-height'), '52px');
    assert.equal(base.style.getPropertyValue('width'), '100%');
    assert.equal(base.style.getPropertyValue('white-space'), 'normal');
    assert.equal(base.style.getPropertyValue('overflow-wrap'), 'anywhere');
    assert.ok(base.style.getPropertyValue('box-shadow').includes('--choice-glow'));
    const selected = rules.find(rule => rule.selectorText === `${styledChoice}[aria-pressed="true"]::after`);
    assert.ok(selected.style.getPropertyValue('content').includes('✓'));
    assert.match(css, /:focus-visible\s*\{\s*outline: 3px solid var\(--ui-ink\);\s*outline-offset: 4px/);
    assert.match(css, /:is\(:disabled, \[aria-disabled="true"\]\)[\s\S]*?cursor: not-allowed/);
    assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?transition: none/);
    assert.match(css, /@media \(forced-colors: active\)[\s\S]*?color: HighlightText/);
  } finally { dom.window.close(); }
});

test('button text clears WCAG AA contrast on both gradient endpoints in both states', () => {
  const luminance = hex => {
    const rgb = hex.slice(1).match(/../g).map(part => parseInt(part, 16) / 255).map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
    return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
  };
  const fills = [...css.matchAll(/--choice-fill: linear-gradient\(115deg, (#[a-f\d]{6}), (#[a-f\d]{6})\);\s*--choice-ink: (#[a-f\d]{6})/g)];
  assert.equal(fills.length, 2);
  for (const [, start, end, ink] of fills) for (const fill of [start, end]) {
    const ratio = (luminance(fill) + .05) / (luminance(ink) + .05);
    assert.ok(ratio >= 4.5, `${ink} on ${fill}: ${ratio.toFixed(2)}`);
  }
});

test('every page loading the shared buttons requests the updated stylesheet', async () => {
  for (const page of ['personal-route.html', 'move.html']) assert.match(await read(page), /work-guide\.css\?v=choice-glow-v1/);
});
