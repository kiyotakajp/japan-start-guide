import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';

const read = path => readFile(new URL(`../${path}`, import.meta.url));
const html = (await read('personal-route.html')).toString();
const css = (await read('assets/css/route-goals.css')).toString();
const goals = ['study', 'work', 'move', 'travel'];

test('goal illustrations preserve native radio selection and translated labels', () => {
  const dom = new JSDOM(html);
  try {
    const { document, FormData } = dom.window;
    const cards = document.querySelectorAll('.route-choice-grid-goals .route-goal-card');
    assert.equal(cards.length, 4);
    for (const [index, goal] of goals.entries()) {
      const card = cards[index];
      const radio = card.querySelector('input');
      assert.equal(radio.name, 'goal');
      assert.equal(radio.value, goal);
      assert.equal(radio.type, 'radio');
      assert.equal(radio.required, true);
      assert.equal(radio.disabled, false);
      assert.equal(radio.tabIndex, 0);
      assert.equal(radio.nextElementSibling.className, 'route-goal-surface');
      assert.ok(card.querySelector('strong[data-route-copy]'));
      assert.ok(card.querySelector('small[data-route-copy]'));
      // Images and nested copy must both activate the label's native input.
      card.querySelector('img').click();
      assert.equal(document.querySelectorAll('[name=goal]:checked').length, 1);
      assert.equal(new FormData(document.querySelector('#routeForm')).get('goal'), goal);
      card.querySelector('strong').click();
      assert.equal(radio.checked, true);
    }
  } finally { dom.window.close(); }
});

test('goal images are local, decorative, dimensioned and within the loading budget', async () => {
  const dom = new JSDOM(html);
  try {
    let total = 0;
    for (const goal of goals) {
      const img = dom.window.document.querySelector(`.route-goal-card--${goal} img`);
      assert.equal(img.getAttribute('alt'), '');
      assert.equal(img.parentElement.getAttribute('aria-hidden'), 'true');
      assert.equal(img.getAttribute('width'), '768');
      assert.equal(img.getAttribute('height'), '512');
      const src = `assets/images/route-goals/${goal}-v1.webp`;
      assert.equal(img.getAttribute('src'), src);
      const data = await read(src);
      assert.equal(data.subarray(0, 4).toString(), 'RIFF');
      assert.equal(data.subarray(8, 12).toString(), 'WEBP');
      assert.ok(data.length < 130_000, `${goal} is too large`);
      total += data.length;
    }
    assert.ok(total < 400_000, 'The four previews should stay below 400 KB together');
  } finally { dom.window.close(); }
});

test('goal accents include selection, keyboard focus, responsive and reduced-motion styles', () => {
  assert.match(html, /route-goals\.css\?v=illustrated-v1/);
  for (const goal of goals.slice(1)) assert.ok(css.includes(`.route-goal-card--${goal}`));
  assert.equal(new Set([...css.matchAll(/--goal-accent: (#[\da-f]{6})/g)].map(match => match[1])).size, 4);
  assert.match(css, /input:checked \+ \.route-goal-surface/);
  assert.match(css, /input:focus-visible \+ \.route-goal-surface/);
  assert.match(css, /max-width: 1060px/);
  assert.match(css, /max-width: 600px/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /forced-colors: active/);
  assert.doesNotMatch(css, /animation\s*:/);
});
