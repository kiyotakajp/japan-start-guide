import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { workScenarios, labourSources } from './work-problems';
import { ActionChecklist, SourceLinks } from './PlanningShared';

export function WorkProblems() {
  const { language } = usePreferences();
  const [active, setActive] = useState(workScenarios[0]!.id);
  const previous = useRef(active);
  const scenario = workScenarios.find(x => x.id === active)!;
  useEffect(() => {
    if(previous.current === active) return;
    previous.current = active;
    const heading = document.getElementById('work-scenario-title');
    heading?.focus({preventScroll:true}); heading?.scrollIntoView({block:'start',behavior:'auto'});
  },[active]);
  return <>
    <p className="planning-warning">{l('Общая информация для наёмных работников, не индивидуальная юридическая консультация. Подработка тоже может быть трудовыми отношениями; для самостоятельного подрядчика правила отличаются. При угрозе здоровью и безопасности — сначала помощь, не сбор документов.', 'General information for employees, not individual legal advice. Part-time work can also be employment; independent contractors have different rules. For immediate health or safety risks, seek help before gathering records.', '雇用されて働く人向けの一般情報で、個別の法律相談ではありません。アルバイトも雇用に含まれ得ますが、業務委託は別の扱い。健康・安全の危険時は証拠集めより先に助けを求めてください。')[language]}</p>
    <div className="planning-layout work-layout"><aside className="planning-panel"><h2>{l('Выбери ситуацию','Choose your situation','状況を選ぶ')[language]}</h2><div className="planning-situations" role="group" aria-label={l('Рабочая ситуация','Work situation','仕事の状況')[language]}>{workScenarios.map(s => <button key={s.id} type="button" aria-pressed={active === s.id} onClick={() => setActive(s.id)}>{s.title[language]} <span aria-hidden="true">→</span></button>)}</div><p className="planning-note">{l('Не обязательно иметь все бумаги, чтобы впервые обратиться за помощью. Запиши, каких документов нет и кто может их выдать.', 'You do not need every document before first seeking help. List what is missing and who could provide it.', '初回相談のために全書類が揃っている必要はありません。不足資料と発行元を整理してください。')[language]}</p><a href="#urgent-help">{l('Экстренные ситуации','Urgent help','緊急時の案内')[language]} →</a></aside>
      <article className="planning-panel planning-urgent"><h2 id="work-scenario-title" tabIndex={-1}>{scenario.title[language]}</h2><div className="planning-first"><p className="guide-kicker">{l('С чего начать','Start here','最初にすること')[language]}</p><p>{scenario.first[language]}</p></div>
        <h3>{l('Дальше по шагам','Next steps','次の手順')[language]}</h3><ol className="scenario-steps">{scenario.steps.map((step,index) => <li key={index}>{step[language]}</li>)}</ol>
        {scenario.id === 'wages' && <SourceLinks items={[labourSources.insolvency]}/>}
        <div className="work-rules">{scenario.rules.map((rule,index) => <section key={index}><h3>{rule.title[language]}</h3><p>{rule.text[language]}</p><SourceLinks items={rule.sources}/></section>)}</div>
        <div className="planning-contact"><h3>{l('Куда обратиться','Who can help','相談先')[language]}</h3><p>{scenario.contact[language]}</p><SourceLinks items={scenario.id === 'job-loss' ? [labourSources.procedure,labourSources.notification,labourSources.help] : [labourSources.help,labourSources.dispute]}/></div>
        <div className="planning-phrase"><p className="guide-kicker">{l('Как сказать по-японски','How to say it in Japanese','日本語で伝える')[language]}</p><p lang="ja">{scenario.phrase}</p><small lang="ja">{scenario.reading}</small><p>{scenario.meaning[language]}</p><p className="planning-note">{l('Это пример формулировки, не заявление в ведомство. Подставь реальные обстоятельства; сайт ничего не отправляет работодателю.', 'A sample wording, not an official filing. Adapt it truthfully; this site sends nothing to an employer.', '表現例であり正式な申請ではありません。事実に合わせて使用。このサイトから勤務先への送信はありません。')[language]}</p></div>
        <a href={`#${scenario.related}`}>{l('Связанный подробный гид','Related detailed guide','関連する詳しいガイド')[language]} →</a>
        <ActionChecklist key={scenario.id} scope={`work-problems-${scenario.id}`} title={scenario.title} items={scenario.tasks}/>
      </article>
    </div>
  </>;
}
