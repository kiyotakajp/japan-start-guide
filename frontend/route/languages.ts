export type Language = 'ru' | 'en' | 'jp';
export type Teaching = 'any' | 'japanese' | 'english' | 'both';
export type English = 'unknown' | 'beginner' | 'intermediate' | 'advanced';
export type LanguageField = 'japanese' | 'english' | 'studyTeaching';
export interface Answers {
  goal?: string;
  studyTarget?: string;
  japanese?: string;
  english?: string;
  studyTeaching?: string;
  languagePath?: string;
  city?: string;
}
export const isField = (name: string): name is LanguageField => ['japanese', 'english', 'studyTeaching'].includes(name);
export function normalize(answers: Answers): { english: English; studyTeaching: Teaching } {
  const english = answers.english;
  const studyTeaching = answers.studyTeaching;
  return {
    english: english === 'beginner' || english === 'intermediate' || english === 'advanced' ? english : 'unknown',
    studyTeaching: studyTeaching === 'japanese' || studyTeaching === 'english' || studyTeaching === 'both' ? studyTeaching : 'any',
  };
}
// These are preferences, never eligibility scores. Missing fields keep the old route behaviour.
export const considersEnglish = (a: Answers) => a.goal === 'study' && a.studyTarget !== 'language' && ['english', 'both'].includes(normalize(a).studyTeaching);
export const exploresEnglish = (a: Answers) => considersEnglish(a) && a.languagePath !== 'school';
export const copy = {
  ru: {
    questions: {
      japanese: ['Как у тебя с японским?', 'Выбери ближайший вариант. Это самооценка, не подтверждение JLPT.'],
      english: ['Как у тебя с английским?', 'Оцени, насколько комфортно тебе читать и слушать. Это не результат экзамена и не проверка права на поступление.'],
      studyTeaching: ['На каком языке хочешь учиться?', 'Речь об основной программе в вузе или колледже, а не о курсе японского. Можно рассматривать оба языка.'],
    },
    options: {
      japanese: [['none', 'С нуля'], ['n5', 'Начальный · примерно N5'], ['n4', 'Базовый · примерно N4'], ['n3', 'Средний · примерно N3'], ['n2', 'Продвинутый · примерно N2–N1'], ['unknown', 'Не знаю свой уровень']],
      english: [['beginner', 'С нуля / знаю основы'], ['intermediate', 'Общаюсь и читаю знакомые темы'], ['advanced', 'Понимаю сложные тексты и лекции'], ['unknown', 'Пока не знаю свой уровень']],
      studyTeaching: [['japanese', 'На японском'], ['english', 'На английском'], ['both', 'Рассматриваю оба языка'], ['any', 'Пока не решил(а)']],
    },
    title: 'Проверим программы на английском',
    explanation: 'Слабый японский сам по себе не закрывает англоязычную программу. Языковая школа — отдельная возможность, а не обязательный этап для всех. Требования проверяются у конкретной программы.',
    assessment: 'Самооценка английского не заменяет сертификат. Следующий шаг — проверить принимаемые экзамены, баллы, документы и сроки подачи.',
    preparation: 'Английский пока нужно оценить или подтянуть. Это задача подготовки, а не причина скрывать подходящие программы.',
    both: 'Ты рассматриваешь оба языка. Ниже — английские программы; варианты на японском можно открыть отдельно. Это не обещание двуязычного обучения в одной программе.',
    programmes: 'Англоязычные программы в выбранном городе',
    scope: 'Сейчас в этой подборке — примеры бакалавриата из каталога сайта, не все программы Японии и не подтверждённые места.',
    empty: 'В нашем каталоге нет подтверждённого совпадения для этого города и типа обучения. Другой город или университет вместо колледжа мы не подставляем. Можно изменить ответы или посмотреть карту.',
    fees: 'Стоимость этой программы пока не рассчитана. Уточни тариф выбранного набора: цену другого факультета мы не используем. Жильё и жизнь также не входят в эту подборку.',
    admissions: 'Требования и поступление ↗', map: 'Посмотреть города на карте', japanese: 'Посмотреть путь на японском',
    saved: 'Твой языковой профиль', unknownJapanese: 'Сначала уточним уровень японского', more: 'Ещё программы', feesAction: 'Уточнить тариф и расходы выбранной программы',
    schoolOnly: 'Сейчас рассчитываем только подготовку в языковой школе. Последующая англоязычная программа и её стоимость пока не включены.',
  },
  en: {
    questions: {
      japanese: ['How is your Japanese?', 'Choose the closest option. This is self-assessment, not JLPT certification.'],
      english: ['How is your English?', 'Think about reading and listening comfortably. This is not an exam result or an admission eligibility check.'],
      studyTeaching: ['Which language would you like to study in?', 'The language of your main degree or college programme, not a Japanese course. You can consider both languages.'],
    },
    options: {
      japanese: [['none', 'Starting from scratch'], ['n5', 'Beginner · about N5'], ['n4', 'Basic · about N4'], ['n3', 'Intermediate · about N3'], ['n2', 'Advanced · about N2–N1'], ['unknown', 'Not sure of my level']],
      english: [['beginner', 'Starting out / know the basics'], ['intermediate', 'Conversations and familiar reading'], ['advanced', 'Understand complex texts and lectures'], ['unknown', 'Not sure of my level']],
      studyTeaching: [['japanese', 'In Japanese'], ['english', 'In English'], ['both', 'Considering both languages'], ['any', 'Not decided yet']],
    },
    title: 'Explore English-taught programmes',
    explanation: 'Limited Japanese alone does not rule out an English-taught programme. Language school is an option, not a required stage for everyone. Check each programme’s requirements.',
    assessment: 'English self-assessment is not a certificate. Next, check accepted exams, scores, documents and application deadlines.',
    preparation: 'Your English needs assessment or preparation. This is a preparation task, not a reason to hide programmes.',
    both: 'You are considering both languages. English-taught options are below; you can explore Japanese-taught routes separately. This does not imply a single bilingual programme.',
    programmes: 'English-taught programmes in your city',
    scope: 'These are undergraduate examples from our catalogue, not every programme in Japan or confirmed available places.',
    empty: 'Our catalogue has no confirmed match for this city and study category. We do not substitute another city or a university for a vocational college. Edit your answers or explore the map.',
    fees: 'This programme’s cost has not been calculated. Confirm fees for your intake; we do not borrow another faculty’s price. Housing and living costs are also not included here.',
    admissions: 'Requirements and admission ↗', map: 'Explore cities on the map', japanese: 'Explore a Japanese-taught route',
    saved: 'Your language profile', unknownJapanese: 'First, assess your Japanese', more: 'More programmes', feesAction: 'Confirm the chosen programme’s fees and living costs',
    schoolOnly: 'Only language-school preparation is being calculated. A subsequent English-taught programme and its cost are not included yet.',
  },
  jp: {
    questions: {
      japanese: ['今の日本語レベルは？', '近いものを選んでください。自己評価であり、JLPTの証明ではありません。'],
      english: ['今の英語レベルは？', '読む・聞く力を目安に選びましょう。試験結果や出願資格の確認ではありません。'],
      studyTeaching: ['何語で学びたいですか？', '日本語コースではなく、大学・専門学校の主な授業言語です。両方を検討することもできます。'],
    },
    options: {
      japanese: [['none', 'これから学ぶ'], ['n5', '初級 · N5程度'], ['n4', '基礎 · N4程度'], ['n3', '中級 · N3程度'], ['n2', '上級 · N2～N1程度'], ['unknown', 'レベルがわからない']],
      english: [['beginner', 'これから学ぶ・基礎がわかる'], ['intermediate', '会話や身近な文章がわかる'], ['advanced', '難しい文章や講義がわかる'], ['unknown', 'レベルがわからない']],
      studyTeaching: [['japanese', '日本語'], ['english', '英語'], ['both', '両方を検討'], ['any', 'まだ決めていない']],
    },
    title: '英語で学べるプログラムを確認',
    explanation: '日本語が初級でも英語課程を検討できます。日本語学校は選択肢であり、全員の必須段階ではありません。各課程の条件を確認しましょう。',
    assessment: '英語の自己評価は証明書ではありません。次に、認められる試験・点数・書類・出願締切を確認しましょう。',
    preparation: 'まず英語力の確認や学習が必要です。準備の課題であり、プログラムを非表示にする理由ではありません。',
    both: '両言語を検討しています。下は英語課程で、日本語課程は別に確認できます。一つの課程が日英両方で学べるという意味ではありません。',
    programmes: '希望都市の英語プログラム',
    scope: 'サイトのカタログにある学士課程の例です。日本の全課程や空き状況の確認ではありません。',
    empty: 'この都市と教育種別に一致する課程がカタログにありません。他都市や、専門学校の代わりに大学を自動選択しません。回答の変更や地図から確認できます。',
    fees: 'この課程の費用は未計算です。希望する入学期の料金を確認してください。他学部の学費は流用しません。住居・生活費も含まれません。',
    admissions: '出願条件を確認 ↗', map: '地図で都市を探す', japanese: '日本語で学ぶ進路を確認',
    saved: '言語プロフィール', unknownJapanese: 'まず日本語レベルを確認', more: '他のプログラム', feesAction: '希望課程の学費と生活費を確認',
    schoolOnly: '計算対象は日本語学校での準備のみです。その後の英語課程や学費はまだ含まれません。',
  },
} satisfies Record<Language, { questions: Record<LanguageField, [string, string]>; options: Record<LanguageField, [string, string][]> } & Record<string, unknown>>;

export const options = (field: string, lang: Language) => isField(field) ? copy[lang].options[field] : undefined;
export const question = (field: string, lang: Language) => isField(field) ? copy[lang].questions[field] : undefined;
