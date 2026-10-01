import type { Language } from '../lib/i18n';
export const mapMessages = {
        photo: ["Фото", "Photo", "写真"], photoSources: ["Источники фотографий городов", "City photograph credits", "都市写真の出典"],
        photoChanges: ["Новые фотографии — из Wikimedia Commons, с кадрированием при показе в карточке. Ниже — авторы и лицензии добавленных снимков.", "New photographs are from Wikimedia Commons, cropped in the card display. Authors and licences for the additions are listed below.", "追加写真はWikimedia Commonsより、カード表示用にトリミングしています。追加分の作者とライセンスを以下に記載。"],
        clusterHint: ["В группе: подходят / всего. Нажми, чтобы приблизить.", "Groups: matching / total. Click to zoom in.", "グループ：一致数／総数。押すと拡大。"],
        directPaths: ["Без языковой школы", "Without language school", "日本語学校を経由しない"],
        generalFieldHint: ["Направления — из описаний заведений. Наличие нужного факультета именно в этом кампусе ещё нужно подтвердить.", "Fields come from institution descriptions. Confirm that the specific campus offers your chosen subject.", "分野は学校の説明から。希望キャンパスで専攻できるかは別途確認してください。"],
        skip: ["Перейти к карте", "Skip to map", "地図へ移動"], cabinet: ["Мой кабинет", "My account", "マイページ"], navMap: ["Карта возможностей", "Opportunity map", "進路マップ"],
        eyebrow: ["Твоя Япония начинается с места", "Find your place in Japan", "日本での自分の場所を見つけよう"], title: ["Карта возможностей", "Your Japan, mapped", "日本の進路マップ"],
        intro: ["Выбери свой путь — посмотри, в каких городах есть подходящие варианты.", "Choose a path. Discover cities with options that fit.", "進路を選んで、条件に合う都市を見つけましょう。"],
        home: ["Главная", "Home", "ホーム"], filters: ["Фильтры", "Filters", "条件"], map: ["Карта", "Map", "地図"], list: ["Список", "List", "一覧"],
        filtersTitle: ["Найди свой город", "Find your city", "都市を探す"], filtersHint: ["Начни с цели. Остальное — по желанию.", "Start with your goal. Everything else is optional.", "まず目的から。その他は任意です。"],
        pathLabel: ["Какой путь рассматриваешь?", "Which path interests you?", "どの進路を考えていますか？"],
        all: ["Пока знакомлюсь", "Explore all options", "まず選択肢を見る"], language: ["Языковая школа", "Language school", "日本語学校"],
        "language-university": ["Языковая школа → вуз", "Language school → university", "日本語学校 → 大学"],
        "language-college": ["Языковая школа → колледж", "Language school → college", "日本語学校 → 専門学校"],
        "study-work": ["Учёба → работа", "Study → work", "進学 → 就職"], university: ["Сразу в университет", "University directly", "直接大学へ"], college: ["Сразу в колледж", "College directly", "直接専門学校へ"],
        teachingLabel: ["Язык обучения", "Teaching language", "授業言語"], teachingEnglish: ["Обучение на английском", "Study in English", "英語で学ぶ"], teachingJapanese: ["Обучение на японском", "Study in Japanese", "日本語で学ぶ"],
        japaneseButton: ["Японский", "Japanese", "日本語"], englishButton: ["Английский", "English", "英語"],
        teachingHelp: ["Можно выбрать оба. Без выбора — любой язык.", "Choose either or both. No selection means any language.", "両方選択できます。未選択なら言語指定なし。"],
        japaneseTeachingHint: ["По описаниям каталога. Язык конкретной программы уточни у заведения.", "Based on catalogue descriptions. Confirm your programme's language with the institution.", "カタログの記載に基づきます。各課程の授業言語は学校に確認してください。"],
        englishHint: ["В цепочке это язык учёбы после языковой школы. Англоязычные варианты пока есть в каталоге только для вузов.", "For a chain, this is the language after Japanese school. English-taught examples currently cover universities only.", "進路では日本語学校の後の授業言語です。英語課程の掲載例は現在大学のみです。"],
        fieldLabel: ["Что хочешь изучать?", "What interests you?", "学びたい分野"], fieldsHint: ["Можно несколько. Подойдёт любое выбранное направление.", "Choose several. Any selected field can match.", "複数選択可。いずれかの分野が合えば表示。"],
        it: ["IT", "IT", "IT"], engineering: ["Инженерия", "Engineering", "工学"], business: ["Бизнес", "Business", "経営・経済"], science: ["Наука", "Science", "自然科学"], international: ["Международное", "International", "国際関係"], design: ["Дизайн", "Design", "デザイン"], game: ["Игры / аниме", "Games / anime", "ゲーム・アニメ"], tourism: ["Туризм", "Tourism", "観光"],
        moreFilters: ["Регион и твой японский", "Region and your Japanese", "地域と日本語力"], regionLabel: ["Регион Японии", "Japan region", "地域"], any: ["Вся Япония", "All Japan", "日本全国"],
        north: ["Хоккайдо и Тохоку", "Hokkaido & Tohoku", "北海道・東北"], kanto: ["Канто · Токио и рядом", "Kanto · Tokyo area", "関東"], chubu: ["Тюбу · центральная Япония", "Chubu · central Japan", "中部"], kansai: ["Кансай · Киото и Осака", "Kansai · Kyoto & Osaka", "関西"], west: ["Запад Хонсю", "Western Honshu", "本州西部"], south: ["Кюсю и Окинава", "Kyushu & Okinawa", "九州・沖縄"],
        japaneseLabel: ["Твой японский сейчас", "Your Japanese now", "現在の日本語力"], unknown: ["Пока не знаю", "Not sure yet", "まだわからない"], none: ["С нуля", "Starting from zero", "これから学ぶ"], n5: ["N5–N4 · начинающий", "N5–N4 · beginner", "N5～N4・初級"], n3: ["N3 · средний", "N3 · intermediate", "N3・中級"], n2: ["N2–N1 · продвинутый", "N2–N1 · advanced", "N2～N1・上級"],
        japaneseHint: ["Это подсказка по подготовке, не проверка права на поступление.", "Preparation advice, not an admission eligibility check.", "準備のヒントであり、出願資格の判定ではありません。"],
        reset: ["Сбросить условия", "Reset filters", "条件をリセット"], auto: ["Карта обновляется сразу", "Results update instantly", "選択すると地図に反映"], showResults: ["Посмотреть результаты", "Show results", "結果を見る"],
        mapCaption: ["Учебные города Японии", "Places to study in Japan", "日本の学びの街"], wholeJapan: ["Вся Япония", "All Japan", "日本全体"], legendMatch: ["Подходит по каталогу", "Catalogue match", "カタログで一致"], legendOther: ["Другие условия", "Other conditions", "条件が異なる"], legendEmpty: ["Пока нет данных", "Not in catalogue yet", "まだデータなし"],
        mapTip: ["Точки — ориентир по городу, не адреса кампусов", "City reference points, not campus addresses", "点は都市の目安であり、キャンパス住所ではありません"],
        mapError: ["Карту не удалось загрузить. Список городов и фильтры по-прежнему работают.", "Map unavailable. City lists and filters still work.", "地図を読めませんでした。一覧と条件選択は利用できます。"], retry: ["Повторить", "Retry", "再試行"],
        resultsEyebrow: ["Твои возможности", "Your possibilities", "あなたの選択肢"], found: ["Подходящие города", "Matching cities", "条件に合う都市"],
        summary: ["{n} из {total} точек · только каталог сайта", "{n} of {total} locations · site catalogue only", "{total}地点中{n}地点・サイトのカタログのみ"],
        schoolsLabel: ["Школы", "Schools", "日本語学校"], universitiesLabel: ["Вузы", "Universities", "大学"], collegesLabel: ["Колледжи", "Colleges", "専門学校"],
        openCity: ["Посмотреть город", "Explore city", "都市を見る"], back: ["← Все результаты", "← All results", "← 結果一覧"],
        chainMatch: ["Оба учебных этапа есть в каталоге", "Both study stages are in the catalogue", "両方の学習段階がカタログにあります"], oneMatch: ["Есть варианты по твоим условиям", "Options match your choices", "条件に合う選択肢があります"],
        emptyTitle: ["Пока нет совпадений", "No matches yet", "該当する結果がありません"], emptyText: ["Это не значит, что таких вариантов нет в Японии. Попробуй убрать язык обучения или направление.", "This does not mean these options do not exist in Japan. Try removing the teaching language or field filter.", "日本に選択肢がないという意味ではありません。言語・分野の条件を外してみてください。"],
        "no-data": ["В каталоге пока нет учебных заведений для этой точки.", "No institutions for this location in our catalogue yet.", "この地点の教育機関はまだカタログにありません。"],
        region: ["Город вне выбранного региона.", "Outside your selected region.", "選択地域の外です。"],
        "missing-language": ["Нет подходящей языковой школы в нашем каталоге.", "No matching language school in our catalogue.", "カタログに条件に合う日本語学校がありません。"],
        "missing-university": ["Нет вуза / программы по выбранным условиям в нашем каталоге.", "No matching university/programme in our catalogue.", "カタログに条件に合う大学・課程がありません。"],
        "missing-college": ["Нет колледжа / программы по выбранным условиям в нашем каталоге.", "No matching vocational college/programme in our catalogue.", "カタログに条件に合う専門学校・課程がありません。"],
        "missing-study": ["Нет учебного варианта по этим условиям в нашем каталоге.", "No matching study option in our catalogue.", "カタログに条件に合う学習先がありません。"],
        whyNot: ["Почему точка приглушена", "Why this point is dimmed", "点が薄く表示される理由"],
        firstStage: ["01 · Языковая подготовка", "01 · Japanese preparation", "01・日本語の準備"], secondStage: ["02 · Следующая ступень", "02 · Next study stage", "02・次の学習段階"], options: ["Учебные варианты", "Study options", "学習先の選択肢"],
        moreSchools: ["Все варианты этого этапа", "All options for this stage", "この段階の全候補"], feeLabel: ["Обучение · первый год", "Tuition · first year", "初年度の学費"], feeUnknown: ["Стоимость выбранной программы уточни у заведения", "Confirm the chosen programme's fees with the institution", "希望課程の料金を学校に確認"],
        feeHint: ["Ориентир каталога, без жилья и жизни. Программа и состав сборов могут отличаться.", "Catalogue estimate, excluding housing/living. Programme and included fees may differ.", "カタログの目安。住居・生活費別。課程や費用内訳により異なります。"],
        feePeriod: ["За первые 12 месяцев, не за всю программу. Актуальность для твоего набора уточни у школы.", "First 12 months, not the whole programme. Confirm validity for your intake with the school.", "最初の12か月分で、課程全体の費用ではありません。希望入学期への適用は学校に確認してください。"],
        feeInsurance: ["В таблице Minsai включена медстраховка. Не считай её повторно в расходах на жизнь.", "Minsai's table includes health insurance. Do not count it again in living costs.", "民際の表には医療保険料が含まれます。生活費で重複計上しないでください。"],
        details: ["Подробнее", "Details", "詳細"], source: ["Официальный сайт ↗", "Official website ↗", "公式サイト ↗"], programme: ["Английская программа ↗", "English programme ↗", "英語課程 ↗"], feesSource: ["Тарифы / источник ↗", "Fees / source ↗", "料金・出典 ↗"],
        build: ["Собрать путь в этом городе →", "Plan my path in this city →", "この都市で進路を作る →"], buildHint: ["Город и учебная цель перейдут в анкету. Сохранённый план не изменится.", "City and study goal go into the questionnaire. Your saved plan is unchanged.", "都市・学習目標を質問票に反映。保存済みプランは変更しません。"],
        adviceTitle: ["Что учесть дальше", "Before your next step", "次の段階に向けて"],
        chainAdvice: ["Школу и вуз/колледж выбирают отдельно. Сверь требования, даты окончания курса и следующий набор — автоматического перевода между ними нет.", "Apply to each institution separately. Check requirements, course end date and the next intake; there is no automatic transfer.", "各学校への出願は別です。条件・修了日・次の募集時期を確認。自動的な進学ではありません。"],
        workAdvice: ["Сейчас подбираем учебную цепочку. Работа после неё — отдельный этап: профессия, язык, работодатель и подходящий статус. Вакансии и будущий доход здесь не рассчитаны.", "This matches a study chain. Employment is a separate stage: profession, language, employer and appropriate status. No live vacancies or future income are assumed.", "学習の進路を表示しています。就職は職種・言語・雇用主・適切な在留資格を別途確認。求人や将来の収入は想定しません。"],
        languageAdvice: ["Текущий японский не закрывает будущую ступень. Для японскоязычного вуза обычно ориентируются на N2–N1; колледжи часто требуют N2 или альтернативное подтверждение. Точные правила — у программы.", "Your current Japanese does not rule out a future stage. Japanese-taught universities commonly expect N2–N1; vocational colleges often require N2 or alternative evidence. Check the specific programme.", "今の日本語力だけで将来の進路を除外しません。日本語の大学は一般にN2～N1、専門学校はN2等が多いものの、課程ごとの条件を確認。"],
        englishAdvice: ["Английская программа не означает поступление без экзаменов. IELTS/TOEFL, предметы и сроки смотри у конкретной программы.", "English teaching does not mean admission without selection. Check IELTS/TOEFL, subjects and deadlines for the programme.", "英語課程でも選考があります。IELTS/TOEFL・科目・締切を各課程で確認。"],
        areaNote: ["Это региональная точка. Точный город и адрес выбранного кампуса нужно уточнить.", "This is a regional point. Confirm the chosen campus's city and address.", "地域を示す点です。希望キャンパスの都市・住所を確認してください。"],
        step1: ["Выбери путь и интересы", "Choose your path and interests", "進路と分野を選ぶ"], step2: ["Нажми на город на карте", "Pick a city on the map", "地図で都市を選ぶ"], step3: ["Посмотри школы и собери маршрут", "Explore schools and build your plan", "学校を確認しプランを作る"],
        limitsTitle: ["Что карта знает — и чего не обещает", "What this map knows — and its limits", "地図の情報と限界"],
        limits: ["Подбор только по каталогу сайта, не полный список Японии. Наличие школы и вуза не гарантирует поступление или перевод. Направления обычных программ взяты из описаний заведений: факультет и кампус уточняй отдельно. Английские программы проверяются по конкретному кампусу. Работа — дальнейшая цель, а не обещание вакансии. Сведения только по региону не превращаем в выдуманный адрес в ближайшем городе.", "Site catalogue only, not all Japan. Schools in one city do not guarantee admission or transfer. General fields come from institution descriptions; confirm faculty and campus. English programmes match a specific campus. Work is a future goal, not a job offer. Region-only records are not treated as campuses in a nearby city.", "サイトのカタログのみで、日本全体の一覧ではありません。同じ都市に学校があっても入学・編入を保証しません。一般分野は学校の説明に基づき、学部・キャンパスは別途確認。英語課程は対象キャンパスで照合。就職は将来の目標で求人ではありません。地域のみの記録を近くの都市のキャンパスと見なしません。"],
        expired: ["Сайт временно закрыт на технические работы. Владелец может войти через главную страницу.", "The site is temporarily closed for maintenance. The owner can sign in from the home page.", "メンテナンスのため一時休止中です。所有者はホームページからログインできます。"],
        remove: ["Убрать", "Remove", "解除"], close: ["Закрыть", "Close", "閉じる"], theme: ["Переключить тему", "Switch theme", "テーマ切替"], mapAria: ["Карта городов Японии", "Map of Japanese cities", "日本の都市地図"]
    } as const satisfies Record<string, readonly [string, string, string]>;

const statusMessages = {
  loading: ['Загружаем каталог…', 'Loading the catalogue…', 'カタログを読み込み中…'],
  catalogError: ['Не удалось загрузить каталог. Попробуй ещё раз.', 'Unable to load the catalogue. Please try again.', 'カタログを読み込めませんでした。再試行してください。'],
  navigation: ['Навигация', 'Navigation', 'ナビゲーション'],
  languageLabel: ['Язык сайта', 'Site language', '表示言語'],
  viewLabel: ['Вид результатов', 'Results view', '結果の表示'],
} as const;
const allMessages = { ...mapMessages, ...statusMessages };
export type MapKey = keyof typeof allMessages;
export type MapTranslate = (key: MapKey, values?: Record<string, string | number>) => string;
export function mapTranslate(language: Language): MapTranslate {
  return (key, values = {}) => {
    let text: string = allMessages[key][{ ru: 0, en: 1, jp: 2 }[language]] ?? allMessages[key][0];
    for (const [name, value] of Object.entries(values)) text = text.replaceAll(`{${name}}`, String(value));
    return text;
  };
}
