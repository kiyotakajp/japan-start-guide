import { useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { ActionChecklist, SourceLinks } from './PlanningShared';
import { scholarships, filterScholarships, scholarshipTasks, scholarshipSources, studyLevels, applicationLocations, type ScholarshipId, type StudyLevel, type ApplicationLocation } from './scholarships';

export function ScholarshipTool() {
  const { language } = usePreferences();
  const [level, setLevel] = useState<StudyLevel | 'all'>('all');
  const [location, setLocation] = useState<ApplicationLocation | 'all'>('all');
  const [active, setActive] = useState<ScholarshipId | null>(null);
  const visible = filterScholarships(level, location);
  const selected = visible.find(s => s.id === active);
  function reset() { setLevel('all'); setLocation('all'); setActive(null); }
  function choose(id: ScholarshipId) {
    setActive(id);
    // Focus after React has rendered the selected plan; keyboard and mobile users land on its heading.
    requestAnimationFrame(() => { const heading = document.getElementById('scholarship-plan'); heading?.focus({ preventScroll: true }); heading?.scrollIntoView({ block: 'start', behavior: 'auto' }); });
  }
  return <div className="scholarships">
    <aside className="planning-panel scholarship-intro">
      <div><p className="guide-kicker">{l('Финансирование учёбы', 'Study funding', '留学の資金計画')[language]}</p><h2>{l('Сначала условия. Потом — бюджет.', 'Check the terms. Then plan the budget.', '条件を確認してから、予算へ。')[language]}</h2>
      <p>{l('Фильтры показывают направления поиска, а не право на стипендию. Набор, гражданство, возраст и программа проверяются по полным правилам организатора.', 'Filters suggest where to look, not eligibility. Check intake, nationality, age and course against the provider’s full rules.', '検索結果は探す方向の目安で、受給資格の判定ではありません。募集年度・国籍・年齢・課程を主催者の全条件で確認してください。')[language]}</p></div>
      <div className="scholarship-budget-rule"><strong>{l('Заявка ≠ подтверждённые деньги', 'Application ≠ confirmed funding', '応募 ≠ 確定した資金')[language]}</strong><p>{l('Бюджет не уменьшается автоматически. Учитывай выплату только после решения о назначении: сумма, период, первая выплата и непокрытые расходы.', 'Your budget is never reduced automatically. Count funding only after an award: amount, duration, first payment and uncovered costs.', '予算は自動で減額しません。採用確定後に金額・期間・初回支給日・対象外費用を確認して計上します。')[language]}</p></div>
    </aside>
    <section className="planning-panel planning-controls scholarship-filters no-print" aria-label={l('Фильтры стипендий', 'Scholarship filters', '奨学金の絞り込み')[language]}>
      <div><label htmlFor="scholarship-level">{l('Что планируешь изучать?', 'Study level', '希望する課程')[language]}</label><select id="scholarship-level" value={level} onChange={e => { setLevel(e.target.value as StudyLevel | 'all'); setActive(null); }}><option value="all">{l('Все уровни', 'All levels', 'すべての課程')[language]}</option>{Object.entries(studyLevels).map(([id, title]) => <option key={id} value={id}>{title[language]}</option>)}</select></div>
      <div><label htmlFor="scholarship-location">{l('Откуда подаёшься?', 'Application situation', '申請する状況')[language]}</label><select id="scholarship-location" value={location} onChange={e => { setLocation(e.target.value as ApplicationLocation | 'all'); setActive(null); }}><option value="all">{l('Все ситуации', 'All situations', 'すべての状況')[language]}</option>{Object.entries(applicationLocations).map(([id, title]) => <option key={id} value={id}>{title[language]}</option>)}</select></div>
      <button className="btn btn-secondary" type="button" onClick={reset}>{l('Сбросить фильтры', 'Reset filters', '絞り込みを解除')[language]}</button>
    </section>
    <p className="scholarship-count" role="status">{l('Варианты для изучения', 'Options to explore', '確認できる制度')[language]}: {visible.length} / {scholarships.length}</p>
    {visible.length ? <div className="scholarship-grid">{visible.map(s => <section className="planning-panel scholarship-card" key={s.id} aria-labelledby={`scholarship-${s.id}-title`}>
      <p className="guide-kicker">{s.kind[language]}</p><h2 id={`scholarship-${s.id}-title`}>{s.title[language]}</h2><p className="scholarship-amount">{s.amount[language]}</p><p className="scholarship-coverage">{s.coverage[language]}</p>
      <div className="scholarship-who"><strong>{l('Кому смотреть', 'Who should explore it', '確認したい人')[language]}</strong><p>{s.who[language]}</p></div>
      <details className="scholarship-details"><summary>{l('Подача, сроки и ограничения', 'Application, timing and limitations', '申請・時期・注意点')[language]}</summary><dl>
        <div><dt>{l('Как подать', 'How to apply', '申請方法')[language]}</dt><dd>{s.apply[language]}</dd></div>
        <div><dt>{l('Когда готовиться', 'When to prepare', '準備する時期')[language]}</dt><dd>{s.timing[language]}</dd></div>
        <div><dt>{l('Что важно', 'Important limits', '注意点')[language]}</dt><dd>{s.caveat[language]}</dd></div>
        {s.detail && <div><dt>{l('Условия подробнее', 'More detail', '詳しい条件')[language]}</dt><dd>{s.detail[language]}</dd></div>}
      </dl></details>
      <SourceLinks items={s.rules ? [s.source, s.rules] : [s.source]}/><button type="button" className="btn btn-secondary scholarship-plan-button no-print" aria-pressed={active === s.id} onClick={() => choose(s.id)}>{l('План подготовки', 'Preparation plan', '準備の手順')[language]} · {s.title[language]} ↓</button>
    </section>)}</div> : <section className="planning-panel planning-empty"><h2>{l('В этой подборке нет совпадений', 'No matches in this selection', 'この一覧に該当する制度はありません')[language]}</h2><p>{l('Это не значит, что помощи нет. Измени фильтры или проверь программы своей школы в официальном каталоге.', 'This does not mean funding is unavailable. Change filters or check your institution in the official directory.', '支援がないという意味ではありません。条件を変えるか、公式一覧で在籍校の制度を確認してください。')[language]}</p><SourceLinks items={[scholarshipSources.database]}/><button className="btn btn-secondary" type="button" onClick={reset}>{l('Показать все варианты', 'Show all options', 'すべて表示')[language]}</button></section>}
    {selected && <section className="planning-panel scholarship-selected"><h2 id="scholarship-plan" tabIndex={-1}>{l('Твой план', 'Your plan', '準備プラン')[language]} · {selected.title[language]}</h2><p>{l('Это подготовительный список, не подача заявки. Состав документов уточняется у организатора; паспорт и финансовые файлы сюда загружать не нужно.', 'This is a preparation list, not an application. The provider determines required documents; do not upload passport or financial files here.', '応募ではなく準備用リストです。必要書類は主催者が指定します。旅券・金融資料のアップロードは不要です。')[language]}</p>
      <ActionChecklist key={selected.id} scope={`scholarships-${selected.id}`} title={selected.title} items={scholarshipTasks(selected)}/>
    </section>}
    <section className="planning-panel scholarship-next"><div><h2>{l('Не ограничивайся одной программой', 'Look beyond one programme', '一つの制度だけに絞らない')[language]}</h2><p>{l('Honjo — только пример частного фонда для магистратуры и докторантуры. Для других уровней ищи фонды и местные программы в официальном каталоге. Сравни итоговый счёт: скидка может не покрывать вступительный взнос, материалы, жильё и дорогу.', 'Honjo is one graduate-level foundation example. Search the official directory for foundations and local programmes at other levels. Compare the final bill: discounts may exclude admission, materials, housing and travel.', '本庄は大学院向け民間財団の一例。他の課程は公式検索で財団・自治体の制度を探してください。減免対象外になり得る入学金・教材・住居・渡航費も含めて比較しましょう。')[language]}</p><SourceLinks items={[scholarshipSources.database]}/><p><a href="#study-funding">{l('Как подтвердить финансирование', 'How to document funding', '経費支弁を証明するには')[language]} →</a></p></div>
      <nav aria-label={l('Дальше по учёбе', 'Next study steps', '留学準備の続き')[language]}><a href="#documents-helper">{l('Подготовить документы', 'Prepare documents', '書類を準備')[language]} →</a><a href="#preparation-calendar">{l('Разложить сроки по календарю', 'Plan your deadlines', '日程を計画')[language]} →</a><a href="#after-school">{l('Сравнить дальнейшие пути', 'Compare next study paths', '進路を比較')[language]} →</a></nav>
    </section>
  </div>;
}
