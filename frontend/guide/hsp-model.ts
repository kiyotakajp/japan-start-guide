import { l, type ReferenceSource } from './reference-model';
import type { Localized } from './content';

export const hspChecked = '2026-10-16';
export const hspSources: ReferenceSource[] = [
  { title: 'e-Gov · HSP, Article 1 / 第1条', url: 'https://laws.e-gov.go.jp/law/426M60000010037' },
  { title: 'ISA · Points tables & bonus lists', url: 'https://www.moj.go.jp/isa/applications/resources/newimmiact_3_evaluate_index.html' },
  { title: 'ISA · HSP Q&A', url: 'https://www.moj.go.jp/isa/applications/resources/newimmiact_3_qa.html' },
  { title: 'ISA · Applications & supporting documents', url: 'https://www.moj.go.jp/isa/applications/status/designatedactivities02_00004.html' },
];
export const hspBusinessSource = { title: 'ISA · Business management requirements', url: 'https://www.moj.go.jp/isa/applications/resources/10_00237.html' };
export const hspTracks = {
  academic: l('Исследования · 1号イ', 'Research · (i)(a)', '学術研究 · 1号イ'),
  professional: l('Специалисты · 1号ロ', 'Specialist / technical · (i)(b)', '専門・技術 · 1号ロ'),
  business: l('Управление · 1号ハ', 'Business management · (i)(c)', '経営・管理 · 1号ハ'),
};
export type HspTrack = keyof typeof hspTracks;
export const hspTrackNotes: Record<HspTrack, Localized> = {
  academic: l('Исследования, руководство исследованиями или преподавание по договору с организацией в Японии. Не любая работа в университете относится к этому направлению.', 'Research, research guidance or education under a contract with an organisation in Japan. Not every university job belongs here.', '日本の機関との契約に基づく研究・研究指導・教育。大学で働く全ての職種が対象とは限りません。'),
  professional: l('Работа, требующая специальных знаний или навыков в естественных или гуманитарных науках, по договору с организацией в Японии.', 'Work requiring specialised natural-science or humanities knowledge or skills under a contract with an organisation in Japan.', '日本の機関との契約に基づき、自然科学・人文科学の専門知識や技術を要する業務。'),
  business: l('Управление организацией в Японии. Должность, характер бизнеса и применимые требования «経営・管理» проверяются отдельно от баллов.', 'Operating or managing an organisation in Japan. Role, business and applicable Business Manager requirements are assessed separately from points.', '日本の機関の経営・管理。役職、事業内容、適用される「経営・管理」の要件は点数とは別に確認が必要です。'),
};
export const hspEducation = {
  none: l('Нет подходящего диплома', 'No qualifying qualification', '対象となる学歴なし'),
  bachelor: l('Бакалавр или признанный эквивалент', 'Bachelor or recognised equivalent', '大学卒業・同等以上'),
  master: l('Магистр / профессиональная степень', 'Master / professional degree', '修士・専門職学位'),
  doctorate: l('Докторская степень (не профессиональная)', 'Doctorate (not a professional degree)', '博士（専門職学位を除く）'),
  mba: l('Профессиональная степень MBA / MOT', 'Professional MBA / MOT degree', '経営管理の専門職学位 MBA・MOT'),
};
export const hspJapanese = {
  none: l('Нет подтверждённого основания', 'No qualifying evidence', '該当する証明なし'),
  n2: l('JLPT N2 / BJT 400–479', 'JLPT N2 / BJT 400–479', 'JLPT N2・BJT 400～479'),
  n1: l('JLPT N1 / BJT 480+', 'JLPT N1 / BJT 480+', 'JLPT N1・BJT 480以上'),
  major: l('Японский — специальность зарубежного вуза', 'Japanese major at an overseas university', '外国大学の日本語専攻卒業'),
};
export const hspInnovation = {
  none: l('Нет / пока не подтверждено', 'None / not confirmed', 'なし・未確認'),
  supported: l('Есть подходящая поддержка · +10', 'Qualifying support · +10', '対象支援あり · +10'),
  sme: l('Есть поддержка, и организация — SME · +20', 'Qualifying support and an SME · +20', '対象支援を受ける中小企業 · +20'),
};
export const hspTraining = {
  none: l('Нет / пока не подтверждено', 'None / not confirmed', 'なし・未確認'),
  university: l('Программа из перечня с обучением в вузе Японии', 'Listed programme using Japanese university classes', '日本の大学等の授業を利用する告示研修'),
  other: l('Другая программа из официального перечня', 'Other officially listed training', 'その他の告示対象研修'),
};
export const hspPositions = {
  none: l('Нет подходящей юридической должности', 'No qualifying statutory position', '対象役職なし'),
  director: l('Директор / исполнительный руководитель · +5', 'Director / executive officer · +5', '取締役・執行役等 · +5'),
  representative: l('Руководитель с правом представительства · +10', 'Representative director / executive · +10', '代表取締役・代表執行役等 · +10'),
};

export interface HspAnswers {
  track: HspTrack; age: string; income: string; experience: string;
  education: '' | keyof typeof hspEducation; japanese: keyof typeof hspJapanese;
  multipleDegrees: boolean; japanDegree: boolean; listedUniversity: boolean;
  patents: boolean; grants: boolean; papers: boolean; recognisedResearch: boolean;
  qualifications: '0' | '1' | '2'; innovation: keyof typeof hspInnovation;
  rdSme: boolean; foreignAward: boolean; growth: boolean; localSupport: boolean;
  training: keyof typeof hspTraining; investmentServices: boolean; personalInvestment: boolean;
  position: keyof typeof hspPositions;
}
export const initialHsp = (): HspAnswers => ({
  track: 'professional', age: '', income: '', experience: '', education: '', japanese: 'none',
  multipleDegrees: false, japanDegree: false, listedUniversity: false,
  patents: false, grants: false, papers: false, recognisedResearch: false, qualifications: '0',
  innovation: 'none', rdSme: false, foreignAward: false, growth: false, localSupport: false,
  training: 'none', investmentServices: false, personalInvestment: false, position: 'none',
});

// Scoring is governed by Article 1 of MOJ Ordinance No. 37 (2014), read from
// e-Gov's consolidated law API on hspChecked. Lists/individual recognition are
// not inferred from an employer name, university ranking or a certificate title.
const criterion = (title: Localized, note: Localized, evidence: Localized) => ({ title, note, evidence });
export const hspCriteria = {
  education: criterion(l('Образование','Education','学歴'), l('Одна основная степень, не сумма всех дипломов. MBA/MOT: 20 в исследованиях, 25 у специалистов и руководителей; PhD: 30 / 30 / 20. Если есть PhD и MBA, выбери более выгодное основание для направления. Профессиональный доктор учитывается в группе профессиональных степеней.','Use one main qualification, not a sum of degrees. MBA/MOT: 20 for research, 25 for specialists/managers; PhD: 30 / 30 / 20. With PhD and MBA, choose the higher applicable basis. Professional doctorates belong to the professional-degree group.','基本学歴は合算しません。MBA/MOTは研究20、専門・経営25点。博士は30・30・20点。複数学位がある場合は該当区分で有利な基礎学歴を選択。専門職博士は専門職学位として扱います。'), l('Диплом и, при необходимости, приложение / подтверждение эквивалентности. Обычный диплом языковой школы и 専門士 не дают эти баллы.','Degree certificate and, if needed, transcript / equivalence evidence. A language-school certificate or ordinary 専門士 does not qualify.','学位記、必要に応じ成績証明・同等性資料。日本語学校修了・通常の専門士は対象外。')),
  experience: criterion(l('Опыт по направлению','Relevant experience','対象業務の実務経験'), l('Только завершённые годы подходящей практики. Исследования: 3 / 5 / 7 лет → 5 / 10 / 15. Специалисты: 3 / 5 / 7 / 10 → 5 / 10 / 15 / 20. Управление: 3 / 5 / 7 / 10 → 10 / 15 / 20 / 25. Не считай одновременно пересекающиеся периоды.','Completed years of relevant practice only. Research: 3 / 5 / 7 years → 5 / 10 / 15. Specialists: 3 / 5 / 7 / 10 → 5 / 10 / 15 / 20. Management: 3 / 5 / 7 / 10 → 10 / 15 / 20 / 25. Do not double-count overlapping periods.','関連実務の満年数のみ。研究は3・5・7年で5・10・15点、専門は3・5・7・10年で5・10・15・20点、経営は同年数で10・15・20・25点。重複期間は二重計上しません。'), l('Справки о работе: даты, обязанности, должность. Учёба сама по себе не равна стажу.','Employment records with dates, duties and position. Study alone is not work experience.','期間・業務内容・役職を示す在職証明。就学のみでは実務経験になりません。')),
  age: criterion(l('Возраст','Age','年齢'), l('Возраст на выбранный момент оценки: до 30 → 15, 30–34 → 10, 35–39 → 5, от 40 → 0. В управлении возраст не даёт баллов.','Age at the assessment point: under 30 → 15, 30–34 → 10, 35–39 → 5, 40+ → 0. Management has no age points.','評価時点の年齢。30歳未満15、30～34歳10、35～39歳5、40歳以上0点。経営では年齢点なし。'), l('Паспорт или иной документ с датой рождения — только для подачи, не для загрузки сюда.','Passport or other date-of-birth evidence for the application, not for upload here.','申請用の旅券等、生年月日の資料。このサイトへの提出は不要。')),
  income: criterion(l('Годовое вознаграждение','Annual remuneration','予定年収'), l('Введи сумму за год до налогов в иенах по предстоящей работе, включая подтверждаемые премии. Не включай ожидаемые сверхурочные, возмещение расходов и доход семьи. В исследованиях/специальностях баллы зависят также от возраста.','Enter expected annual gross remuneration in yen for the relevant work, including evidenced bonuses. Exclude projected overtime, expense reimbursements and household income. Research/technical income points also depend on age.','対象業務の税引前年額を円で入力。証明可能な賞与を含み、見込み残業代・実費弁償・家族収入は含めません。研究・専門は年齢別配点です。'), l('Договор и справка о предполагаемом годовом вознаграждении от принимающей организации. При переводе из-за рубежа — подтверждение учитываемых выплат зарубежной организации.','Contract and expected annual remuneration certificate from the host. For an overseas transfer, evidence of qualifying overseas remuneration.','契約書・受入機関の予定年収証明。海外転勤の場合は算入する外国所属機関の報酬資料。')),
  multipleDegrees: criterion(l('Степени в разных областях · +5','Postgraduate degrees in different fields · +5','異分野の複数学位 · +5'), l('Две или более докторские, магистерские или профессиональные степени в разных областях. Два бакалавриата не подходят.','At least two doctorates, masters or professional degrees in different fields. Two bachelor degrees do not qualify.','異なる分野の博士・修士・専門職学位が2つ以上。学士2つだけでは対象外。'), l('Оба диплома и приложения, из которых видны разные специальности.','Both degree certificates and transcripts showing different fields.','異なる専攻を確認できる学位記・成績証明。')),
  japanDegree: criterion(l('Диплом вуза Японии · +10','Degree from a Japanese university · +10','日本の大学等の学位 · +10'), l('Окончание японского университета или программы graduate school с присуждением степени. Не просто посещение курса или языковой школы.','Graduation from a Japanese university / graduate programme with a degree, not attendance at a course or language school.','日本の大学卒業・大学院修了による学位取得。講座受講・日本語学校修了だけでは対象外。'), l('Диплом / свидетельство о присуждении степени японским вузом.','Japanese university graduation / degree certificate.','日本の大学等の卒業・修了・学位証明。')),
  japanese: criterion(l('Подтверждённый японский','Japanese proficiency','日本語能力'), l('N1, BJT 480+ или японская специальность зарубежного вуза → 15. N2 / BJT 400+ → 10, но не вместе с бонусом за японский вуз или основанием на 15 баллов. Баллы внутри группы не суммируются.','N1, BJT 480+ or an overseas Japanese major → 15. N2 / BJT 400+ → 10, but not with the Japanese degree bonus or a 15-point language basis. No stacking within this group.','N1・BJT480以上・外国大学の日本語専攻は15点。N2・BJT400以上は10点ですが、日本の大学等の学位加点や15点の日本語項目とは併算不可。'), l('Сертификат JLPT / BJT либо диплом и приложение о специальности «японский язык».','JLPT / BJT certificate or degree and transcript showing a Japanese major.','JLPT・BJT証明、または日本語専攻の卒業証明と成績証明。')),
  research: criterion(l('Исследовательские результаты','Research achievements','研究実績'), l('Исследования: одно основание → 20, два и более разных основания → 25. Специалисты: любое число подходящих оснований → максимум 15. Это число категорий достижений, а не число статей или патентов.','Research: one qualifying category → 20, two or more → 25. Technical: maximum 15 regardless of category count. Count achievement categories, not individual papers or patents.','研究は1項目20、異なる2項目以上25点。専門は該当数によらず上限15点。論文・特許の本数ではなく基準の項目数です。'), l('Патентные документы, сведения о грантах, публикации с подтверждением роли автора либо решение о признании эквивалентного результата.','Patent documents, grant records, publications with evidence of author role, or official recognition of equivalent achievements.','特許資料、助成研究の実績、責任著者を示す論文資料、同等実績の認定資料。')),
  qualifications: criterion(l('Признанные квалификации · до +10','Recognised qualifications · up to +10','対象資格・試験 · 最大+10'), l('Только для специалистов: одна подходящая национальная квалификация Японии или IT-квалификация / экзамен из уведомления MOJ → 5, две и более → 10. Не любой сертификат курса.','Technical category only: one relevant Japanese national qualification or MOJ-listed IT qualification/exam → 5; two or more → 10. Course certificates do not automatically qualify.','専門区分のみ。業務に関連する日本の国家資格・告示IT資格や試験が1つ5、2つ以上10点。一般の講座修了証は自動的に対象になりません。'), l('Сертификаты и подтверждение соответствия перечню / виду квалификации. Одно основание не считай дважды.','Certificates and evidence of the qualifying list/category. Do not count the same basis twice.','資格証・合格証と対象区分や告示への該当確認。同一根拠の二重計上は不可。')),
  position: criterion(l('Юридическая должность','Statutory management position','法定の役職'), l('Только управление: представитель-директор / представитель-исполнитель → 10; директор / исполнитель → 5. Включает соответствующего исполнительного участника компании; обычное название «менеджер» само по себе не подходит.','Management only: representative director/executive → 10; director/executive → 5. Includes qualifying executive company members; a generic manager title alone does not qualify.','経営のみ。代表取締役・代表執行役等10、取締役・執行役等5点。対象の業務執行社員を含み、一般的なマネージャーの肩書だけでは不可。'), l('Выписка о регистрации организации и документы о назначении / полномочиях.','Corporate register and appointment / authority documents.','登記事項証明・役員就任や代表権の資料。')),
  listedUniversity: criterion(l('Вуз из официального перечня · +10','University on the official list · +10','告示対象大学 · +10'), l('Проверь именно перечни ISA для бонуса, а не просто место в одном рейтинге. Несколько подходящих списков или дипломов не превращают 10 баллов в 20.','Check ISA’s actual qualifying lists, not just a single ranking. Multiple lists or degrees do not turn this 10-point bonus into 20.','単一ランキングだけでなく入管の対象一覧で確認。複数一覧・複数学位でもこの加点は10点まで。'), l('Диплом, название вуза и применимый официальный перечень на момент оценки.','Degree, university identity and the applicable official list at the assessment point.','学位証明・大学の同一性・評価時点の対象一覧。')),
  innovation: criterion(l('Поддержка инноваций работодателя','Employer innovation support','所属機関のイノベーション支援'), l('Поддержка должна входить в перечень MOJ. Обычно +10; для подходящего малого/среднего предприятия (SME) всего +20, не 30. Одного названия «стартап» недостаточно.','Support must qualify under the MOJ list. Normally +10; a qualifying SME receives 20 total, not 30. A startup label alone is insufficient.','法務省の対象支援であること。通常10点、対象中小企業なら合計20点であり30点ではありません。スタートアップという名称だけでは不可。'), l('Документ о действующей поддержке; для SME — подтверждение размера предприятия по установленному определению.','Evidence of applicable support; for an SME, evidence of size under the statutory definition.','支援の証明、中小企業の場合は法定区分への該当資料。')),
  rdSme: criterion(l('SME: расходы на R&D больше 3% · +5','SME with R&D ratio above 3% · +5','試験研究費等比率3%超の中小企業 · +5'), l('Именно больше 3%, не равно 3%. Применяется установленный расчёт за предыдущий финансовый год (в предусмотренном случае — за предшествующий ему).','Strictly above 3%, not exactly 3%. Use the statutory calculation for the preceding fiscal year, or the year before it where specified.','3%以上ではなく3%超。原則前事業年度、所定の場合は前々事業年度の法定算定です。'), l('Финансовая отчётность, расчёт доли R&D и подтверждение статуса SME от организации.','Financial records, R&D ratio calculation and the organisation’s SME evidence.','財務資料、試験研究費等比率の計算、中小企業の証明。')),
  foreignAward: criterion(l('Отдельная признанная зарубежная квалификация · +5','Separate recognised foreign qualification / award · +5','別根拠の認定外国資格等 · +5'), l('Нужна квалификация/награда по работе, признанная по правилам MOJ. Для исследователей и специалистов не используй тот же результат, который уже посчитан в исследованиях; для специалистов — также в квалификациях.','Must be work-related and recognised under MOJ rules. For research/technical tracks, exclude achievements already counted as research; technical applicants must also exclude the same qualification counted above.','業務関連かつ法務大臣の認定対象。研究・専門では研究実績と同一根拠を除外し、専門では資格欄と同一根拠も除きます。'), l('Подтверждение признания и сертификат. Для этого бонуса нужно отдельное, не дублирующее основание.','Recognition evidence and certificate for a separate, non-duplicated basis.','認定対象の確認と証書。他欄と重複しない根拠。')),
  growth: criterion(l('Признанный передовой проект · +10','Recognised advanced growth project · +10','認定先端事業 · +10'), l('Не любой проект в IT или AI: именно деятельность в проекте, признанном по правилам MOJ.','Not any IT or AI project: the actual work must be in a project recognised under MOJ rules.','IT・AI分野一般ではなく、法務大臣が認める先端事業を担うこと。'), l('Документы о проекте, его признании и твоей деятельности в нём.','Project recognition and evidence of your work in it.','認定事業と担当業務の資料。')),
  localSupport: criterion(l('Поддержка местных властей для HSP · +10','Qualifying local-authority HSP support · +10','自治体の対象HSP支援 · +10'), l('Принимающая организация получает поддержку, которую MOJ признаёт стимулирующей приём высококвалифицированных иностранцев. Обычная муниципальная субсидия не равна этому бонусу.','The host receives local support recognised by MOJ as promoting highly skilled foreign recruitment. A general municipal subsidy is not automatically this bonus.','高度外国人材受入れを促進すると法務大臣が認める自治体支援を所属機関が受けていること。一般の補助金は自動的に対象になりません。'), l('Подтверждение конкретной меры поддержки и её присутствия в перечне ISA.','Evidence of the specific support measure and the applicable ISA listing.','具体的な支援の証明と入管の対象一覧。')),
  training: criterion(l('Признанная программа обучения · +5','Designated training · +5','告示研修修了 · +5'), l('Только программа из уведомления MOJ, например подходящая программа Innovative Asia. Если обучение использует занятия японского вуза, этот бонус не складывается с +10 за японский диплом.','Only MOJ-designated training, such as a qualifying Innovative Asia programme. If it uses Japanese university classes, this bonus cannot stack with the Japanese degree bonus.','対象告示の研修のみ（該当するイノベーティブ・アジア等）。日本の大学等の授業を利用する研修は、日本の学位加点と併算できません。'), l('Свидетельство о завершении и документы о программе, её содержании и соответствии уведомлению.','Completion certificate and programme details showing eligibility under the notice.','修了証・研修内容・対象告示への該当資料。')),
  investmentServices: criterion(l('Признанная инвестиционная деятельность · +10','Designated investment-services work · +10','告示対象の投資運用業等 · +10'), l('Для специалистов и руководителей: именно виды деятельности, указанные в уведомлении MOJ. Личные инвестиции и любая работа в банке не дают этот бонус автоматически.','Technical/management tracks only: specific activities under the MOJ notice. Personal investing or any bank job does not automatically qualify.','専門・経営のみ。告示で定める業務に限ります。個人投資や銀行勤務全般が対象ではありません。'), l('Документы о регистрации соответствующего бизнеса и фактических обязанностях по форме ISA.','Business registration and actual duties using the relevant ISA reference form.','対象事業の登録と実際の業務内容を示す入管参考様式等。')),
  personalInvestment: criterion(l('Личное вложение в свой бизнес от ¥100 млн · +5','Personal investment of at least ¥100m · +5','経営する事業に自己投資1億円以上 · +5'), l('Только управление: собственное вложение в бизнес, которым ты управляешь в Японии. Не оборот компании и не капитал других участников.','Management only: your own investment in the business you operate in Japan, not company revenue or other investors’ capital.','経営のみ。日本で自ら経営する事業への本人の投資。売上高・他の出資者の資金ではありません。'), l('Документы о вложении собственных средств, сумме и связи с управляемым бизнесом.','Evidence of personal funds invested, amount and the managed business.','自己資金の投資額と経営する事業への出資を示す資料。')),
};
export type HspCriterion = keyof typeof hspCriteria;
export const hspResearchOptions = {
  patents: l('Я — изобретатель минимум одного выданного патента','Inventor of at least one granted patent','発明者として特許を受けた発明が1件以上'),
  grants: l('Участие минимум в трёх исследованиях с финансированием иностранного государства','At least three research projects funded by a foreign government','外国政府の補助金等による研究に3回以上従事'),
  papers: l('Минимум три статьи как ответственный автор в подходящих научных журналах','At least three eligible journal papers as corresponding author','対象学術誌の責任著者論文が3本以上'),
  recognisedResearch: l('Иной эквивалентный результат уже признан MOJ (не просто заявлен)','Other equivalent achievement already recognised by MOJ, not merely claimed','その他の同等実績が法務大臣に認められている（申出のみは不可）'),
};

function integer(value: string, max: number): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 && n <= max ? n : null;
}
export function salaryPoints(track: HspTrack, income: number, age: number): number {
  if (track === 'business') return income >= 30e6 ? 50 : income >= 25e6 ? 40 : income >= 20e6 ? 30 : income >= 15e6 ? 20 : income >= 10e6 ? 10 : 0;
  if (income >= 10e6) return 40;
  if (income >= 9e6) return 35;
  if (income >= 8e6) return 30;
  if (age >= 40) return 0;
  if (income >= 7e6) return 25;
  if (income >= 6e6) return 20;
  if (age < 35 && income >= 5e6) return 15;
  if (age < 30 && income >= 4e6) return 10;
  return 0;
}
export type HspWarning = 'income' | 'n2' | 'training' | 'multiple' | 'degree';
export function calculateHsp(a: HspAnswers) {
  const age = integer(a.age, 120), income = integer(a.income, 1e10), years = integer(a.experience, 100);
  const missing = [a.track !== 'business' && age === null ? 'age' : '', income === null ? 'income' : '', years === null ? 'experience' : '', !Object.hasOwn(hspEducation, a.education) ? 'education' : ''].filter(Boolean);
  const points: Record<HspCriterion, number> = Object.fromEntries(Object.keys(hspCriteria).map(k => [k, 0])) as Record<HspCriterion, number>;
  const warnings: HspWarning[] = [];
  const business = a.track === 'business', professional = a.track === 'professional';
  points.education = a.education === 'doctorate' ? (business ? 20 : 30) : a.education === 'mba' ? (a.track === 'academic' ? 20 : 25) : a.education === 'master' ? 20 : a.education === 'bachelor' ? 10 : 0;
  if (years !== null) points.experience = business ? years >= 10 ? 25 : years >= 7 ? 20 : years >= 5 ? 15 : years >= 3 ? 10 : 0 : professional && years >= 10 ? 20 : years >= 7 ? 15 : years >= 5 ? 10 : years >= 3 ? 5 : 0;
  if (!business && age !== null) points.age = age < 30 ? 15 : age < 35 ? 10 : age < 40 ? 5 : 0;
  if (income !== null && (business || age !== null)) points.income = salaryPoints(a.track, income, age ?? 0);
  if (a.multipleDegrees) {
    if (['master','doctorate','mba'].includes(a.education)) points.multipleDegrees = 5;
    else warnings.push('multiple');
  }
  const hasDegree = points.education > 0;
  if (!hasDegree && (a.japanDegree || a.listedUniversity || a.japanese === 'major')) warnings.push('degree');
  points.japanDegree = a.japanDegree && hasDegree ? 10 : 0;
  points.listedUniversity = a.listedUniversity && hasDegree ? 10 : 0;
  points.japanese = a.japanese === 'n1' || (a.japanese === 'major' && hasDegree) ? 15 : a.japanese === 'n2' && !points.japanDegree ? 10 : 0;
  if (a.japanese === 'n2' && points.japanDegree) warnings.push('n2');
  const researchCount = Object.keys(hspResearchOptions).filter(k => a[k as keyof typeof hspResearchOptions]).length;
  if (!business && researchCount > 0) points.research = professional ? 15 : researchCount >= 2 ? 25 : 20;
  if (professional) points.qualifications = a.qualifications === '2' ? 10 : a.qualifications === '1' ? 5 : 0;
  if (business) points.position = a.position === 'representative' ? 10 : a.position === 'director' ? 5 : 0;
  points.innovation = a.innovation === 'sme' ? 20 : a.innovation === 'supported' ? 10 : 0;
  for (const [key, value] of [['rdSme',5],['foreignAward',5],['growth',10],['localSupport',10]] as const) points[key] = a[key] ? value : 0;
  if (a.training !== 'none') {
    if (a.training === 'university' && points.japanDegree) warnings.push('training');
    else points.training = 5;
  }
  points.investmentServices = a.track !== 'academic' && a.investmentServices ? 10 : 0;
  points.personalInvestment = business && a.personalInvestment ? 5 : 0;
  const incomeBlocked = !['academic'].includes(a.track) && income !== null && income < 3e6;
  if (incomeBlocked) warnings.unshift('income');
  const total = Object.values(points).reduce((sum, value) => sum + value, 0);
  const complete = missing.length === 0;
  return { total, points, warnings, missing, complete, incomeBlocked, thresholdMet: complete && !incomeBlocked && total >= 70 };
}
