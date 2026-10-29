import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { FlowSteps, FlowControls } from '../frontend/route/FlowNavigation';
import type { FlowNavigationData, FlowView } from '../frontend/route/FlowNavigation';
import { ResetDialog } from '../frontend/route/ResetDialog';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://guide.example' });
for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : dom.window[key], configurable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const { render, fireEvent, cleanup } = await import('@testing-library/react');
const data: FlowNavigationData = { journey: true, progress: 'Route', back: 'Back', restart: 'Restart', steps: ['school', 'dates', 'study', 'work', 'housing', 'plan'].map(title => ({ title, buttonTitle: title, target: title as FlowNavigationData['steps'][number]['target'] })), next: ['Dates', 'Study', 'Work', 'Housing', 'Plan'] };
const view: FlowView = { current: 2, busy: false, heading: 'Study', hint: 'Optional' };
test('navigation preserves targets, one current-step marker and explicit button actions without selecting anything on render', () => {
  const calls: number[] = [], ui = render(<FlowSteps data={data} view={view} onNavigate={value => calls.push(value)} />);
  try {
    assert.equal(calls.length, 0); assert.equal(ui.container.querySelectorAll('[aria-current="step"]').length, 1);
    assert.equal(ui.container.querySelector('[aria-current]')?.getAttribute('data-flow-target'), 'study');
    assert.equal(ui.container.querySelector('[data-flow-step="3"]')?.getAttribute('aria-label'), '4. work');
    fireEvent.click(ui.container.querySelector('[data-flow-step="3"]')!); assert.deepEqual(calls, [3]);
    ui.rerender(<FlowSteps data={data} view={{ ...view, current: 3, busy: true }} onNavigate={value => calls.push(value)} />);
    for (const button of ui.container.querySelectorAll('button')) { assert.equal(button.disabled, true); fireEvent.click(button); }
    assert.deepEqual(calls, [3]); assert.equal(ui.container.querySelector('[aria-current]')?.getAttribute('data-flow-target'), 'work');
  } finally { cleanup(); }
});
test('footer guards busy and hidden actions while preserving backward/forward/restart behavior', () => {
  const calls: number[] = []; let resets = 0; const handlers = { onNavigate: (value: number) => calls.push(value), onRestart: () => { resets++; } };
  const ui = render(<FlowControls data={data} view={{ ...view, current: 0 }} {...handlers} />);
  const click = () => { for (const button of ui.container.querySelectorAll('button')) fireEvent.click(button); };
  try {
    click(); assert.deepEqual(calls, [1]); assert.equal(resets, 1);
    ui.rerender(<FlowControls data={data} view={{ ...view, busy: true }} {...handlers} />); click(); assert.deepEqual(calls, [1]); assert.equal(resets, 1);
    ui.rerender(<FlowControls data={data} view={{ ...view, current: 5 }} {...handlers} />); click(); assert.deepEqual(calls, [1, 4]); assert.equal(resets, 1);
  } finally { cleanup(); }
});
test('plain navigation retains its old numbered label and renders supplied text without HTML interpretation', () => {
  const value = { ...data, journey: false, steps: [{ title: '<img src=x>', buttonTitle: '<img src=x>', target: 'school' as const }, { title: 'Dates', buttonTitle: 'Срок и цена', target: 'dates' as const }] };
  const ui = render(<FlowSteps data={value} view={{ ...view, current: 1 }} onNavigate={() => {}} />);
  try { assert.equal(ui.container.querySelector('img'), null); assert.equal(ui.container.querySelector('[data-flow-step="1"]')?.textContent, '2. Срок и цена'); }
  finally { cleanup(); }
});
for (const language of ['ru', 'en', 'jp'] as const) test(`reset dialog labels, cancellation and busy confirmation guards are React-owned (${language})`, () => {
  let resets = 0, dismisses = 0; const props = { language, busy: false, onDismiss: () => { dismisses++; }, onConfirm: () => { resets++; } };
  const ui = render(<ResetDialog {...props} />);
  try {
    const dialog = ui.container.querySelector('dialog')!;
    assert.equal(dialog.getAttribute('aria-labelledby'), 'route-reset-title'); assert.equal(dialog.getAttribute('aria-describedby'), 'route-reset-text');
    assert.equal(document.activeElement, ui.container.querySelector('[data-cancel-reset]'));
    ui.rerender(<ResetDialog {...props} busy />); fireEvent.click(ui.container.querySelector('[data-confirm-reset]')!); assert.equal(resets, 0);
    const cancel = new dom.window.Event('cancel', { cancelable: true }); fireEvent(dialog, cancel); assert.equal(cancel.defaultPrevented, true); assert.equal(dismisses, 1);
    ui.rerender(<ResetDialog {...props} />); fireEvent.click(ui.container.querySelector('[data-confirm-reset]')!); assert.equal(resets, 1);
    if (language !== 'ru') assert.doesNotMatch(dialog.textContent!, /[А-Яа-яЁё]/);
  } finally { cleanup(); }
});
