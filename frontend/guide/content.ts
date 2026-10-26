import type { Language } from '../lib/i18n';
import { workGuides } from './work-content';
import { moneyGuide } from './money-guide';
import { visaGuides } from './visa-content';
import { practicalGuides } from './practical-content';
import { practicalIds } from './practical-model';
import { everydayGuides } from './everyday-content';
import { everydayIds } from './everyday-model';
import { visaGuideIds, type VisaTopic } from './visa-taxonomy';
import { readingSearchText } from './expanded-content';
import { createSearchDocument, searchEntries, type SearchDocument } from './search-model';

export type Localized = Record<Language, string>;
const l = (ru: string, en: string, jp: string): Localized => ({ ru, en, jp });
export type Category = 'study' | 'language' | 'arrival' | 'work' | 'visa' | 'practical';
export const categories = {
  study: l('Поступление', 'Admissions', '出願'),
  language: l('Японский и экзамены', 'Language & exams', '日本語・試験'),
  arrival: l('После приезда', 'After arrival', '来日後'),
  work: l('Работа', 'Work', '仕事'),
  visa: l('Визы и документы', 'Visas & documents', 'ビザ・在留手続き'),
  practical: l('Жизнь и деньги', 'Life & money', '生活とお金'),
};
export const guideIds = ['admission', 'coe', 'jlpt', 'eju', 'arrival', 'daily-life', 'job-search', 'resume', 'job-offer', 'money-from-russia', ...visaGuideIds, ...practicalIds, ...everydayIds] as const;
export type GuideId = typeof guideIds[number];
export const isGuideId = (value: unknown): value is GuideId => typeof value === 'string' && (guideIds as readonly string[]).includes(value);
export const guideHref = (id: GuideId) => `guide.html#${id}`;
export interface Guide {
  id: GuideId; category: Category; image: string;
  visaTopic?: VisaTopic;
  title: Localized; summary: Localized; audience: Localized;
  steps: { title: Localized; text: Localized; links?: { title: string; url: string }[] }[];
  detail: { title: Localized; text: Localized };
  examples?: { title: Localized; note: Localized; items: { title: Localized; japanese: string; romaji: string; meaning: Localized }[] };
  caution: Localized; sources: { title: string; url: string }[];
  related: GuideId[]; action: { title: Localized; href: string };
  checked: string;
}
const timeline = { title: 'JASSO · Study in Japan — Timeline', url: 'https://www.studyinjapan.go.jp/en/planning/flow-chart/schedule.html' };
const immigration = { title: 'JASSO · Immigration and Students Visas', url: 'https://www.studyinjapan.go.jp/en/planning/immigration-procedures/' };
const jlpt = { title: 'JLPT · Official FAQ', url: 'https://www.jlpt.jp/e/faq/' };
const eju = { title: 'JASSO · What is EJU?', url: 'https://www.jasso.go.jp/en/ryugaku/eju/about/about_a/about_eju.html' };
const living = { title: 'ISA · Living and Working Guidebook', url: 'https://www.moj.go.jp/isa/guidebook_all.html' };
const checked = '2026-10-04';
export const guides: readonly Guide[] = [
  {
    id: 'admission', category: 'study', image: 'assets/images/guide/admission-v3.webp', checked,
    title: l('Школа выбрана. Как поступить?', 'School chosen. What next?', '学校を選んだら、何をする？'),
    summary: l('Сначала получи правила конкретной программы. Потом готовь документы и бюджет — не наоборот.', 'Get the programme’s admission rules first. Then prepare your documents and budget.', 'まず志望課程の募集要項を入手し、その後に書類と予算を準備しましょう。'),
    audience: l('Для тех, кто планирует учёбу', 'For prospective students', '留学を計画している方へ'),
    steps: [
      { title: l('Запроси требования', 'Request the requirements', '出願条件を確認'), text: l('Уточни кампус, программу, набор и дедлайн. Попроси актуальный список документов, языковые условия и требования к образованию.', 'Confirm the campus, course, intake and deadline. Ask for the current document list and language and education requirements.', '校舎・課程・入学時期・締切を確認し、最新の必要書類、語学・学歴条件を取り寄せます。') },
      { title: l('Собери свою папку', 'Build your document folder', '書類を整理'), text: l('По списку школы подготовь документы об образовании, анкету и финансовые подтверждения. Спроси, какие переводы, оригиналы и сроки действия нужны.', 'Use the school’s checklist for academic records, application forms and financial evidence. Ask about translations, originals and document validity.', '学校のリストに沿って学歴書類・願書・資金証明を準備。翻訳、原本、有効期間も確認します。') },
      { title: l('Сверь деньги и сроки', 'Check costs and timing', '費用と日程を照合'), text: l('Попроси письменный расчёт всех сборов, даты платежей и условия возврата. Сохрани ответы школы вместе со своим планом.', 'Request all fees, payment dates and refund terms in writing. Keep the school’s replies with your plan.', '費用の内訳・支払期日・返金条件を書面で確認し、学校からの回答を計画と一緒に保管します。') },
    ],
    detail: { title: l('А если даты ещё нет?', 'What if I have no date yet?', '時期が決まっていない場合は？'), text: l('Сравни доступные наборы и спроси, сколько времени потребуется на документы. В маршруте можно оставить дату открытой. Общая схема JASSO — ориентир; расписание выбранной школы важнее.', 'Compare available intakes and ask how long document preparation takes. You can leave the date undecided in your route. JASSO’s timeline is a guide; use your school’s actual schedule.', '募集時期と書類準備に必要な期間を確認しましょう。ルートの日付は未定にできます。JASSOの日程は目安で、志望校の予定を優先します。') },
    caution: l('Нет единого пакета документов и дедлайна для всех школ. Не отправляй паспорт и банковские справки через этот сайт.', 'There is no universal document list or deadline. Do not upload passports or bank statements to this site.', '必要書類と締切は学校ごとに異なります。このサイトに旅券や残高証明を送らないでください。'),
    sources: [timeline, immigration], related: ['coe', 'eju'], action: { title: l('Вернуться к подбору', 'Build my route', 'ルートを作る'), href: 'personal-route.html' },
  },
  {
    id: 'coe', category: 'study', image: 'assets/images/guide/coe-v3.webp', checked,
    title: l('COE, виза и статус: в чём разница?', 'COE, visa and residence status', 'COE・ビザ・在留資格の違い'),
    summary: l('Это разные этапы. COE помогает при визовой заявке, но не гарантирует выдачу визы.', 'These are different stages. A COE supports a visa application but does not guarantee a visa.', 'それぞれ別の手続きです。COEは査証申請を円滑にしますが、発給を保証しません。'),
    audience: l('Для поступающих из-за рубежа', 'For applicants outside Japan', '海外から出願する方へ'),
    steps: [
      { title: l('COE — проверка основания', 'COE — eligibility assessment', 'COE：在留資格認定証明書'), text: l('При обычном учебном пути школа часто подаёт заявку как представитель. Кто подаёт и какие документы нужны — уточни у неё.', 'For the usual study route, the school often applies as your representative. Confirm who will apply and which documents are needed.', '一般的な留学では学校が代理申請することが多いため、申請者と必要書類を学校に確認します。') },
      { title: l('Виза — отдельная заявка', 'Visa — a separate application', 'ビザ：別途申請'), text: l('После COE проверь инструкции японского посольства или консульства по месту подачи. Гражданство и место проживания могут влиять на пакет документов.', 'After the COE, check the Japanese embassy or consulate responsible for your application. Documents may depend on nationality and residence.', 'COE交付後、申請先の日本大使館・総領事館の案内を確認。国籍や居住地によって書類が異なる場合があります。') },
      { title: l('Статус — условия пребывания', 'Status — conditions of your stay', '在留資格：滞在中の活動'), text: l('При въезде проверь разрешённую деятельность и срок пребывания. Учёба и право на подработку — не одно и то же.', 'On entry, check your permitted activities and period of stay. Student status and permission for part-time work are separate matters.', '入国時に認められた活動と在留期間を確認。留学の在留資格とアルバイトの許可は別です。') },
    ],
    detail: { title: l('Кто может подтвердить финансирование?', 'Who can show financial support?', '経費支弁の証明は？'), text: l('JASSO описывает подтверждения средств самого студента или финансового спонсора. Конкретный набор справок и достаточность средств нужно уточнять для своей заявки; одной универсальной суммы нет в нашем расчёте.', 'JASSO describes evidence from the student or financial supporter. Confirm the documents and sufficient funding for your application; our budget is not an immigration threshold.', 'JASSOは本人または経費支弁者の資金証明を案内しています。必要書類と資金は個別に確認し、サイトの予算を入管の基準とみなさないでください。') },
    caution: l('Справочная схема, не решение о праве на въезд. Если уже живёшь в Японии, порядок может быть другим — уточни его в ISA.', 'This is general guidance, not an entry eligibility decision. If already in Japan, ask ISA about the procedure for your situation.', '一般的な案内であり、入国資格の判定ではありません。日本在住の場合は必要な手続きを出入国在留管理庁に確認してください。'),
    sources: [immigration, { title: 'MOFA · Student visa', url: 'https://www.mofa.go.jp/j_info/visit/visa/long/visa6.html' }], related: ['admission', 'arrival'], action: { title: l('Посмотреть учебные варианты', 'Explore study options', '留学先を探す'), href: 'move.html#study' },
  },
  {
    id: 'jlpt', category: 'language', image: 'assets/images/guide/jlpt-v3.webp', checked,
    title: l('JLPT: что означают N5–N1?', 'JLPT: what do N5–N1 mean?', 'JLPTのN5〜N1とは？'),
    summary: l('Пять уровней: N5 — самый простой, N1 — самый сложный. Сертификат не заменяет разговорную практику.', 'Five levels: N5 is the easiest, N1 the most difficult. A certificate does not replace speaking practice.', 'N5が最も易しく、N1が最も難しい5段階の試験です。合格証は会話練習の代わりにはなりません。'),
    audience: l('Для учёбы, работы и своего плана языка', 'For study, work and language planning', '進学・就職・学習計画に'),
    steps: [
      { title: l('Пойми, что проверяют', 'Understand what is tested', '試験内容を知る'), text: l('JLPT проверяет знание языка, чтение и понимание речи на слух. Разговора и сочинения в экзамене нет.', 'JLPT tests language knowledge, reading and listening. It does not include a speaking or composition test.', '言語知識・読解・聴解を測ります。会話と作文の試験はありません。') },
      { title: l('Сверь уровень с целью', 'Match the level to your goal', '目的に合わせて確認'), text: l('Посмотри требования конкретной программы или вакансии. Не считай N2 автоматическим пропуском во все школы и компании.', 'Check the programme or job’s specific requirements. N2 is not automatic admission to every school or company.', '志望課程や求人の条件を確認。N2があればどの学校や企業にも入れるわけではありません。') },
      { title: l('Попробуй задания', 'Try sample questions', '問題例を試す'), text: l('Сравни официальные примеры разных уровней, затем проверь регистрацию у организатора в своём городе. Сроки и доступность сессий различаются.', 'Compare official samples at different levels, then check registration with your local organiser. Deadlines and available sessions vary.', '各レベルの公式問題例を比べ、受験地の実施機関で申込方法を確認。締切や実施回は地域で異なります。') },
    ],
    detail: { title: l('Нужно ли сдавать все уровни по порядку?', 'Must I pass every level in order?', '下のレベルから順に受ける必要は？'), text: l('Можно выбрать подходящий уровень без предварительной сдачи предыдущих. Самооценка в нашей анкете — предпочтение для подбора, а не выданный сертификат.', 'You can choose a level without first passing the preceding ones. A self-assessed level in our questionnaire is not a certificate.', '下位レベルに合格していなくても受験レベルを選べます。サイトの自己申告レベルは資格証明ではありません。') },
    caution: l('JLPT не равен EJU. Если цель — поступление, сначала проверь, какой экзамен принимает выбранная программа.', 'JLPT and EJU are different. For admission, check which examination your programme accepts.', 'JLPTとEJUは別の試験です。進学の場合は志望課程が受け付ける試験を確認しましょう。'),
    sources: [jlpt, { title: 'JLPT · Levels N1–N5', url: 'https://www.jlpt.jp/e/about/levelsummary.html' }, { title: 'JLPT · Sample questions', url: 'https://www.jlpt.jp/e/samples/forlearners.html' }], related: ['eju', 'admission'], action: { title: l('Найти языковую школу', 'Find a language school', '日本語学校を探す'), href: 'move.html#study' },
  },
  {
    id: 'eju', category: 'language', image: 'assets/images/guide/eju-v3.webp', checked,
    title: l('EJU или JLPT: что нужно для вуза?', 'EJU or JLPT for university?', '大学進学にはEJU？ JLPT？'),
    summary: l('EJU оценивает готовность к учёбе: японский и базовые академические знания. Набор предметов определяет вуз.', 'EJU assesses Japanese and basic academic skills for study. The university specifies the required subjects.', 'EJUは日本語力と基礎学力を測る試験。必要な科目は大学が指定します。'),
    audience: l('Для будущих абитуриентов вузов', 'For prospective university applicants', '大学進学を考える方へ'),
    steps: [
      { title: l('Открой правила факультета', 'Read the faculty’s requirements', '学部の募集要項を読む'), text: l('Найди набор для иностранных студентов на нужный год. Запиши экзамены, принимаемые сессии и срок подачи результатов.', 'Find international admissions for the correct year. Note the exams, accepted sessions and score submission deadline.', '該当年度の外国人留学生向け募集要項で、試験・利用できる実施回・成績提出期限を確認します。') },
      { title: l('Выбери нужные предметы', 'Choose the required subjects', '指定科目を選ぶ'), text: l('В EJU есть японский, математика, естественные науки и «Япония и мир». Выбирай по правилам программы, а не все предметы сразу.', 'EJU offers Japanese, mathematics, science, and Japan and the World. Select subjects according to your programme’s rules.', '日本語・数学・理科・総合科目があります。全科目を選ぶのではなく、志望課程の指定に従います。') },
      { title: l('Проверь язык и остальные этапы', 'Check language and other stages', '出題言語と他の選考を確認'), text: l('Часть предметов можно сдавать на английском; японский — только на японском. Это не означает, что сама программа англоязычная. Могут требоваться другие экзамены и собеседование.', 'Subjects other than Japanese can be taken in English if accepted by the university. This does not mean the degree is taught in English. Other tests or interviews may apply.', '日本語以外は英語での受験も可能ですが、大学の指定を確認。英語受験は英語学位課程を意味せず、別の試験や面接がある場合もあります。') },
    ],
    detail: { title: l('Все университеты требуют EJU?', 'Does every university require EJU?', 'すべての大学でEJUが必要？'), text: l('Нет единого требования для всех программ. Не записывайся на экзамен только потому, что он есть в списке сайта: сначала подтверди условия своего факультета.', 'There is no single requirement for all programmes. Confirm your faculty’s rules before registering for an exam.', '課程共通の一律条件ではありません。試験に申し込む前に、志望学部の条件を確認してください。') },
    caution: l('Результат экзамена сам по себе не гарантирует зачисление или стипендию.', 'An examination result alone does not guarantee admission or a scholarship.', '試験の成績だけで入学や奨学金が保証されるわけではありません。'),
    sources: [eju, { title: 'JASSO · Examinations', url: 'https://www.studyinjapan.go.jp/en/planning/examination/' }], related: ['jlpt', 'admission'], action: { title: l('Сравнить учебные города', 'Compare study cities', '留学先の都市を比較'), href: 'map.html' },
  },
  {
    id: 'arrival', category: 'arrival', image: 'assets/images/guide/arrival-v3.webp', checked,
    title: l('Первые шаги после переезда', 'First steps after moving', '来日後の最初の手続き'),
    summary: l('Начни с документов и регистрации адреса. Бытовые дела удобнее решать после этого.', 'Start with residence documents and address registration, then organise everyday services.', '在留書類と住所登録から始め、その後に生活の手続きを進めましょう。'),
    audience: l('Для переезда, не туристической поездки', 'For residents, not tourist visits', '居住目的で来日する方へ（観光を除く）'),
    steps: [
      { title: l('Проверь документы при въезде', 'Check your entry documents', '入国時の書類を確認'), text: l('Проверь имя, статус и срок пребывания. Если карту резидента выдадут позже, уточни порядок получения; сохрани паспорт с соответствующей отметкой.', 'Check your name, status and period of stay. If your residence card will be issued later, confirm the procedure and keep the passport endorsement.', '氏名・在留資格・在留期間を確認。在留カードが後日交付なら手続きを確認し、記載のある旅券を保管します。') },
      { title: l('Зарегистрируй адрес', 'Register your address', '住所を届け出る'), text: l('Для средне- и долгосрочных резидентов: после определения места жительства подай уведомление в муниципалитет в течение 14 дней. Сверь, какие документы взять.', 'Mid- to long-term residents must notify their municipality within 14 days of establishing their place of residence. Check which documents to bring.', '中長期在留者は住居地を定めてから14日以内に市区町村へ届け出ます。持参する書類を確認してください。') },
      { title: l('Уточни страховку и My Number', 'Check insurance and My Number', '保険とマイナンバーを確認'), text: l('В муниципалитете узнай, как оформить подходящую медицинскую страховку и получить уведомление My Number. Номер и пластиковая карта — разные вещи.', 'Ask the municipality about the appropriate health insurance and your My Number notification. The number and the physical card are different things.', '市区町村で該当する医療保険の手続きとマイナンバー通知を確認。番号とカードは別のものです。') },
    ],
    detail: { title: l('Как не потеряться в терминах?', 'Useful terms', 'よく使う言葉'), text: l('在留カード (zairyū kādo) — карта резидента; 市役所 (shiyakusho) — мэрия; 区役所 (kuyakusho) — районная администрация. Покажи сотруднику название нужной процедуры и попроси помощь с языком.', 'Zairyū kādo means residence card; shiyakusho is a city office; kuyakusho is a ward office. Show the procedure name and ask about language support.', '在留カード、市役所、区役所などの名称を確認しましょう。窓口で必要な手続き名を示し、言語サポートについて尋ねてください。') },
    caution: l('Страховка зависит от ситуации: например, работающий человек может быть застрахован через работодателя. Уточняй свой порядок, не оформляй всё подряд.', 'Insurance depends on your situation; employees may be covered through work. Confirm which procedure applies instead of enrolling indiscriminately.', '勤務先の健康保険など、状況で制度が異なります。重複して加入せず、自分に必要な手続きを確認してください。'),
    sources: [immigration, living, { title: 'JASSO · Insurance', url: 'https://www.studyinjapan.go.jp/en/life/insurance/' }], related: ['daily-life', 'coe'], action: { title: l('Открыть мой кабинет', 'Open my account', 'マイページを開く'), href: 'account.html#tasks' },
  },
  {
    id: 'daily-life', category: 'arrival', image: 'assets/images/guide/daily-life-v3.webp', checked,
    title: l('Жильё, телефон и банк: без спешки', 'Housing, phone and bank essentials', '住まい・携帯・銀行の準備'),
    summary: l('Платежи за аренду, виды SIM и документы для банка: что означают условия и где возникают дополнительные расходы.', 'Rental charges, SIM types and bank documents: understand the terms and additional costs.', '賃貸費用・SIMの種類・銀行の書類。条件の意味と追加費用を整理します。'),
    audience: l('Для обустройства на месте', 'For settling in', '生活を整えるために'),
    steps: [
      { title: l('Жильё: спроси полную стоимость', 'Housing: ask for the full cost', '住まい：総費用を確認'), text: l('Сравни стартовые платежи, ежемесячную сумму, условия гаранта и выезда. Попроси объяснить непонятные пункты до подписания договора.', 'Compare move-in charges, monthly costs, guarantor requirements and move-out terms. Ask for unclear clauses to be explained before signing.', '初期費用・月額費用・保証人の条件・退去時の条件を比較し、不明な条項は契約前に説明を求めましょう。') },
      { title: l('Связь: проверь, что входит', 'Phone: check what is included', '通信：サービス内容を確認'), text: l('Нужен только интернет или ещё японский номер для звонков и SMS? Проверь совместимость телефона, документы, оплату и расторжение.', 'Do you need data only, or also a Japanese number for calls and SMS? Check phone compatibility, documents, payment and cancellation terms.', 'データ通信だけか、通話・SMS用の日本の番号も必要かを整理。端末対応・必要書類・支払い・解約条件を確認します。') },
      { title: l('Банк: сначала узнай условия', 'Bank: check eligibility first', '銀行：口座開設条件を確認'), text: l('Спроси у выбранного банка, какие документы и контакты нужны в твоей ситуации. Уточни ограничения переводов и правила пользования счётом.', 'Ask your chosen bank which documents and contact details it needs for your situation. Check transfer restrictions and account conditions.', '希望する銀行に自分の状況で必要な書類や連絡先を確認し、送金制限と口座の利用条件も確かめます。') },
    ],
    detail: { title: l('Что сохранить для себя?', 'What should I keep?', '何を保管する？'), text: l('Контакты школы и арендодателя, копии договоров, даты платежей и номера заявок. В кабинет сайта можно сохранить эту памятку; пароли, паспорт и My Number сюда не загружай.', 'Keep school and landlord contacts, contracts, payment dates and application references. Save this guide in your account, but do not upload passwords, passports or My Number.', '学校・貸主の連絡先、契約書、支払日、受付番号を保管。このガイドは保存できますが、パスワード・旅券・マイナンバーは送らないでください。') },
    caution: l('Общие правила не гарантируют одобрение конкретной аренды, тарифа или счёта. Суммы в расчётном примере вымышлены и не являются рыночными ценами.', 'General guidance does not guarantee approval of a rental, phone plan or account. Worked-example amounts are fictional, not market prices.', '一般的な案内であり、入居・携帯契約・口座の審査承認を保証しません。計算例の金額は架空で、市場価格ではありません。'),
    sources: [living, { title: 'JASSO · Accommodation', url: 'https://www.studyinjapan.go.jp/en/life/accomodation/' }, { title: 'FSA · Bank accounts for foreign residents', url: 'https://www.fsa.go.jp/en/user/livinginjapan.html' }], related: ['bank-accounts-cards', 'commuter-passes', 'loyalty-points', 'arrival', 'money-from-russia'], action: { title: l('Сохранения и мои заметки', 'Saved items and my notes', '保存項目とメモ'), href: 'account.html#saved' },
  },
  ...workGuides,
  moneyGuide,
  ...visaGuides,
  ...practicalGuides,
  ...everydayGuides,
];

// Cache only the static article corpus, never user queries.
const guideSearchDocuments = new Map<string, SearchDocument>();
export function searchGuides(query: string, category: Category | 'all', language: Language, visaTopic: VisaTopic | 'all' = 'all') {
  const eligible = guides.filter(guide => (category === 'all' || guide.category === category) && (category !== 'visa' || visaTopic === 'all' || guide.visaTopic === visaTopic));
  return searchEntries(query, eligible, guide => {
    const key = `${language}:${guide.id}`;
    let document = guideSearchDocuments.get(key);
    if (!document) {
      const text = [guide.title[language], guide.summary[language], guide.audience[language], ...guide.steps.flatMap(step => [step.title[language], step.text[language]]), guide.detail.text[language], ...(guide.examples?.items.flatMap(item => [item.title[language], item.japanese, item.romaji, item.meaning[language]]) ?? []), readingSearchText(guide.id, language), guide.id].join(' ');
      document = createSearchDocument(guide.title[language], text, 'articles', guide.id);
      guideSearchDocuments.set(key, document);
    }
    return document;
  });
}
export const filterGuides = (query: string, category: Category | 'all', language: Language, visaTopic: VisaTopic | 'all' = 'all') => searchGuides(query, category, language, visaTopic).map(hit => hit.item);
