import type { Guide } from './content';
import { l, same, sources, type GuideReading } from './reference-model';

// Editorial review of the linked primary sources, not a promise that a payment will clear.
export const moneyChecked = '2026-10-14';
export const moneySources = {
  sbi: { title: 'SBI Bank LLC · Платежи из России в Японию', url: 'https://sbibankllc.ru/payments/' },
  post: { title: 'Japan Post Bank · Incoming international remittances', url: 'https://www.jp-bank.japanpost.jp/en/djp/en_djp_index.html' },
  residence: { title: 'Japan Post Bank · Non-resident accounts and transfers', url: 'https://www.jp-bank.japanpost.jp/kojin/sokin/gaitame/kj_sk_gt_index.html' },
  resona: { title: 'Resona · Russia/Belarus remittance notice (PDF)', url: 'https://www.resonabank.co.jp/re_hojin/kokusai/gaitame/pdf/250207.pdf' },
  russiaCash: { title: 'МИД РФ / ФТС · Правила перемещения наличных', url: 'https://www.kdmid.ru/info-for-traveling-abroad/informatsiya-fts-rossii/' },
  japanCash: { title: 'Japan Customs · Cash declaration', url: 'https://www.customs.go.jp/english/c-answer_e/keitaibetsuso/7305_e.htm' },
  seven: { title: 'Seven Bank · Overseas-issued cards', url: 'https://www.sevenbank.co.jp/intlcard/card.html' },
  wise: { title: 'Wise · Unsupported countries and regions', url: 'https://wise.com/help/articles/2978049/where-can-i-use-wise' },
  gift: { title: 'NTA · No. 4405 — Gift-tax exemptions', url: 'https://www.nta.go.jp/taxes/shiraberu/taxanswer/zoyo/4405.htm' },
};

export const moneyGuide: Guide = {
  id: 'money-from-russia', category: 'arrival', image: 'assets/images/guide/money-from-russia-v2.webp', checked: moneyChecked,
  title: l('Деньги из России: переводы и банки', 'Money from Russia: transfers & banks', 'ロシアからの送金と日本の銀行'),
  summary: l('Как оплатить школу, подготовить деньги на первое время и разобраться с банковскими ограничениями.', 'Paying tuition, preparing an arrival reserve and understanding banking restrictions.', '学費の支払い、来日直後の資金、銀行の制限を整理します。'),
  audience: l('Для переезда из России и помощи семьи', 'For moves from Russia and family support', 'ロシアからの移住・家族の支援に'),
  steps: [
    { title: l('Раздели платежи', 'Separate the payments', '支払いを分ける'), text: l('Запиши отдельно оплату школы, стартовые расходы и регулярную помощь. Для каждой суммы укажи получателя, валюту и крайний срок.', 'List tuition, arrival costs and ongoing support separately. Record the recipient, currency and deadline for each.', '学費、初期費用、継続的な支援を分け、受取人・通貨・期限を記録します。') },
    { title: l('Подтверди конкретный перевод', 'Confirm the exact transfer', '個別の送金を確認'), text: l('Перед покупкой валюты получи ответ банка-отправителя и банка-получателя по своим реквизитам. Сохрани расчёт комиссий и список документов.', 'Before buying currency, ask both banks about your exact payment details. Keep the fee quote and document checklist.', '両銀行に具体的な送金先を確認してから両替し、手数料の見積りと必要書類を保管します。') },
    { title: l('Подготовь запасной план', 'Prepare a fallback', '予備の資金計画を用意'), text: l('Не оставляй оплату жилья и еды зависимой от одного ещё не проверенного перевода. Сохрани контакты поддержки и договорись о действиях при задержке.', 'Do not make rent and food depend on a single untested transfer. Keep support contacts and agree what happens if payment is delayed.', '家賃や食費を未確認の送金一本に頼らず、問い合わせ先と遅延時の対応を準備します。') },
  ],
  detail: { title: l('Что написать в банк?', 'What should I ask the bank?', '銀行への問い合わせ例'), text: l('«Хочу отправить из России в Японию [сумма, валюта] на [учёбу / свой счёт / содержание семьи]. Банк отправителя: […], банк получателя: […]. Принимается ли такой платёж сейчас? Какие нужны документы, комиссии, реквизиты посредника и условия возврата?» Заполни реальные данные и отправь через официальный канал банка, не через этот сайт.', '“I need to send [amount, currency] from Russia to Japan for [tuition / my own account / family support]. Sending bank: […]; receiving bank: […]. Is this payment currently supported? What documents, fees, intermediary details and return conditions apply?” Use genuine details and the bank’s official channel, not this website.', '「ロシアから日本へ［金額・通貨］を［学費／本人の口座／家族の生活費］として送金したいです。送金銀行［…］、受取銀行［…］です。現在取り扱い可能ですか。必要書類、手数料、中継銀行の指定、返金条件を教えてください。」実際の情報を銀行の公式窓口へ送り、このサイトには入力しないでください。') },
  caution: l('Общая справочная информация, не персональная финансовая или налоговая консультация. Условия меняются; окончательное решение принимает банк. По крупным подаркам, доходам и налоговому статусу обратись к квалифицированному специалисту. Паспорт, выписки и My Number сюда не загружай.', 'General information, not individual financial or tax advice. Conditions change and banks decide whether to process payments. Ask a qualified adviser about large gifts, income and tax status. Do not upload passports, statements or My Number here.', '一般的な情報で、個別の金融・税務助言ではありません。条件は変わり、取扱いは銀行が判断します。多額の贈与・所得・税務上の居住区分は専門家へ相談し、旅券・明細・マイナンバーをここに送らないでください。'),
  sources: [sources.bank, moneySources.sbi, moneySources.post, moneySources.gift],
  related: ['daily-life', 'arrival', 'admission'],
  action: { title: l('Открыть свой бюджет', 'Open my budget', '自分の予算を開く'), href: 'account.html#budget' },
};

export const moneyReading: GuideReading = {
  checked: moneyChecked,
  intro: l('Оплата школы, перевод на личный счёт и наличные в поездке — три разные задачи. Ниже — что подтверждено официальными источниками, где есть ограничения и что подготовить до отправки денег. Без историй из чатов и обещаний «точно дойдёт».', 'Tuition payments, transfers to a personal account and travel cash are different tasks. Here are verified rules, limitations and preparations, without chat anecdotes or guarantees that a payment will clear.', '学費の支払い、個人口座への送金、現金の持込みは別の手続きです。公式情報で確認できる条件と準備を整理し、個人の体験談や着金保証には頼りません。'),
  topics: l('Оплата школы · SWIFT · Наличные · Карты · Помощь семьи', 'Tuition · SWIFT · Cash · Cards · Family support', '学費・SWIFT・現金・カード・家族の支援'),
  facts: [
    { value: l('Два банка', 'Both banks', '両方の銀行'), label: l('Проверь отправку и приём', 'Confirm sending and receipt', '送金側と受取側を確認') },
    { value: same('> ¥1 000 000'), label: l('Декларация при ввозе в Японию', 'Declaration on entering Japan', '日本入国時に申告が必要') },
    { value: l('6 месяцев ≠ гарантия', '6 months ≠ approval', '6か月 ≠ 承認'), label: l('Статус счёта и проверка — разные вопросы', 'Account status and screening are separate', '口座の区分と取引審査は別') },
  ],
  sections: [
    {
      id: 'pay-school', title: l('Как оплатить школу из России', 'Paying a school from Russia', 'ロシアから学費を払う'),
      lead: l('Для прямого платежа на счёт школы твой собственный японский счёт не является получателем. Поэтому вопрос «когда мне откроют банк» не равен вопросу «как оплатить обучение».', 'With a direct payment to a school, your own Japanese account is not the beneficiary. Opening your personal account and paying tuition are separate issues.', '学校の口座へ直接払う場合、受取人は本人ではありません。自分の日本の口座開設と学費の支払いは分けて考えます。'),
      rows: [
        { term: l('Подготовь инвойс', 'Prepare the invoice', '請求書を用意'), text: l('Нужны официальное название школы, сумма и валюта, срок, номер ученика/заявки и реквизиты для международного платежа. Сверь имя получателя, счёт и SWIFT/BIC с финансовым отделом школы.', 'Obtain the school’s legal name, amount, currency, deadline, student/application reference and international payment instructions. Verify the beneficiary, account and SWIFT/BIC with its finance office.', '学校の正式名称、金額・通貨・期限、学生番号や申請番号、海外送金用の案内を入手し、受取人・口座・SWIFT/BICを学校の会計窓口で確認します。') },
        { term: l('Оплачивай с запасом по времени', 'Allow time for checks', '確認にかかる時間を確保'), text: l('Заранее согласуй, может ли платить родственник и как школа узнает платёж. После отправки сохрани банковское подтверждение; закрывай пункт «оплачено» только после ответа школы о зачислении.', 'Agree whether a relative may pay and how the school identifies the payment. Keep the bank receipt, but mark tuition paid only after the school confirms receipt.', '家族名義で払えるか、学校がどう入金を照合するかを事前に確認。銀行の控えを保管し、学校の着金確認を受けてから支払完了とします。') },
      ],
      sources: [moneySources.sbi, sources.bank],
    },
    {
      id: 'transfer-channels', title: l('Какие банковские варианты подтверждены', 'What the banks actually confirm', '銀行の公式案内で確認できること'),
      lead: l('Это не рейтинг банков и не гарантия перевода. Разрешение отправить деньги не означает, что банк в Японии их примет.', 'This is not a bank ranking or a payment guarantee. A sending bank’s acceptance does not guarantee receipt in Japan.', '銀行のランキングでも着金保証でもありません。送金銀行が受け付けても、日本側の入金は保証されません。'),
      table: { headers: [l('Банк', 'Bank', '銀行'), l('Подтверждено / ограничение', 'Confirmed / limitation', '確認できた内容・制限')], rows: [
        [same('SBI Bank LLC'), l('Публикует переводы в JPY, в том числе на обучение. На странице указан тариф ¥5 000 для суммы до ¥3 млн; это не полная стоимость с конвертацией и возможными удержаниями других банков. Запроси итоговый расчёт для своего платежа.', 'Advertises JPY transfers including tuition. The page lists ¥5,000 for transfers below ¥3 million; this excludes conversion and possible other-bank deductions. Request a quote for your payment.', '学費を含む円送金を案内。300万円未満の送金手数料は5,000円と掲載されていますが、両替や他行の控除を含む総費用ではありません。個別の見積りを取ってください。')],
        [same('Japan Post Bank / ゆうちょ'), l('Входящий перевод из зарубежного банка — в USD или EUR через указанного посредника; JPY не принимаются. Затем деньги конвертируются в иены. Это не подтверждение доступности перевода из любого российского банка.', 'Incoming overseas bank wires use USD or EUR via a designated intermediary, not JPY, and are converted to yen. This does not confirm acceptance from every Russian bank.', '海外銀行からの送金は指定中継銀行経由の米ドル・ユーロで、円建ては不可。円に換算して入金されますが、すべてのロシアの銀行から受け取れる意味ではありません。')],
        [same('Resona'), l('В уведомлении от февраля 2025 исходящие платежи, связанные с РФ/Беларусью, остановлены с 21.03.2025. Для входящих указаны риск незачисления и задержки — это не формулировка о безусловном запрете всех входящих переводов.', 'Its February 2025 notice stops Russia/Belarus-related outgoing transfers from 21 March 2025. For incoming transfers it warns of non-arrival or delays, rather than stating a blanket ban on all incoming payments.', '2025年2月の通知ではロシア・ベラルーシ関連の仕向送金を同年3月21日から停止。被仕向送金については未着・遅延の可能性を示しており、一律禁止とは書かれていません。')],
      ] },
      example: l('АТБ: актуальную доступность переводов в Японию при этой проверке подтвердить не удалось. Не считай старый тариф или сообщение из чата рабочей инструкцией; получи письменный ответ самого банка.', 'ATB: current availability of Japan transfers could not be verified in this review. An old tariff or chat message is not an operating instruction; obtain written confirmation from the bank.', 'ATB：今回の確認では日本向け送金の現在の取扱いを確認できませんでした。古い料金表やチャットを根拠にせず、銀行から書面で回答を得てください。'),
      sources: [moneySources.sbi, moneySources.post, moneySources.resona],
    },
    {
      id: 'bank-account', title: l('Нужно ли ждать полгода для счёта', 'Do I have to wait six months?', '口座開設には6か月待つ必要がある？'),
      rows: [
        { term: l('Откуда взялся срок', 'What the period means', '6か月の意味'), text: l('Japan Post относит к нерезидентам по валютному законодательству иностранцев, которые находятся в Японии меньше шести месяцев и не работают в японском офисе/организации. Это банковская валютная классификация, не универсальный вывод о налогах или визе.', 'Japan Post classifies foreign nationals present for under six months and not employed at an office in Japan as non-residents under foreign-exchange rules. This is not a universal tax or immigration determination.', 'ゆうちょは入国後6か月未満で日本国内の事務所に勤務していない外国人を外為法上の非居住者としています。税務や在留資格の一律の判定ではありません。') },
        { term: l('Счёт и его возможности', 'An account and its functions', '口座と利用できる機能'), text: l('Сам факт открытия счёта не означает доступность международных переводов. Подготовь карту резидента, паспорт и подтверждение учёбы/работы; банк определяет свой список. Сразу спроси отдельно про наличные, внутренние платежи и приём денег из РФ.', 'Opening an account does not establish international-transfer eligibility. Prepare your residence card, passport and study/employment evidence; the bank sets its checklist. Ask separately about cash, domestic transfers and funds from Russia.', '口座開設だけで海外送金が使えるとは限りません。在留カード、旅券、在学・勤務の証明など、銀行指定の書類を用意。現金、国内振込、ロシアからの受取を別々に確認します。') },
        { term: l('После изменения статуса', 'When your classification changes', '区分が変わったら'), text: l('Когда выполнены условия резидента, Japan Post просит обратиться в отделение для изменения настроек счёта. Не рассчитывай на автоматическое снятие ограничений в календарную дату: проверка международного платежа остаётся отдельной.', 'Once resident conditions are met, Japan Post asks customers to request an account-setting change at a branch. Do not assume a calendar date automatically removes restrictions; international payments still undergo screening.', '居住者の条件を満たしたら、ゆうちょの窓口で口座設定の変更を申し出ます。日付だけで自動的に制限がなくなると考えず、海外送金の審査は別に確認します。') },
      ],
      sources: [moneySources.residence, sources.bank],
    },
    {
      id: 'cash-borders', title: l('Наличные: две границы — два правила', 'Cash: two borders, two rules', '現金：出国と入国で別のルール'),
      table: { headers: [l('Граница', 'Border', '国境'), l('Что учитывать', 'What matters', '注意点')], rows: [
        [l('Выезд из России', 'Leaving Russia', 'ロシア出国'), l('Действует запрет на вывоз наличной иностранной валюты и валютных денежных инструментов свыше эквивалента US$10 000 на человека. Суммируй разные иностранные валюты по курсу ЦБ на дату вывоза. Одна декларация не отменяет запрет.', 'Exporting foreign-currency cash and foreign-currency monetary instruments above US$10,000 equivalent per person is prohibited. Combine foreign currencies at the CBR rate on departure day. Filing a declaration does not override the ban.', '1人当たり1万米ドル相当を超える外貨現金・外貨建て支払手段の持出しは禁止。各外貨を出国日のロシア中央銀行レートで合算し、申告すれば超過分を持ち出せるわけではありません。')],
        [l('Въезд в Японию', 'Entering Japan', '日本入国'), l('Если общая сумма наличных и учитываемых платёжных средств превышает ¥1 000 000 в эквиваленте, нужна отдельная декларация японской таможне. Это порог декларирования, а не разрешённый максимум; учитываются и иены, и иностранные валюты.', 'Cash and covered means of payment exceeding ¥1,000,000 equivalent in total require a separate Japanese customs declaration. This is a reporting threshold, not a maximum allowance; count yen and foreign currencies.', '現金など対象となる支払手段の合計が100万円相当を超える場合、日本の税関へ別途申告します。これは申告基準であって持込上限ではなく、日本円と外貨を合算します。')],
      ] },
      example: l('Проверь обе стороны: разрешённая к вывозу из РФ сумма может превысить японский порог декларации. Сохрани подтверждение покупки/снятия денег; при пересадке с прохождением границы действуют также правила страны транзита.', 'Check both sides: an amount allowed out of Russia may exceed Japan’s declaration threshold. Keep purchase/withdrawal evidence; entering a transit country also brings its border rules into play.', 'ロシアから持出し可能な額でも、日本では申告が必要な場合があります。両替・出金の控えを保管し、乗継国に入国する場合はその国の規則も確認します。'),
      sources: [moneySources.russiaCash, moneySources.japanCash],
    },
    {
      id: 'cards-services', title: l('Карты, банкоматы и Wise', 'Cards, ATMs and Wise', 'カード・ATM・Wise'),
      rows: [
        { term: l('UnionPay — не гарантия', 'UnionPay is not a guarantee', 'UnionPayでも確実ではない'), text: l('Seven Bank указывает UnionPay среди принимаемых систем, но предупреждает: некоторые карты даже с нужным логотипом не работают. Проверяй конкретный банк-эмитент, операции в Японии и лимиты; нельзя обещать работу любой российской карты.', 'Seven Bank lists UnionPay but warns that some cards bearing an accepted logo may not work. Verify your issuer, Japan availability and limits; no blanket promise can be made for Russian-issued cards.', 'セブン銀行はUnionPayに対応していますが、対応マークがあっても使えないカードがあります。発行銀行、日本での利用可否、限度額を確認し、ロシア発行カード全般を保証することはできません。') },
        { term: same('Wise'), text: l('Wise включает Россию в неподдерживаемые страны и не разрешает отправку/получение денег в/из неё. Наличие аккаунта после переезда само по себе не открывает маршрут РФ → Япония через Wise.', 'Wise lists Russia as unsupported and does not allow transfers to or from it. Having an account after moving does not itself enable a Russia → Japan Wise route.', 'Wiseはロシアを対象外とし、同国への送金・同国からの受取を認めていません。移住後にアカウントがあっても、ロシア→日本の送金経路が使える意味ではありません。') },
        { term: l('Перед первым снятием', 'Before your first withdrawal', '最初の出金前に'), text: l('Посмотри комиссию банкомата, комиссию эмитента и курс конвертации. Сохрани доступ к банковскому приложению и способ подтверждения операций. Не считай карту единственным источником денег на первые дни.', 'Check the ATM charge, issuer fees and conversion rate. Keep access to your banking app and transaction authentication. Do not make one card your only arrival funding source.', 'ATM手数料、発行銀行の手数料、換算レートを確認。銀行アプリと取引認証を利用できる状態にし、来日直後の資金をカード1枚だけに頼らないようにします。') },
      ],
      sources: [moneySources.seven, moneySources.wise],
    },
    {
      id: 'family-support', title: l('Помощь семьи и налоги', 'Family support and tax', '家族の援助と税金'),
      rows: [
        { term: l('Не любое поступление — подарок', 'Not every receipt is a gift', '入金すべてが贈与ではない'), text: l('Разделяй собственные накопления, помощь семьи, оплату работы и подарок. Назначение «на жизнь» само по себе не определяет налоговый режим; для сложной ситуации нужна индивидуальная проверка специалистом.', 'Distinguish existing savings, family support, earnings and gifts. A “living expenses” reference does not determine tax treatment; complex cases need individual professional assessment.', '本人の貯蓄、家族の援助、仕事の報酬、贈与を区別します。「生活費」という名目だけで税務処理は決まらず、複雑な事情は専門家の個別確認が必要です。') },
        { term: l('Условия японского освобождения', 'Japan’s exemption has conditions', '日本の非課税には条件がある'), text: l('NTA освобождает от налога на дарение обычно необходимые расходы на жизнь/учёбу, получаемые от лиц с обязанностью содержания — например, родителей — и используемые по мере необходимости прямо на эти расходы.', 'NTA exempts ordinarily necessary living/education support from legally responsible family members, such as parents, when applied directly to those expenses as needed.', '扶養義務者（例：父母）から受け、通常必要と認められる生活費・教育費を必要な都度直接使う場合は、贈与税の非課税対象です。') },
        { term: l('Где заканчивается это правило', 'Where that exemption stops', 'この扱いの範囲外'), text: l('Деньги, оставленные в накоплениях или вложенные в акции/недвижимость, не становятся необлагаемыми лишь из-за подписи «на учёбу». Храни счета школы, подтверждения расходов и переводов. Крупные подарки и иные доходы разбирай с налоговым консультантом.', 'Money accumulated or invested in shares/property does not become exempt merely by being labelled tuition support. Keep invoices, expense records and transfer receipts; discuss large gifts and other income with a tax adviser.', '貯蓄や株式・不動産の購入に回した資金は、「学費」という名目だけでは非課税になりません。請求書・支出記録・送金控えを保管し、多額の贈与や他の所得は税理士へ相談します。') },
      ],
      sources: [moneySources.gift],
    },
    {
      id: 'safe-plan', title: l('План до отправки и при задержке', 'Before sending and if money is delayed', '送金前の準備と遅延時の対応'),
      rows: [
        { term: l('Папка подтверждений', 'Evidence folder', '確認資料をまとめる'), text: l('Подготовь источник денег (выписка, доход, продажа имущества), цель (инвойс, договор аренды) и связь отправителя с получателем, если банк запросит. Передавай документы только по официальному защищённому каналу банка.', 'Prepare evidence of funds (statements, earnings, asset sale), purpose (invoice, lease) and sender–recipient relationship if requested. Submit documents only through the bank’s official secure channel.', '資金源（明細・収入・資産売却）、目的（請求書・賃貸契約）、求められた場合は送金人との関係を示す資料を用意。銀行の公式で安全な窓口にだけ提出します。') },
        { term: l('Итоговая стоимость', 'Total cost', '総費用'), text: l('Сравни не только комиссию: сколько рублей спишут и сколько иен получит адресат после конвертации и удержаний. Узнай стоимость возврата. Не покупай валюту до проверки направления и не отправляй повторно, пока не выяснен статус первого платежа.', 'Compare total rubles debited and yen delivered after conversion and deductions, not just the advertised fee. Ask about return charges. Confirm the route before exchanging money and trace a pending transfer before sending again.', '表示手数料だけでなく、両替・控除後のルーブル支払総額と円受取額を比較し、返金手数料も確認。送金経路を確認してから両替し、保留中の送金を調べる前に再送しないでください。') },
        { term: l('Если деньги задержались', 'If payment is delayed', '遅延したら'), text: l('Запроси у отправляющего банка розыск по номеру операции, проверь запросы получающего банка и сообщи школе/арендодателю до срока оплаты. Банковская проверка может занять больше месяца; обещать точный срок заранее нельзя.', 'Ask the sending bank to trace the transaction, check the receiving bank’s document requests and notify the school/landlord before the deadline. Bank checks can exceed a month; an exact arrival date cannot be promised.', '送金銀行へ取引番号で追跡を依頼し、受取銀行の追加資料要求を確認。支払期限前に学校・貸主へ連絡します。確認に1か月を超える場合もあり、着金日を保証できません。') },
        { term: l('Не используй чужой счёт', 'Do not use a stranger’s account', '他人の口座を使わない'), text: l('Не передавай карту, доступ к банку или коды посредникам и не принимай чужие деньги за вознаграждение. Обмен «рубли в РФ — иены от незнакомца» усложняет подтверждение происхождения средств и создаёт риск мошенничества. FSA рекомендует лицензированные банки и службы переводов.', 'Do not give intermediaries your card, bank access or codes, or receive strangers’ funds for a fee. Informal ruble-for-yen swaps complicate source-of-funds evidence and create fraud risk. FSA advises using licensed banks and remittance providers.', '仲介者にカード・ログイン情報・認証コードを渡したり、報酬と引換えに他人のお金を受け取ったりしないでください。見知らぬ相手とのルーブル・円交換は資金源の証明を難しくし、詐欺の危険もあります。金融庁は登録・免許のある業者の利用を案内しています。') },
      ],
      example: l('Учебный пример, не оценка цен: если обязательные расходы составляют ¥120 000 в месяц, а запас нужен на два месяца, это ¥240 000 плюс отдельные стартовые платежи. Рассчитай свою сумму по жилью и срокам; такая наличная сумма всё равно должна укладываться в правила обеих границ.', 'Illustration, not a price estimate: ¥120,000 of essential monthly spending × two months = ¥240,000, plus separate move-in costs. Use your actual rent and timing; any cash reserve must still comply with both borders’ rules.', '価格相場ではない計算例：必須生活費が月12万円、予備を2か月分用意するなら24万円に初期費用を加えます。自分の家賃・日程で計算し、現金で持つ場合も両国の規則を守ってください。'),
      sources: [sources.bank, moneySources.post],
    },
  ],
  checklist: [
    l('Получатель, валюта, реквизиты, документы и комиссии подтверждены обеими сторонами.', 'Both sides have confirmed the recipient, currency, payment details, documents and fees.', '受取人・通貨・送金情報・書類・手数料を両側で確認した。'),
    l('На первые дни есть доступные деньги; соблюдены правила вывоза и декларирования.', 'Arrival funds are accessible, with export and declaration rules checked.', '来日直後に使える資金を用意し、持出しと申告の規則を確認した。'),
    l('Сохранены подтверждения и контакты; известен порядок действий при задержке.', 'Evidence and support contacts are saved, with a plan for delays.', '確認資料と連絡先を保管し、遅延時の対応を決めた。'),
  ],
};
