import type { PropsWithChildren, ReactNode } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { plannerIds, plannerTitles, plannerIntros, type PlannerId } from './planning-documents';

export function PlanningLayout({ id, checked, artwork, children }: PropsWithChildren<{ id: PlannerId; checked: string; artwork?: ReactNode }>) {
  const { language } = usePreferences();
  return <article className={`guide-planner${id === 'hsp-calculator' ? ' hsp-page' : ''}`}>{artwork}<a className="guide-back no-print" href="#guides">← {l('Все материалы', 'All guides', 'ガイド一覧')[language]}</a>
    <header className="planning-heading"><p className="guide-kicker">{l('Не просто прочитать — сделать', 'From reading to action', '読むだけでなく行動へ')[language]}</p><h1 id="guide-planner-heading" tabIndex={-1}>{plannerTitles[id][language]}</h1><p>{plannerIntros[id][language]}</p><small>{id === 'everyday-japanese' ? l('Материал обновлён', 'Material updated', '更新日')[language] : l('Источники проверены', 'Sources reviewed', '出典確認日')[language]}: <time dateTime={checked}>{checked.split('-').reverse().join('.')}</time></small></header>
    <nav className="planning-nav no-print" aria-label={l('Инструменты гида', 'Guide tools', 'ガイドのツール')[language]}>{plannerIds.map(x => <a key={x} href={`#${x}`} aria-current={id === x ? 'page' : undefined}>{plannerTitles[x][language]}</a>)}</nav>

    {children}
  </article>;
}
