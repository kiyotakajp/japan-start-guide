import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { JSDOM, VirtualConsole } from 'jsdom';
import { App } from '../frontend/App';
import { pensionForms, pensionSources, pensionFollowup, pensionChecked } from '../frontend/guide/pension-help';
import { letterFieldGuides } from '../frontend/guide/letter-fields';
import { japaneseLetters } from '../frontend/guide/japanese-letters';
import { filterPlannerIds, isPlannerId, plannerTitles } from '../frontend/guide/planning-documents';

test('every notice explains real fields and never asks readers to fill issuer-owned notices', () => {
  assert.deepEqual(Object.keys(letterFieldGuides), japaneseLetters.map(x => x.id));
  for (const [id, guide] of Object.entries(letterFieldGuides)) {
    assert.ok(guide.fields.length >= 4);
    for (const lang of ['ru', 'en', 'jp'] as const) {
      assert.ok(guide.instruction[lang].length > 20, `${id}/${lang} instruction`);
      for (const field of guide.fields) {
        assert.ok(field.where[lang].length > 3);
        assert.ok(field.help[lang].length > 10, `${id}/${lang}/${field.label}`);
        assert.notEqual(field.action, 'write', `${id} is a notice, not an application`);
        if (field.action === 'online') assert.equal(id, 'redelivery');
      }
    }
  }
  assert.match(letterFieldGuides['bank-information'].instruction.ru, /не анкета/);
  assert.match(letterFieldGuides['medical-statement'].instruction.ru, /не требование оплатить/);
  assert.match(letterFieldGuides['immigration-documents'].instruction.ru, /не заявитель/);
});

test('pension guide is searchable with separate official forms, source metadata and complete localization', () => {
  assert.ok(isPlannerId('pension-help'));
  for (const query of ['пенсия', 'освобождение', 'отказаться', 'ненкин', '学生納付特例', 'pension']) assert.ok(filterPlannerIds(query, 'all').includes('pension-help'));
  for (const category of ['study', 'arrival', 'work', 'practical'] as const) assert.ok(filterPlannerIds('', category).includes('pension-help'));
  for (const source of Object.values(pensionSources)) {
    assert.equal(new URL(source.url).protocol, 'https:');
    assert.ok(['www.nenkin.go.jp','www.city.yokohama.lg.jp'].includes(new URL(source.url).host));
  }
  const manifest = JSON.parse(readFileSync(new URL('../assets/images/pension/sources.json', import.meta.url), 'utf8'));
  for (const [id, form] of Object.entries(pensionForms)) {
    const asset = manifest.assets.find((x: { id: string }) => x.id === id);
    assert.equal(asset.page, 2);
    assert.equal(asset.source, form.pdf);
    assert.equal(asset.width, form.width);
    assert.equal(asset.height, form.height);
    assert.equal(statSync(new URL(`..${form.image}`, import.meta.url)).size, asset.bytes);
    assert.ok(asset.bytes < 500_000);
    assert.match(asset.originalSha256, /^[a-f0-9]{64}$/);
    assert.ok(form.fields.some(x => x.action === 'office'));
    for (const lang of ['ru','en','jp'] as const) {
      for (const value of [form.title, form.eligibility, form.period, ...form.prepare, ...form.fields.flatMap(x => [x.where,x.help]), ...pensionFollowup.map(x => x.text)]) assert.ok(value[lang].length > 4);
    }
  }
  assert.match(pensionForms.student.period.ru, /апрель–март/);
  assert.match(pensionForms.exemption.period.ru, /июль–июнь/);
  assert.match(pensionForms.student.eligibility.ru, /не списание/);
  assert.match(pensionForms.student.eligibility.ru, /не равен зарплате/);
  assert.equal(pensionForms.exemption.fields.find(x => x.label === '⑨ 免除等区分')?.action, 'check');
});

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://guide.example/guide.html', pretendToBeVisual: true, virtualConsole: new VirtualConsole() });
const w = dom.window;
for (const key of ['window','document','Node','HTMLElement','HTMLInputElement','Event','MouseEvent','FormData','StorageEvent','navigator'] as const)
  Object.defineProperty(globalThis, key, { value: key === 'window' ? w : w[key], configurable: true, writable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, requestAnimationFrame: (cb: FrameRequestCallback) => { cb(0); return 1; }, cancelAnimationFrame: () => {} });
w.matchMedia = () => Object.assign(new w.EventTarget(), { matches: false, media: '', onchange: null, addListener() {}, removeListener() {} });
w.HTMLElement.prototype.scrollIntoView = function() {};
const { render, cleanup, fireEvent } = await import('@testing-library/react');
const originalFetch = globalThis.fetch;
afterEach(() => { cleanup(); w.localStorage.clear(); w.sessionStorage.clear(); w.history.replaceState(null, '', '/guide.html'); globalThis.fetch = originalFetch; });
function open() { w.history.replaceState(null, '', '/guide.html#pension-help'); return render(<App page="guide"/>); }

test('direct pension route switches the actual form, PDF pages, field explanations and language', () => {
  const v = open();
  assert.equal(v.container.querySelector('#guide-planner-heading')?.textContent, plannerTitles['pension-help'].ru);
  assert.equal(v.container.querySelector('time')?.dateTime, pensionChecked);
  for (const [lang, label] of [['ru','Русский'],['en','English'],['jp','日本語']] as const) {
    fireEvent.click(v.getByRole('button', { name: label }));
    for (const form of Object.values(pensionForms)) {
      fireEvent.click(v.getByRole('button', { name: `${form.title[lang]} — ${form.japanese}` }));
      assert.equal(v.container.querySelectorAll('.pension-switch [aria-pressed=true]').length, 1);
      const img = v.container.querySelector<HTMLImageElement>('.pension-specimen img')!;
      assert.equal(img.getAttribute('src'), form.image);
      assert.equal(img.width, form.width);
      assert.equal(img.height, form.height);
      assert.deepEqual([...v.container.querySelectorAll<HTMLAnchorElement>('.pension-downloads a')].map(x=>x.href), [`${form.pdf}#page=3`,`${form.pdf}#page=2`]);
      assert.equal(v.container.querySelectorAll('.document-field').length, form.fields.length);
      for (const field of form.fields) assert.ok(v.container.querySelector('.pension-fields')?.textContent?.includes(field.help[lang]));
      for (const link of v.container.querySelectorAll<HTMLAnchorElement>('.pension-help a[target=_blank]')) assert.equal(link.rel, 'noopener noreferrer');
    }
  }
});

test('pension guide sends no requests, collects no identifiers and prints only on request', () => {
  let requests = 0, prints = 0;
  globalThis.fetch = async () => { requests++; throw Error('Unexpected request'); };
  w.print = () => { prints++; };
  const v = open();
  const saved = w.localStorage.length;
  fireEvent.click(v.getByRole('button', { name: 'Я не студент — 免除・納付猶予' }));
  assert.equal(v.container.querySelectorAll('.pension-help input, .pension-help textarea, .pension-help form').length, 0);
  assert.equal(requests, 0);
  assert.equal(w.localStorage.length, saved);
  assert.equal(w.sessionStorage.length, 0);
  assert.equal(prints, 0);
  fireEvent.click(v.getByRole('button', { name: 'Печать / сохранить PDF' }));
  assert.equal(prints, 1);
  assert.ok(v.container.querySelector('.pension-help a[href="#japanese-letters"]'));
  assert.ok(v.container.querySelector('.pension-help a[href="#insurance-pension"]'));
});

test('pension notice and insurance article offer a direct route to the separate pension guide', () => {
  w.history.replaceState(null, '', '/guide.html#japanese-letters');
  let v = render(<App page="guide"/>);
  const notice = japaneseLetters.find(x => x.id === 'pension')!;
  fireEvent.click(v.getByRole('button', { name: name => name.startsWith(notice.title.ru) && name.includes(notice.japanese) }));
  assert.ok(v.container.querySelector('.letters-field-guide a[href="#pension-help"]'));
  cleanup();
  w.history.replaceState(null, '', '/guide.html#insurance-pension');
  v = render(<App page="guide"/>);
  assert.ok(v.container.querySelector('.guide-related[href="#pension-help"]'));
});
