import { schoolPickerState } from './school-choice';
import type { SchoolPickerData } from './school-choice';

export interface SchoolPickerProps {
  data: SchoolPickerData;
  onChoose: (value: string) => void;
  onFilter: (value: string) => void;
  onChangeType: () => void;
}

/** Owns the filter, status and complete card grid. Hidden draft fields stay in the host. */
export function SchoolPicker({ data, onChoose, onFilter, onChangeType }: SchoolPickerProps) {
  const state = schoolPickerState(data), languageSchool = data.kind === 'language';
  const filterId = languageSchool ? 'quizSchoolCity' : 'quizInstitutionCity';
  const statusId = languageSchool ? 'quizSchoolRequirement' : 'quizInstitutionRequirement';
  return <>
    <label className="quiz-school-filter" htmlFor={filterId}><span>{data.copy.city}</span>
      <select id={filterId} value={state.filter} disabled={data.disabled} onChange={event => {
        // Send exactly one change through the host's existing draft transaction.
        event.stopPropagation(); if (!data.disabled) onFilter(event.currentTarget.value);
      }}>
        <option value="">{data.copy.allCities}</option>{data.cities.map(city => <option key={city.value} value={city.value}>{city.label}</option>)}
      </select>
    </label>
    <p id={statusId} className={`quiz-school-status${state.invalid ? ' route-language-error' : ''}`} role="status">{state.status}</p>
    <div className="quiz-school-grid" role="group" aria-label={data.title} aria-describedby={statusId} aria-invalid={state.invalid}>
      {state.visible.map(choice => <div key={choice.value} className="quiz-school-card">
        <button type="button" className="quiz-option" data-quiz-school={languageSchool ? choice.value : undefined} data-quiz-institution={languageSchool ? undefined : choice.value}
          aria-pressed={state.selected?.value === choice.value} disabled={data.disabled} onClick={event => {
            if (data.disabled) return;
            const button = event.currentTarget; onChoose(choice.value);
            if (button.isConnected) button.focus({ preventScroll: true });
          }}><strong>{choice.name}</strong><span>{choice.cityLabel}</span></button>
        {choice.url && <a href={choice.url} target="_blank" rel="noopener noreferrer">{data.copy.website}</a>}
      </div>)}
      {state.visible.length === 0 && <p>{data.copy.empty}</p>}
    </div>
    {languageSchool ? <button type="button" className="quiz-option quiz-school-later" data-quiz-school-later="" hidden={data.required} disabled={data.disabled || data.required} aria-pressed={data.value === 'later'} onClick={() => {
      if (!data.disabled && !data.required) onChoose('later');
    }}>{data.copy.later}</button> : <button type="button" className="btn btn-secondary" disabled={data.disabled} onClick={onChangeType}>{data.copy.change}</button>}
  </>;
}
