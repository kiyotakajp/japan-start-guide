import { l, sources, type ReferenceSource } from './reference-model';
import { visaSources } from './visa-model';
import type { Category, Localized } from './content';
import type { VisaTopic } from './visa-taxonomy';
import { createSearchDocument, searchEntries, type SearchDocument } from './search-model';

export const planningChecked = '2026-10-15';
export const plannerIds = ['documents-helper', 'preparation-calendar', 'urgent-help', 'after-school', 'everyday-japanese', 'work-problems', 'hsp-calculator', 'scholarships', 'study-funding', 'rental-help', 'student-work', 'jlpt-calendar', 'family-life', 'arrival-apps', 'income-abroad', 'japanese-letters', 'pension-help'] as const;
export type PlannerId = typeof plannerIds[number];
export const isPlannerId = (id: string): id is PlannerId => (plannerIds as readonly string[]).includes(id);
export const plannerTitles: Record<PlannerId, Localized> = {
  'pension-help': l('Пенсия: взносы, освобождение и отсрочка', 'Pension: contributions & relief', '年金：保険料・免除・猶予'),
  'japanese-letters': l('Письма и уведомления на японском', 'Japanese letters & notices', '日本語の手紙・通知'),
  'income-abroad': l('Зарубежный доход, блог и налоги', 'Overseas income, creators & tax', '海外収入・配信と税金'),
  'arrival-apps': l('Приложения после приезда и ИИ-перевод', 'Arrival apps & AI translation', '来日後のアプリ・AI翻訳'),
  'family-life': l('Семья после переезда', 'Family after moving', '家族で暮らす準備'),
  'jlpt-calendar': l('Персональный календарь JLPT', 'Personal JLPT calendar', 'JLPT受験カレンダー'),
  'student-work': l('Подработка студента и журнал смен', 'Student jobs and shift journal', '留学生のアルバイト・勤務記録'),
  'rental-help': l('Аренда: договор и спорные ситуации', 'Renting: contracts and disputes', '賃貸契約とトラブル'),
  'study-funding': l('Финансовые документы для учёбы', 'Study funding documents', '留学の経費支弁資料'),
  scholarships: l('Стипендии и скидки на учёбу', 'Scholarships and tuition support', '奨学金・学費支援'),
  'documents-helper': l('Мои документы', 'My documents', '必要書類リスト'),
  'preparation-calendar': l('Календарь подготовки', 'Preparation calendar', '準備カレンダー'),
  'urgent-help': l('Если что-то случилось', 'When something goes wrong', '困ったとき'),
  'after-school': l('Что после языковой школы?', 'After language school', '日本語学校の次の進路'),
  'everyday-japanese': l('Японский для жизни', 'Japanese for real life', '生活の日本語'),
  'work-problems': l('Проблемы на работе', 'Problems at work', '仕事のトラブル'),
  'hsp-calculator': l('Калькулятор баллов HSP', 'HSP points calculator', '高度専門職ポイント計算'),
};
export const plannerIntros: Record<PlannerId, Localized> = {
  'pension-help': l('Зачем нужна пенсия, что делать, если трудно платить, и как заполнить официальное заявление. Отдельно для студентов и остальных.', 'Why pension matters, payment relief and official application fields. Separate guidance for students and non-students.', '年金の役割、支払が難しいときの制度、公式申請書の記入方法。学生と学生以外を分けて説明。'),
  'japanese-letters': l('Письма из мэрии, пенсионной службы, банка и иммиграции: что означают, где найти срок и как уточнить следующий шаг.', 'Letters from the municipality, pension service, bank and immigration: their meaning, deadlines and questions to ask.', '役所・年金・銀行・入管の書類。意味、期限の見方、確認の仕方を整理。'),
  'income-abroad': l('Зарплата, фриланс, стримы и донаты: как учитывать выплаты, подтверждать заработок и подготовиться к декларации в Японии.', 'Salary, freelancing, streams and tips: record payouts, document earnings and prepare for Japanese tax filing.', '給与・フリーランス・配信・投げ銭。入金の記録、収入の裏付け、日本での申告準備。'),
  'arrival-apps': l('NERV, транспорт, связь и быт: зачем нужны приложения, как их настроить и как попросить ИИ перевести и объяснить.', 'NERV, transport, communication and daily life: what apps are for, setup steps and AI translation prompts.', 'NERV・交通・連絡・暮らし。アプリの用途・設定とAIへの翻訳依頼文。'),
  'family-life': l('Супруг, ребёнок или родственник за границей: работа, налоги, страхование, документы и семейные расходы — раздельно и по шагам.', 'Spouse, child or relative overseas: work, tax, insurance, documents and household costs, separated into practical steps.', '配偶者・子ども・海外の親族。仕事・税・保険・書類・家計を分けて整理。'),
  'jlpt-calendar': l('Сессия, центр, регистрация, оплата, экзамен и результаты. Официальные даты отдельно от ориентиров; задачи в кабинет и экспорт в календарь.', 'Session, centre, registration, payment, exam and results. Official dates separated from estimates; account tasks and calendar export.', '実施回・受験地・申込・支払・試験・結果。公式日程と目安を区別し、タスク保存・カレンダー書き出し。'),
  'student-work': l('Все работодатели, смены, перерывы и базовая оплата. Недельная сводка и локальное сохранение — отдельно от проверки права на работу.', 'All employers, shifts, breaks and base pay. Weekly summaries and local saving, separate from checking work permission.', '全勤務先のシフト・休憩・基本賃金。就労資格の確認とは別に週の集計とローカル保存。'),
  'rental-help': l('Повышение аренды, депозит, ремонт и досрочный выезд: проверки договора, доказательства, сообщения на японском и план действий.', 'Rent increases, deposits, repairs and early exit: lease checks, evidence, Japanese messages and action plans.', '家賃値上げ・敷金・修理費・中途解約。契約確認、証拠、日本語の連絡文と行動プラン。'),
  'study-funding': l('Свои средства, семья или несколько источников: документы, типичные несоответствия и готовые вопросы школе. Без загрузки выписок.', 'Own funds, family or multiple sources: evidence, common inconsistencies and questions for the school. No bank uploads.', '自己資金・家族・複数の資金源。必要資料の考え方、不一致の確認、学校への質問。明細のアップロード不要。'),
  scholarships: l('MEXT, JASSO, программы школ и частные фонды: сравни покрытие, условия и порядок подачи. Сохрани план подготовки в кабинет.', 'MEXT, JASSO, institutional support and foundations: compare coverage, criteria and applications. Save preparation tasks to your account.', 'MEXT・JASSO・学校・民間財団。支援内容、条件、申請方法を比較して準備リストを保存。'),
  'documents-helper': l('Выбери свою ситуацию — получи список с пояснениями, формами и отметками готовности.', 'Choose your situation for a checklist with explanations, forms and completion marks.', '状況に合わせて、説明・公式様式・完了チェック付きのリストを作れます。'),
  'preparation-calendar': l('Разложи подготовку по датам. Сохрани дела в кабинет или перенеси план в свой календарь.', 'Turn preparation into dated steps. Add tasks to your account or export to your calendar.', '準備を日付ごとに整理。マイページへの追加やカレンダーへの書き出しができます。'),
  'urgent-help': l('Что сделать сначала, куда обратиться и как объяснить ситуацию по-японски.', 'What to do first, who to contact and how to explain in Japanese.', '最初にすること、相談先、日本語での伝え方。'),
  'after-school': l('Колледж, университет, работа или возвращение домой: сравни требования, расходы и следующие шаги.', 'College, university, work or returning home: compare requirements, costs and next steps.', '専門学校・大学・就職・帰国。条件、費用、次の準備を比較。'),
  'everyday-japanese': l('Банк, квартира, больница, школа и собеседование. Фразы с чтением, ответы и небольшая практика.', 'Bank, housing, clinic, school and interviews. Phrases, readings, sample replies and quick practice.', '銀行・住まい・病院・学校・面接。読み方、返答例、ミニ練習。'),
  'work-problems': l('Задержали зарплату, не оплачивают переработки или потерял работу: действия, документы и помощь.', 'Unpaid wages, unpaid overtime or job loss: actions, evidence and support.', '賃金未払い・サービス残業・離職。手順、必要資料、相談先。'),
  'hsp-calculator': l('Три направления, разбивка баллов и подтверждающие документы. Предварительный расчёт, не обещание статуса.', 'Three categories, points breakdown and supporting evidence. A preliminary check, not a promise of status.', '3区分の配点・内訳・証明資料。許可を保証しない予備計算です。'),
};
const plannerCategories: Record<PlannerId, Category[]> = {
  'pension-help': ['arrival', 'study', 'work', 'practical'],
  'japanese-letters': ['arrival', 'language', 'practical'],
  'income-abroad': ['arrival', 'work', 'practical'],
  'arrival-apps': ['arrival', 'language', 'practical'],
  'family-life': ['arrival', 'work', 'visa', 'practical'],
  'jlpt-calendar': ['language', 'study', 'practical'],
  'student-work': ['study', 'work', 'practical'],
  'rental-help': ['arrival', 'practical'],
  'study-funding': ['study','visa'],
  scholarships: ['study'],
  'documents-helper':['study','visa'], 'preparation-calendar':['study','visa'],
  'urgent-help':['arrival','work','practical'], 'after-school':['study','work'],
  'everyday-japanese':['language','arrival'], 'work-problems':['work','practical'],
  'hsp-calculator':['visa','work'],
};
const plannerKeywords: Record<PlannerId,string> = {
  'pension-help': 'пенсия пенсионные взносы ненкин отказаться отказ освобождение отсрочка заявление заполнить бланк образец студент пенсионный pension exemption postponement student application form sample 年金 免除 猶予 学生納付特例 申請 記入例',
  'japanese-letters': 'письмо письма уведомление уведомления конверт мэрия налоги страховка медстраховка пенсия ненкин банк иммиграция квитанция срок дедлайн доставка задолженность letter notice notification envelope city tax insurance pension bank immigration redelivery 納付書 納税通知書 督促状 医療費通知 不在連絡票 お客さま情報 資料提出通知書 納期限',
  'income-abroad': 'налоги налог зарубежная зарплата иностранный доход фриланс блог блогер стрим стример донаты донат пожертвование монетизация youtube twitch adsense подтверждение заработка декларация 200000 резидентство tax foreign salary remote work creator income donations tips freelance evidence 確定申告 海外 給与 所得税 贈与税 投げ銭 配信',
  'arrival-apps': 'приложения телефон скачать настроить переводчик перевод ии искусственный интеллект землетрясение мусор nerv safety tips navitime chatgpt google translate line suica pasmo paypay go threer apps translation ai setup disaster garbage アプリ 翻訳 防災 ごみ さんあ〜る',
  'family-life': 'семья супруг супруга ребенок ребёнок дети родители родственник иждивение налог вычет пособие сад школа страхование пенсия бюджет扶養 family spouse child overseas dependent tax allowance childcare insurance pension household 家族 配偶者 子ども 親族 扶養 控除 保険 年金 児童手当',
  'jlpt-calendar': 'jlpt n1 n2 n3 n4 n5 экзамен японский даты регистрация оплата календарь сессия results exam calendar registration 日本語能力試験 申込 日程 受験 カレンダー',
  'student-work': 'подработка студент смена смены журнал часы перерыв работодатель зарплата 28 part-time student shift journal hours employer pay break アルバイト 留学 勤務 時間 休憩',
  'rental-help': 'аренда жилье квартира договор депозит залог удержание ремонт повреждения досрочный выезд повышение цены rental rent lease deposit repairs housing early exit 家賃 敷金 修繕 解約 退去 賃貸',
  'study-funding': 'финансовые документы финансирование спонсор родители выписка остаток доход родство coe sponsor financial bank balance income family funding 経費支弁 残高 収入 親族',
  scholarships: 'стипендия стипендии грант гранты скидки финансирование учеба обучение mext jasso honjo scholarship scholarships tuition grant funding 奨学金 学費 減免',
  'documents-helper':'документы forms checklist 書類',
  'preparation-calendar':'даты сроки дедлайн schedule dates 予定 締切',
  'urgent-help':'потерял паспорт заболел emergency lost passport 紛失 緊急',
  'after-school':'после школы выпуск университет колледж возвращение college university graduation 帰国 専門学校 卒業',
  'everyday-japanese':'японский фразы диалоги банк квартира больница школа собеседование japanese phrases interview clinic bank 病院 銀行 面接',
  'work-problems':'зарплата невыплата переработки увольнение безработица пособие overtime unpaid wages unemployment 失業 残業 給与',
  'hsp-calculator':'hsp баллы высококвалифицированный специалист доход образование высшее points highly skilled professional income education 高度専門職 ポイント 年収 学歴',
};
const plannerSearchDocuments = new Map<PlannerId, SearchDocument>();
export function searchPlannerIds(query: string, category: Category | 'all', visaTopic: VisaTopic | 'all' = 'all') {
  const eligible = plannerIds.filter(id => (category === 'all' || plannerCategories[id].includes(category)) && !(id === 'hsp-calculator' && category === 'visa' && !['all','work','permanent','documents'].includes(visaTopic)) && !(id === 'study-funding' && category === 'visa' && !['all','study','documents','procedures'].includes(visaTopic)) && !(id === 'family-life' && category === 'visa' && !['all','family','documents','procedures'].includes(visaTopic)));
  return searchEntries(query, eligible, id => {
    let document = plannerSearchDocuments.get(id);
    if (!document) {
      document = createSearchDocument(Object.values(plannerTitles[id]).join(' '), [plannerKeywords[id], ...Object.values(plannerTitles[id]), ...Object.values(plannerIntros[id])].join(' '), 'tools', id);
      plannerSearchDocuments.set(id, document);
    }
    return document;
  });
}
export const filterPlannerIds = (query: string, category: Category | 'all', visaTopic: VisaTopic | 'all' = 'all') => searchPlannerIds(query, category, visaTopic).map(hit => hit.item);
export const documentCases = {
  admission: l('Поступаю в учебное заведение', 'Applying to a school', '学校への出願'),
  'student-coe': l('Готовлю COE для учёбы', 'Student COE', '留学のCOE申請'),
  'student-visa': l('Получаю учебную визу после COE', 'Student visa after COE', 'COE取得後の留学ビザ'),
  renewal: l('Продлеваю статус «留学»', 'Extending Student status', '留学の在留期間更新'),
  'work-coe': l('COE для работы: 技人国', 'Work COE: engineer / humanities', '技術・人文知識・国際業務のCOE'),
  'family-coe': l('COE для семьи: 家族滞在', 'Dependent family COE', '家族滞在のCOE'),
};
export type DocumentCase = keyof typeof documentCases;
export type Funding = 'self' | 'sponsor' | 'scholarship';
export const fundingLabels: Record<Funding, Localized> = { self: l('Свои средства', 'Self-funded', '自己資金'), sponsor: l('Спонсор / семья', 'Sponsor / family', '家族等の経費支弁'), scholarship: l('Стипендия', 'Scholarship', '奨学金') };
export interface DocumentItem { key: string; title: Localized; note: Localized }
const item = (key: string, title: Localized, note: Localized): DocumentItem => ({ key, title, note });
const passport = item('passport', l('Паспорт и совпадение имени', 'Passport and consistent name', '旅券と氏名の一致'), l('Сверь латинское написание имени и дату рождения во всех анкетах. Копию подготовь по инструкции принимающей стороны.', 'Match the Latin spelling and birth date across forms. Prepare a copy as instructed by the receiving institution.', '各書類のローマ字氏名と生年月日を一致させ、提出先の指定に従って写しを用意。'));
const photo = item('photo', l('Фото по требованиям процедуры', 'Photo for the procedure', '手続に合う写真'), l('Виза и документы ISA могут требовать разные размеры. Бери размер, давность и число фото из конкретной формы, а не из старого образца.', 'Visa and ISA photo specifications can differ. Use the size, recency and count required by the exact form.', 'ビザと入管申請では規格が異なる場合があります。使用する様式のサイズ・撮影時期・枚数に従ってください。'));
const translation = item('translations', l('Переводы и комплектность', 'Translations and completeness', '翻訳と不足書類の確認'), l('Уточни язык перевода и требования к заверению. Сохрани копию отправленного пакета; не заказывай апостиль без требования получателя.', 'Confirm translation and certification requirements. Keep a copy of the submitted packet; do not order an apostille unless required.', '翻訳言語・証明の要否を確認し、提出書類の控えを保存。提出先が求めないアポスティーユは先に手配しないでください。'));
const school = item('school-form', l('Анкета и документы школы', 'School application and records', '学校の申請書と資料'), l('Используй бланк своей программы. Образование, даты учёбы, мотивация и языковой уровень должны соответствовать подтверждающим документам.', 'Use your programme’s form. Education, study dates, motivation and language level should match the supporting records.', '志望課程の様式を使い、学歴・在学期間・志望理由・語学力を証明資料と一致させてください。'));
const finance: Record<Funding, DocumentItem> = {
  self: item('funding-self', l('Подтверждение своих средств', 'Evidence of your funds', '自己資金の証明'), l('Подготовь банковскую справку и подтверждение источника средств, если их требует твой список. Единой суммы для всех программ здесь нет.', 'Prepare bank evidence and source-of-funds records if requested. There is no single amount for every programme.', '指定に応じて残高や資金源の資料を準備。全課程共通の必要額をこのツールでは設定しません。')),
  sponsor: item('funding-sponsor', l('Документы спонсора', 'Sponsor documents', '経費支弁者の資料'), l('Уточни необходимость письма о финансировании, подтверждения родства, дохода и банковского остатка. Период и сумма должны соответствовать плану учёбы.', 'Check whether a support letter, relationship, income and bank evidence are needed. Coverage should match the study plan.', '経費支弁書、続柄、収入、残高の資料が必要か確認。支弁期間・金額を留学計画に合わせます。')),
  scholarship: item('funding-scholarship', l('Подтверждение стипендии', 'Scholarship award', '奨学金の証明'), l('Нужно письмо с суммой и периодом выплат. Отдельно посчитай расходы, которые стипендия не покрывает.', 'Obtain the award letter with amount and duration. Budget separately for costs the scholarship does not cover.', '支給額・期間が分かる通知を用意し、対象外の費用は別に計算します。')),
};
export const documentNotes: Record<DocumentCase, Localized> = {
  admission: l('Это подготовка к поступлению, не заявление на визу. Точный пакет и дедлайн задаёт выбранная программа.', 'This is school admission, not a visa application. Your programme sets the final documents and deadline.', '学校出願の準備であり、ビザ申請ではありません。提出物と期限は志望課程が定めます。'),
  'student-coe': l('COE обычно оформляется через школу в Японии. Набор подтверждений зависит от учреждения и ситуации; выдача COE не гарантирует визу.', 'A school in Japan commonly coordinates the COE. Evidence varies by institution and case; COE does not guarantee a visa.', '通常は日本の学校と連携してCOEを申請します。学校区分や事情で資料が異なり、COEはビザ発給の保証ではありません。'),
  'student-visa': l('Это консульский этап после COE, а не повторная подача COE. Для граждан РФ, стран СНГ и Грузии MOFA указывает две анкеты и два фото. Проверь правила своего консульства.', 'This is the consular stage after COE. MOFA specifies two forms and photos for Russian, CIS and Georgian nationals. Check your consulate’s rules.', 'COE取得後の在外公館での手続です。ロシア・CIS諸国・ジョージア国籍はMOFA上、申請書・写真各2点。担当公館の案内も確認してください。'),
  renewal: l('Продление срока пребывания в Японии, не получение новой въездной визы. Ни отметки здесь, ни сохранение в кабинет не являются подачей в ISA.', 'This extends residence in Japan, not an entry visa. Checking or saving items here does not file an ISA application.', '日本での在留期間更新であり入国ビザの新規申請ではありません。このサイトでのチェック・保存は入管への申請にはなりません。'),
  'work-coe': l('Только COE для 技術・人文知識・国際業務. Для 特定技能, бизнеса или смены статуса нужен другой пакет. Работодатель уточняет свою категорию и документы.', 'Only the Engineer / Humanities / International Services COE. SSW, business and status changes need other lists. The employer confirms its category and evidence.', '技術・人文知識・国際業務のCOE用です。特定技能・経営管理・資格変更は別の書類。勤務先が企業区分と資料を確認します。'),
  'family-coe': l('Для зависимого супруга или ребёнка по 家族滞在, если статус принимающего допускает этот путь. Не для родителей и не для статуса супруга гражданина Японии.', 'For a dependent spouse or child where the sponsor’s status allows it. Not for parents or the spouse-of-Japanese-national status.', '扶養者の在留資格が対象となる配偶者・子の家族滞在用。親や日本人の配偶者等の申請には使えません。'),
};
export const documentSources: Record<DocumentCase, ReferenceSource[]> = {
  admission: [sources.schools, sources.universities],
  'student-coe': [{ title: 'ISA · 留学 · Forms / lists', url: 'https://www.moj.go.jp/isa/applications/status/student.html' }, visaSources.coe],
  'student-visa': [visaSources.student, visaSources.forms],
  renewal: [{ title: 'ISA · 留学 · Forms / lists', url: 'https://www.moj.go.jp/isa/applications/status/student.html' }, visaSources.extension],
  'work-coe': [visaSources.engineer, visaSources.coe],
  'family-coe': [{ title: 'ISA · 家族滞在 · Forms / lists', url: 'https://www.moj.go.jp/isa/applications/status/dependent.html' }, visaSources.dependent],
};
export function documentList(kind: DocumentCase, funding: Funding): DocumentItem[] {
  const application = item('coe-form', l('Заявление COE и часть принимающей стороны', 'COE form and host sections', 'COE申請書と受入側の記入欄'), l('Скачай форму для выбранного статуса из официальной страницы ниже. Согласуй, кто заполняет и подаёт каждую часть.', 'Use the form for your status from the official page below. Agree who completes and files each part.', '下の公式ページから該当資格の様式を取得し、各欄の記入者・提出者を確認します。'));
  if (kind === 'student-visa') return [passport, item('visa-form', l('Визовая анкета', 'Visa application form', '査証申請書'), l('Заполни актуальный бланк, подпиши и сверь данные с COE. Число экземпляров зависит от гражданства.', 'Use the current form, sign it and match it to the COE. Number of copies depends on nationality.', '最新様式に記入・署名しCOEと照合。枚数は国籍によって異なります。')), photo, item('coe', l('Выданный COE', 'Issued COE', '交付済みCOE'), l('MOFA допускает оригинал, копию или предъявление / распечатку электронного COE. Проверь его применимость и срок перед подачей.', 'MOFA accepts the original, a copy, or presentation / printout of an electronic COE. Check applicability and validity before filing.', 'MOFAは原本・写し・電子COEの提示または印刷を認めています。申請前に適用と有効期間を確認。')), item('consulate', l('Дополнения своего консульства', 'Consulate-specific additions', '担当公館の追加資料'), l('Уточни юрисдикцию, запись, способ подачи и дополнительные документы по гражданству. COE не отменяет консульскую проверку.', 'Check jurisdiction, appointments, submission method and nationality-specific additions. COE does not remove consular review.', '管轄、予約、提出方法、国籍別追加資料を確認。COEがあっても公館の審査があります。'))];
  if (kind === 'renewal') return [passport, item('residence-card', l('Карта резидента', 'Residence card', '在留カード'), l('Сверь текущий статус, адрес и дату окончания срока пребывания. Подготовь предъявление по выбранному способу подачи.', 'Check status, address and residence expiry. Prepare presentation as required by your filing method.', '資格・住所・在留期限を確認し、申請方法に従って提示準備。')), photo, item('renewal-form', l('Заявление на продление', 'Extension application', '在留期間更新許可申請書'), l('Понадобится форма продления и, где предусмотрено, часть учебного заведения. Начни со своего студенческого отдела.', 'Use the extension form and school sections where required. Start with your student office.', '更新用様式と必要な所属機関欄を準備。まず学校の留学生窓口へ。')), item('enrolment', l('Учёба, посещаемость и финансирование', 'Enrolment, attendance and funding', '在学・出席・経費支弁'), l('Согласуй со школой справки о зачислении, оценках, посещаемости и средствах. Перечень зависит от категории школы и истории обучения; это не универсально обязательный набор.', 'Agree enrolment, grades, attendance and funding evidence with the school. The list varies by school category and study history, not a universal mandatory packet.', '在学・成績・出席・経費の資料を学校と確認。学校区分や在学歴で異なるため、一律必須の一覧ではありません。')), translation];
  if (kind === 'work-coe') return [passport, application, photo, item('contract', l('Должность и условия найма', 'Role and employment terms', '業務内容と雇用条件'), l('Согласуй с HR описание обязанностей, срок договора и оплату. Название вакансии само по себе не подтверждает соответствие статусу.', 'Confirm duties, contract term and pay with HR. A job title alone does not establish status eligibility.', '職務・契約期間・報酬を人事と確認。職名だけでは資格への該当性は判断できません。')), item('qualifications', l('Образование / опыт и документы компании', 'Qualifications and employer evidence', '学歴・職歴と会社資料'), l('Составь с HR список доказательств квалификации и документов работодателя для его категории ISA. Не все компании подают одинаковый пакет.', 'Build the qualifications and employer-evidence list with HR for the company’s ISA category. Requirements are not identical for every company.', '入管上の企業区分に応じた学歴・職歴・会社資料を人事と整理。企業ごとに提出物は異なります。')), translation];
  if (kind === 'family-coe') return [passport, application, photo, item('relationship', l('Семейная связь', 'Family relationship', '家族関係'), l('Подготовь документ о браке или рождении для соответствующей связи и перевод по правилам ISA.', 'Prepare marriage or birth evidence for the relevant relationship and a translation under ISA instructions.', '続柄に応じた婚姻・出生証明と入管指定の翻訳を用意。')), item('supporter', l('Статус и содержание со стороны принимающего', 'Sponsor status and support', '扶養者の在留資格と扶養能力'), l('Проверь подходящий статус принимающего, подтверждение занятости / средств и документы о его пребывании. Родство само по себе не гарантирует разрешение.', 'Check sponsor eligibility, employment / funds and residence evidence. Relationship alone does not guarantee permission.', '扶養者の対象資格、在職・資金、在留資料を確認。続柄だけで許可が保証されるわけではありません。')), translation];
  return [passport, ...(kind === 'student-coe' ? [application] : []), school, photo, item('education', l('Образование и языковая подготовка', 'Education and language preparation', '学歴と語学準備'), l('Подготовь диплом / аттестат, оценки и подтверждение языка только в объёме требований программы. Экзамены и допустимые подтверждения зависят от школы.', 'Prepare graduation, grades and language evidence as required by the programme. Exams and accepted evidence vary by school.', '課程の要件に応じた卒業・成績・語学資料を準備。試験や認められる証明は学校ごとに異なります。')), finance[funding], translation];
}
