import type { Localized } from './content';
import { l, type ReferenceSource } from './reference-model';
import { letterIllustrations } from './letter-illustrations';

export const lettersChecked = '2026-10-20';
export const letterSources = {
  tax: { title: 'Shinjuku · resident tax payments', url: 'https://www.city.shinjuku.lg.jp/hoken/file04_04_00001.html' },
  taxHelp: { title: 'Shinjuku · payment consultation', url: 'https://www.city.shinjuku.lg.jp/hoken/zeimu01_000001_00055.html' },
  health: { title: 'Yokohama · NHI premiums and notices', url: 'https://www.city.yokohama.lg.jp/kurashi/koseki-zei-hoken/kokuho/hokenryo/04hokenryounituite.html' },
  healthHelp: { title: 'Yokohama · no income and NHI', url: 'https://www.city.yokohama.lg.jp/faq/kukyoku/kenko/hoken-nenkin/20211014150808165.html' },
  pension: { title: 'Japan Pension Service · payment slips', url: 'https://www.nenkin.go.jp/service/kokunen/hokenryo/nofusho.html' },
  student: { title: 'Japan Pension Service · student payment postponement', url: 'https://www.nenkin.go.jp/tokusetsu/gakusei.html' },
  medical: { title: 'Yokohama · medical expense statements', url: 'https://www.city.yokohama.lg.jp/kurashi/koseki-zei-hoken/kokuho/iryo/medicalcostnotice.html' },
  reminder: { title: 'Shinjuku · NHI reminders and payment difficulties', url: 'https://www.city.shinjuku.lg.jp/kenkou/hoken01_002065_00003.html' },
  post: { title: 'Japan Post · redelivery', url: 'https://www.post.japanpost.jp/receive/' },
  holding: { title: 'Japan Post · retention period', url: 'https://www.post.japanpost.jp/question/620.html' },
  bank: { title: 'Japan Post Bank · customer information requests', url: 'https://www.jp-bank.japanpost.jp/honnin/hn_zct.html' },
  immigration: { title: 'ISA · online applications Q&A', url: 'https://www.moj.go.jp/isa/applications/online/online-QA.html' },
  scam: { title: 'NTA · suspicious messages and calls', url: 'https://www.nta.go.jp/information/attention/attention.htm' },
} satisfies Record<string, ReferenceSource>;

type Letter = {
  id: keyof typeof letterIllustrations;
  title: Localized;
  japanese: string;
  aliases: string;
  meaning: Localized;
  deadline: Localized;
  steps: Localized[];
  caution: Localized;
  contact: Localized;
  phrase: string;
  reading: string;
  translation: Localized;
  related: string;
  sources: ReferenceSource[];
};

// Original summaries and sample questions, not reproductions of official letters.
// Titles identify possible categories only: never infer a payment obligation from a match.
export const japaneseLetters: Letter[] = [
  {
    id: 'resident-tax',
    title: l('Налоговое уведомление', 'Resident tax notice', '住民税のお知らせ'),
    japanese: '住民税・納税通知書',
    aliases: '市民税 県民税 都民税 特別区民税 税額決定通知書 納付書 налог налоги мэрия tax city ward',
    meaning: l('Муниципалитет сообщает сумму местного налога. 納税通知書 объясняет начисление, а 納付書 используется для оплаты. Это не налоговая декларация.',
      'The municipality states your resident tax assessment. 納税通知書 explains the charge; 納付書 is a payment slip. Neither is a tax return.',
      '自治体からの住民税の通知です。納税通知書は課税内容、納付書は支払用の書類で、確定申告書とは別です。'),
    deadline: l('Ищи 納期限 и номер части 第○期. Дата выдачи 発行日 — не срок оплаты. Сверяй каждую часть отдельно.',
      'Find 納期限 and the instalment 第○期. 発行日 is the issue date, not the payment deadline. Check each instalment.',
      '納期限と第○期を確認。発行日は支払期限ではありません。各期を別々に確認します。'),
    steps: [
      l('Проверь своё имя, муниципалитет, налоговый год 年度 и период начисления.', 'Check the addressee, municipality, tax year 年度 and assessment period.', '宛名・自治体・年度・対象期間を確認。'),
      l('Различай 普通徴収 — платишь сам, и 特別徴収 — удержание через работодателя. При смене работы уточни, какие части ещё не уплачены.', 'Distinguish 普通徴収 (pay yourself) from 特別徴収 (employer withholding). After a job change, confirm outstanding instalments.', '普通徴収（自分で納付）と特別徴収（勤務先で徴収）を区別。転職時は未納の期を確認。'),
      l('Сверь квитанции и способ оплаты. Если сумма непонятна или платить трудно, свяжись с налоговым отделом до срока; сохрани ответ.', 'Compare receipts and payment method. Ask the tax office before the deadline about unclear amounts or payment difficulties; retain its reply.', '領収書と納付方法を照合。不明な金額や支払困難は期限前に税担当へ相談し、回答を保存。'),
    ],
    caution: l('Не складывай автоматически общий годовой налог и суммы по частям: это может быть один и тот же долг в разных строках.',
      'Do not automatically add the annual total to instalments: they may describe the same liability.', '年税額と各期の金額を重ねて合計しないでください。同じ税額の内訳の場合があります。'),
    contact: l('Налоговый отдел муниципалитета, выпустившего уведомление. Ссылки ниже — пример Синдзюку, а не правила всех городов.', 'The issuing municipality’s tax office. The links below describe Shinjuku, not every municipality.', '通知を出した自治体の税担当。下記は新宿区の例で、全自治体共通ではありません。'),
    phrase: 'この納税通知書の金額と納期限を確認したいです。',
    reading: 'この のうぜいつうちしょの きんがくと のうきげんを かくにんしたいです。',
    translation: l('Хочу уточнить сумму и срок оплаты этого налогового уведомления.', 'I would like to confirm this tax notice’s amount and payment deadline.', '税額と納期限を確認する言い方です。'),
    related: 'tax-calendar', sources: [letterSources.tax, letterSources.taxHelp],
  },
  {
    id: 'health-premium',
    title: l('Взносы за медстраховку', 'Health insurance premiums', '国民健康保険料'),
    japanese: '国民健康保険料（税）・納入通知書',
    aliases: '保険料額決定通知書 納付書 国保 страхование страховка медстраховка insurance premium',
    meaning: l('Расчёт взносов в муниципальную медицинскую страховку, а не счёт за приём врача. Уведомление может быть адресовано главе домохозяйства за застрахованных членов семьи.',
      'An assessment of municipal health insurance premiums, not a doctor’s bill. It may be addressed to the household head for insured family members.',
      '国保の保険料・税の通知で、診察代の請求とは別です。加入家族分を世帯主宛てに通知する場合があります。'),
    deadline: l('Ищи 納期限 для квитанции и 口座振替日 для списания. 年間保険料 — годовая сумма, не обязательно один платёж.',
      'Find 納期限 for payment slips and 口座振替日 for direct debit. 年間保険料 is the annual amount, not necessarily one payment.',
      '納付書の納期限と口座振替日を確認。年間保険料がそのまま1回の支払額とは限りません。'),
    steps: [
      l('Проверь, за каких людей и какие месяцы рассчитаны взносы.', 'Check which people and months are covered.', '対象者と加入月を確認。'),
      l('Сравни уведомление с уже оплаченными квитанциями и списаниями. При изменении страховки уточни перерасчёт.', 'Compare the notice with paid slips and debits. If your coverage changed, ask about recalculation.', '支払済みの納付書や引落しと照合。保険が変わったら再計算を確認。'),
      l('Если доход нулевой или снизился, уточни декларацию дохода и возможное снижение взносов. Нулевой доход сам по себе не отменяет оплату.', 'With low or no income, ask about income reporting and reductions. No income does not itself cancel premiums.', '無収入・減収の場合は所得申告や軽減を確認。無収入だけで支払不要にはなりません。'),
    ],
    caution: l('納期 — платёжный период: он не всегда равен месяцу страхового покрытия. Не переноси график другого города на своё письмо.',
      'A payment instalment is not necessarily one month of coverage. Do not apply another city’s schedule to your letter.',
      '納期と保険の加入月は必ずしも一致しません。他市の日程をそのまま当てはめないでください。'),
    contact: l('Отдел 国民健康保険 своего муниципалитета. Ниже — официальные пояснения Йокогамы как пример.', 'Your municipality’s 国民健康保険 desk. Yokohama’s explanations below are an example.', '自分の自治体の国民健康保険窓口。下記の横浜市の案内は一例です。'),
    phrase: 'この保険料は、何月分ですか。',
    reading: 'この ほけんりょうは、なんがつぶんですか。',
    translation: l('За какой месяц эти страховые взносы?', 'Which month are these insurance premiums for?', '保険料の対象月を尋ねる表現です。'),
    related: 'insurance-pension', sources: [letterSources.health, letterSources.healthHelp],
  },
  {
    id: 'pension',
    title: l('Письмо о пенсионных взносах', 'Pension payment letter', '国民年金の納付書'),
    japanese: '国民年金保険料・納付書',
    aliases: '年金 納付期限 使用期限 ненкин нэнкин пенсия pension nenkin',
    meaning: l('Квитанции для уплаты взносов в 国民年金. Они могут охватывать разные месяцы или предоплату; сравни период, а не только сумму.',
      'Payment slips for National Pension contributions. They may cover different months or advance payment: compare periods, not just amounts.',
      '国民年金の支払用書類です。月別・前納などがあるため金額だけでなく対象期間を確認。'),
    deadline: l('納付期限 — срок уплаты. 使用期限 — последний день использования именно этой квитанции. Просроченная 使用期限 требует уточнения или новой квитанции.',
      '納付期限 is the payment due date. 使用期限 is this slip’s validity limit. If 使用期限 has passed, ask about a replacement.',
      '納付期限は支払期限、使用期限はその納付書の使用期限。使用期限を過ぎたら再発行等を確認。'),
    steps: [
      l('Сверь месяцы с историей уплаты, удержаниями работодателя и решениями об отсрочке.', 'Compare months against payment records, employer deductions and postponement decisions.', '納付履歴・勤務先の控除・猶予の承認期間と対象月を照合。'),
      l('Студенту при трудностях с оплатой стоит уточнить 学生納付特例. Требуются заявление и проверка условий; это не автоматическая льгота.', 'Students struggling to pay can ask about 学生納付特例. An application and eligibility review are required; it is not automatic.', '学生で納付が難しい場合は学生納付特例を確認。申請と審査が必要で自動適用ではありません。'),
      l('При совпадении с уже оплаченным периодом не плати повторно вслепую — попроси проверить учёт. При отсутствии средств не оставляй письмо без ответа.', 'If the period was already paid, ask for a record check before paying twice. Do not ignore the letter if you cannot pay.', '納付済み期間なら二重払いの前に記録を確認。支払困難でも放置せず相談。'),
    ],
    caution: l('Отсрочка пенсионных взносов не распространяется автоматически на медицинскую страховку. Это разные процедуры.',
      'Pension postponement does not automatically apply to health insurance; they are separate procedures.', '年金の猶予が健康保険料に自動適用されるわけではありません。別の手続きです。'),
    contact: l('Пенсионное отделение 年金事務所; по студенческой отсрочке также муниципальное окно 国民年金.', 'Your 年金事務所 pension office; the municipal 国民年金 desk also handles student postponement applications.', '年金事務所。学生納付特例は市区町村の国民年金窓口にも相談できます。'),
    phrase: 'この期間の納付状況を確認していただけますか。',
    reading: 'この きかんの のうふじょうきょうを かくにんして いただけますか。',
    translation: l('Можете проверить, оплачены ли взносы за этот период?', 'Could you check the payment status for this period?', '対象期間の納付記録を確認してもらう表現です。'),
    related: 'insurance-pension', sources: [letterSources.pension, letterSources.student],
  },
  {
    id: 'medical-statement',
    title: l('Сводка медицинских расходов', 'Medical expense statement', '医療費のお知らせ'),
    japanese: '医療費通知・医療費のお知らせ',
    aliases: '医療費 医療機関 診療年月 лечение медицина расходы medical expenses statement',
    meaning: l('Сводка посещений и расходов, составленная страховщиком. Не путай её с 納付書 по страховым взносам или отдельным счётом клиники.',
      'An insurer’s summary of treatment and costs. Distinguish it from an insurance premium slip or a separate clinic bill.',
      '保険者による受診・医療費の一覧です。保険料の納付書や医療機関の請求書とは区別します。'),
    deadline: l('診療年月 обозначает месяц лечения. Это не срок оплаты. Не переводи указанную общую сумму только потому, что получил сводку.',
      '診療年月 is the treatment month, not a payment deadline. Receiving a statement alone is not an instruction to transfer its total.',
      '診療年月は受診した年月で、支払期限ではありません。一覧が届いただけで総額を振り込まないでください。'),
    steps: [
      l('Сравни названия учреждений, даты и пациентов со своими записями.', 'Compare providers, dates and patients with your records.', '医療機関名・受診月・受診者を自分の記録と照合。'),
      l('Различай полную стоимость лечения и личную долю. При несоответствии уточни расчёт у страховщика.', 'Distinguish total treatment cost from your share; ask the insurer about discrepancies.', '医療費総額と自己負担額を区別し、不一致は保険者に確認。'),
      l('Сохрани сводку вместе с чеками. Для налогового вычета проверь отдельно, какие расходы и периоды она покрывает.', 'Keep the statement and receipts. For a tax deduction, separately check which expenses and periods it covers.', '領収書と一緒に保管。医療費控除で使う場合は対象費用と期間を別途確認。'),
    ],
    caution: l('Некоторые визиты могут отсутствовать из-за задержки расчётов. Сводка не всегда равна полному списку твоих расходов.',
      'Some visits may be missing because claims were processed later. The statement may not cover all your expenses.',
      '請求の遅れなどで載らない受診もあります。全医療費を網羅するとは限りません。'),
    contact: l('Страховщик, выпустивший сводку. Для муниципального 国保 — страховой отдел; при рабочей страховке — её организация.',
      'The insurer that issued it: the municipal NHI desk or your employment health insurer.', '発行元の保険者。国保なら自治体、勤務先の健康保険ならその保険者。'),
    phrase: 'この医療費通知の内容について確認したいです。',
    reading: 'この いりょうひつうちの ないようについて かくにんしたいです。',
    translation: l('Хочу уточнить содержание этой сводки медицинских расходов.', 'I would like to check the details of this medical expense statement.', '医療費通知の内容を問い合わせる表現です。'),
    related: 'insurance-pension', sources: [letterSources.medical],
  },
  {
    id: 'reminder',
    title: l('Напоминание о задолженности', 'Overdue payment reminder', '督促・催告のお知らせ'),
    japanese: '督促状・催告書',
    aliases: '未納 延滞金 至急 напоминание долг задолженность просрочка reminder overdue unpaid urgent',
    meaning: l('Отправитель сообщает о неучтённой оплате или просрочке. Сначала выясни, по какому налогу или взносу пришло письмо.',
      'The sender reports an outstanding or overdue payment. First identify the tax or contribution concerned.',
      '未納や支払遅れに関する連絡です。まず対象の税・保険料などを確認します。'),
    deadline: l('Ищи 指定期限 или 納付期限 и свяжись с отправителем без промедления. Не жди следующего планового письма.',
      'Find 指定期限 or 納付期限 and contact the sender promptly. Do not wait for the next routine letter.',
      '指定期限・納付期限を確認し、早めに発行元へ連絡。次の定期通知を待たないでください。'),
    steps: [
      l('Сопоставь предмет письма, период, сумму и свою квитанцию. Недавно внесённый платёж мог ещё не отразиться.', 'Compare the charge, period, amount and receipt. A recent payment may not yet have been recorded.', '対象・期間・金額・領収書を照合。直近の納付がまだ反映されていない可能性もあります。'),
      l('Попроси проверить поступление платежа и необходимость действий. Запиши дату разговора и указания сотрудника.', 'Ask the office to check payment receipt and required action. Note the call date and instructions.', '入金と必要な対応を確認し、相談日と指示を記録。'),
      l('Если платить нечем, обсуди возможные меры с ответственным отделом. Не считай рассрочку согласованной до подтверждения.', 'If you cannot pay, discuss available measures with the office. Do not assume instalments are approved without confirmation.', '支払困難なら担当部署に相談。確認なしで分割納付が承認されたと考えないでください。'),
    ],
    caution: l('Игнорирование может привести к пеням и взысканию. Это не означает, что любое похожее сообщение настоящее: контакты проверяй отдельно.',
      'Ignoring a genuine notice can lead to late charges and collection. A similar-looking message is not necessarily genuine: verify contacts independently.',
      '本物の通知の放置は延滞金や滞納処分につながる場合があります。似た文面でも本物とは限らず、連絡先を別途確認。'),
    contact: l('Отдел, отвечающий именно за этот налог или взнос. Муниципальные примеры ниже не устанавливают единый срок для всех долгов.',
      'The office responsible for this tax or contribution. The municipal examples below do not set a universal deadline for every debt.',
      '対象の税・保険料を担当する部署へ。下記の自治体例は、すべての債務に共通する期限ではありません。'),
    phrase: '支払いが難しいので、納付について相談したいです。',
    reading: 'しはらいが むずかしいので、のうふについて そうだんしたいです。',
    translation: l('Мне трудно оплатить; хочу обсудить порядок уплаты.', 'I am having difficulty paying and would like to discuss payment arrangements.', '納付が難しいときの相談の言い方です。'),
    related: 'tax-calendar', sources: [letterSources.reminder, letterSources.taxHelp],
  },
  {
    id: 'redelivery',
    title: l('Не застали дома: доставка', 'Missed delivery', '不在連絡票'),
    japanese: 'ご不在連絡票・再配達',
    aliases: '郵便物等 ご不在等連絡票 お届け 保管期限 почта посылка доставка redelivery delivery parcel post',
    meaning: l('Перевозчик не смог вручить отправление и оставил извещение. Оно не объясняет содержание письма: внутри может быть важный документ.',
      'The carrier could not hand over an item and left a notice. It does not explain the contents, which may include an important document.',
      '荷物や郵便物を渡せなかった案内です。中身の説明ではなく、重要書類が入っている場合もあります。'),
    deadline: l('Ищи 保管期限. Japan Post обычно хранит невручённые отправления 7 дней; проверяй конкретное извещение, у других перевозчиков правила свои.',
      'Find 保管期限. Japan Post normally holds undelivered items for seven days; check the actual notice. Other carriers have their own rules.',
      '保管期限を確認。日本郵便は原則7日間ですが、実際の票を確認。他社のルールは別です。'),
    steps: [
      l('Уточни перевозчика и срок хранения; найди 追跡番号 или お問い合わせ番号.', 'Identify the carrier and holding deadline; find 追跡番号 or お問い合わせ番号.', '配達会社・保管期限・追跡番号等を確認。'),
      l('Открой официальный сайт перевозчика самостоятельно и выбери повторную доставку; не вводи данные по случайной ссылке из SMS.', 'Open the carrier’s official website yourself and select redelivery; avoid entering details through an unsolicited SMS link.', '公式サイトを自分で開いて再配達を依頼。不審なSMSリンクから情報を入力しないでください。'),
      l('Выбери доступный интервал и сохрани подтверждение. Если идёшь за отправлением сам, проверь требования к документам и месту выдачи.', 'Choose an available slot and keep the confirmation. For collection, check identification requirements and the pickup location.', '希望枠を選び受付結果を保存。窓口受取なら本人確認書類と受取場所を確認。'),
    ],
    caution: l('Повторная доставка не продлевает срок ответа на документ внутри конверта. После получения отдельно проверь его дедлайн.',
      'Redelivery does not extend the deadline of a document inside. Check that deadline separately when received.', '再配達で封筒内の書類の回答期限が延びるわけではありません。受取後に別途確認。'),
    contact: l('Перевозчик, указанный в извещении. Ниже — инструкции Japan Post, не всех служб доставки.', 'The carrier named on the notice. The links below are for Japan Post, not every delivery company.', '票に記載された配達会社へ。下記は日本郵便の案内です。'),
    phrase: 'この郵便物の再配達をお願いしたいです。',
    reading: 'この ゆうびんぶつの さいはいたつを おねがいしたいです。',
    translation: l('Хочу попросить повторную доставку этого отправления.', 'I would like to request redelivery of this item.', '郵便物の再配達をお願いする表現です。'),
    related: 'arrival', sources: [letterSources.post, letterSources.holding],
  },
  {
    id: 'bank-information',
    title: l('Банк просит обновить данные', 'Bank information request', '銀行の情報確認'),
    japanese: 'お取引目的等の確認・在留カード提示',
    aliases: 'お客さま情報 申告 本人確認 ゆうちょ банк ючо юутё банковское bank kyc customer',
    meaning: l('Банк может проверять цель использования счёта, занятость или актуальность карты резидента. Само такое письмо не доказывает ни блокировку, ни мошенничество.',
      'A bank may check account use, employment or a current residence card. The request alone proves neither an account freeze nor fraud.',
      '取引目的・勤務先・在留カード等の確認です。案内だけで口座凍結とも詐欺とも判断できません。'),
    deadline: l('Ищи 回答期限 или 提出期限. При невозможности ответить вовремя обратись в банк, не выдумывай сведения.',
      'Find 回答期限 or 提出期限. If you cannot respond in time, contact the bank rather than inventing information.',
      '回答期限・提出期限を確認。間に合わない場合は銀行に相談し、情報を作らないでください。'),
    steps: [
      l('Найди официальный сайт или приложение своего банка независимо от письма и сравни описание процедуры.', 'Independently open your bank’s official site or app and compare the procedure.', '案内と別に公式サイト・アプリを開き、手続き内容を照合。'),
      l('Проверь, какие сведения запрошены и куда их передать. Вводи личные данные только в подтверждённом канале банка, не на этом сайте.', 'Check the requested data and submission channel. Enter personal data only through a verified bank channel, not this website.', '求められる情報と提出先を確認。個人情報は確認済みの銀行の窓口等だけに提出し、このサイトには入力しないでください。'),
      l('Сохрани подтверждение ответа. Если не получается пройти процедуру, уточни альтернативный способ у банка.', 'Keep the response confirmation. Ask the bank about an alternative if the procedure does not work.', '回答完了の記録を保存。手続きできない場合は代替方法を銀行へ確認。'),
    ],
    caution: l('Пример ниже — Yūcho. Не переноси его правила на другие банки. Не сообщай PIN и одноразовые коды человеку, который сам с тобой связался.',
      'The example below is Yūcho; other banks may differ. Do not disclose a PIN or one-time code to an unsolicited caller.',
      '下記はゆうちょの例で、他行は異なります。一方的に連絡してきた相手に暗証番号や認証コードを伝えないでください。'),
    contact: l('Официальная поддержка или отделение своего банка. Контакт найди на сайте банка или в знакомом приложении.',
      'Your bank’s official support or branch; find the contact on its website or trusted app.', '自分の銀行の公式窓口。公式サイトや普段のアプリから連絡先を確認。'),
    phrase: 'この案内が銀行からのものか確認したいです。',
    reading: 'この あんないが ぎんこうからの ものか かくにんしたいです。',
    translation: l('Хочу проверить, действительно ли это уведомление от банка.', 'I would like to verify whether this notice is from the bank.', '銀行からの案内か確認する言い方です。'),
    related: 'daily-life', sources: [letterSources.bank],
  },
  {
    id: 'immigration-documents',
    title: l('Иммиграция просит документы', 'Immigration document request', '入管の追加資料依頼'),
    japanese: '資料提出通知書・追加資料',
    aliases: '入管 出入国在留管理局 提出期限 書類 иммиграция виза дополнительные документы immigration visa additional documents',
    meaning: l('Запрос дополнительных материалов к заявлению. Не считай его готовым разрешением или отказом: сначала прочитай, что именно требуется.',
      'A request for additional application material. Do not treat it as an approval or refusal; read the requested items first.',
      '申請の追加資料の依頼です。許可・不許可と決めつけず、要求された内容を確認します。'),
    deadline: l('Ищи 提出期限 и способ передачи. Срок предоставления материалов и срок пребывания — разные вещи; не подменяй один другим.',
      'Find 提出期限 and the submission method. The document deadline and residence expiry are separate; do not substitute one for the other.',
      '提出期限と提出方法を確認。資料の期限と在留期限は別なので混同しないでください。'),
    steps: [
      l('Проверь номер своего заявления, ответственное управление и полный перечень запрошенных материалов.', 'Check your application reference, responsible office and the complete requested list.', '申請番号・担当官署・必要資料の全項目を確認。'),
      l('Уточни формат и канал подачи. Для онлайн-заявлений ISA описывает подачу дополнительных PDF через систему; следуй указаниям по своему делу.', 'Confirm format and channel. ISA describes additional PDF submission through its online system; follow the instructions for your case.', '形式と方法を確認。オンライン申請の追加PDFはISAの案内と自分の案件の指示に従って提出。'),
      l('Если документа не хватает или срок непонятен, заранее свяжись с управлением, рассматривающим заявление. Сохрани копии и подтверждение подачи.', 'Contact the processing office early if a document is missing or the deadline is unclear. Keep copies and submission evidence.', '書類不足や期限不明は審査担当へ早めに確認。控えと提出記録を保存。'),
    ],
    caution: l('Нельзя гарантировать результат по названию письма. Не подделывай недостающие документы и не считай срок продлённым без подтверждения.',
      'A heading cannot establish the outcome. Never fabricate missing evidence or assume a deadline was extended without confirmation.',
      '見出しだけで結果は判断できません。不足資料を偽造せず、確認なしに期限延長と考えないでください。'),
    contact: l('Управление ISA, рассматривающее заявление, или твой уполномоченный представитель. Номер дела сообщай только им.',
      'The ISA office processing your application or your authorised representative. Share the case number only through appropriate channels.',
      '申請を審査する入管や正式な代理人へ。申請番号は適切な窓口だけに伝えてください。'),
    phrase: '追加資料の提出方法と期限を確認したいです。',
    reading: 'ついかしりょうの ていしゅつほうほうと きげんを かくにんしたいです。',
    translation: l('Хочу уточнить способ и срок подачи дополнительных документов.', 'I would like to confirm how and when to submit additional documents.', '追加資料の提出方法と期限を確認する表現です。'),
    related: 'visa-renewal', sources: [letterSources.immigration],
  },
];

export const letterTerms = [
  { japanese: '通知書', reading: 'つうちしょ', meaning: l('Уведомление: название само по себе не означает «оплатить».', 'Notice: the title alone does not mean “pay”.', '通知の書面。名称だけで支払義務は判断できません。') },
  { japanese: '納付書', reading: 'のうふしょ', meaning: l('Платёжная квитанция. Сверь сумму, период и прежние платежи.', 'Payment slip. Check amount, period and prior payments.', '支払用の書類。金額・対象期間・納付済みかを確認。') },
  { japanese: '納期限 / 納付期限', reading: 'のうきげん / のうふきげん', meaning: l('Срок уплаты, не дата выдачи.', 'Payment due date, not issue date.', '支払期限。発行日とは別です。') },
  { japanese: '発行日', reading: 'はっこうび', meaning: l('Дата выдачи документа.', 'Date the document was issued.', '書類を発行した日。') },
  { japanese: '提出期限 / 回答期限', reading: 'ていしゅつきげん / かいとうきげん', meaning: l('Срок подачи / ответа. Уточни: важна отправка или получение.', 'Submission / reply deadline. Check whether receipt or dispatch matters.', '提出・回答の期限。必着か発送日基準かを確認。') },
  { japanese: '必着 / 消印有効', reading: 'ひっちゃく / けしいんゆうこう', meaning: l('Получить к дате / учитывается почтовый штемпель. Не путай условия.', 'Must arrive by / postmark accepted. These are different conditions.', '期限までに届く必要がある／期限内の消印が有効。条件を区別。') },
  { japanese: '対象期間 / 年度', reading: 'たいしょうきかん / ねんど', meaning: l('Период, к которому относится документ / финансовый год.', 'Period covered / fiscal year.', '書類の対象期間／年度。') },
  { japanese: '口座振替', reading: 'こうざふりかえ', meaning: l('Автоматическое списание со счёта. Проверь фактическое списание.', 'Direct debit. Check that it actually went through.', '口座からの引落し。実際の引落し結果も確認。') },
  { japanese: '至急 / 要返信', reading: 'しきゅう / ようへんしん', meaning: l('Срочно / требуется ответ. Ищи конкретный срок в тексте.', 'Urgent / reply required. Find the actual deadline in the text.', '急ぎ／返信が必要。具体的な期限は本文で確認。') },
];

export function findLetterTypes(query: string): Letter[] {
  const normalized = query.normalize('NFKC').toLowerCase().replaceAll('ё', 'е').trim();
  if (!normalized) return japaneseLetters;
  if (normalized.length > 120 || /[<>{}\\]/.test(normalized)) return [];
  const terms = normalized.split(/\s+/).filter(Boolean);
  return japaneseLetters.filter(entry => {
    const text = [...Object.values(entry.title), entry.japanese, entry.aliases].join(' ').normalize('NFKC').toLowerCase().replaceAll('ё', 'е');
    return terms.every(term => text.includes(term));
  });
}
