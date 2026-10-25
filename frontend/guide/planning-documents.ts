import { l } from './reference-model';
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
