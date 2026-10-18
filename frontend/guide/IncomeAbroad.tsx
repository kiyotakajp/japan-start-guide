import { useEffect, useRef, useState } from 'react';
import { usePreferences } from '../lib/i18n';
import { l } from './reference-model';
import { evidenceSteps, filingSteps, incomeCases, incomeFaq, incomeSources } from './income-abroad';
import { PrintButton, SourceLinks } from './PlanningShared';

export function IncomeAbroad() {
  const { language } = usePreferences();
  const [selected, setSelected] = useState(incomeCases[0]!.id);
  const [done, setDone] = useState<boolean[]>(filingSteps.map(() => false));
  const heading = useRef<HTMLHeadingElement>(null);
  const previousSelection = useRef(selected);
  const evidence = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (previousSelection.current === selected) return;
    previousSelection.current = selected;
    heading.current?.focus({preventScroll:true});
    heading.current?.scrollIntoView({block:'start',behavior:'auto'});
  }, [selected]);
  const entry = incomeCases.find(x => x.id === selected)!;
  const completed = done.filter(Boolean).length;
  const jumpToEvidence = () => { evidence.current?.focus({preventScroll:true}); evidence.current?.scrollIntoView({block:'start'}); };
  return <div className="income-guide">
    <div className="income-notice"><strong>{l('Сначала — что это за деньги. Потом — как их облагать.','First identify the money. Then its tax treatment.','まずお金の性質を確認。その後に税務処理。')[language]}</strong><p>{l('Общий справочник, не персональный налоговый расчёт. Не загружай сюда выписки, паспорт или My Number. Право на работу, налоги и проверка денег банком — три разные процедуры.','General guidance, not a personal tax assessment. Do not upload bank statements, passports or My Number here. Work permission, taxation and bank checks are separate procedures.','一般的な案内であり個別の税額判断ではありません。銀行明細・旅券・マイナンバーをここへ送らないでください。就労資格・税務・銀行確認は別の手続です。')[language]}</p></div>
    <section className="planning-panel income-foundation">
      <p className="guide-kicker">01 / {l('Общее для всех ситуаций','The common starting point','共通の確認')[language]}</p>
      <h2>{l('Страна счёта не определяет всё','Your bank’s country is not the whole answer','口座の国だけでは決まらない')[language]}</h2>
      <div className="income-basics">
        <div><strong>居住者</strong><p>{l('Резидент: основное место жизни (住所) в Японии либо непрерывное проживание (居所) от года. Это не универсальное правило «183 дней»; ждать год нужно не всегда.','Resident: a domicile in Japan or continuous residence for at least a year. Not a universal 183-day rule; a one-year wait is not always required.','日本に住所があるか、引き続き1年以上居所がある人。一律の「183日ルール」ではなく、必ず1年待つわけでもありません。')[language]}</p></div>
        <div><strong>非永住者</strong><p>{l('Налоговая категория: не гражданин Японии, проживание здесь суммарно не более 5 из последних 10 лет. Это не вид визы и не налоговые каникулы.','Tax category: non-Japanese national with no more than five years of residence in the last ten. Not a visa or a tax holiday.','日本国籍がなく、過去10年の住所・居所が合計5年以下の居住者。在留資格や免税期間ではありません。')[language]}</p></div>
        <div><strong>{l('Объём налогообложения','Tax scope','課税範囲')[language]}</strong><p>{l('Прочие резиденты — доходы по всему миру; нерезиденты — японские источники. Для 非永住者: доходы, не относящиеся к иностранному источнику, плюс иностранный доход, выплаченный в Японии или переведённый сюда.','Other residents: worldwide income; non-residents: Japan-source income. Non-permanent residents: income other than foreign-source, plus foreign-source income paid in or remitted to Japan.','非永住者以外の居住者は全世界所得、非居住者は国内源泉所得。非永住者は国外源泉以外の所得と、国内払い又は国内送金された国外源泉所得が対象。')[language]}</p></div>
      </div>
      <SourceLinks items={[incomeSources.residence]}/>
    </section>

    <section className="income-scenarios" aria-label={l('Выбери источник денег','Choose an income source','収入源を選択')[language]}>
      <div className="income-choices no-print" role="group" aria-label={l('Ситуации с доходами','Income situations','収入の状況')[language]}>{incomeCases.map((x,i) => <button type="button" aria-pressed={x.id === selected} aria-controls="income-scenario" key={x.id} onClick={() => { setSelected(x.id); }}><span aria-hidden="true">0{i+1}</span><strong>{x.title[language]}</strong><small>{x.summary[language]}</small></button>)}</div>
      <article id="income-scenario" className="planning-panel income-scenario" aria-labelledby="income-case-heading">
        <p className="guide-kicker">02 / {l('Твоя ситуация','Your situation','状況別の案内')[language]}</p>
        <h2 id="income-case-heading" ref={heading} tabIndex={-1}>{entry.title[language]}</h2><p className="income-muted">{entry.summary[language]}</p>
        <div className="income-rows">{entry.rows.map((row,i) => <div key={`${entry.id}-${i}`}><h3>{row.title[language]}</h3><p>{row.text[language]}</p></div>)}</div>
        <p className="income-caution">{entry.caution[language]}</p>
        <SourceLinks items={entry.sources}/>
        <button type="button" className="btn btn-secondary no-print" onClick={jumpToEvidence}>{l('Как подтвердить доход ↓','How to document income ↓','収入の証明方法 ↓')[language]}</button>
      </article>
    </section>

    <section className="planning-panel income-evidence">
      <p className="guide-kicker">03 / {l('От стрима до выписки','From stream to statement','配信から銀行明細まで')[language]}</p>
      <h2 id="income-evidence-heading" ref={evidence} tabIndex={-1}>{l('Как доказать заработок и донаты','How to document earnings and tips','収入・投げ銭の裏付け方')[language]}</h2>
      <p>{l('Это рекомендуемая схема подготовки, а не обязательный единый пакет. Налоговая, банк, арендодатель и иммиграция могут запросить разные документы, переводы и периоды. Сначала уточни цель проверки.','This is a suggested preparation workflow, not a universal mandatory packet. Tax offices, banks, landlords and immigration may request different documents, translations and periods. First establish what the evidence is for.','推奨する準備手順で、全手続共通の必須書類ではありません。税務署・銀行・貸主・入管では資料・翻訳・期間が異なり得るため、まず提出目的を確認。')[language]}</p>
      <ol className="income-evidence-list">{evidenceSteps.map((step,i) => <li key={i}><span aria-hidden="true">{i+1}</span><div><h3>{step.title[language]}</h3><p>{step.text[language]}</p></div></li>)}</ol>
      <SourceLinks items={[incomeSources.certificate,incomeSources.receipt]}/>
      <div className="income-caution"><strong>{l('Если документов пока нет','If records are missing','資料がない場合')[language]}</strong><p>{l('Выгрузи историю за весь доступный период, запроси у сервиса старые отчёты, восстанови таблицу по выпискам и пометь пробелы. Не подделывай чеки и договоры задним числом. Прошлый неуказанный доход обсуди с налоговой: может потребоваться исправление декларации.','Export the available history, request older reports, reconstruct records from statements and mark gaps. Do not fabricate receipts or backdated contracts. Discuss previously omitted income with the tax office; an amended return may be needed.','取得可能な履歴を出力し、過去明細をサービスへ依頼。銀行資料から復元して不足を明記し、領収書や契約を捏造しないでください。過年度の申告漏れは税務署へ相談し、修正申告の要否を確認。')[language]}</p></div>
      <SourceLinks items={[incomeSources.digital]}/>
    </section>

    <div className="income-pair">
      <section className="planning-panel income-downloads"><h2>{l('Где взять отчёты','Where to get records','明細の取得先')[language]}</h2>
        <details open><summary>YouTube / AdSense</summary><ol>
          <li>{l('Открой AdSense → Payments → Payments info. Выбери нужный платёжный аккаунт YouTube.','Open AdSense → Payments → Payments info. Select the correct YouTube payments account.','AdSense → Payments → Payments info。対象のYouTube支払いアカウントを選択。')[language]}</li>
          <li>{l('В View transactions задай период: по умолчанию видны только последние 3 месяца.','Under View transactions choose the period; the default only shows the latest three months.','View transactionsで対象期間を指定。初期表示は直近3か月のみです。')[language]}</li>
          <li>{l('Скачай CSV/месячный отчёт и квитанцию конкретной выплаты. Сопоставь её с банком.','Download the CSV/monthly statement and specific payment receipt; match it to the bank credit.','CSV・月次明細と個別支払いの領収書を保存して銀行入金と照合。')[language]}</li>
        </ol><SourceLinks items={[incomeSources.adsense]}/></details>
        <details><summary>Twitch</summary><p>{l('Открой Payout History в кабинете автора: сохрани историю выплат/CSV и данные Earnings Analytics. Сверь итоговые выплаты, комиссии и удержания с банком: оценка заработка и выплата могут не совпадать. Названия и доступность элементов зависят от версии кабинета.','Open Payout History in your creator dashboard and retain payout history/CSV plus Earnings Analytics. Reconcile final payouts, fees and withholding with bank records; estimated earnings may differ. Controls and availability depend on the dashboard version.','クリエイターダッシュボードのPayout Historyで支払い履歴・CSVとEarnings Analyticsを保存。確定支払・手数料・源泉税を銀行明細と照合。推定収益とは異なる場合があります。表示・機能は画面の版により異なります。')[language]}</p><SourceLinks items={[incomeSources.twitch]}/></details>
        <details><summary>{l('Другой сервис донатов / прямой перевод','Other tip service / direct transfer','その他の投げ銭サービス・直接送金')[language]}</summary><p>{l('В разделе операций найди экспорт, отчёт о выплатах и реквизиты получателя. Если экспорта нет — запроси справку у поддержки и сохрани доступную историю с ID операций. При прямом переводе добавь выписку и честное пояснение назначения. Требование полного имени отправителя уточни у проверяющей организации, не угадывай его.','Look for transaction exports, payout reports and payee details. If export is unavailable, request records from support and retain available transaction IDs. For direct transfers keep the statement and a truthful purpose explanation. Ask the reviewing institution about sender-name requirements; do not guess.','取引エクスポート・支払明細・受取人情報を探し、出力不可ならサポートへ資料を依頼して取引IDを保存。直接送金は明細と事実に即した目的説明を用意。送金者氏名の要件は提出先へ確認し、推測で補いません。')[language]}</p></details>
      </section>
      <section className="planning-panel income-example"><p className="guide-kicker">{l('Условный пример · JPY','Illustrative example · JPY','仮の例・円')[language]}</p><h2>{l('На счёт пришло ¥92 000. Это не вся история.','¥92,000 arrived. That is not the full story.','入金92,000円だけでは分からないこと。')[language]}</h2>
        <dl>{[
          [l('Твоё начисление по договору','Your contractual earnings','契約上の収益'),'¥100 000'],
          [l('Возвраты зрителям','Viewer refunds','視聴者への返金'),'− ¥3 000'],
          [l('Отдельная комиссия сервиса','Separately charged service fee','別途請求の手数料'),'− ¥5 000'],
          [l('Выплата в банк','Bank payout','銀行入金'),'= ¥92 000'],
          [l('Другие допустимые расходы','Other allowable expenses','その他の必要経費'),'− ¥2 000'],
          [l('Доход до личных вычетов и налога','Income before personal deductions and tax','所得控除・税額計算前の所得'),'= ¥90 000'],
        ].map(([label,value],i)=><div key={i}><dt>{typeof label === 'string' ? label : label![language]}</dt><dd>{value as string}</dd></div>)}</dl>
        <p>{l('Это сверка, не расчёт твоего налога: в примере нет валютной разницы, иностранного удержания и перехода между годами. Даты признания возвратов и расходов тоже должны соответствовать правилам учёта.','This is reconciliation, not your tax calculation. The example excludes FX differences, foreign withholding and year boundaries. Refunds and costs must also be recognized in the correct accounting period.','これは照合例で税額計算ではありません。為替差・外国源泉税・年度またぎは省略。返金・経費の計上時期も会計ルールに合わせます。')[language]}</p><SourceLinks items={[incomeSources.miscellaneous,incomeSources.expenses]}/>
      </section>
    </div>

    <section className="planning-panel income-faq"><h2>{l('Вопросы, на которых легко ошибиться','Common traps, explained','間違えやすいポイント')[language]}</h2>{incomeFaq.map(item => <details key={item.id}><summary>{item.title[language]}</summary><p>{item.text[language]}</p><SourceLinks items={item.sources}/></details>)}</section>

    <section className="planning-panel income-filing"><p className="guide-kicker">04 / {l('Подготовка к декларации','Prepare for filing','申告の準備')[language]}</p><h2>{l('Что сделать по порядку','What to do, in order','進める順番')[language]}</h2>
      <p className="income-muted">{l('Отметки только на этой странице и сбрасываются после её закрытия. Это список подготовки, не результат налоговой проверки.','Checks stay on this page only and reset after leaving. This is a preparation list, not a tax assessment.','チェックはこのページ内のみで、離れるとリセットされます。準備リストであり税務判断ではありません。')[language]}</p>
      <div className="income-progress"><span role="status">{completed} / {filingSteps.length} · {l('подготовлено','prepared','準備済み')[language]}</span><progress value={completed} max={filingSteps.length} aria-label={l('Подготовка документов','Document preparation','資料準備')[language]}/></div>
      <div className="income-checks">{filingSteps.map((step,i) => <label key={i}><input type="checkbox" checked={done[i]} onChange={e => setDone(done.map((v,n)=>n===i?e.target.checked:v))}/><span>{step[language]}</span></label>)}</div>
      <div className="planning-actions"><PrintButton/><button className="btn btn-secondary no-print" type="button" disabled={!completed} onClick={()=>setDone(filingSteps.map(()=>false))}>{l('Сбросить отметки','Reset checks','チェックをリセット')[language]}</button><a className="btn btn-secondary" href="#tax-calendar">{l('Календарь налогов →','Tax calendar →','税のカレンダー →')[language]}</a><a className="btn btn-secondary" href="#arrival-apps">{l('Приложения и ИИ-перевод →','Apps & AI translation →','アプリ・AI翻訳 →')[language]}</a></div>
      <p className="planning-note">{l('Рассматриваем личные доходы физлица. Корпоративные налоги, потребительский налог / invoice, криптодонаты и точный расчёт валютных разниц — отдельные проверки. Для своей декларации используй правила нужного года и помощь 税務署 / 税理士.','This guide covers an individual’s income. Corporate tax, consumption tax/invoice registration, crypto tips and detailed FX calculations require separate review. Use the rules for your filing year and assistance from a tax office or licensed tax accountant.','個人の所得が対象です。法人税・消費税とインボイス登録・暗号資産の投げ銭・為替差の詳細計算は別途確認。対象年のルールと税務署・税理士の支援を利用してください。')[language]}</p>
    </section>
  </div>;
}
