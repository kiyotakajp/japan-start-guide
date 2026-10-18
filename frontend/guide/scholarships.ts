import { l, type ReferenceSource } from './reference-model';
import type { Localized } from './content';
import type { ActionItem } from './PlanningShared';

export const scholarshipChecked = '2026-10-18';
export const studyLevels = {
  language: l('Языковая школа', 'Language school', '日本語学校'),
  college: l('Профессиональный колледж', 'Vocational college', '専門学校'),
  undergraduate: l('Бакалавриат', 'Undergraduate', '学部'),
  graduate: l('Магистратура / докторантура', 'Master’s / doctorate', '修士・博士'),
  exchange: l('Краткосрочный обмен', 'Short-term exchange', '短期交換留学'),
};
export type StudyLevel = keyof typeof studyLevels;
export const applicationLocations = {
  abroad: l('Подаюсь из-за рубежа', 'Applying from abroad', '海外から申請'),
  japan: l('Уже учусь в Японии', 'Already studying in Japan', '日本に在学中'),
};
export type ApplicationLocation = keyof typeof applicationLocations;
export const scholarshipSources = {
  mext: { title: 'Study in Japan · MEXT', url: 'https://www.studyinjapan.go.jp/en/planning/scholarships/mext-scholarships/' },
  mextAmounts: { title: 'JASSO · MEXT stipend table', url: 'https://www.studyinjapan.go.jp/en/about/support-program.html' },
  jasso: { title: 'JASSO · Honors Scholarship', url: 'https://www.jasso.go.jp/en/ryugaku/scholarship_j/shoreihi/about.html' },
  jassoCriteria: { title: 'Study in Japan · JASSO criteria', url: 'https://www.studyinjapan.go.jp/en/planning/scholarships/jasso-scholarships/' },
  prearrival: { title: 'JASSO · Pre-arrival admission', url: 'https://www.jasso.go.jp/en/ryugaku/scholarship_j/shoreihi/yoyaku_tonichimae.html' },
  exchange: { title: 'JASSO · Student Exchange Support', url: 'https://www.jasso.go.jp/en/ryugaku/scholarship_j/ukeire.html' },
  database: { title: 'Study in Japan · Scholarship / tuition search', url: 'https://www.studyinjapan.go.jp/en/search-for-scholarships/' },
  private: { title: 'Honjo · Graduate scholarship', url: 'https://www.hisf.or.jp/en/scholarship/foreigner/' },
  privateRules: { title: 'Honjo · 2027 application guidelines (PDF)', url: 'https://www.hisf.or.jp/wp/wp-content/uploads/2026/06/2027_bosyuyoukou_foreigner_E.pdf' },
} satisfies Record<string, ReferenceSource>;
export const scholarshipIds = ['mext', 'jasso', 'prearrival', 'exchange', 'institution', 'private'] as const;
export type ScholarshipId = typeof scholarshipIds[number];
export interface Scholarship {
  id: ScholarshipId;
  title: Localized;
  kind: Localized;
  amount: Localized;
  coverage: Localized;
  who: Localized;
  apply: Localized;
  timing: Localized;
  caveat: Localized;
  detail?: Localized;
  levels: StudyLevel[];
  locations: ApplicationLocation[];
  source: ReferenceSource;
  rules?: ReferenceSource;
  task: ActionItem;
}
export const scholarships: Scholarship[] = [
  {
    id: 'mext', title: l('MEXT · государственная стипендия', 'MEXT · government scholarship', 'MEXT・国費留学'),
    kind: l('Комплексное финансирование', 'Comprehensive funding', '学費・生活費等'),
    amount: l('Учёба + выплаты + перелёт*', 'Tuition + stipend + airfare*', '学費＋奨学金＋航空券※'),
    coverage: l('Состав и сумма зависят от категории. *Перелёт — по условиям программы.', 'Coverage and amount depend on the category. *Airfare follows programme conditions.', '支給額・対象費用は区分ごと。※航空券には条件があります。'),
    who: l('Бакалавриат, колледж, исследовательская программа. Не грант на любую частную языковую школу.', 'Undergraduate, vocational or research tracks. Not funding for any private language school.', '学部・専修学校・研究留学生等。任意の民間日本語学校への助成ではありません。'),
    apply: l('Через посольство; для доступных категорий — через вуз с квотой MEXT.', 'Through an embassy; eligible categories also through a university with a MEXT quota.', '大使館推薦、または対象区分・推薦枠のある大学経由。'),
    timing: l('Сроки и возрастные границы — в наборе своего года и страны.', 'Deadlines and age cutoffs belong to your country’s annual call.', '期限・生年月日の条件は年度と国の募集要項で確認。'),
    caveat: l('Рекомендация не равна окончательному отбору. Язык и экзамены различаются по категориям.', 'Nomination is not a final award. Language and exams vary by category.', '推薦は最終採用ではありません。語学・試験は区分で異なります。'),
    detail: l('Базовые месячные выплаты в таблице JASSO: бакалавриат / профессиональный колледж — ¥117 000; исследователь без степени — ¥143 000; магистратура — ¥144 000; докторантура — ¥145 000. Для своего года сверяй сумму в положении MEXT.', 'JASSO’s base monthly table: undergraduate / vocational college ¥117,000; non-degree research ¥143,000; master’s ¥144,000; doctorate ¥145,000. Confirm your award year’s MEXT amount.', 'JASSO掲載の基本月額：学部・専修学校11.7万円、非正規研究生14.3万円、修士14.4万円、博士14.5万円。対象年度のMEXT募集要項で確認してください。'),
    levels: ['college', 'undergraduate', 'graduate'], locations: ['abroad'], source: scholarshipSources.mext, rules: scholarshipSources.mextAmounts,
    task: { key: 'track', title: l('Выбрать категорию MEXT и канал подачи', 'Choose the MEXT category and application channel', 'MEXTの区分と申請経路を選ぶ') },
  },
  {
    id: 'jasso', title: l('JASSO · после зачисления', 'JASSO · after enrolment', 'JASSO・入学後の学習奨励費'),
    kind: l('Ежемесячная поддержка', 'Monthly support', '月額の支援'),
    amount: l('¥30 000 / ¥48 000 в месяц', '¥30,000 / ¥48,000 a month', '月額3万円／4万8千円'),
    coverage: l('¥30 000 — языковые школы; ¥48 000 — высшее / профессиональное образование. 6 или 12 месяцев.', '¥30,000 for language institutes; ¥48,000 for higher/vocational education. Six or twelve months.', '日本語教育機関は3万円、高等教育機関等は4万8千円。6または12か月。'),
    who: l('Самофинансируемый студент со статусом «留学»; учитываются успеваемость и финансовые условия.', 'Privately financed students with Student status; academic and financial criteria apply.', '在留資格「留学」の私費留学生。成績・経済条件等があります。'),
    apply: l('В международный отдел своей школы. Число рекомендаций ограничено.', 'Apply through your institution’s international office. Nomination places are limited.', '在籍校の担当窓口へ。推薦人数には制限があります。'),
    timing: l('Внутренний отбор школы; выплаты по циклу апрель–март или октябрь–март.', 'Institutional selection; April–March or October–March funding cycle.', '学内選考。支給期間は4〜3月または10〜3月。'),
    caveat: l('Это не оплата всей учёбы. Совмещение с другими выплатами ограничено.', 'Not full tuition funding. Combining awards is restricted.', '学費全額の支援ではありません。併給には制限があります。'),
    detail: l('Для языковой школы нужна цель продолжить образование. Для высшего / профессионального уровня проверяется японский (например, JLPT N2 или EJU 200) либо английский CEFR B2; подготовительные и языковые курсы имеют исключение из этого языкового условия. Одного сертификата недостаточно: есть академические и финансовые критерии.', 'Language-school applicants must aim to continue education. Higher/vocational levels require qualifying Japanese (e.g. JLPT N2 or EJU 200) or CEFR B2 English; preparatory/language courses are exempt from this language condition. A certificate alone is insufficient: academic and financial criteria also apply.', '日本語学校では進学目的が必要。高等教育段階は日本語（例：JLPT N2・EJU200点）または英語CEFR B2等が必要で、準備教育・日本語教育課程はこの語学条件の対象外。成績・経済条件も別に確認が必要です。'),
    levels: ['language', 'college', 'undergraduate', 'graduate'], locations: ['japan'], source: scholarshipSources.jasso, rules: scholarshipSources.jassoCriteria,
    task: { key: 'nomination', title: l('Узнать квоту JASSO и внутренний отбор школы', 'Ask about JASSO nominations and institutional selection', 'JASSOの推薦枠と学内選考を確認する') },
  },
  {
    id: 'prearrival', title: l('JASSO · до приезда', 'JASSO · pre-arrival admission', 'JASSO・渡日前入学許可'),
    kind: l('Предварительное резервирование', 'Reservation programme', '予約制度'),
    amount: l('¥48 000 в месяц', '¥48,000 a month', '月額4万8千円'),
    coverage: l('После зачисления: апрель–март или октябрь–март. Сумма может меняться по годам.', 'After enrolment: April–March or October–March. Amounts can change annually.', '入学後、4〜3月または10〜3月。金額は年度により変更の可能性。'),
    who: l('Поступающие из-за рубежа: магистратура / докторантура, направления EJU либо англоязычные программы.', 'Pre-arrival applicants: graduate, EJU-based or eligible English-taught degree programmes.', '渡日前入学許可による大学院・EJU利用・対象の英語課程。'),
    apply: l('Через принимающее учебное заведение, не напрямую в JASSO.', 'Through the receiving institution, not directly to JASSO.', '進学先を通じて申請。JASSOへの直接申請は不可。'),
    timing: l('До приезда уточни участие конкретной программы и её внутренний срок.', 'Before arrival, confirm programme participation and its internal deadline.', '渡日前に課程の対象可否と学内期限を確認。'),
    caveat: l('Не для обычного курса языковой школы. Резервирование требует последующего оформления через школу.', 'Not a regular language-school award. Reservation still requires institutional enrolment procedures.', '一般の日本語学校コース用ではありません。予約後も進学先での手続が必要。'),
    levels: ['college', 'undergraduate', 'graduate'], locations: ['abroad'], source: scholarshipSources.prearrival,
    task: { key: 'programme', title: l('Проверить участие программы в JASSO Pre-arrival', 'Confirm participation in JASSO Pre-arrival', '進学先の渡日前予約制度への参加を確認する') },
  },
  {
    id: 'exchange', title: l('JASSO · обмен между вузами', 'JASSO · institutional exchange', 'JASSO・協定受入'),
    kind: l('Краткосрочное обучение', 'Short-term study', '短期留学'),
    amount: l('¥80 000 в месяц', '¥80,000 a month', '月額8万円'),
    coverage: l('Для поддерживаемого обмена продолжительностью от 8 дней до года.', 'For supported exchanges lasting eight days to one year.', '8日以上1年以内の対象交換留学。'),
    who: l('Студенты зарубежного вуза по соглашению с японским учреждением, с возвращением к учёбе домой.', 'Students at an overseas institution on an agreed exchange, returning to their home studies.', '海外の在籍校との協定等による留学で、終了後は在籍校へ戻る学生。'),
    apply: l('Обратись в свой вуз; заявку в JASSO подаёт японская сторона.', 'Contact your home institution; the Japanese institution applies to JASSO.', '在籍校に相談。JASSOへの申請は日本側の学校が行います。'),
    timing: l('По внутреннему календарю обмена, до начала программы.', 'Use the exchange’s internal schedule before the programme begins.', '開始前に交換留学の学内日程に従って申請。'),
    caveat: l('Не самостоятельная поездка. Другие стипендии свыше ¥80 000 в месяц исключают участие.', 'Not independent travel. Other scholarships totalling over ¥80,000/month make you ineligible.', '個人旅行は対象外。他の奨学金合計が月8万円を超える場合は対象外。'),
    levels: ['exchange'], locations: ['abroad'], source: scholarshipSources.exchange,
    task: { key: 'agreement', title: l('Проверить соглашение об обмене и финансирование JASSO', 'Confirm the exchange agreement and JASSO funding', '交換留学協定とJASSO支援の有無を確認する') },
  },
  {
    id: 'institution', title: l('Стипендии и скидки школы', 'Institutional awards and fee waivers', '学校独自の奨学金・減免'),
    kind: l('Условия конкретной школы', 'Institution-specific terms', '学校ごとの制度'),
    amount: l('По правилам программы', 'Programme-specific amount', '制度ごとに異なる'),
    coverage: l('Снижение вступительного взноса / платы за учёбу либо отдельная выплата.', 'Admission or tuition reductions, or a separate stipend.', '入学金・授業料の減免、または給付。'),
    who: l('Каталог включает разные уровни. Смотри гражданство, курс, оценки и финансовые критерии.', 'Programmes cover different levels. Check nationality, course, grades and financial criteria.', '対象課程は制度ごと。国籍・学年・成績・家計条件を確認。'),
    apply: l('Через школу по её форме. Каталог Study in Japan помогает найти варианты.', 'Use the institution’s application. The Study in Japan directory helps find options.', '学校指定の方法で申請。Study in Japanの検索から制度を探せます。'),
    timing: l('До поступления или после зачисления — зависит от конкретной программы.', 'Before admission or after enrolment, depending on the programme.', '入学前・入学後など、制度ごとに異なります。'),
    caveat: l('Скидка на учёбу — не деньги на жильё. Проверь продление и исключённые платежи.', 'A tuition discount is not housing money. Check renewal and excluded fees.', '学費減免は家賃の支援ではありません。継続条件と対象外費用を確認。'),
    levels: ['language', 'college', 'undergraduate', 'graduate', 'exchange'], locations: ['abroad', 'japan'], source: scholarshipSources.database,
    task: { key: 'fee-waiver', title: l('Запросить у школы правила скидок и полный счёт', 'Request fee-waiver rules and a full fee statement', '学校に減免条件と費用明細を確認する') },
  },
  {
    id: 'private', title: l('Частный фонд · пример Honjo', 'Private foundation · Honjo example', '民間財団・本庄の例'),
    kind: l('Магистратура / докторантура', 'Master’s / doctorate', '修士・博士'),
    amount: l('¥180 000–230 000 в месяц', '¥180,000–230,000 a month', '月額18万〜23万円'),
    coverage: l('¥230 000 на 1–2 года, ¥210 000 на 3 года, ¥180 000 на более долгую программу.', '¥230,000 for 1–2 years, ¥210,000 for 3 years, ¥180,000 for longer programmes.', '1〜2年は23万円、3年は21万円、3年超は18万円。'),
    who: l('Иностранные магистранты и докторанты; подача из-за рубежа возможна при принятии в японский вуз.', 'International graduate students; overseas applications are possible with Japanese graduate-school acceptance.', '外国人大学院生。日本の大学院への受入れが決まっていれば海外からも申請可。'),
    apply: l('Напрямую в фонд: документы, исследовательский план, видео о работе и интервью.', 'Apply directly: documents, research plan, research video and interview.', '財団に直接申請。書類・研究計画・動画・面接。'),
    timing: l('Опубликованный набор 2027: 1 сентября–31 октября 2026. Не ежегодный универсальный срок.', 'Published 2027 intake: 1 September–31 October 2026. Not a permanent annual deadline.', '公表された2027年度募集：2026年9月1日〜10月31日。恒久的な毎年の期限ではありません。'),
    caveat: l('По набору 2027: начать магистратуру к 30 годам, докторантуру к 35; интервью на японском. Есть ограничения на работу и совмещение стипендий. Полные условия — в PDF.', '2027 rules: start a master’s by age 30, a doctorate by 35; interview in Japanese. Employment and concurrent awards are restricted. Full terms are in the PDF.', '2027年度：修士は30歳まで、博士は35歳までに開始。面接は日本語。就労・併給に制限があります。全条件はPDFへ。'),
    levels: ['graduate'], locations: ['abroad', 'japan'], source: scholarshipSources.private, rules: scholarshipSources.privateRules,
    task: { key: 'foundation', title: l('Проверить полные требования Honjo к возрасту, языку и совмещению', 'Check Honjo’s age, language and award-combination rules', '本庄の年齢・語学・併給条件を確認する') },
  },
];

export function filterScholarships(level: StudyLevel | 'all', location: ApplicationLocation | 'all') {
  return scholarships.filter(s => (level === 'all' || s.levels.includes(level)) && (location === 'all' || s.locations.includes(location)));
}

// Original preparation prompts, not an institution's definitive document list.
export function scholarshipTasks(s: Scholarship): ActionItem[] {
  return [s.task,
    { key: 'deadline', title: l('Записать официальный дедлайн и внутренний срок школы', 'Record the official and institutional deadlines', '公式締切と学内締切を記録する') },
    { key: 'evidence', title: l('Подготовить требуемые оценки, языковые и финансовые подтверждения', 'Prepare the requested grade, language and financial evidence', '指定された成績・語学・経済状況の証明を準備する') },
    { key: 'application', title: l('Сверить формы, переводы и рекомендации с перечнем программы', 'Check forms, translations and references against the programme list', '様式・翻訳・推薦状を募集要項と照合する') },
    { key: 'backup-budget', title: l('Рассчитать запасной бюджет без неподтверждённой стипендии', 'Plan a fallback budget without an unconfirmed scholarship', '未確定の奨学金を含めず予備予算を作る') },
  ];
}
