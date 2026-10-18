import { l, type ReferenceSource } from './reference-model';
import type { Localized } from './content';

export const rentalChecked = '2026-10-18';
export const rentalSources = {
  rent: { title: 'Fukuoka City · Rent increases', url: 'https://www.city.fukuoka.lg.jp/shimin/shohiseikatsu/life/syouhiseikatusentauhoumupeiji/kurashinohint2026/kurashinohinto20260122.html' },
  restoration: { title: 'MLIT · Restoration guidelines', url: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000020.html' },
  questions: { title: 'MLIT · Deposit and repair Q&A', url: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000024.html' },
  fixed: { title: 'MLIT · Fixed-term lease Q&A', url: 'https://www.mlit.go.jp/jutakukentiku/house/jutakukentiku_house_tk3_000060.html' },
  consumer: { title: 'NCAC · Move-out disputes / 188', url: 'https://www.kokusen.go.jp/news/data/n-20250221_1.html' },
  legal: { title: 'Houterasu · Multilingual information', url: 'https://www.houterasu.or.jp/site/english/multilingualinformationservice.html' },
} satisfies Record<string, ReferenceSource>;
export const rentalIds = ['rent-increase', 'deposit', 'repair', 'early-exit'] as const;
export type RentalId = typeof rentalIds[number];
interface RentalCase {
  title: Localized; intro: Localized; principle: Localized;
  checks: Localized[]; evidence: Localized[]; steps: Localized[];
  caution: Localized; message: string; meaning: Localized;
  action: Localized; sources: ReferenceSource[];
}
export const rentalCases: Record<RentalId, RentalCase> = {
  'rent-increase': {
    title: l('Повышают аренду', 'Rent increase', '家賃の値上げ'),
    intro: l('Пришло уведомление с новой суммой. Разбираемся до подписания согласия.', 'A notice quotes a higher rent. Check it before signing an agreement.', '新しい家賃の通知が届いた。同意する前に確認。'),
    principle: l('Само уведомление не доказывает твоё согласие. Запроси основание повышения: налоги, экономические изменения или сопоставимые ставки. Если договориться не удаётся, вопрос может решаться юридически — это не означает, что повышение всегда можно запретить.', 'A notice alone is not proof of your agreement. Ask for the grounds: taxes, economic changes or comparable rents. An unresolved dispute may require legal proceedings; an increase cannot always be blocked.', '通知だけで同意したことにはなりません。税負担・経済事情・近隣相場などの根拠を確認。合意できなければ法的手続になる場合もあり、必ず拒否できるわけではありません。'),
    checks: [
      l('Тип договора, текущая аренда и отдельные платежи за управление.', 'Lease type, current rent and separate management charges.', '契約の種類、現在の賃料と管理費。'),
      l('Пункты о пересмотре цены, сроке и продлении; для срочного договора условия могут отличаться.', 'Rent-review, term and renewal clauses; fixed-term arrangements can differ.', '賃料改定・期間・更新の条項。定期借家では条件が異なる場合があります。'),
      l('Дата новой ставки и что именно предлагают подписать: получение уведомления или согласие с изменением.', 'Effective date and whether the signature acknowledges receipt or accepts a change.', '改定日と署名の意味。受領確認か、変更への同意か。'),
    ],
    evidence: [
      l('Договор, приложения и последние документы о продлении.', 'Lease, attachments and latest renewal papers.', '契約書・添付書類・直近の更新書類。'),
      l('Уведомление целиком, конверт / письмо и дата получения.', 'Complete notice, envelope / email and receipt date.', '通知全文、封筒・メール、受領日。'),
      l('История платежей и переписка об основаниях и сумме.', 'Payment history and correspondence about grounds and amounts.', '支払履歴と理由・金額についてのやり取り。'),
    ],
    steps: [
      l('Сравни нынешнюю и предлагаемую суммы: аренда и дополнительные сборы отдельно.', 'Compare current and proposed amounts, separating rent from extra charges.', '現行額と提示額を、賃料と追加費用に分けて比較。'),
      l('Попроси письменное обоснование и время на проверку. Не подписывай непонятное соглашение в спешке.', 'Request written grounds and time to review. Do not rush into signing unclear terms.', '根拠を書面で求め、検討時間を確保。不明な合意書を急いで署名しない。'),
      l('Если согласия нет, обсуди договор с консультационной службой. При отказе принять платёж отдельно спроси о порядке 供託 — законного внесения денег в депозит.', 'If unresolved, take the lease to an adviser. If payment is refused, ask specifically about the lawful rent-deposit procedure (供託).', '解決しなければ契約書を持って相談。受領を拒否された場合は供託の手続を専門窓口に確認。'),
    ],
    caution: l('Не прекращай платить аренду из-за спора и не считай молчание решением вопроса. Сохраняй подтверждения платежей. Судебное письмо или требование освободить жильё — повод получить помощь без промедления.', 'Do not stop paying rent because of the dispute or assume silence resolves it. Keep payment evidence. Seek prompt advice about court papers or demands to leave.', '争いを理由に家賃を払わなくなったり、放置で解決したと考えたりしないでください。支払記録を保管。裁判所の書類・退去要求は早めに相談。'),
    message: 'ご担当者様\n賃料改定の通知を受け取りました。確認のため、改定の理由と算定根拠、適用予定日、契約上の根拠条項を書面でご案内いただけますか。内容を確認したうえで相談したいと考えております。\n本連絡は、改定への同意をお伝えするものではありません。よろしくお願いいたします。',
    meaning: l('Получил уведомление. Прошу письменно объяснить причину, расчёт, предполагаемую дату и пункт договора. Хочу обсудить после проверки. Это сообщение не выражает согласия с повышением.', 'I received the notice. Please provide the reasons, calculation, intended date and contract clause in writing. I wish to discuss it after review. This message does not express agreement.', '改定理由・算定根拠・予定日・根拠条項を照会し、改定への同意ではないことを伝える文章です。'),
    action: l('Запросить письменное основание повышения', 'Request written grounds for the increase', '値上げの根拠を書面で求める'),
    sources: [rentalSources.rent],
  },
  deposit: {
    title: l('Удерживают депозит', 'Deposit withheld', '敷金が返らない'),
    intro: l('Выезд завершён, но расчёта нет или вычеты непонятны.', 'You have moved out, but the settlement is missing or deductions are unclear.', '退去後の精算が届かない、控除の内容が分からない。'),
    principle: l('Депозит (敷金) обеспечивает обязательства по договору: например, неоплаченную аренду и обоснованные расходы. Возвращается остаток после расчёта. Возврат не обязательно происходит в день передачи ключей; универсальный срок здесь не устанавливаем.', 'The security deposit (敷金) secures lease obligations, such as unpaid rent and justified costs. The balance is returned after settlement, not necessarily on key handover. There is no universal deadline set here.', '敷金は未払賃料など契約上の債務を担保し、精算後の残額が返還されます。鍵の返却当日に返るとは限りません。ここでは一律の期限を示しません。'),
    checks: [
      l('Сумма именно депозита в договоре и платёжных документах: не складывай автоматически все первоначальные сборы.', 'Identify the deposit in the lease and receipts; do not combine all initial fees.', '契約書・領収書で敷金額を確認。初期費用を全部合算しない。'),
      l('Правила расчёта, возврата, уборки и специальных удержаний.', 'Settlement, refund, cleaning and special-deduction clauses.', '精算・返還・清掃・特別な控除の条項。'),
      l('Дата передачи жилья и ключей, последние счета и ранее подписанные акты.', 'Handover and key-return date, final bills and signed inspection papers.', '明渡し・鍵返却の日、最終請求、署名した確認書類。'),
    ],
    evidence: [
      l('Квитанция о депозите и платежи по аренде.', 'Deposit receipt and rent payments.', '敷金の領収書と賃料の支払記録。'),
      l('Фото при въезде и выезде, опись состояния и сообщения о старых дефектах.', 'Move-in/out photos, condition inventory and earlier defect reports.', '入退去時の写真、状態確認表、以前の不具合報告。'),
      l('Акт осмотра, подтверждение возврата ключей, расчёт удержаний и переписка.', 'Inspection record, key-return proof, settlement and correspondence.', '立会い記録、鍵返却の確認、精算書、やり取り。'),
    ],
    steps: [
      l('Попроси расчёт по строкам: исходный депозит, каждый вычет, основание, остаток и планируемая дата возврата.', 'Ask for an itemised settlement: starting deposit, each deduction, basis, balance and intended refund date.', '敷金額、各控除と根拠、返還残額・予定日を記した精算書を求める。'),
      l('Отдели согласованные суммы от спорных. Для ремонта используй соседний сценарий и сопоставь фотографии.', 'Separate agreed and disputed amounts. For repairs, use the repair scenario and compare photographs.', '争いのない金額と疑問のある金額を分ける。修繕は修理費のシナリオと写真で確認。'),
      l('Отправь конкретные вопросы по спорным строкам; сохрани ответ. Если расчёта нет или спор сохраняется — подготовь пакет для консультации.', 'Send specific questions on disputed lines and retain the reply. If no settlement arrives or disagreement remains, prepare an advice packet.', '疑問のある項目を具体的に照会し、回答を保管。精算がない・解決しない場合は相談資料をまとめる。'),
    ],
    caution: l('Не обещаем возврат всей суммы. Подписанное соглашение о расчёте и особые условия требуют отдельной оценки. Банковские реквизиты для возврата передавай только проверенному адресату, не загружай их на этот сайт.', 'A full refund is not guaranteed. Signed settlements and special clauses need individual review. Share refund bank details only with a verified recipient, not this site.', '全額返還を保証するものではありません。精算合意や特約は個別確認が必要。返金口座は確認済みの相手だけに伝え、このサイトへ入力しないでください。'),
    message: 'ご担当者様\n退去に伴う敷金の精算について確認したく、ご連絡いたしました。お預けした敷金額、各控除項目の金額と根拠、返還予定額、返還予定日を記載した明細をご案内いただけますか。\n確認に必要な資料がありましたらお知らせください。よろしくお願いいたします。',
    meaning: l('Прошу прислать подробный расчёт депозита: внесённая сумма, каждый вычет и его основание, сумма и дата предполагаемого возврата. Сообщите, если нужны дополнительные документы.', 'Please send an itemised deposit settlement, including each deduction and its basis, the expected refund and date. Let me know if further documents are needed.', '敷金・各控除の根拠・返還予定額と日を記した明細を依頼する文章です。'),
    action: l('Запросить подробный расчёт депозита', 'Request an itemised deposit settlement', '敷金精算の明細を求める'),
    sources: [rentalSources.questions, rentalSources.consumer],
  },
  repair: {
    title: l('Выставили счёт за ремонт', 'Repair charges', '修理費の請求'),
    intro: l('Проверь причину, объём работ и расчёт доли жильца.', 'Check the cause, scope of work and the tenant’s share.', '原因・工事範囲・借主負担の計算を確認。'),
    principle: l('Обычный износ и старение обычно покрываются арендой. Повреждения по вине жильца могут оплачиваться отдельно. В расчёте важны возраст материала и необходимый объём работ. Рекомендации MLIT — ориентир, а не автоматическое решение любого спора.', 'Ordinary wear and ageing are generally covered by rent; tenant-caused damage may be charged separately. Material age and necessary repair scope matter. MLIT guidelines guide review; they do not automatically settle every dispute.', '通常損耗・経年変化は原則として賃料に含まれ、借主の責任による損傷は別負担となる場合があります。経過年数と必要範囲も確認。国交省ガイドラインは全紛争を自動解決するものではありません。'),
    checks: [
      l('Что принадлежит владельцу и какие дефекты уже указаны в акте въезда.', 'Which items belong to the landlord and which defects were recorded on entry.', '貸主の設備と入居時から記載された不具合。'),
      l('Условия уборки, восстановления и согласования ремонтных работ.', 'Cleaning, restoration and repair-authorisation terms.', '清掃・原状回復・修理の承諾条件。'),
      l('Не подменён ли осмотр согласием с конкретной суммой. Прочитай документ до подписи.', 'Whether inspection acknowledgement also accepts a charge. Read before signing.', '状態の確認と請求額への同意が一緒になっていないか、署名前に読む。'),
    ],
    evidence: [
      l('Фото дефекта крупно и общий вид комнаты, даты обнаружения и сообщения владельцу.', 'Close-up and room photographs, discovery date and reports to the landlord.', '不具合の接写・部屋全体の写真、発見日、貸主への報告。'),
      l('Акт въезда и доступные сведения о возрасте оборудования или покрытия.', 'Entry record and available evidence of equipment or surface age.', '入居時の確認表と設備・内装の使用年数が分かる資料。'),
      l('Смета: место, площадь / количество, цена, работы и доля жильца.', 'Estimate: location, area / quantity, price, work and tenant share.', '見積りの箇所・面積や数量・単価・作業・借主負担分。'),
    ],
    steps: [
      l('При текущей поломке сначала сообщи управляющему. Не заказывай несрочный ремонт за свой счёт без согласования.', 'For an ongoing fault, notify management first. Do not commission non-urgent repairs at your expense without agreement.', '居住中の不具合はまず管理者へ連絡。緊急でない修理を無断で自費発注しない。'),
      l('Попроси объяснить причину повреждения и почему выбран именно такой объём замены.', 'Ask what caused the damage and why that replacement scope is necessary.', '損傷の原因と、その交換範囲が必要な理由を尋ねる。'),
      l('Сопоставь смету, возраст материалов и фотографии. Передай неясные строки консультанту, а не объявляй весь счёт недействительным.', 'Compare the estimate, material age and photographs. Ask an adviser about unclear lines rather than declaring the entire bill invalid.', '見積り・経過年数・写真を照合。不明項目を相談し、請求全体を一律無効と決めつけない。'),
    ],
    caution: l('Специальные условия, включая уборку, не становятся недействительными автоматически. И наоборот, само наличие строки в счёте не доказывает обязанность её оплатить. Утечку воды и другие проблемы, усиливающие ущерб, сообщай сразу.', 'Special clauses, including cleaning, are not automatically invalid. An invoice line alone does not prove liability either. Report leaks and worsening damage promptly.', '清掃などの特約は自動的に無効にはなりません。一方、請求書に載っただけで負担が確定するわけでもありません。漏水など被害が広がる不具合はすぐ報告。'),
    message: 'ご担当者様\nご請求の修繕費について確認したく、ご連絡いたしました。対象箇所、損傷の内容と原因、施工範囲、数量・単価、経過年数と借主負担割合の考え方を記載した明細をご案内いただけますか。根拠となる契約条項と写真も確認できれば幸いです。\n内容を確認したうえで相談させてください。よろしくお願いいたします。',
    meaning: l('Прошу детализацию ремонта: участок, повреждение и причина, объём, количество и цена, учёт возраста и доли жильца. Хочу увидеть пункт договора и фотографии, затем обсудить расчёт.', 'Please detail the repair location, damage, cause, scope, quantity, price, age and tenant-share calculation, with the contract basis and photographs. I would like to discuss it after review.', '修理の箇所・原因・範囲・金額・経過年数・負担割合と根拠資料を尋ねる文章です。'),
    action: l('Запросить смету и объяснение доли жильца', 'Request the estimate and tenant-share calculation', '見積りと借主負担の根拠を求める'),
    sources: [rentalSources.restoration, rentalSources.questions, rentalSources.consumer],
  },
  'early-exit': {
    title: l('Нужно съехать раньше', 'Leaving early', '途中で退去したい'),
    intro: l('Сначала тип договора и уведомление, потом дата переезда.', 'Check the lease type and notice rules before arranging the move.', '引越し日を決める前に契約の種類と解約手続を確認。'),
    principle: l('Обычная аренда (普通建物賃貸借) и срочная (定期建物賃貸借) — не одно и то же. У срочной нет обычного автоматического продления. Для досрочного выхода проверь условие расторжения; при его отсутствии может понадобиться соглашение или применимое законное основание.', 'An ordinary lease (普通建物賃貸借) differs from a fixed-term lease (定期建物賃貸借), which has no ordinary automatic renewal. Check the break clause; without one, early exit may require agreement or an applicable legal ground.', '普通建物賃貸借と定期建物賃貸借は異なり、定期借家には通常の更新がありません。中途解約条項を確認し、なければ合意や該当する法的根拠の確認が必要です。'),
    checks: [
      l('Тип договора, срок, условия досрочного расторжения и возможные сборы.', 'Lease type, term, early termination terms and potential charges.', '契約の種類・期間・中途解約条件・費用。'),
      l('За сколько и каким способом уведомлять; кому должно быть доставлено заявление.', 'Notice period, required method and recipient.', '解約予告期間、通知方法、通知先。'),
      l('До какой даты начисляется аренда, нужен ли осмотр и как передать ключи.', 'Final rent date, inspection arrangements and key-return procedure.', '賃料の発生する最終日、立会い、鍵返却の方法。'),
    ],
    evidence: [
      l('Договор и приложения с пунктами о сроке и расторжении.', 'Lease and attachments covering term and termination.', '期間と解約の条項がある契約書・添付書類。'),
      l('Копия уведомления, подтверждение доставки и ответ получателя.', 'Notice copy, delivery evidence and recipient’s reply.', '通知の控え、到達の記録、相手の回答。'),
      l('Расчёт последнего платежа, запись осмотра и подтверждение передачи ключей.', 'Final payment calculation, inspection record and key-return evidence.', '最終支払の計算、立会い記録、鍵返却の確認。'),
    ],
    steps: [
      l('До бронирования переезда запроси условия, допустимую дату и финальные платежи.', 'Before booking a move, confirm the conditions, permitted date and final charges.', '引越し手配の前に条件・可能な解約日・最終費用を照会。'),
      l('Подай отдельное уведомление способом из договора и сохрани доказательство доставки. Уточняющий вопрос ниже не заменяет уведомление.', 'Submit a separate notice using the contract’s method and retain delivery proof. The inquiry below is not that notice.', '契約の方法で別途解約通知を提出し、到達記録を保管。下の問い合わせ文は通知の代わりにはなりません。'),
      l('Согласуй осмотр, ключи, расчёт и дальнейшую связь. Сам факт отъезда не подтверждает, что договор закончился.', 'Arrange inspection, keys, settlement and follow-up contact. Moving out alone does not establish that the lease has ended.', '立会い・鍵・精算・連絡方法を確認。引越しただけで契約終了を確認できるわけではありません。'),
    ],
    caution: l('Узкое исключение для срочной аренды: жилое помещение менее 200 м²; перевод по работе, лечение, уход за родственником или иная неизбежная причина делает проживание в качестве основного жилья затруднительным. При соблюдении условий закон предусматривает прекращение через один месяц после заявления. Это не общее правило для любого выезда — применимость проверяй со специалистом.', 'A narrow fixed-term exception covers residential premises under 200 m² when unavoidable circumstances, such as a job transfer, treatment or caring for a relative, make use as the main home difficult. If the conditions apply, termination takes effect one month after the request. This is not a general right for any move; seek advice on applicability.', '定期借家の例外：床面積200㎡未満の居住用建物で、転勤・療養・親族の介護などやむを得ない事情により生活の本拠としての使用が困難な場合、要件を満たせば申入れから1か月で終了する制度があります。すべての退去に使えるわけではなく、適用は専門家に確認。'),
    message: 'ご担当者様\n契約期間中の退去を検討しており、手続を確認したくご連絡いたしました。解約予告期間、必要な通知方法と提出先、解約可能日、最終月の賃料計算、違約金等の有無、立会いと鍵返却の方法をご案内いただけますか。\n本連絡は手続についての問い合わせであり、正式な解約通知ではありません。よろしくお願いいたします。',
    meaning: l('Рассматриваю досрочный выезд. Уточняю срок, способ и адресата уведомления, возможную дату, последнюю аренду, сборы, осмотр и ключи. Это только запрос информации, не официальное уведомление о расторжении.', 'I am considering leaving early. Please explain notice, recipient, possible end date, final rent, charges, inspection and key return. This is an inquiry, not formal termination notice.', '予告期間・提出方法・解約日・費用・立会い等の確認であり、正式な解約通知ではないと伝える文章です。'),
    action: l('Подтвердить порядок уведомления и финальный расчёт', 'Confirm notice procedure and final charges', '解約通知の手順と最終費用を確認する'),
    sources: [rentalSources.fixed, rentalSources.questions],
  },
};

export function rentalTasks(id: RentalId) {
  return [
    { key: 'contract', title: l('Прочитать нужные пункты договора', 'Read the relevant lease clauses', '該当する契約条項を読む') },
    { key: 'evidence', title: l('Собрать документы, фотографии и переписку', 'Collect records, photographs and correspondence', '書類・写真・やり取りをまとめる') },
    { key: 'request', title: rentalCases[id].action },
    { key: 'response', title: l('Сохранить ответ и отметить нерешённые вопросы', 'Keep the reply and list unresolved questions', '回答を保管し、未解決の点を整理する') },
    { key: 'next-step', title: l('Определить следующий шаг; при споре найти консультацию', 'Decide the next step; find advice if disputed', '次の手順を決め、争いがあれば相談先を探す') },
  ];
}
