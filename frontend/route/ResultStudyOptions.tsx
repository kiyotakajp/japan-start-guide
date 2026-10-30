import { copy, normalize } from './languages';
import { profileCopy } from './optional-answers';
import { fromAnswers, mapUrl } from './study-context';
import type { ResultStudyOptionsData } from './result-study-options';

export type StudyTarget = 'college' | 'university';
export interface ResultStudyOptionsActions { onChoose: (value: StudyTarget) => void; onJapanese: () => void }
export function ResultStudyOptions({ data, disabled, onChoose, onJapanese }: { data: ResultStudyOptionsData; disabled: boolean } & ResultStudyOptionsActions) {
  if (data.kind === 'none') return null;
  if (data.kind === 'choice') {
    const c = profileCopy[data.language];
    return <section className="route-catalog" aria-labelledby="route-study-choice-title">
      <h3 id="route-study-choice-title">{c.chooseTitle}</h3><p>{c.chooseText}</p>
      <div className="route-catalog-actions">{(['college','university'] as const).map(value =>
        <button key={value} type="button" className="btn btn-secondary" disabled={disabled} data-study-target={value} onClick={() => { if (!disabled) onChoose(value); }}>{c[value]}</button>
      )}</div>
    </section>;
  }
  const { language, matches, answers, schoolNames } = data, c = copy[language];
  const card = (item: typeof matches[number]) => <article className="route-catalog-card" key={item.id} data-english-programme={item.id}>
    <p className="route-catalog-meta">{Object.hasOwn(schoolNames, item.schoolId) ? schoolNames[item.schoolId] : item.schoolId} · {item.cities.join(' · ')}</p>
    <h4>{item.name}</h4><p>{item.summary[language]}</p>
    <a className="btn btn-secondary" href={item.admissions} target="_blank" rel="noopener noreferrer">{c.admissions}</a>
  </article>;
  return <section className="route-catalog" aria-labelledby="route-english-title">
    <h3 id="route-english-title">{c.programmes}</h3><p>{c.scope}</p>
    <details className="flow-details"><summary>{c.saved}</summary><dl>{(['japanese','english','studyTeaching'] as const).map(field =>
      <div key={field}><dt>{c.questions[field][0]}</dt><dd>{c.options[field].find(([value]) => value === answers[field])?.[1] ?? c.options[field].at(-1)?.[1]}</dd></div>
    )}</dl></details>
    {normalize(answers).studyTeaching === 'both' && <p>{c.both}</p>}
    <p>{c.fees}</p>
    {matches.length ? <div className="route-catalog-grid">{matches.slice(0,3).map(card)}</div> : <p role="status">{c.empty}</p>}
    {matches.length > 3 && <details className="flow-details"><summary>{c.more} · {matches.length - 3}</summary><div className="route-catalog-grid">{matches.slice(3).map(card)}</div></details>}
    <div className="route-catalog-actions"><a className="btn btn-secondary" href={mapUrl(fromAnswers(answers))}>{c.map}</a>
      {normalize(answers).studyTeaching === 'both' && <button type="button" className="btn btn-secondary" disabled={disabled} onClick={() => { if (!disabled) onJapanese(); }}>{c.japanese}</button>}
    </div>
  </section>;
}
