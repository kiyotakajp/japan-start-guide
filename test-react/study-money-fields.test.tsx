import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { StudyMoneyField, studyMoneySchema, studyMoneyNames, moneyFieldInvalid } from '../frontend/route/StudyMoneyFields';
import type { StudyMoneyName } from '../frontend/route/StudyMoneyFields';

const dom = new JSDOM('<!doctype html><body></body>', { url: 'https://guide.example' });
for (const key of ['window', 'document', 'HTMLElement', 'HTMLInputElement', 'Node', 'Event', 'CustomEvent', 'MouseEvent', 'navigator'] as const) Object.defineProperty(globalThis, key, { value: key === 'window' ? dom.window : dom.window[key], configurable: true });
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const { render, fireEvent, cleanup } = await import('@testing-library/react');
const data = () => studyMoneySchema.parse({ limit: 100000000, placeholder: 'Confirm amount', fields: Object.fromEntries(studyMoneyNames.map(name => [name, { label: name, initial: name === 'reserve' ? 15 : null, help: name === 'tuition' ? 'Full-course quote' : '' }])) });

test('all seven native fields keep IDs, form names, required flags and exact money/percentage limits', () => {
  const value = data(), ui = render(<form>{studyMoneyNames.map(name => <label key={name} htmlFor={`study-${name}`}><StudyMoneyField name={name} data={value} readOnly={false} /></label>)}</form>);
  try {
    for (const name of studyMoneyNames) {
      const input = ui.container.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
      assert.equal(input.id, `study-${name}`); assert.equal(input.type, 'number'); assert.equal(input.inputMode, 'numeric'); assert.equal(input.required, true); assert.equal(input.step, '1'); assert.equal(input.min, '0'); assert.equal(input.max, name === 'reserve' ? '100' : '100000000');
      assert.equal(input.value, name === 'reserve' ? '15' : ''); assert.equal(new dom.window.FormData(input.form!).getAll(name).length, 1);
    }
    assert.equal(ui.container.querySelector('#study-tuition')?.getAttribute('aria-describedby'), 'study-tuition-hint'); assert.equal(ui.container.querySelector('#study-tuition-hint')?.textContent, 'Full-course quote');
  } finally { cleanup(); }
});

test('unknown is blank, zero remains explicit, and invalid text survives model-null updates', () => {
  const value = data(), ui = render(<StudyMoneyField name="funds" data={value} readOnly={false} />);
  try {
    const input = ui.container.querySelector('input')!; assert.equal(input.value, ''); assert.equal(moneyFieldInvalid(input), false);
    for (const invalid of ['-1', '1.5', '100000001']) {
      fireEvent.input(input, { target: { value: invalid } }); assert.equal(input.getAttribute('aria-invalid'), 'true');
      ui.rerender(<StudyMoneyField name="funds" data={data()} readOnly={false} />); assert.equal(input.value, invalid); assert.equal(input.getAttribute('aria-invalid'), 'true');
    }
    fireEvent.input(input, { target: { value: '' } }); assert.equal(input.getAttribute('aria-invalid'), 'false');
    fireEvent.input(input, { target: { value: '0' } }); assert.equal(input.value, '0'); assert.equal(input.getAttribute('aria-invalid'), 'false');
  } finally { cleanup(); }
});

test('reserve uses the original 0–100 percent range, not the money-field maximum', () => {
  const ui = render(<StudyMoneyField name="reserve" data={data()} readOnly={false} />);
  try {
    const input = ui.container.querySelector('input')!;
    for (const value of ['0', '100']) { fireEvent.input(input, { target: { value } }); assert.equal(input.getAttribute('aria-invalid'), 'false'); }
    for (const value of ['101', '1.5', '-1']) { fireEvent.input(input, { target: { value } }); assert.equal(input.getAttribute('aria-invalid'), 'true'); }
  } finally { cleanup(); }
});

test('hint/read-only updates retain native identity, focus, drafts and do not emit answer changes', () => {
  const value = data(), view = (readOnly: boolean, help: string) => <form><label><StudyMoneyField name="living" data={{ ...value, fields: { ...value.fields, living: { ...value.fields.living, help } } }} readOnly={readOnly} /></label></form>;
  const ui = render(view(false, '')); let events = 0;
  try {
    const input = ui.container.querySelector('input')!; input.form!.addEventListener('input', () => { events++; }); input.focus();
    fireEvent.input(input, { target: { value: '70000' } }); assert.equal(events, 1);
    ui.rerender(view(true, 'Category total')); assert.equal(ui.container.querySelector('input'), input); assert.equal(document.activeElement, input); assert.equal(input.value, '70000'); assert.equal(input.readOnly, true); assert.equal(events, 1);
    ui.rerender(view(false, '')); assert.equal(input.value, '70000'); assert.equal(input.readOnly, false); assert.equal(input.hasAttribute('aria-describedby'), false); assert.equal(ui.container.querySelector('small'), null);
  } finally { cleanup(); }
});

test('programmatic quote updates can be revalidated without replacing the native value or dispatching events', () => {
  const value = data(), ui = render(<StudyMoneyField name="tuition" data={value} readOnly={false} />);
  try {
    const input = ui.container.querySelector('input')!; fireEvent.input(input, { target: { value: '1.5' } }); assert.equal(input.getAttribute('aria-invalid'), 'true');
    input.value = '1890000'; ui.rerender(<StudyMoneyField name="tuition" data={value} readOnly={false} />); assert.equal(input.value, '1890000'); assert.equal(input.getAttribute('aria-invalid'), 'false');
  } finally { cleanup(); }
});

test('localized labels, hints and placeholders remain text rather than HTML', () => {
  const value = data(); value.fields.tuition.label = '<img src=x>'; value.fields.tuition.help = '<script>bad</script>'; value.placeholder = '<img>';
  const ui = render(<StudyMoneyField name="tuition" data={value} readOnly={false} />);
  try { assert.equal(ui.container.querySelector('img,script'), null); assert.match(ui.container.textContent!, /<script>bad<\/script>/); assert.equal(ui.container.querySelector('input')?.placeholder, '<img>'); }
  finally { cleanup(); }
});

test('the boundary requires exact field names and finite typed values without coercing saved money strings', () => {
  const value = data(); assert.equal(studyMoneySchema.safeParse(value).success, true);
  assert.equal(studyMoneySchema.safeParse({ ...value, fields: { ...value.fields, extra: value.fields.funds } }).success, false);
  assert.equal(studyMoneySchema.safeParse({ ...value, fields: { ...value.fields, funds: { ...value.fields.funds, initial: '1000' } } }).success, false);
  assert.equal(studyMoneySchema.safeParse({ ...value, fields: { ...value.fields, funds: { ...value.fields.funds, initial: Infinity } } }).success, false);
  for (const name of studyMoneyNames) { const fields: Partial<Record<StudyMoneyName, unknown>> = { ...value.fields }; delete fields[name]; assert.equal(studyMoneySchema.safeParse({ ...value, fields }).success, false); }
});
