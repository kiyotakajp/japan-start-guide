import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { StudyProgrammeField, StudyFeeDetails, StudyFeeHint } from '../frontend/route/StudyFees';
import type { StudyFeesData } from '../frontend/route/study-fees';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://guide.example' });
for (const key of ['window', 'document', 'HTMLElement', 'HTMLSelectElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : dom.window[key], configurable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const { render, fireEvent, cleanup } = await import('@testing-library/react');
const data = (): StudyFeesData => ({ language: 'en', selected: 'arc-shinjuku', official: false,
  options: [{ value: 'arc-tokyo', label: 'Tokyo · Academic preparation' }, { value: 'arc-shinjuku', label: 'Shinjuku · Academic preparation' }],
  quote: { status: 'available', total: 1785515, version: 'arc-shinjuku:verified', estimatedMaterials: true,
    parts: [['application', 30000], ['materials', 53515, 43010]],
    option: { id: 'arc-shinjuku', campus: 'Shinjuku', program: 'academic', group: 'arc', schedules: { 24: [4], 21: [7] },
      source: { url: 'https://school.example/fees.pdf', checked: '2026-09-05', scope: 'intake', from: '2027-04', until: '2028-01' } } },
});

test('native programme selection retains identity/focus and emits exactly one user change, not render changes', () => {
  let events = 0; const value = data(), view = (d: StudyFeesData) => <form onChange={() => { events++; }}><label htmlFor="study-feeOption"><StudyProgrammeField data={d} /></label></form>;
  const ui = render(view(value));
  try {
    const field = ui.container.querySelector('select')!; field.focus(); assert.equal(field.value, 'arc-shinjuku');
    ui.rerender(view({ ...value, language: 'jp', selected: 'arc-tokyo' })); assert.equal(ui.container.querySelector('select'), field); assert.equal(document.activeElement, field); assert.equal(events, 0);
    field.value = 'arc-shinjuku'; fireEvent.change(field); assert.equal(events, 1); assert.deepEqual(new dom.window.FormData(field.form!).getAll('feeOption'), ['arc-shinjuku']);
    ui.rerender(view({ ...value, options: [], selected: '' })); assert.equal(field.disabled, true); assert.equal(field.options.length, 0); assert.equal(new dom.window.FormData(field.form!).has('feeOption'), false);
  } finally { cleanup(); }
});

test('fee details preserve exact ranges, total, provenance, intake schedules and the manual mode warning', () => {
  const ui = render(<StudyFeeDetails data={data()} onApply={() => {}} />);
  try {
    assert.match(ui.container.querySelector('dl')!.textContent!, /¥43,010–¥53,515/); assert.match(ui.container.querySelector('.study-tariff-total')!.textContent!, /¥1,785,515/);
    assert.match(ui.container.textContent!, /sample book costs/); assert.match(ui.container.textContent!, /24 months — Apr/);
    assert.match(ui.container.querySelector('.study-tariff-meta')!.textContent!, /2026-09-05.*Intake period: 2027-04 → 2028-01/);
    assert.match(ui.container.querySelector('.study-tariff-status')!.textContent!, /your own amount/);
    const link = ui.container.querySelector('a')!; assert.equal(link.href, 'https://school.example/fees.pdf'); assert.equal(link.rel, 'noopener noreferrer');
  } finally { cleanup(); }
});

test('explicit tariff action respects inherited fieldset locking and disappears when official or unsupported', () => {
  let applied = 0; const value = data(), view = (d: StudyFeesData) => <fieldset><StudyFeeDetails data={d} onApply={() => { applied++; }} /></fieldset>;
  const ui = render(view(value));
  try {
    const action = ui.container.querySelector<HTMLButtonElement>('[data-apply-tariff]')!, fieldset = ui.container.querySelector('fieldset')!;
    fieldset.disabled = true; fireEvent.click(action); assert.equal(applied, 0); fieldset.disabled = false; fireEvent.click(action); assert.equal(applied, 1);
    ui.rerender(view({ ...value, official: true })); assert.equal(ui.container.querySelector('[data-apply-tariff]'), null);
    ui.rerender(view({ ...value, quote: { status: 'unsupported' } })); assert.equal(ui.container.querySelector('[data-apply-tariff],dl,a'), null);
  } finally { cleanup(); }
});

test('unsupported/schedule/date are unknown fees, never a zero total or a made-up current tariff', () => {
  const value = data(), available = value.quote; assert.notEqual(available.status, 'unsupported'); if (available.status === 'unsupported') return;
  const ui = render(<StudyFeeDetails data={{ ...value, quote: { status: 'unsupported' } }} onApply={() => {}} />);
  try {
    for (const status of ['schedule', 'date'] as const) {
      ui.rerender(<StudyFeeDetails data={{ ...value, quote: { status, option: available.option } }} onApply={() => {}} />);
      assert.equal(ui.container.querySelector('dl,[data-apply-tariff],.visitor-price'), null); assert.ok(ui.container.querySelector('.study-tariff-meta')); assert.ok(ui.container.querySelector('a'));
    }
  } finally { cleanup(); }
});

test('localized text remains safe, and unsafe/credentialed source links are never clickable', () => {
  const value = data(); if (value.quote.status === 'unsupported') return;
  const ui = render(<StudyFeeDetails data={value} onApply={() => {}} />);
  try {
    for (const url of ['javascript:alert(1)', 'http://school.example', 'https://user:password@school.example', '//school.example']) {
      const quote = { ...value.quote, option: { ...value.quote.option, schedules: { '<img src=x>': [4] }, source: { ...value.quote.option.source, url } } };
      ui.rerender(<StudyFeeDetails data={{ ...value, quote }} onApply={() => {}} />); assert.equal(ui.container.querySelector('a,img,script'), null); assert.match(ui.container.textContent!, /<img src=x>/);
    }
  } finally { cleanup(); }
});

test('currency conversion uses the shared explicit event, including both ends of a fee range', () => {
  const ui = render(<StudyFeeDetails data={data()} onApply={() => {}} />), events: CustomEvent<{ text: string; trigger: HTMLButtonElement }>[] = [];
  const listen = (event: Event) => events.push(event as CustomEvent<{ text: string; trigger: HTMLButtonElement }>); window.addEventListener('jsg:convert-yen', listen);
  try {
    const range = [...ui.container.querySelectorAll('dd')].find(node => node.textContent!.includes('43,010'))!, button = range.querySelector('button')!;
    fireEvent.click(button); assert.equal(events.length, 1); assert.equal(events[0]?.detail.text, '¥43,010–¥53,515'); assert.equal(events[0]?.detail.trigger, button);
  } finally { window.removeEventListener('jsg:convert-yen', listen); cleanup(); }
});

test('RU EN JP changes retain the native field and replace all tariff/hint text without modifying the quote', () => {
  const value = data(), snapshot = structuredClone(value), view = (d: StudyFeesData) => <><label><StudyProgrammeField data={d} /></label><StudyFeeDetails data={d} onApply={() => {}} /><small><StudyFeeHint language={d.language} /></small></>;
  const ui = render(view(value));
  try {
    const field = ui.container.querySelector('select');
    for (const language of ['ru', 'en', 'jp'] as const) { ui.rerender(view({ ...value, language })); assert.equal(ui.container.querySelector('select'), field); if (language !== 'ru') assert.doesNotMatch(ui.container.textContent!, /[А-Яа-яЁё]/); }
    assert.deepEqual(value, snapshot);
  } finally { cleanup(); }
});
