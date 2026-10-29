import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { SaveControls, SidebarSaveControls, saveControlView } from '../frontend/route/SaveControls';
import type { SaveControlsData } from '../frontend/route/SaveControls';
import type { SaveFeedbackState, SavePhase } from '../frontend/route/save-feedback';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://guide.example' });
for (const key of ['window', 'document', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : dom.window[key], configurable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const { render, fireEvent, cleanup } = await import('@testing-library/react');
const data = (language: SaveControlsData['language'] = 'en'): SaveControlsData => ({ language, copy: { saveAccount: 'Save', restart: 'Restart', login: 'Login', localSaved: 'Local', saving: 'Saving', saveFailed: 'Failed', accountSaved: 'Saved' }, success: { career: 'Career saved', work: 'Work saved', travel: 'Trip saved' } });
const state = (phase: SavePhase): SaveFeedbackState => ({ goal: 'study', phase, kind: 'study', notice: null });
for (const language of ['ru', 'en', 'jp'] as const) test(`save controls render every outcome, safe account links and atomic live status (${language})`, () => {
  const value = data(language), view = render(<SaveControls state={state('local')} data={value} onSave={() => {}} onRestart={() => {}} />);
  try {
    for (const phase of ['local', 'storage', 'saving', 'saved', 'login', 'failed', 'partial'] as const) {
      view.rerender(<SaveControls state={state(phase)} data={value} onSave={() => {}} onRestart={() => {}} />);
      const link = view.container.querySelector<HTMLAnchorElement>('.route-login-link')!;
      assert.equal(view.container.querySelector<HTMLButtonElement>('[data-save-route]')!.disabled, phase === 'saving' || phase === 'saved');
      assert.equal(view.container.querySelector<HTMLButtonElement>('[data-restart-route]')!.disabled, phase === 'saving');
      assert.equal(link.hidden, phase !== 'saved' && phase !== 'login'); assert.equal(link.dataset.routeSaved, phase === 'saved' ? 'true' : undefined);
      if (phase === 'saved') assert.equal(link.getAttribute('href'), 'account.html?route=study#overview');
      if (phase === 'login') assert.equal(link.getAttribute('href'), 'account.html?continue=route');
      const status = view.container.querySelector('.route-save-status')!; assert.equal(status.getAttribute('aria-atomic'), 'true'); assert.ok(status.textContent);
      if (language !== 'ru' && ['saved', 'storage', 'login', 'partial'].includes(phase)) assert.doesNotMatch(status.textContent!, /[А-Яа-яЁё]/);
    }
  } finally { cleanup(); }
});
test('React owns click guards, safe text notices and removing an old success marker after an edit', () => {
  let saves = 0, resets = 0; const handlers = { onSave: () => { saves++; }, onRestart: () => { resets++; } }, value = data();
  const view = render(<SaveControls state={state('local')} data={value} {...handlers} />);
  const click = () => { fireEvent.click(view.container.querySelector('[data-save-route]')!); fireEvent.click(view.container.querySelector('[data-restart-route]')!); };
  try {
    click(); assert.equal(saves, 1); assert.equal(resets, 1);
    view.rerender(<SaveControls state={state('saving')} data={value} {...handlers} />); click(); assert.equal(saves, 1); assert.equal(resets, 1);
    view.rerender(<SaveControls state={state('saved')} data={value} {...handlers} />); click(); assert.equal(saves, 1); assert.equal(resets, 2);
    view.rerender(<SaveControls state={{ ...state('local'), notice: '<img src=x onerror=alert(1)>' }} data={value} {...handlers} />);
    assert.equal(view.container.querySelector('img'), null); assert.match(view.container.querySelector('.route-save-status')!.textContent!, /<img/);
    assert.equal(view.container.querySelector('.route-login-link')?.hasAttribute('data-route-saved'), false);
  } finally { cleanup(); }
});
test('sidebar and main toolbar derive the same status/link while the saved label is used only for full success', () => {
  const value = data(), copy = { save: 'Save draft', saving: 'Saving draft', saved: 'Draft saved' };
  const view = render(<SidebarSaveControls state={state('local')} data={value} copy={copy} onSave={() => {}} />);
  try {
    for (const phase of ['local', 'storage', 'saving', 'saved', 'login', 'failed', 'partial'] as const) {
      view.rerender(<SidebarSaveControls state={state(phase)} data={value} copy={copy} onSave={() => {}} />);
      const expected = saveControlView(state(phase), value);
      assert.equal(view.container.querySelector('.next-save-status')?.textContent, expected.message);
      assert.equal(view.container.querySelector<HTMLAnchorElement>('.next-login')!.hidden, expected.linkHidden);
      assert.equal(view.container.querySelector('[data-next-save] span')?.textContent, phase === 'saved' ? copy.saved : phase === 'saving' ? copy.saving : copy.save);
    }
  } finally { cleanup(); }
});
test('success messages use the captured plan kind without recomputing any account or budget data', () => {
  const value = data();
  for (const [kind, message] of [['general', 'Saved'], ['career', 'Career saved'], ['work', 'Work saved'], ['travel', 'Trip saved']] as const) assert.equal(saveControlView({ ...state('saved'), kind }, value).message, message);
});
