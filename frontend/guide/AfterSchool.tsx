import { useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { schoolPaths, educationSources } from './after-school';
import { ActionChecklist, SourceLinks } from './PlanningShared';

export function AfterSchool() {
  const { language } = usePreferences();
  const [active, setActive] = useState(schoolPaths[0]!.id);
  const path = schoolPaths.find(x => x.id === active)!;
  function choose(id: typeof active) {
    setActive(id);
    document.getElementById('after-school-plan')?.scrollIntoView({ block: 'start', behavior: 'auto' });
    document.getElementById('after-school-plan')?.focus({ preventScroll: true });
  }
  const fields = [
    ['duration', l('Срок', 'Time', '期間')],
    ['entry', l('Что нужно на входе', 'Entry requirements', '必要な条件')],
    ['cost', l('Деньги', 'Costs', '費用')],
    ['limit', l('Ограничения', 'Limitations', '注意点')],
  ] as const;
  return <>
    <div className="path-comparison">{schoolPaths.map((p, index) => <section className="planning-panel path-card" key={p.id}>
      <p className="guide-kicker">0{index + 1} / {l('Вариант', 'Path', '進路')[language]}</p><h2>{p.title[language]}</h2><p className="path-fit">{p.fit[language]}</p>
      <dl>{fields.map(([key, title]) => <div key={key}><dt>{title[language]}</dt><dd>{p[key][language]}</dd></div>)}</dl>
      <SourceLinks items={p.sources}/>
      <button className="btn btn-secondary no-print" type="button" aria-pressed={active === p.id} onClick={() => choose(p.id)}>{l('План подготовки', 'Preparation plan', '準備の手順')[language]} · {p.title[language]} ↓</button>
    </section>)}</div>
    <aside className="planning-panel path-budget"><h2>{l('Учёба и жизнь — два разных бюджета', 'Tuition and living are separate budgets', '学費と生活費は別に計算')[language]}</h2>
      <p>{l('¥105,000 в месяц — средние расходы иностранных студентов на жизнь по JASSO, без учёбы и исследований. Это не минимальный бюджет и не обещание цены: город и жильё сильно меняют сумму.', '¥105,000/month is JASSO’s average international-student living expense, excluding study and research. It is not a minimum or a quoted price: city and housing change the amount.', 'JASSOの留学生の平均生活費は月10万5千円（学費・研究費を除く）。最低額や見積保証ではなく、地域や住居で変わります。')[language]}</p>
      <p className="path-equation">{l('Пример на год: ¥820,000 + ¥105,000 × 12 = ¥2,080,000', 'Illustrative year: ¥820,000 + ¥105,000 × 12 = ¥2,080,000', '1年の計算例：82万円＋10万5千円×12＝208万円')[language]}</p>
      <p className="planning-note">{l('Пример для национального вуза по средним значениям, не персональный расчёт. Дополнительно: экзамены, дорога, первоначальные расходы на жильё, материалы и резерв. Первый год не равен цене всей программы.', 'National-university example using averages, not a personal estimate. Add exams, travel, initial housing costs, materials and a buffer. First-year fees are not the cost of the whole course.', '平均値による国立大学の例で、個別見積ではありません。試験、渡航、入居初期費用、教材、予備費は追加。初年度と修了までの総額は異なります。')[language]}</p>
      <SourceLinks items={[educationSources.fees, educationSources.living]}/>
      <a href="#scholarships">{l('Стипендии и скидки на учёбу', 'Scholarships and tuition support', '奨学金・学費支援')[language]} →</a>
    </aside>
    <section className="planning-panel path-plan"><h2 id="after-school-plan" tabIndex={-1}>{l('Следующие шаги', 'Next steps', '次の準備')[language]} · {path.title[language]}</h2>
      <ol className="scenario-steps">{path.steps.map((step, index) => <li key={index}>{step[language]}</li>)}</ol>
      {path.id === 'home' && <p className="planning-note">{l('Подробные правила выезда и официальные источники — в связанном материале ниже.', 'Detailed departure rules and official sources are in the linked guide below.', '帰国の詳しい手続と公式出典は下記のガイドで確認できます。')[language]}</p>}
      <a href={`#${path.related}`}>{l('Связанный подробный гид', 'Related detailed guide', '関連する詳しいガイド')[language]} →</a>
      <ActionChecklist key={path.id} scope={`after-school-${path.id}`} title={path.title} items={path.tasks}/>
    </section>
  </>;
}
