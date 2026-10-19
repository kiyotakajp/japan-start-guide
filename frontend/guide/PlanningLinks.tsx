import { useId, useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { plannerIds, plannerTitles, type PlannerId } from './planning-documents';
import { planningPreviewCount, toolKinds, toolPreviews, toolThemes } from './planning-hub';
import { PlanningArt } from './PlanningArt';

export function PlanningLinks({ ids = plannerIds, preview = false }: { ids?: readonly PlannerId[]; preview?: boolean }) {
  const { language } = usePreferences();
  const [expanded, setExpanded] = useState(false);
  const uid = useId();
  const canExpand = preview && ids.length > planningPreviewCount;
  const visible = canExpand && !expanded ? ids.slice(0, planningPreviewCount) : ids;
  if (!ids.length) return null;
  return <section className="planning-tools-section" aria-labelledby={`${uid}-heading`}>
    <header className="planning-hub-header">
      <div><p className="planning-hub-kicker">{l('От вопроса — к действию', 'From questions to action', '知ることから、行動へ')[language]}</p>
        <h2 className="planning-tools-heading" id={`${uid}-heading`}>{l('Практические инструменты', 'Practical tools', '準備ツール')[language]}</h2>
        <p className="planning-hub-intro">{(preview ? l('Выбери задачу — собери свой следующий шаг.', 'Choose a task and plan your next step.', '目的を選んで、次の一歩を準備。') : l('Инструменты по выбранной теме и поиску.', 'Tools matching your topic and search.', 'テーマや検索に合うツール。'))[language]}</p>
      </div>
      {canExpand && <button className="planning-hub-toggle" type="button" aria-expanded={expanded} aria-controls={`${uid}-grid`} onClick={() => setExpanded(value => !value)}>
        <span>{expanded ? l(`Свернуть до ${planningPreviewCount}`, `Show ${planningPreviewCount}`, `${planningPreviewCount}件に戻す`)[language] : l(`Все инструменты · ${ids.length}`, `All tools · ${ids.length}`, `すべてのツール・${ids.length}件`)[language]}</span><span className="planning-toggle-mark" aria-hidden="true">{expanded ? '−' : '+'}</span>
      </button>}
    </header>
    <div className="planning-hub" id={`${uid}-grid`}>{visible.map(id => {
      const tool = toolPreviews[id];
      return <a className="planning-link" data-tool-theme={tool.theme} href={`#${id}`} key={id} aria-labelledby={`${uid}-${id}-title`} aria-describedby={`${uid}-${id}-description`}>
        <span className="planning-card-meta"><span className="planning-card-theme">{toolThemes[tool.theme][language]}</span><span className="planning-card-kind">{toolKinds[tool.kind][language]}</span></span>
        <span className="planning-card-main"><span className="planning-card-copy"><strong id={`${uid}-${id}-title`}>{plannerTitles[id][language]}</strong><span className="planning-card-description" id={`${uid}-${id}-description`}>{tool.description[language]}</span></span><PlanningArt id={id}/></span>
        <span className="planning-card-action"><span>{tool.action[language]}</span><span className="planning-card-arrow" aria-hidden="true">↗</span></span>
      </a>;
    })}</div>
    {canExpand && <p className="planning-hub-count" role="status">{l(`Показано ${visible.length} из ${ids.length} · поиск проверяет все инструменты`, `Showing ${visible.length} of ${ids.length} · search includes every tool`, `${ids.length}件中${visible.length}件表示・検索は全ツールが対象`)[language]}</p>}
  </section>;
}
