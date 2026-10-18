import { l, type ReferenceSection, type ReferenceSource } from './reference-model';
import { row } from './practical-model';

export const healthInsuranceChecked = '2026-10-18';
const source = (title: string, url: string): ReferenceSource => ({ title, url });
const s = {
  basics: source('JASSO · Medical insurance', 'https://www.studyinjapan.go.jp/en/life/insurance/'),
  eligibility: source('Shinjuku · NHI eligibility', 'https://www.city.shinjuku.lg.jp/hoken/index02_01.html'),
  enrolment: source('Shinjuku · NHI notifications and documents', 'https://www.city.shinjuku.lg.jp/hoken/file02_02_00001.html'),
  timing: source('Shinjuku · Enrollment / withdrawal', 'https://www.foreign.city.shinjuku.lg.jp/en/kurashi/kokuhotodokede/'),
  premiums: source('Shinjuku · NHI premiums', 'https://www.foreign.city.shinjuku.lg.jp/en/kurashi/hokenryo/'),
  proof: source('MHLW · Eligibility confirmation certificate', 'https://www.mhlw.go.jp/stf/newpage_45470.html'),
  registration: source('MHLW · Register a My Number health-insurance card', 'https://www.mhlw.go.jp/stf/newpage_40391.html'),
  reader: source('MHLW · Ways to verify coverage', 'https://www.mhlw.go.jp/stf/newpage_50657.html'),
  finder: source('MHLW · Medical Information Net (Nabii)', 'https://www.iryou.teikyouseido.mhlw.go.jp/znk-web/juminkanja/S2300/initialize'),
  finderHelp: source('MHLW · How to use Nabii', 'https://kakarikata.mhlw.go.jp/kakaritsuke/nabii.html'),
  referral: source('Government of Japan · Visiting a hospital without a referral', 'https://www.gov-online.go.jp/article/201603/entry-8034.html'),
  benefits: source('Kyokai Kenpo · Covered treatment and exclusions', 'https://www.kyoukaikenpo.or.jp/benefit/mynumber_insurance_card/'),
  prescription: source('MHLW · Prescription validity', 'https://www.mhlw.go.jp/stf/newpage_32041.html'),
  dental: source('Japan Dental Association · Dental treatment options', 'https://www.jda.or.jp/info/2011_04.html'),
  implant: source('Japan Dental Association · Implants', 'https://www.jda.or.jp/consultation/vol-34.html'),
  highCost: source('MHLW · High-cost medical expenses: current rules', 'https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/kenkou_iryou/iryouhoken/juuyou/kougakuiryou/index.html'),
  limit: source('Kyokai Kenpo · Applying the payment limit', 'https://www.kyoukaikenpo.or.jp/benefit/high_cost_medical_expenses/001/index.html'),
  limitExclusions: source('Kyokai Kenpo · Payment-limit questions', 'https://www.kyoukaikenpo.or.jp/faq/benefit/003/'),
  reimbursement: source('Kyokai Kenpo · Upfront medical payments', 'https://www.kyoukaikenpo.or.jp/benefit/medical_expenses/001/index.html'),
  emergency: source('Shibuya · Calling 119', 'https://www.city.shibuya.tokyo.jp/contents/living-in-shibuya/en/emergencies/dial119.html'),
};

const purpose: ReferenceSection = {
  id: 'insurance-purpose', title: l('Зачем нужна страховка и сколько платишь сам', 'Why insurance matters and what you pay', '保険の役割と自己負担'),
  sources: [s.basics, s.eligibility],
  rows: [
    row(l('Не бесплатная медицина', 'Not free treatment', '医療費が無料になるわけではない'), l('Страховка покрывает часть стоимости лечения, которое входит в систему. Для взрослого младше 70 лет обычная доля оплаты — 30%; у детей, пожилых и получателей местных льгот правила отличаются. Это не скидка на любую услугу клиники.', 'Insurance pays part of eligible treatment costs. The usual patient share for an adult under 70 is 30%; children, older people and local subsidy recipients have different rules. This is not a discount on every service a clinic offers.', '保険対象の治療費の一部を保険が負担します。70歳未満の成人は通常３割負担ですが、子ども・高齢者・自治体の助成対象者は条件が異なります。医院のすべてのサービスが割引になるわけではありません。')),
    row(l('Оформляют до болезни', 'Enroll before you need care', '病気になる前に加入'), l('Если ты подлежишь государственному страхованию, вступление не зависит от того, часто ли болеешь. Частный или туристический полис не заменяет обязательное покрытие. Для туриста и зарегистрированного жителя правила разные; дополнительные полисы проверяют по условиям договора.', 'If you are eligible for mandatory public insurance, enrollment is not based on how often you get ill. Private or travel insurance does not replace mandatory coverage. Tourists and registered residents have different eligibility; additional policies depend on their contract.', '公的保険の加入対象なら、病気になる頻度で加入を選ぶ制度ではありません。民間・旅行保険は加入義務の代わりになりません。旅行者と住民では条件が異なり、追加の保険は契約内容を確認します。')),
  ],
  example: l('Условный пример: покрываемое лечение по страховому тарифу стоит ¥10 000. При доле 30% ты платишь ¥3 000. Непокрываемые услуги и страховые взносы в этот пример не входят.', 'Illustration: eligible treatment costs ¥10,000 under the insurance fee schedule. At a 30% share, you pay ¥3,000. Non-covered services and insurance premiums are separate.', '例：保険診療の総額が１万円なら、３割負担で窓口は3,000円。保険外のサービスと保険料は別です。'),
};

const enrolment: ReferenceSection = {
  id: 'insurance-enrolment', title: l('Как оформить: куда идти и что взять', 'How to enroll: office and documents', '加入手続き：窓口と持ち物'),
  sources: [s.enrolment, s.timing],
  rows: [
    row(l('01 · Определи свою систему', '01 · Identify your scheme', '01・加入先を確認'), l('Сначала проверь страхование через работу или статус иждивенца. Если нужно 国民健康保険 (кокумин кэнко хокэн), обращайся в отдел NHI своего 市役所 / 区役所 после регистрации адреса. Не оформляй два покрытия на один период самостоятельно.', 'First check employer or dependent coverage. If National Health Insurance (NHI / 国民健康保険) applies, go to your city or ward NHI desk after registering your address. Do not independently enroll in two schemes for the same period.', '勤務先の健康保険や被扶養者の対象かを先に確認。国民健康保険の対象なら、住所登録後に市区町村の国保窓口で手続きします。同じ期間に自己判断で二重加入しないでください。')),
    row(l('02 · Собери документы', '02 · Prepare documents', '02・書類を準備'), l('Подготовь документ личности, карту резидента, сведения My Number, если уже выданы; при переходе с работы — подтверждение утраты прежнего покрытия (資格喪失証明書). Для приехавших из-за границы могут понадобиться паспорт и подтверждение въезда. Состав зависит от основания: муниципальный перечень ниже — пример Синдзюку, а не единый список для всей страны.', 'Prepare identification, your residence card and My Number information if issued; when leaving employee insurance, bring a loss-of-coverage certificate (資格喪失証明書). Arrivals from overseas may need a passport and entry evidence. Requirements depend on your situation: the linked Shinjuku list is a local example, not a nationwide checklist.', '本人確認書類・在留カード・交付済みならマイナンバー情報を準備。勤務先の保険から切り替える場合は資格喪失証明書も必要です。海外からの転入は旅券や入国日の確認書類を求められる場合があります。下記の新宿区の一覧は地域例で、全国共通の持ち物一覧ではありません。')),
    row(l('03 · Проверь дату и уведомления', '03 · Check dates and notices', '03・適用日と通知を確認'), l('Для соответствующих изменений NHI заявление обычно подают в течение 14 дней. Опоздание не переносит начало обязанности на день визита: взносы могут начислить за прошлый период. Уточни дату покрытия, способ оплаты и получение подтверждения права; сохрани уведомления.', 'NHI changes generally require notification within 14 days. Filing late does not move the start of eligibility to your visit date: premiums may be backdated. Confirm coverage dates, payment arrangements and eligibility evidence; keep the notices.', '国保の該当する届出は原則14日以内です。遅れた届出日から加入になるわけではなく、保険料が遡ってかかることがあります。資格取得日・納付方法・資格確認書類の交付を確認し、通知を保管します。')),
  ],
};

const premiums: ReferenceSection = {
  id: 'insurance-premiums', title: l('Взносы: почему платишь, даже если не ходишь к врачу', 'Premiums: why you pay even without a visit', '受診しなくても保険料がかかる理由'),
  sources: [s.premiums, s.basics],
  rows: [
    row(l('Взнос ≠ оплата приёма', 'Premium ≠ visit payment', '保険料と窓口負担は別'), l('Взнос поддерживает страховое покрытие. Оплата в клинике — твоя доля конкретного лечения. NHI рассчитывают с учётом дохода за прошлый год, состава домохозяйства и правил муниципалитета; единой цены «для всех студентов» нет. По уведомлению проверь годовую сумму, количество платежей и сроки.', 'Premiums maintain your coverage; the clinic payment is your share of a particular treatment. NHI depends on previous-year income, household details and municipal rules; there is no single student price. Check the annual amount, installments and deadlines on your notice.', '保険料は制度の負担、窓口負担はその受診に対する支払いです。国保は前年所得・世帯状況・自治体の規定で決まり、学生共通の定額ではありません。通知で年額・納付回数・期限を確認します。')),
    row(l('Низкий доход или денег не хватает', 'Low income or payment difficulty', '所得が少ない・支払いが難しい'), l('Уточни, нужно ли сообщить доход, даже если он нулевой: без данных могут не применить положенное снижение. О рассрочке или доступном уменьшении взноса спрашивай отдел NHI до просрочки. Пенсионная отсрочка студента не отменяет медицинскую страховку и её счета.', 'Check whether an income declaration is required even for zero income: missing information can prevent a reduction. Ask the NHI desk about payment arrangements or available reductions before missing a payment. Student pension postponement does not cancel health-insurance bills.', '所得ゼロでも申告が必要か確認します。所得情報がないと軽減を受けられないことがあります。滞納する前に国保窓口へ納付相談や減免の条件を確認。学生納付特例は健康保険料を免除する制度ではありません。')),
  ],
};

const visit: ReferenceSection = {
  id: 'insurance-visit', title: l('Приём у врача и аптека: пошагово', 'A clinic visit and pharmacy, step by step', '受診から薬局までの流れ'),
  sources: [s.finder, s.finderHelp, s.referral, s.prescription],
  rows: [
    row(l('01 · Найди место', '01 · Find care', '01・受診先を探す'), l('Для планового обращения найди клинику нужного профиля через официальный Nabii: район, специализация и доступные услуги. По телефону уточни запись, язык и приём по государственной страховке. В некоторых крупных больницах без направления (紹介状) берут отдельную доплату.', 'For non-emergency care, use the official Nabii directory to find a suitable clinic by area, specialty and services. Call to confirm booking, language and public-insurance treatment. Certain large hospitals charge an extra fee without a referral (紹介状).', '緊急でない受診は公式ナビイで地域・診療科・サービスから探します。予約方法・対応言語・保険診療を電話で確認。紹介状がない場合、一部の大病院では追加負担があります。')),
    row(l('02 · Пройди регистратуру', '02 · Check in', '02・受付する'), l('Возьми действующее подтверждение страховки, способ оплаты, список лекарств или お薬手帳, направление при наличии. В анкете укажи симптомы, аллергии и лекарства. Если сложно объяснить, покажи короткую запись с переводом; ИИ-перевод уточняй у медработника, особенно названия и дозировки.', 'Bring current insurance evidence, payment, a medicine list or お薬手帳, and any referral. Record symptoms, allergies and medicines on the intake form. A short translated note may help; confirm AI translations with the clinician, especially drug names and doses.', '有効な資格確認書類、支払手段、お薬手帳や薬の一覧、あれば紹介状を持参。問診票に症状・アレルギー・薬を記入します。翻訳した短いメモも使えますが、AI訳、特に薬名や用量は医療者に確認してください。')),
    row(l('03 · Оплати и забери документы', '03 · Pay and keep records', '03・会計と書類の受取'), l('После приёма оплати свою долю, сохрани чек (領収書) и детализацию (診療明細書). Если выдан внешний рецепт, лекарства получаешь и оплачиваешь отдельно в аптеке с отпуском по рецептам (調剤薬局). Не путай её с обычной покупкой безрецептурных лекарств.', 'After the appointment, pay your share and keep the receipt (領収書) and itemized statement (診療明細書). An external prescription is dispensed and paid for separately at a dispensing pharmacy (調剤薬局). This differs from buying over-the-counter medicines.', '診察後に会計し、領収書・診療明細書を保管。院外処方箋が出たら調剤薬局で薬を受け取り、別に会計します。市販薬の購入とは異なります。')),
    row(l('04 · Не оставляй рецепт на потом', '04 · Use the prescription promptly', '04・処方箋は早めに薬局へ'), l('Обычный рецепт действует 4 дня, включая день выдачи, выходные и праздники, если врач не указал другой срок по предусмотренному основанию. Предъяви рецепт и подтверждение страховки в аптеке; спроси фармацевта, как принимать и хранить лекарства.', 'A standard prescription is valid for four days including the issue date, weekends and holidays, unless the doctor specifies a different permitted validity period. Present it with coverage evidence at the pharmacy; ask the pharmacist about use and storage.', '処方箋の使用期間は通常、発行日を含め４日間（土日祝も含む）。医師が認められた理由で別の期間を記載した場合はそれに従います。資格確認書類と一緒に提示し、服用方法や保管を薬剤師に確認します。')),
  ],
};

const coverage: ReferenceSection = {
  id: 'insurance-coverage', title: l('Где действует и что оплачивается отдельно', 'Where it applies and what costs extra', '使える場面と保険外の費用'),
  sources: [s.benefits, s.dental, s.implant],
  table: {
    headers: [l('Ситуация', 'Situation', '場面'), l('Что учитывать', 'What to check', '確認すること')],
    rows: [
      [l('Клиника, больница, рецептурная аптека', 'Clinic, hospital, dispensing pharmacy', '診療所・病院・保険薬局'), l('Покрываемые осмотры, обследования, лечение и лекарства — с установленной долей пациента. Нужны страховое учреждение и услуга в рамках 保険診療.', 'Eligible consultations, tests, treatment and medicines have a patient share. The provider and service must qualify for 保険診療 (insured treatment).', '保険医療機関・保険薬局での対象となる診察、検査、治療、薬には所定の自己負担があります。')],
      [l('Стоматолог', 'Dentist', '歯科'), l('Есть лечение по страховке и 自費診療 за свой счёт; материалы и метод имеют значение. Импланты обычно вне покрытия. До согласия попроси объяснить страховой вариант и полную цену выбранного лечения.', 'Insured and self-pay (自費診療) options coexist; materials and methods matter. Implants are generally self-pay. Before agreeing, ask for the covered alternative and full price of your chosen treatment.', '保険診療と自費診療があり、材料・治療方法で変わります。インプラントは原則自費です。同意する前に保険の選択肢と選んだ治療の総額を確認しましょう。')],
      [l('Профилактика и личный выбор', 'Prevention and optional services', '予防・希望によるサービス'), l('Косметические процедуры, обычные профилактические прививки, медосмотры и нормальные роды обычно не являются обычным страховым лечением. Для отдельных случаев существуют другие выплаты или муниципальные субсидии — это отдельная проверка.', 'Cosmetic procedures, routine preventive vaccinations, checkups and normal childbirth are generally outside ordinary insured treatment. Separate benefits or municipal subsidies may apply.', '美容目的の処置、通常の予防接種・健診・正常分娩は原則として通常の保険診療外です。別の給付や自治体助成の対象になる場合があります。')],
      [l('Травма на работе или по пути', 'Work or commuting injury', '業務・通勤中のけが'), l('Сообщи врачу и работодателю, где произошла травма: обычно рассматривают 労災, а не обычную медицинскую страховку. Не скрывай обстоятельства ради оформления по NHI.', 'Tell the clinician and employer how it happened: workers’ compensation (労災), rather than ordinary health insurance, generally applies. Do not conceal the circumstances to bill NHI.', '医療者と勤務先に発生状況を伝えます。原則として通常の健康保険ではなく労災の対象です。国保で扱うために事情を隠さないでください。')],
    ],
  },
};

const highCost: ReferenceSection = {
  id: 'insurance-high-cost', title: l('Если лечение дорогое: 高額療養費', 'When treatment is expensive: 高額療養費', '医療費が高額になるとき：高額療養費'),
  sources: [s.highCost, s.limit, s.limitExclusions],
  rows: [
    row(l('Не считай 30% окончательным потолком', 'A 30% share is not the final limit', '３割負担だけで判断しない'), l('Система 高額療養費 ограничивает соответствующие личные расходы с учётом возраста и дохода. Месячный расчёт идёт по календарным месяцам, а не по любым 30 дням. С августа 2026 правила пересмотрены, поэтому старые таблицы лимитов могут не подходить; категорию и применимые ограничения уточняй у своего страховщика.', 'The high-cost benefit limits eligible out-of-pocket expenses according to age and income. Monthly calculations use calendar months, not any 30-day period. Rules were revised from August 2026, so older limit tables may not apply; confirm your category and applicable limits with your insurer.', '高額療養費は年齢・所得に応じて対象の自己負担を軽減します。月単位は任意の30日間ではなく暦月です。2026年８月から制度が見直されているため、古い上限表ではなく加入先で区分と適用限度を確認してください。')),
    row(l('До плановой госпитализации', 'Before planned admission', '予定入院の前に'), l('Спроси больницу, доступна ли проверка лимита через マイナ保険証. Если нет — узнай у страховщика о 限度額適用認定証. Уже заплаченные суммы могут потребовать заявления на возмещение; счета из разных учреждений не всегда объединяются автоматически.', 'Ask the hospital whether it can check your limit through the My Number health-insurance card. Otherwise, ask your insurer about a 限度額適用認定証. Amounts already paid may require a reimbursement claim; bills from different providers are not always combined automatically.', '病院でマイナ保険証による限度額確認が可能か確認。利用できなければ保険者に限度額適用認定証を相談します。支払済み分は申請が必要な場合があり、複数の医療機関の支払いが必ず自動合算されるわけではありません。')),
    row(l('Не все расходы входят в лимит', 'Not every expense counts', 'すべての費用が対象ではない'), l('Питание в стационаре, доплата за выбранную палату (差額ベッド代) и непокрываемые услуги обычно вне этого расчёта. Попроси смету с разделением страховой и дополнительной частей; сохраняй квитанции.', 'Hospital meal charges, optional room supplements (差額ベッド代) and non-covered services are generally outside this calculation. Request an estimate separating insured and additional charges; keep receipts.', '入院時の食事負担、差額ベッド代、保険外のサービスは原則対象外です。保険分と追加費用を分けた見積りを依頼し、領収書を保管します。')),
  ],
};

const problems: ReferenceSection = {
  id: 'insurance-problems', title: l('Если документ не сработал или пришлось платить всё', 'If proof fails or you paid the full bill', '資格確認できない・全額支払ったとき'),
  sources: [s.reader, s.proof, s.reimbursement, s.emergency],
  rows: [
    row(l('Не работает считыватель', 'Card reader failure', 'カードリーダーが使えない'), l('Сразу скажи регистратору. Для владельца マイナ保険証 предусмотрены запасные способы, например сама карта вместе с экраном сведений о покрытии в Mynaportal либо с бумажным 資格情報のお知らせ. Одного этого уведомления недостаточно; его фотография не заменяет бумажный документ.', 'Tell reception. Backup options for My Number health-card holders include the physical card plus the coverage display in Mynaportal or a paper 資格情報のお知らせ. That notice alone is insufficient, and a photo does not replace the paper.', '受付に伝えます。マイナ保険証とマイナポータルの資格情報画面、または紙の資格情報のお知らせ等による確認方法があります。お知らせだけでは受診できず、その写真は紙の代わりになりません。')),
    row(l('Потерян документ или сведения меняются', 'Lost proof or records being updated', '紛失・資格情報の更新中'), l('Свяжись со своим страховщиком: отделом NHI или страховщиком через работодателя. Уточни переоформление и временный способ подтверждения права. После увольнения нельзя продолжать пользоваться утраченным покрытием, даже если старый документ остался.', 'Contact your insurer: the NHI desk or the insurer through your employer. Ask about replacement and temporary eligibility evidence. Do not use expired employer coverage after leaving a job even if you still have the old document.', '国保窓口や勤務先経由の保険者に連絡し、再交付・一時的な確認方法を相談します。退職後に資格を失った保険は、書類が手元にあっても使えません。')),
    row(l('Заплатил 100%', 'Paid 100%', '10割支払った'), l('Сначала уточни у клиники возможность перерасчёта; иначе спроси страховщика о 療養費. Сохрани оригинал чека и получи нужную детализацию лечения. Возмещение проверяют по правилам страхового тарифа, а не гарантируют 70% любого частного счёта.', 'First ask the clinic about adjustment; otherwise ask the insurer about 療養費 reimbursement. Keep the original receipt and obtain the required treatment statement. Claims are assessed against insured fee rules, not a guaranteed 70% refund of any private bill.', 'まず医療機関へ精算できるか確認し、難しければ保険者に療養費を相談。領収書原本と必要な診療明細を保管・取得します。保険の算定基準で審査され、自費請求の７割が必ず戻るわけではありません。')),
    row(l('Экстренная ситуация', 'Emergency', '緊急時'), l('Для вызова скорой помощи — 119. Сообщи, что нужна скорая, назови место и следуй указаниям диспетчера. Не жди оформления или поиска страхового документа, если нужна экстренная помощь. Этот материал объясняет процедуры, но не определяет диагноз или срочность симптомов.', 'Call 119 for an ambulance. Say you need an ambulance, give the location and follow the dispatcher’s instructions. Do not wait to enroll or find insurance paperwork when emergency help is needed. This guide explains procedures, not diagnoses or symptom urgency.', '救急車は119。救急であることと場所を伝え、指令員の案内に従います。緊急の助けが必要なときは加入手続きや資格確認書類探しで遅らせないでください。このガイドは手続きの説明で、診断や症状の緊急度判定ではありません。')),
  ],
};

const phrases: ReferenceSection = {
  id: 'insurance-phrases', title: l('Что сказать в клинике: готовые фразы', 'Useful phrases at a clinic', '受付で使える表現'),
  lead: l('Наши примеры для разговора, а не официальный бланк. Сначала уточни страховку и запись; перед платной процедурой — покрытие и цену. Персональные медицинские документы и My Number на этот сайт загружать не нужно.', 'Our conversation examples, not an official form. Check coverage and booking first, then eligibility and price before a procedure. Do not upload personal medical documents or My Number to this site.', '会話用のオリジナル例で、公的な書式ではありません。予約・資格確認、処置前には保険適用と費用を確認します。このサイトに医療書類やマイナンバーをアップロードする必要はありません。'),
  sources: [s.proof, s.benefits],
  table: {
    headers: [l('Фраза', 'Phrase', '表現'), l('Чтение', 'Reading', '読み方'), l('Значение / когда сказать', 'Meaning / when to use', '意味・使う場面')],
    rows: [
      [l('予約は必要ですか。', '予約は必要ですか。', '予約は必要ですか。'), l('よやくは ひつようですか。', 'よやくは ひつようですか。', 'よやくは ひつようですか。'), l('Нужна ли запись? При звонке перед визитом.', 'Do I need an appointment? Ask when calling.', '受診前に予約が必要か電話で確認するとき。')],
      [l('資格確認書を持っています。', '資格確認書を持っています。', '資格確認書を持っています。'), l('しかくかくにんしょを もっています。', 'しかくかくにんしょを もっています。', 'しかくかくにんしょを もっています。'), l('У меня есть подтверждение страхового права. Скажи в регистратуре, если используешь этот документ.', 'I have an eligibility confirmation certificate. Use at reception if this is your document.', '資格確認書で受診するときに受付で伝えます。')],
      [l('保険診療で受けられますか。', '保険診療で受けられますか。', '保険診療で受けられますか。'), l('ほけんしんりょうで うけられますか。', 'ほけんしんりょうで うけられますか。', 'ほけんしんりょうで うけられますか。'), l('Можно пройти это лечение по страховке? Уточни до выбора процедуры.', 'Can I receive this as insured treatment? Ask before choosing a procedure.', '治療を選ぶ前に保険適用の選択肢を確認します。')],
      [l('自己負担はいくらくらいですか。', '自己負担はいくらくらいですか。', '自己負担はいくらくらいですか。'), l('じこふたんは いくらくらいですか。', 'じこふたんは いくらくらいですか。', 'じこふたんは いくらくらいですか。'), l('Примерно сколько я заплачу сам? Попроси оценку личных расходов.', 'About how much will I pay myself? Ask for an out-of-pocket estimate.', '自分が払う金額の目安を確認します。')],
    ],
  },
};

/** Keep the existing pension/employment guidance while expanding the medical journey. */
export function expandInsuranceSections(existing: ReferenceSection[]): ReferenceSection[] {
  const section = (id: string): ReferenceSection => {
    const value = existing.find(item => item.id === id);
    if (!value) throw new Error(`Missing insurance section: ${id}`);
    return value;
  };
  const originalProof = section('medical-proof');
  const proof: ReferenceSection = {
    ...originalProof,
    sources: [...originalProof.sources, s.proof, s.registration],
    rows: [...(originalProof.rows ?? []),
      row(l('Нет зарегистрированной My Number-карты', 'No registered My Number health card', 'マイナ保険証がない'), l('Для застрахованных без マイナ保険証 действует 資格確認書: по текущим правилам его выдают бесплатно без отдельного заявления. Если документ не пришёл, спроси страховщика. Не путай его с 資格情報のお知らせ — это другой документ.', 'Insured people without a registered My Number health card can use 資格確認書; under current rules it is issued free without a separate application. Contact your insurer if it has not arrived. It differs from 資格情報のお知らせ.', 'マイナ保険証がない加入者には、当分の間、資格確認書が無償・申請不要で交付されます。届かない場合は保険者に確認。資格情報のお知らせとは別の書類です。')),
      row(l('Как подключить My Number', 'Registering My Number for health use', 'マイナ保険証の利用登録'), l('Если карта уже есть, страховое использование регистрируют через Mynaportal, считыватель в клинике или ATM Seven Bank. Регистрация карты не заменяет вступление в страховку: сначала должно быть действующее право на покрытие.', 'If you have the card, register health-insurance use through Mynaportal, a clinic card reader or a Seven Bank ATM. Card registration does not enroll you in insurance: you still need valid coverage.', 'カードを持っている場合、マイナポータル・医療機関のカードリーダー・セブン銀行ATMで利用登録できます。利用登録は保険加入の代わりではなく、有効な加入資格が必要です。')),
    ],
  };
  return [purpose, section('coverage-route'), enrolment, premiums, proof, visit, coverage, highCost, problems, section('pension-relief'), section('coverage-change'), phrases];
}
