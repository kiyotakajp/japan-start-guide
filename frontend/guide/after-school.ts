import { l, type ReferenceSource } from './reference-model';
import type { Localized } from './content';
import type { ActionItem } from './PlanningShared';

export const educationSources = {
  college: { title: 'JASSO · Specialized training colleges', url: 'https://www.studyinjapan.go.jp/en/planning/learn-about-schools/vocational-schools/' },
  university: { title: 'JASSO · Universities', url: 'https://www.studyinjapan.go.jp/en/planning/learn-about-schools/universities/' },
  fees: { title: 'JASSO · Academic fees', url: 'https://www.studyinjapan.go.jp/en/planning/academic-fees/' },
  living: { title: 'JASSO · Living costs', url: 'https://www.studyinjapan.go.jp/en/life/cost-of-living/' },
  work: { title: 'ISA · 技術・人文知識・国際業務', url: 'https://www.moj.go.jp/isa/applications/status/gijinkoku.html' },
  jobHunt: { title: 'ISA · 継続就職活動', url: 'https://www.moj.go.jp/isa/applications/status/designatedactivities14.html' },
};
export interface SchoolPath {
  id: 'college' | 'university' | 'work' | 'home';
  title: Localized; fit: Localized; duration: Localized; entry: Localized; cost: Localized; limit: Localized;
  steps: Localized[]; tasks: ActionItem[]; related: string; sources: ReferenceSource[];
}
const task = (key: string, ru: string, en: string, jp: string): ActionItem => ({ key, title: l(ru, en, jp) });
export const schoolPaths: SchoolPath[] = [
  {
    id: 'college', title: l('Профессиональный колледж', 'Vocational college', '専門学校'),
    fit: l('Хочешь освоить конкретную профессию через практику.', 'For practical training in a specific profession.', '実践的に専門分野を学びたい人。'),
    duration: l('専門士: от 2 лет; 高度専門士: от 4 лет.', 'Diploma: at least 2 years; advanced diploma: at least 4.', '専門士は2年以上、高度専門士は4年以上。'),
    entry: l('Обычно 12 лет образования или признанный эквивалент. Для японского есть несколько допустимых подтверждений: N1/N2 — не единственный вариант. Школа проводит свой отбор.', 'Normally 12 years of education or an accepted equivalent. N1/N2 is one of several Japanese-language qualification routes. Schools run their own selection.', '原則12年の教育または同等の資格。日本語の証明方法は複数あり、N1・N2だけではありません。学校ごとに選考があります。'),
    cost: l('Около ¥1,300,000 за первый год: вступительный взнос и обучение в среднем по JASSO. Жизнь, материалы и практика — отдельно.', 'About ¥1,300,000 for first-year admission and tuition, a JASSO average. Living, materials and practical fees are extra.', '初年度の入学金・授業料は平均約130万円（JASSO）。生活費、教材・実習費は別。'),
    limit: l('Проверь аккредитацию и присвоение 専門士. Диплом не разрешает любую работу: специальность и обязанности должны соответствовать условиям выбранного статуса.', 'Check accreditation and the diploma awarded. A diploma does not permit any job: study and duties must meet the chosen residence-status rules.', '認可と専門士の付与を確認。卒業だけでどんな仕事でもできるわけではなく、専攻・業務と在留資格の条件を確認。'),
    steps: [
      l('Выбери профессию, затем 2–3 программы. Сравни практические занятия, оборудование, стажировки и конкретные результаты трудоустройства иностранцев.', 'Choose a profession, then shortlist 2–3 courses. Compare practical classes, facilities, placements and international graduate outcomes.', '職種を決めて2〜3課程を比較。実習、設備、インターン、留学生の就職実績を見る。'),
      l('Составь календарь: open campus, экзамен, интервью, подача, первый платёж. Собери аттестат, оценки, посещаемость языковой школы, подтверждение языка и финансирования.', 'Schedule open campus, exams, interview, application and first payment. Prepare education records, language-school attendance, language evidence and funding.', 'オープンキャンパス、試験、面接、出願、初回納付日を整理。卒業・成績・出席・日本語力・経費支弁の資料を準備。'),
      l('До оплаты проверь условия возврата, полный счёт за программу и какой рабочий статус подходит будущей профессии. Расходы не планируй только за счёт подработки.', 'Before paying, check refund terms, total course cost and the work status relevant to your intended profession. Do not fund the plan solely with part-time earnings.', '支払い前に返金条件、修了までの費用、希望職種の在留資格を確認。アルバイトだけを資金源にしない。'),
    ],
    tasks: [task('courses','Сравнить 2–3 программы и диплом','Compare 2–3 courses and diploma','2〜3課程と称号を比較'),task('admission','Записать требования и дедлайны','Record entry criteria and deadlines','出願条件と締切を整理'),task('funding','Посчитать полный бюджет учёбы','Budget the entire course','修了までの予算を計算'),task('status','Проверить статус для будущей работы','Check future work-status eligibility','就職時の在留資格を確認')],
    related: 'admission', sources: [educationSources.college, educationSources.fees, educationSources.work],
  },
  {
    id: 'university', title: l('Университет', 'University', '大学'),
    fit: l('Нужна степень бакалавра и более широкая академическая база.', 'For a bachelor’s degree and a broad academic foundation.', '学士号と幅広い学問の基礎を得たい人。'),
    duration: l('Обычно 4 года; медицина, стоматология и некоторые другие программы — 6 лет.', 'Usually 4 years; medicine, dentistry and some other courses take 6.', '通常4年。医学・歯学など一部は6年。'),
    entry: l('12 лет образования или допустимая альтернативная квалификация. EJU, английский, интервью и внутренние экзамены зависят от факультета. Англоязычные программы имеют отдельные требования.', '12 years of education or another accepted qualification. EJU, English, interviews and school exams depend on the faculty. English-taught degrees have separate requirements.', '12年の教育または認められる別の資格。EJU、英語、面接、独自試験は学部によって異なります。英語学位課程は別条件。'),
    cost: l('Первый год в среднем: национальный вуз ≈ ¥820,000, муниципальный ≈ ¥910,000, частный ≈ ¥1,300,000. Для частных медицинских направлений этот ориентир не подходит.', 'Average first year: national ≈ ¥820,000; local public ≈ ¥910,000; private ≈ ¥1,300,000, excluding private medical-related courses.', '初年度平均：国立約82万円、公立約91万円、私立約130万円。私立の医・歯・薬学系は除きます。'),
    limit: l('JLPT не заменяет EJU или предметные экзамены. Поступление, стипендия и последующее трудоустройство — три разных отбора.', 'JLPT does not replace EJU or subject exams. Admission, scholarships and later hiring are separate selection processes.', 'JLPTはEJUや科目試験の代わりにはなりません。入学、奨学金、就職はそれぞれ別の選考です。'),
    steps: [
      l('Начни с факультета и языка обучения, а не только названия вуза. Проверь признание своего образования, обязательные предметы и допустимые экзаменационные сессии.', 'Start with faculty and teaching language, not just a university name. Check recognition of your education, required subjects and accepted exam sessions.', '大学名より学部と言語から選ぶ。出願資格、必要科目、有効な試験回を確認。'),
      l('Отдельно запланируй регистрацию на EJU и языковые экзамены: их сроки могут быть раньше подачи в вуз. Подготовь эссе, рекомендации и переводы, если они требуются.', 'Plan EJU and language-test registration separately; these deadlines may precede university applications. Prepare essays, references and translations if required.', 'EJU・語学試験の申込は大学出願と別に管理。必要に応じ志望理由書、推薦状、翻訳を準備。'),
      l('Посчитай все годы, ежегодные платежи и жильё. Стипендию включай в гарантированное финансирование только после подтверждения. Для поступления после 11 классов сначала выясни допустимый путь.', 'Budget all years, yearly fees and housing. Count a scholarship as secured only once confirmed. With 11 school years, establish the accepted admission route first.', '全学年の納付と住居費を計算。奨学金は採用確定後に確実な資金として扱う。11年課程の場合は先に出願資格を確認。'),
    ],
    tasks: [task('faculty','Выбрать факультеты и язык обучения','Choose faculties and teaching language','学部・授業言語を選ぶ'),task('exams','Записать экзамены и сроки регистрации','List exams and registration dates','試験と申込日を整理'),task('records','Подготовить документы об образовании','Prepare academic records','学歴書類を準備'),task('funding','Посчитать обучение и жизнь на все годы','Budget tuition and living for all years','全学年の学費・生活費を計算')],
    related: 'eju', sources: [educationSources.university, educationSources.fees],
  },
  {
    id: 'work', title: l('Работа', 'Employment', '就職'),
    fit: l('Уже есть подходящее образование или опыт и цель по профессии.', 'For those with relevant qualifications or experience and a career goal.', '関連する学歴・経験があり、目指す職種が決まっている人。'),
    duration: l('Срок поиска и рассмотрения заявления индивидуален; начни до выпуска.', 'Search and application processing vary; start before graduation.', '就職活動・審査の期間は個別。卒業前から準備。'),
    entry: l('Нужны подходящие обязанности, работодатель и основание для рабочего статуса. Например, 技人国 учитывает профильное образование или установленный опыт; одного сертификата языковой школы недостаточно.', 'You need suitable duties, an employer and eligibility for a work status. Engineer/humanities status considers relevant qualifications or qualifying experience; a language-school certificate alone is insufficient.', '業務内容、雇用先、就労資格の要件が必要。技人国では関連学歴や所定の経験等が問われ、日本語学校の修了証だけでは足りません。'),
    cost: l('Обучение не обязательно, но нужны деньги на жизнь до первой зарплаты, документы, переезд и сборы за процедуру. Оффер ещё не означает поступление денег.', 'Tuition may not be needed, but budget living until first payday, documents, relocation and procedure fees. An offer is not money received.', '学費が不要でも、初回給与までの生活費、書類、引越し、手数料が必要。内定だけでは入金されません。'),
    limit: l('Нельзя начать полную занятость только по студенческому разрешению на подработку. Продолжение поиска после языковой школы не автоматическое: специальный путь касается выпускников зарубежного вуза и отвечающих условиям школ.', 'Student part-time permission does not authorize full-time employment. Post-language-school job hunting is not automatic; a special route covers overseas university graduates from qualifying schools.', '留学のアルバイト許可でフルタイム就労はできません。卒業後の就職活動は自動的に認められず、海外大卒者・所定条件の学校向けの制度があります。'),
    steps: [
      l('Сопоставь диплом, опыт и предполагаемые обязанности с конкретным рабочим статусом. Для 特定技能 действуют свои отрасли и экзамены: это не тот же путь, что 技人国.', 'Match qualifications, experience and duties to a specific work status. Specified Skilled Worker has its own sectors and tests; it is not the same as engineer/humanities status.', '学歴・経験・業務を在留資格と照合。特定技能には別の分野・試験があり、技人国とは異なります。'),
      l('Собери 履歴書, 職務経歴書 и портфолио, если нужно. В оффере проверь оклад, фиксированные переработки, испытательный срок, обязанности и поддержку документов.', 'Prepare a resume, work history and portfolio where needed. Check base pay, fixed overtime, probation, duties and application support in the offer.', '履歴書、職務経歴書、必要なら作品集を準備。基本給、固定残業、試用期間、業務、申請支援を確認。'),
      l('Согласуй дату начала работы с получением нужного разрешения. Если оффера нет к выпуску, до окончания учёбы обсуди со школой и ISA законный следующий шаг, а не продолжай подработку по инерции.', 'Align the start date with the necessary permission. If no offer is secured, discuss lawful next steps with the school and ISA before graduation; do not just carry on student work.', '許可取得に合わせ入社日を決める。内定がなければ卒業前に学校・入管と次の適法な手続を確認し、留学のアルバイトをそのまま続けない。'),
    ],
    tasks: [task('eligibility','Проверить образование, опыт и рабочий статус','Check qualifications and work status','学歴・経験・就労資格を確認'),task('resume','Подготовить резюме и опыт работы','Prepare resume and work history','履歴書・職務経歴書を準備'),task('offer','Проверить письменные условия оффера','Review written offer terms','書面の雇用条件を確認'),task('transition','Согласовать разрешение и дату начала','Align permission and start date','許可と就業開始日を調整')],
    related: 'resume', sources: [educationSources.work, educationSources.jobHunt],
  },
  {
    id: 'home', title: l('Вернуться домой', 'Return home', '帰国'),
    fit: l('Хочешь использовать японский дома, продолжить учёбу или пересмотреть план.', 'Use Japanese at home, continue education or reconsider the plan.', '母国で日本語を生かす、進学する、計画を見直す人。'),
    duration: l('Обратный отсчёт от вылета и договорных сроков уведомления.', 'Work backwards from departure and contract notice periods.', '出発日と契約の解約予告期間から逆算。'),
    entry: l('Собери документы об окончании и результатах обучения. Различай окончательный отъезд и временную поездку с возвращением в Японию.', 'Collect graduation and academic records. Distinguish a final departure from a temporary trip back to Japan.', '修了・成績証明を取得。完全帰国と日本に戻る一時帰国を区別。'),
    cost: l('Билет, багаж, завершение аренды, уборка, остатки счетов и налогов. Возврат депозита или пенсионная выплата могут прийти позже: не считай их деньгами на вылет.', 'Flight, baggage, lease settlement, cleaning, outstanding bills and taxes. Deposits or pension refunds may arrive later; do not rely on them for departure costs.', '航空券、荷物、退去精算、清掃、未払い料金・税金。敷金等の返金は後日になるため出国資金と分ける。'),
    limit: l('Отъезд не отменяет долги и налоговые обязанности. При окончательном выезде и при выезде с повторным въездом процедуры различаются.', 'Departure does not erase debts or tax obligations. Final departure and re-entry involve different procedures.', '出国しても債務や納税義務は消えません。完全帰国と再入国では手続が異なります。'),
    steps: [
      l('Поставь даты расторжения аренды, связи и коммунальных услуг. Зафиксируй состояние квартиры и окончательные начисления; оставь рабочий контакт для расчётов.', 'Schedule lease, phone and utility termination. Record apartment condition and final bills; leave a usable contact for settlement.', '住居・通信・公共料金の解約日を決める。部屋の状態と最終請求を記録し、精算用の連絡先を残す。'),
      l('Проверь выездные процедуры муниципалитета, страховку и налоги. Если обязательства останутся после выезда, заранее реши вопрос налогового представителя.', 'Check municipal departure procedures, insurance and taxes. If obligations remain after departure, arrange a tax representative where required.', '転出、保険、税金の手続を確認。出国後も申告等が残る場合は納税管理人の要否を整理。'),
      l('Получить справки и рекомендации проще до выпуска. Сохрани учебные результаты, рабочие контакты и план следующего шага: возвращение — полноценный вариант, а не провал.', 'Certificates and references are easier to obtain before leaving. Keep academic results, professional contacts and a next-step plan. Returning is a valid choice, not failure.', '証明書や推薦状は出発前に取得。学習成果と連絡先、次の計画を残す。帰国も一つの有効な進路。'),
    ],
    tasks: [task('records','Получить справки об учёбе','Get academic certificates','学習の証明書を取得'),task('contracts','Запланировать расторжение договоров','Schedule contract termination','契約解約を予定'),task('municipality','Проверить муниципальные и налоговые процедуры','Check municipal and tax procedures','転出・税務手続を確認'),task('departure','Подготовить билет и окончательные расчёты','Prepare travel and final settlement','航空券と最終精算を準備')],
    related: 'leaving-japan', sources: [{title:'NTA · Leaving Japan',url:'https://www.nta.go.jp/english/taxes/individual/12004.htm'}],
  },
];
