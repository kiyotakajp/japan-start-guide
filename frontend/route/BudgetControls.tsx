import { useLayoutEffect, useRef, useState } from 'react';
import { livingKeys } from './budget-controls';
import type { BudgetControlsData } from './budget-controls';
import { resultHref } from './ResultIntroduction';

/** Keep in-progress/invalid native text until the user corrects it; null is not zero. */
function BudgetNumber({ name, initial, disabled = false, placeholder, describedBy }: {
  name: string; initial: number | null; disabled?: boolean; placeholder?: string; describedBy?: string;
}) {
  const field = useRef<HTMLInputElement>(null), first = useRef(initial ?? ''), [invalid, setInvalid] = useState(false);
  const validate = () => { const input = field.current; if (input) setInvalid(input.value !== '' && !input.validity.valid); };
  useLayoutEffect(validate);
  return <input ref={field} name={name} type="number" min="0" max="100000000" step="1" inputMode="numeric" defaultValue={first.current}
    disabled={disabled} placeholder={placeholder} aria-describedby={describedBy} aria-invalid={invalid} onInput={validate} onChange={validate} />;
}
export function BudgetExtraControls({ data }: { data: BudgetControlsData }) {
  const { copy: c, options } = data, startup = useRef<HTMLSelectElement>(null);
  useLayoutEffect(() => { if (startup.current && startup.current.value !== String(options.startupMonths)) startup.current.value = String(options.startupMonths); });
  return <><label><span>{c.startupMonths}</span><select ref={startup} name="budgetStartup">{[1, 3, 6].map(months => <option key={months} value={months}>{months} {c.months}</option>)}</select></label>
    <label><span>{c.extrasInput}</span><BudgetNumber name="budgetExtras" initial={options.extras} placeholder={c.unknown} describedBy="budget-extras-help" /><small id="budget-extras-help">{c.extraNote}</small></label></>;
}
export function BudgetLivingControls({ data }: { data: BudgetControlsData }) {
  const { copy: c, options, defaults } = data, mode = useRef<HTMLSelectElement>(null), active = Boolean(options.livingParts), href = resultHref(data.source, false);
  useLayoutEffect(() => { const value = active ? 'categories' : 'bundle'; if (mode.current && mode.current.value !== value) mode.current.value = value; });
  return <><summary>{c.details}</summary><label><span>{c.details}</span><select ref={mode} name="budgetLivingMode"><option value="bundle">{c.bundle}</option><option value="categories">{c.categories}</option></select></label>
    <div className="study-fields" data-living-parts hidden={!active}>{livingKeys.map(key => <label key={key}><span>{c[key]} · {c.perMonth}</span>
      <BudgetNumber name={`budget-${key}`} initial={options.livingParts ? options.livingParts[key] : defaults[key]} disabled={!active} /></label>)}</div>
    <p>{c.categoriesNote}</p>{href ? <a href={href} target="_blank" rel="noopener noreferrer">{c.sourceLiving}</a> : <span>{c.sourceLiving}</span>}</>;
}
