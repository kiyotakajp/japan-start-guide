import { useLayoutEffect, useRef } from 'react';
import { impactCopy, impactDetails } from './impact-copy';
import type { ImpactStage, ImpactSummary } from './impact-model';
import type { Language } from './languages';

export interface ImpactPreviewProps {
  before: ImpactSummary; after: ImpactSummary; language: Language;
  cityLabel: (city: string, language: Language) => string;
  onCancel: () => void; onApply: () => void;
}
export function ImpactPreview({ before, after, language, cityLabel, onCancel, onApply }: ImpactPreviewProps) {
  const dialog = useRef<HTMLDialogElement>(null), cancel = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    // Native showModal uses the attribute; React's autoFocus alone only focuses.
    if (cancel.current) cancel.current.autofocus = true;
    if (!element.open) element.showModal(); cancel.current?.focus();
    return () => { if (element.open) element.close(); };
  }, []);
  const c = { ...impactCopy[language], ...impactDetails[language] }, locale = language === 'jp' ? 'ja-JP' : language === 'en' ? 'en-US' : 'ru-RU';
  const finite = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n);
  const money = (n: number | null | undefined) => finite(n) ? new Intl.NumberFormat(locale, { style: 'currency', currency: 'JPY', maximumFractionDigits: 0 }).format(n) : c.unknown;
  const range = (x: ImpactSummary) => !finite(x.total) ? c.unknown : x.low === x.total ? money(x.total) : `${money(x.low)} – ${money(x.total)}`;
  const date = (value: string | null | undefined) => /^20\d{2}-(0[1-9]|1[0-2])$/.test(value ?? '') && value ? new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short' }).format(new Date(Number(value.slice(0, 4)), Number(value.slice(5)) - 1, 1)) : c.unknown;
  const period = (s: ImpactStage | undefined) => s ? `${date(s.start)} → ${date(s.end)} · ${s.months ?? c.unknown} ${c.months}` : c.absent;
  const rows: { key: string; title: string; old: string; next: string }[] = [];
  const row = (key: string, title: string, old: string, next: string, always = false) => { if (always || old !== next) rows.push({ key, title, old, next }); };
  for (const key of ['first', 'second', 'work'] as const) {
    const old = before.stages.find(s => s.key === key), next = after.stages.find(s => s.key === key);
    if (!old && !next) continue;
    const identity = (s: ImpactStage | undefined) => s ? `${s.title || (key === 'work' ? c.work : c.choose)} · ${s.city ? cityLabel(s.city, language) : c.unknown}` : c.absent;
    row(`${key}.school`, `${c[key]} · ${key === 'work' ? c.workCity : c.institution}`, identity(old), identity(next));
    row(`${key}.dates`, `${c[key]} · ${key === 'work' ? c.workPeriod : c.period}`, period(old), period(next));
    if (key !== 'work') {
      const tuition = (s: ImpactStage | undefined) => !s ? c.absent : !finite(s.tuition?.high) || !finite(s.tuition?.low) ? c.unknown : s.tuition.low === s.tuition.high ? money(s.tuition.high) : `${money(s.tuition.low)} – ${money(s.tuition.high)}`;
      row(`${key}.tuition`, `${c[key]} · ${c.tuition}`, tuition(old), tuition(next));
    }
    for (const [name, property] of [['monthly', 'monthly'], ['housing', 'total'], ['moving', 'moving']] as const) {
      const amount = (s: ImpactStage | undefined) => !s ? c.absent : !s.housing ? c.unknown : money(property === 'moving' ? s.housing.moving?.total ?? 0 : s.housing[property]);
      row(`${key}.${name}`, `${c[key]} · ${c[name]}`, amount(old), amount(next));
    }
  }
  row('total', before.complete && after.complete ? c.total : c.partial, range(before), range(after), true);
  const exact = before.complete && after.complete && finite(before.total) && finite(after.total) && before.low === before.total && after.low === after.total;
  const difference = exact && before.total !== null && after.total !== null ? after.total - before.total : null;
  const missing = [...new Map(after.missing.map(item => [`${item.stage}.${item.key}`, item])).values()];
  const labels: Readonly<Record<string, string>> = { first: c.first, second: c.second, work: c.work, ...c.costs };
  return <dialog ref={dialog} className="route-impact-dialog" aria-labelledby="route-impact-title" aria-describedby="route-impact-intro" onCancel={event => { event.preventDefault(); onCancel(); }} onClose={onCancel}>
    <h2 id="route-impact-title">{c.title}</h2><p id="route-impact-intro">{c.intro}</p>
    <div className="route-impact-content"><table><thead><tr>{[c.metric, c.before, c.after].map(title => <th key={title} scope="col">{title}</th>)}</tr></thead>
      <tbody>{rows.map(value => <tr key={value.key} data-impact-row={value.key}><th scope="row">{value.title}</th><td>{value.old}</td><td>{value.next}</td></tr>)}</tbody></table>
      {difference !== null ? <p className="route-impact-difference">{c.difference}: {difference > 0 ? '+' : ''}{money(difference)}</p> : <p className="route-impact-warning">{!before.complete || !after.complete ? c.incomplete : c.ranges}</p>}
      {after.overlap && <p className="route-impact-warning">{c.overlap}</p>}
      {missing.length > 0 && <section className="route-impact-missing"><h3>{c.missing}</h3><ul>{missing.map(item => <li key={`${item.stage}.${item.key}`}>{labels[item.stage] ?? c.first}: {labels[item.key] ?? c.unknown}</li>)}</ul></section>}
      <p className="route-impact-note">{c.note}</p>
    </div>
    <footer><button ref={cancel} type="button" className="btn btn-secondary" data-impact-cancel="" autoFocus onClick={onCancel}>{c.cancel}</button><button type="button" className="btn btn-primary" data-impact-apply="" onClick={onApply}>{c.apply}</button></footer>
  </dialog>;
}
