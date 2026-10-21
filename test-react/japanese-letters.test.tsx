import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { findLetterTypes, japaneseLetters, letterSources, letterTerms, lettersChecked } from '../frontend/guide/japanese-letters';
import { filterPlannerIds, isPlannerId, plannerTitles } from '../frontend/guide/planning-documents';
import { isGuideId } from '../frontend/guide/content';
import { letterIllustrations } from '../frontend/guide/letter-illustrations';
import { letterFieldGuides } from '../frontend/guide/letter-fields';

test('every letter has a sourced lightweight WebP example with original dimensions and localized guidance', () => {
  assert.deepEqual(Object.keys(letterIllustrations), japaneseLetters.map(item => item.id));
  assert.equal(new Set(Object.values(letterIllustrations).map(item => item.src)).size, 8);
  const provenance = JSON.parse(readFileSync(new URL('../assets/images/letters/sample-sources.json', import.meta.url), 'utf8'));
  assert.equal(provenance.assets.length, 8);
  assert.equal(provenance.checked, '2026-10-21');
  for (const [id, item] of Object.entries(letterIllustrations)) {
    assert.match(item.src, /^\/assets\/images\/letters\/[a-z-]+\.webp$/);
    const path = new URL(`..${item.src}`, import.meta.url);
    assert.ok(statSync(path).size < 200_000, `Keep ${item.src} lightweight`);
    const header = readFileSync(path).subarray(0, 12);
    assert.equal(header.toString('ascii', 0, 4), 'RIFF');
    assert.equal(header.toString('ascii', 8, 12), 'WEBP');
    const source = provenance.assets.find((asset: { id: string }) => asset.id === id);
    assert.ok(source);
    assert.equal(item.src, `/assets/images/letters/${source.file}`);
    assert.equal(item.width, source.width);
    assert.equal(item.height, source.height);
    assert.equal(statSync(path).size, source.bytes);
    assert.equal(new URL(item.source.url).protocol, 'https:');
    assert.match(source.originalSha256, /^[a-f0-9]{64}$/);
    assert.ok(item.source.name.length > 5);
    assert.ok(item.width > 300 && item.height > 300);
    for (const lang of ['ru', 'en', 'jp'] as const) {
      assert.ok(item.alt[lang].length > 20);
      assert.ok(item.clue[lang].length > 30);
      assert.ok(item.note[lang].length > 40);
    }
  }
  assert.match(letterIllustrations['immigration-documents'].note.ru, /Архивная.*не сайт миграционной службы/);
  assert.match(letterIllustrations.reminder.note.ru, /справочный макет/);
  assert.match(letterIllustrations['bank-information'].note.ru, /конверта и открытки/);
});

test('eight original letter guides include complete localizations, questions, sources and real related articles', () => {
  assert.equal(japaneseLetters.length, 8);
  assert.equal(new Set(japaneseLetters.map(x => x.id)).size, 8);
  assert.match(lettersChecked, /^\d{4}-\d{2}-\d{2}$/);
  const hosts = new Set(['www.city.shinjuku.lg.jp', 'www.city.yokohama.lg.jp', 'www.nenkin.go.jp', 'www.post.japanpost.jp', 'www.jp-bank.japanpost.jp', 'www.moj.go.jp', 'www.nta.go.jp']);
  for (const item of japaneseLetters) {
    assert.equal(item.steps.length, 3);
    assert.ok(isGuideId(item.related));
    assert.match(item.reading, /^[\u3040-\u309fー。、\s]+$/);
    assert.ok(item.phrase.endsWith('。'));
    for (const lang of ['ru', 'en', 'jp'] as const) {
      for (const value of [item.title, item.meaning, item.deadline, ...item.steps, item.caution, item.contact, item.translation])
        assert.ok(value[lang].length >= 5, `${item.id}/${lang}`);
    }
    assert.ok(item.sources.length);
    for (const source of item.sources) {
      const url = new URL(source.url);
      assert.equal(url.protocol, 'https:');
      assert.ok(hosts.has(url.hostname));
    }
  }
  assert.equal(letterTerms.length, 9);
  assert.match(letterSources.scam.url, /^https:\/\/www\.nta\.go\.jp\//);
});

test('title matching is bounded and never automatically classifies an ambiguous payment slip', () => {
  assert.equal(findLetterTypes('').length, 8);
  assert.equal(findLetterTypes('   ').length, 8);
  assert.deepEqual(findLetterTypes('年金').map(x => x.id), ['pension']);
  assert.deepEqual(findLetterTypes('ＢＡＮＫ').map(x => x.id), ['bank-information']);
  assert.deepEqual(findLetterTypes('банк').map(x => x.id), ['bank-information']);
  assert.deepEqual(findLetterTypes('налог').map(x => x.id), ['resident-tax']);
  assert.equal(findLetterTypes('納付書').length, 3);
  for (const query of ['<script>alert(1)</script>', 'a'.repeat(121), 'нет такого письма', '銀行 年金', '!!!']) assert.deepEqual(findLetterTypes(query), []);
});

test('letter guide participates in global search and relevant categories', () => {
  assert.ok(isPlannerId('japanese-letters'));
  for (const query of ['письма', 'уведомление', '督促状', 'letter', '納付書']) assert.ok(filterPlannerIds(query, 'all').includes('japanese-letters'));
  for (const category of ['arrival', 'language', 'practical'] as const) assert.ok(filterPlannerIds('', category).includes('japanese-letters'));
  assert.ok(!filterPlannerIds('', 'study').includes('japanese-letters'));
});

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://guide.example/guide.html', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
const w = dom.window;
for (const key of ['window','document','Node','HTMLElement','HTMLInputElement','Event','MouseEvent','FormData','StorageEvent','navigator'] as const)
  Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: (cb: FrameRequestCallback) => { cb(0); return 1; }, cancelAnimationFrame: () => {} });
w.matchMedia = () => Object.assign(new w.EventTarget(), { matches: false, media: '', onchange: null, addListener() {}, removeListener() {} });
w.HTMLElement.prototype.scrollIntoView = function() {};
const { render, cleanup, fireEvent, act } = await import('@testing-library/react');
const originalFetch = globalThis.fetch;
afterEach(() => {
  cleanup(); w.localStorage.clear(); w.sessionStorage.clear(); w.history.replaceState(null, '', '/guide.html'); globalThis.fetch = originalFetch;
  Object.defineProperty(w.navigator, 'clipboard', { value: undefined, configurable: true });
});
function open() { w.history.replaceState(null, '', '/guide.html#japanese-letters'); return render(<App page="guide"/>); }
function choose(view: ReturnType<typeof open>, id: string, lang: 'ru' | 'en' | 'jp' = 'ru') {
  const item = japaneseLetters.find(x => x.id === id)!;
  fireEvent.click(view.getByRole('button', { name: name => name.startsWith(item.title[lang]) && name.includes(item.japanese) }));
}

test('direct link starts unselected; all choices render localized details, actionable checks and safe sources', () => {
  const v = open();
  assert.equal(v.container.querySelector('#guide-planner-heading')?.textContent, plannerTitles['japanese-letters'].ru);
  assert.equal(v.container.querySelector('time')?.dateTime, lettersChecked);
  assert.ok(v.getByRole('heading', { name: 'Выбери письмо, чтобы увидеть разбор' }));
  assert.equal(v.container.querySelectorAll('.letters-choices button').length, 8);
  for (const thumbnail of v.container.querySelectorAll<HTMLImageElement>('.letters-choice-image')) {
    assert.equal(thumbnail.alt, '');
    assert.equal(thumbnail.getAttribute('loading'), 'lazy');
    assert.ok(thumbnail.width > 0 && thumbnail.height > 0);
  }
  for (const [lang, label] of [['ru', 'Русский'], ['en', 'English'], ['jp', '日本語']] as const) {
    fireEvent.click(v.getByRole('button', { name: label }));
    for (const item of japaneseLetters) {
      choose(v, item.id, lang);
      assert.equal(w.document.activeElement?.id, 'letters-result-title');
      assert.equal(v.container.querySelector('#letters-result-title')?.textContent, item.title[lang]);
      assert.equal(v.container.querySelector('.letters-deadline p')?.textContent, item.deadline[lang]);
      assert.equal(v.container.querySelectorAll('.letters-checklist input').length, 3);
      assert.equal(v.container.querySelectorAll('.document-field').length, letterFieldGuides[item.id].fields.length);
      assert.ok(v.container.querySelector('.letters-field-guide')?.textContent?.includes(letterFieldGuides[item.id].instruction[lang]));
      for (const field of letterFieldGuides[item.id].fields) {
        assert.ok(v.container.querySelector('.letters-field-guide')?.textContent?.includes(field.label));
        assert.ok(v.container.querySelector('.letters-field-guide')?.textContent?.includes(field.help[lang]));
      }
      const sample = v.container.querySelector<HTMLImageElement>('.letters-sample > img')!;
      assert.equal(sample.getAttribute('src'), letterIllustrations[item.id].src);
      assert.equal(sample.alt, letterIllustrations[item.id].alt[lang]);
      assert.equal(sample.width, letterIllustrations[item.id].width);
      assert.equal(sample.height, letterIllustrations[item.id].height);
      assert.ok(v.container.querySelector('.letters-sample figcaption')?.textContent?.includes(
        ({ ru: 'Пример того, как выглядит извещение', en: 'Example of what the notice looks like', jp: '通知の見た目の例' } as const)[lang]));
      const caption = v.container.querySelector('.letters-sample figcaption')!.textContent!;
      assert.ok(caption.includes(letterIllustrations[item.id].note[lang]));
      assert.doesNotMatch(caption, /с помощью ИИ|AI-generated|AIで作成/);
      const sourceLink = v.container.querySelector('.letters-sample-source a')!;
      assert.equal(sourceLink.getAttribute('href'), letterIllustrations[item.id].source.url);
      assert.ok(sourceLink.textContent?.includes(letterIllustrations[item.id].source.name));
      assert.ok(v.container.querySelector('.letters-recognition')?.textContent?.includes(letterIllustrations[item.id].clue[lang]));
      assert.equal(v.container.querySelector('.letters-sample a')?.getAttribute('href'), letterIllustrations[item.id].src);
      assert.equal((v.container.querySelector('#letters-phrase') as HTMLTextAreaElement).value, item.phrase);
      assert.ok(v.container.querySelector(`.letters-result a[href="#${item.related}"]`));
    }
  }
  for (const link of v.container.querySelectorAll<HTMLAnchorElement>('.letters-tool a[target="_blank"]')) assert.equal(link.rel, 'noopener noreferrer');
});

test('search clears a previously selected explanation, keeps ambiguous results manual and provides a reset', () => {
  const v = open();
  choose(v, 'pension');
  const field = v.getByLabelText('Название или тема письма') as HTMLInputElement;
  fireEvent.change(field, { target: { value: '納付書' } });
  assert.equal(v.container.querySelectorAll('.letters-choices button').length, 3);
  assert.equal(v.container.querySelectorAll('.letters-choices button[aria-pressed=true]').length, 0);
  assert.ok(v.getByRole('heading', { name: 'Выбери письмо, чтобы увидеть разбор' }));
  fireEvent.change(field, { target: { value: '<img src=x onerror=alert(1)>' } });
  assert.equal(v.container.querySelectorAll('.letters-choices button').length, 0);
  assert.ok(v.getByText(/Похожего типа пока нет/));
  assert.equal(v.container.querySelector('.letters-tool img'), null);
  assert.equal(v.container.querySelector('.letters-tool script'), null);
  fireEvent.click(v.getByRole('button', { name: 'Показать все типы' }));
  assert.equal(field.value, '');
  assert.equal(w.document.activeElement, field);
  assert.equal(v.container.querySelectorAll('.letters-choices button').length, 8);
});

test('check marks stay separate by letter and nothing sends, stores or uploads user input', () => {
  let calls = 0;
  globalThis.fetch = async () => { calls++; throw new Error('Unexpected request'); };
  const v = open();
  const stored = w.localStorage.length;
  choose(v, 'pension');
  fireEvent.click(v.container.querySelector('.letters-checklist input')!);
  choose(v, 'resident-tax');
  assert.equal((v.container.querySelector('.letters-checklist input') as HTMLInputElement).checked, false);
  choose(v, 'pension');
  assert.equal((v.container.querySelector('.letters-checklist input') as HTMLInputElement).checked, true);
  fireEvent.click(v.getByRole('button', { name: 'Выбрать другое письмо' }));
  assert.equal(w.document.activeElement?.id, 'letters-query');
  fireEvent.change(v.getByLabelText('Название или тема письма'), { target: { value: 'Private test heading' } });
  assert.equal(w.localStorage.length, stored);
  assert.equal(w.sessionStorage.length, 0);
  assert.equal(w.location.hash, '#japanese-letters');
  assert.equal(calls, 0);
  assert.equal(v.container.querySelectorAll('.letters-tool input[type=file]').length, 0);
  cleanup();
  const next = open();
  assert.equal((next.getByLabelText('Название или тема письма') as HTMLInputElement).value, '');
  choose(next, 'pension');
  assert.equal((next.container.querySelector('.letters-checklist input') as HTMLInputElement).checked, false);
});

test('copy uses only the public Japanese sample, has a fallback, and printing is explicit', async () => {
  const v = open(); let written = ''; let prints = 0;
  w.print = () => { prints++; };
  choose(v, 'bank-information');
  Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async (value: string) => { written = value; } }, configurable: true });
  await act(async () => { fireEvent.click(v.getByRole('button', { name: 'Скопировать фразу' })); });
  assert.equal(written, japaneseLetters.find(x => x.id === 'bank-information')!.phrase);
  assert.ok(v.getByText('Фраза скопирована.'));
  choose(v, 'redelivery');
  assert.equal(v.queryByText('Фраза скопирована.'), null);
  Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async () => { throw Error('denied'); } }, configurable: true });
  await act(async () => { fireEvent.click(v.getByRole('button', { name: 'Скопировать фразу' })); });
  assert.ok(v.getByText(/Копирование недоступно/));
  fireEvent.click(v.getByRole('button', { name: 'Выделить текст' }));
  const textarea = v.getByLabelText('Покажи сотруднику или прочитай') as HTMLTextAreaElement;
  assert.equal(textarea.readOnly, true);
  assert.equal(textarea.selectionStart, 0); assert.equal(textarea.selectionEnd, textarea.value.length);
  assert.equal(prints, 0);
  fireEvent.click(v.getByRole('button', { name: 'Печать / сохранить PDF' }));
  assert.equal(prints, 1);
});
