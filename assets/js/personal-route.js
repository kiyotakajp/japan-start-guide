(function () {
    "use strict";

    const draftKey = "jsgPersonalRouteDraftV1";
    const resultKey = "jsgPersonalRouteResultV1";
    const form = document.getElementById("routeForm");
    const result = document.getElementById("routeResult");
    if (!form || !result || form.dataset.routeInitialized === "true") return;
    form.dataset.routeInitialized = "true";
    // Do not expose the native, pre-quiz form before local answers are restored.
    form.hidden = true;
    form.setAttribute("inert", "");

    const localeData = {
        ru: {
            eyebrow: "ТВОЙ ПУТЬ", title: "Собери персональный маршрут в Японию", intro: "Ответь на несколько вопросов. Сайт подберёт понятную отправную точку и три ближайших действия.", privacy: "Ответы остаются в этом браузере. В аккаунт они попадут только после твоего нажатия.",
            goalTitle: "Что ты хочешь сделать в Японии?", goalText: "Выбери главную цель. Её всегда можно изменить позже.", goalLegend: "Главная цель", goalStudy: "Учиться", goalStudyHint: "Школа, колледж или университет", goalWork: "Работать", goalWorkHint: "Подготовка к поиску работы", goalMove: "Переехать", goalMoveHint: "Хочу жить в Японии, но пока выбираю между учёбой и работой", goalTravel: "Путешествовать", goalTravelHint: "Маршрут, даты и бюджет",
            profileTitle: "Какая у тебя исходная ситуация?", profileText: "Возраст — только контекст. Рекомендация строится по сочетанию ответов.", ageLabel: "Возрастная группа", educationLabel: "Образование", japaneseLabel: "Японский язык", experienceLabel: "Опыт работы", travelStyleLabel: "Что интереснее всего?", tripDaysLabel: "Сколько дней?",
            planTitle: "Какие у тебя условия?", planText: "Это ориентир для первого плана, а не проверка права на визу или поступление.", budgetLabel: "Доступный бюджет, ¥", targetLabel: "Когда хочешь приехать?", cityLabel: "Предпочтительный город", companionsLabel: "С кем планируешь?", back: "Назад", next: "Продолжить", build: "Показать мой маршрут",
            select: "Выбери вариант", steps: ["Цель", "Исходная ситуация", "Сроки и бюджет"], error: "Заполни отмеченные поля, чтобы продолжить.", resultKicker: "РЕКОМЕНДОВАННАЯ ОТПРАВНАЯ ТОЧКА", scoreLabel: "План собран", scoreHint: "Три следующих действия — ниже. Требования нужно проверить отдельно.", why: "Почему такой маршрут", nextActions: "Три ближайших действия", source: "Сверь актуальные требования в официальном источнике:", saveAccount: "Сохранить в кабинет", restart: "Пройти заново", localSaved: "Маршрут сохранён на этом устройстве.", accountSaved: "Маршрут и три задачи добавлены в кабинет.", saveFailed: "Не удалось сохранить в кабинет. Маршрут остался на этом устройстве.", login: "Войти или зарегистрироваться →", saving: "Сохраняем…",
            factDate: "Ориентир", factCity: "Город", factBudget: "Бюджет", factContext: "Контекст", anyCity: "Можно уточнить позже", solo: "самостоятельно", partner: "с партнёром", family: "с семьёй", friends: "с друзьями",
            paceSoon: "Срок короткий: сначала проверь ближайшие наборы и доступность документов.", paceNormal: "Срок позволяет разбить подготовку на спокойные этапы.", budgetLow: "Бюджет требует особенно внимательно сравнить обязательные расходы и запас.", budgetOk: "Бюджет даёт основу для первого расчёта, но его нужно сверить с выбранным городом.", companionsReason: "План строится {{companions}} — расходы и документы нужно считать для всех участников.", officialStudy: "Study in Japan", officialWork: "Иммиграционная служба Японии", officialTravel: "JNTO — официальный туристический гид",
            options: {
                age: [["under20", "До 20"], ["20-29", "20–29"], ["30-39", "30–39"], ["40-49", "40–49"], ["50plus", "50+"]],
                education: [["school", "Школа / среднее"], ["college", "Колледж"], ["bachelor", "Бакалавриат"], ["master", "Магистратура и выше"]],
                japanese: [["none", "Пока не знаю"], ["n5", "Начальный / N5–N4"], ["n3", "Средний / N3"], ["n2", "Продвинутый / N2–N1"]],
                experience: [["none", "Нет опыта"], ["up2", "До 2 лет"], ["3plus", "3 года и больше"]],
                travelStyle: [["classic", "Первое знакомство"], ["culture", "Культура и история"], ["food", "Еда и города"], ["nature", "Природа и спокойный отдых"]],
                city: [["any", "Пока не решил(а)"], ["tokyo", "Токио"], ["osaka", "Осака"], ["kyoto", "Киото"], ["fukuoka", "Фукуока"], ["sapporo", "Саппоро"], ["okinawa", "Окинава"]],
                companions: [["solo", "Один / одна"], ["partner", "С партнёром"], ["family", "С семьёй"], ["friends", "С друзьями"]]
            },
            plans: {
                studyLanguage: ["Языковая школа как первый этап", "Сначала укрепи японский и параллельно сравни программы дальнейшего обучения.", ["Текущий уровень языка — главный практический разрыв перед учёбой.", "Языковая школа может дать время для адаптации и подготовки к следующему этапу."], [["Сравнить варианты учёбы", "move.html#study"], ["Посчитать цель и расходы", "account.html#budget"], ["Посмотреть ответы про учёбу", "videos.html#start-school"]]],
                studyAcademic: ["Прямой поиск колледжа или университета", "Уровень языка позволяет начать с требований конкретных программ и сроков подачи.", ["Продвинутый японский расширяет выбор программ.", "Предыдущее высшее образование помогает точнее выбрать следующий академический шаг."], [["Изучить учебные программы", "move.html#study"], ["Собрать финансовый план", "account.html#budget"], ["Проверить опыт в видео", "videos.html#start-school"]]],
                studyVocational: ["Профессиональный колледж как основной вариант", "Сравни направления, требования и перспективы трудоустройства после обучения.", ["Уровень языка уже подходит для более предметного поиска.", "Профессиональная программа связывает обучение с конкретной специальностью."], [["Сравнить колледжи", "move.html#study"], ["Посчитать бюджет", "account.html#budget"], ["Сохранить вопросы к школам", "account.html#tasks"]]],
                workCompany: ["Прямой поиск работодателя", "Начни с японского резюме, подходящих вакансий и проверки визового основания.", ["Продвинутый японский снижает языковой барьер при найме.", "Опыт от трёх лет даёт материал для сильного портфолио и резюме."], [["Открыть маршрут работы", "move.html#work"], ["Составить список задач", "account.html#tasks"], ["Проверить официальные статусы", "https://www.moj.go.jp/isa/"]]],
                workSkilled: ["Подготовка к практической работе", "Определи востребованную сферу, подтяни профессиональный японский и проверь подходящий статус пребывания.", ["Средний японский — рабочая база, которую стоит связать с профессией.", "Практический опыт поможет выбрать более реалистичный тип вакансий."], [["Сравнить рабочие пути", "move.html#work"], ["Добавить этапы в чек-лист", "account.html#tasks"], ["Посмотреть видеоответы", "videos.html"]]],
                workPrep: ["Подготовка к трудоустройству", "Выбери подходящие вакансии, сопоставь их требования со своими навыками и подготовь резюме. Язык и опыт учитываются отдельно.", ["Для поиска работы важны требования конкретной вакансии, профессиональные навыки и основание для пребывания.", "Недостаток опыта сам по себе не означает, что нужно поступать в университет."], [["Разобраться с рабочими путями", "move.html#work"], ["Подготовить резюме и портфолио", "account.html#tasks"], ["Проверить официальные статусы", "https://www.moj.go.jp/isa/"]]],
                moveFoundation: ["Сначала выбрать основание для переезда", "Переезд начинается не с города, а с понятного основания: учёба, работа или семья.", ["Для долгого пребывания нужен конкретный и проверяемый маршрут.", "После выбора основания можно точно считать документы, сроки и бюджет."], [["Сравнить учёбу и работу", "move.html"], ["Посчитать финансовую цель", "account.html#budget"], ["Проверить официальные статусы", "https://www.moj.go.jp/isa/"]]],
                travelClassic: ["Первое путешествие: Токио — Киото — Осака", "Начни с готового маршрута, затем подстрой длительность, жильё и транспорт под бюджет.", ["Классический маршрут даёт разные стороны Японии без сложной логистики.", "Количество дней и компания уже учтены как рамки плана."], [["Открыть готовые маршруты", "travel.html#readyRoutes"], ["Рассчитать поездку", "travel.html#tripBudgetCalculator"], ["Сохранить места", "travel.html#travelPlanner"]]],
                travelCulture: ["Культурный маршрут: Киото и Нара", "Собери поездку вокруг храмов, старых районов и спокойных дневных маршрутов.", ["Выбранный интерес лучше раскрывается в регионе Кансай.", "Маршрут можно расширить Осакой без сложных переездов."], [["Открыть культурные маршруты", "travel.html#readyRoutes"], ["Рассчитать поездку", "travel.html#tripBudgetCalculator"], ["Посмотреть советы в видео", "videos.html"]]],
                travelFood: ["Гастрономический маршрут: Осака и Токио", "Сочетай рынки, вечерние районы и небольшие однодневные выезды.", ["Осака подходит для уличной еды, Токио — для разнообразия районов.", "Бюджет важно разделить на жильё, транспорт и ежедневные траты."], [["Открыть маршруты по еде", "travel.html#readyRoutes"], ["Рассчитать бюджет", "travel.html#tripBudgetCalculator"], ["Выбрать города", "travel.html#travelPlanner"]]],
                travelNature: ["Спокойная Япония: природа и небольшие города", "Выбери один регион и оставь свободные дни вместо частых переездов.", ["Такой темп лучше соответствует природе и отдыху.", "Один регион делает логистику и бюджет понятнее."], [["Найти спокойный маршрут", "travel.html#readyRoutes"], ["Рассчитать поездку", "travel.html#tripBudgetCalculator"], ["Добавить места на карту", "travel.html#travelPlanner"]]]
            }
        },
        en: {
            eyebrow: "YOUR PATH", title: "Build your personal route to Japan", intro: "Answer a few questions. The guide will suggest a clear starting point and three next actions.", privacy: "Answers stay in this browser. They are added to your account only when you choose to save them.",
            goalTitle: "What do you want to do in Japan?", goalText: "Choose your main goal. You can change it later.", goalLegend: "Main goal", goalStudy: "Study", goalStudyHint: "Language school, college or university", goalWork: "Work", goalWorkHint: "Prepare for a job search", goalMove: "Move", goalMoveHint: "I want to live in Japan, but have not chosen between study and work", goalTravel: "Travel", goalTravelHint: "Route, dates and budget",
            profileTitle: "What is your starting point?", profileText: "Age is context only. The recommendation combines all your answers.", ageLabel: "Age group", educationLabel: "Education", japaneseLabel: "Japanese level", experienceLabel: "Work experience", travelStyleLabel: "What interests you most?", tripDaysLabel: "How many days?",
            planTitle: "What are your constraints?", planText: "This is a planning guide, not a visa or admission eligibility check.", budgetLabel: "Available budget, ¥", targetLabel: "When do you want to arrive?", cityLabel: "Preferred city", companionsLabel: "Who are you going with?", back: "Back", next: "Continue", build: "Show my route",
            select: "Select an option", steps: ["Goal", "Starting point", "Timing and budget"], error: "Complete the highlighted fields to continue.", resultKicker: "RECOMMENDED STARTING POINT", scoreLabel: "Plan assembled", scoreHint: "Your next three actions are below. Check eligibility separately.", why: "Why this route", nextActions: "Your next three actions", source: "Check current requirements at the official source:", saveAccount: "Save to account", restart: "Start again", localSaved: "Route saved on this device.", accountSaved: "Route and three tasks added to your account.", saveFailed: "Could not save to your account. The route is still on this device.", login: "Sign in or create an account →", saving: "Saving…",
            factDate: "Target", factCity: "City", factBudget: "Budget", factContext: "Context", anyCity: "Decide later", solo: "on your own", partner: "with a partner", family: "with family", friends: "with friends",
            paceSoon: "The timeline is short: check the nearest intakes and document availability first.", paceNormal: "The timeline lets you divide preparation into manageable stages.", budgetLow: "The budget needs a careful check of mandatory costs and contingency.", budgetOk: "The budget is a useful starting point, but compare it with your chosen city.", companionsReason: "This plan is for travelling {{companions}}; calculate costs and documents for everyone.", officialStudy: "Study in Japan", officialWork: "Immigration Services Agency of Japan", officialTravel: "JNTO official travel guide",
            options: {
                age: [["under20", "Under 20"], ["20-29", "20–29"], ["30-39", "30–39"], ["40-49", "40–49"], ["50plus", "50+"]], education: [["school", "Secondary school"], ["college", "College"], ["bachelor", "Bachelor's degree"], ["master", "Master's degree or higher"]], japanese: [["none", "Not yet"], ["n5", "Beginner / N5–N4"], ["n3", "Intermediate / N3"], ["n2", "Advanced / N2–N1"]], experience: [["none", "No experience"], ["up2", "Up to 2 years"], ["3plus", "3 years or more"]], travelStyle: [["classic", "First visit"], ["culture", "Culture and history"], ["food", "Food and cities"], ["nature", "Nature and a slower pace"]], city: [["any", "Not decided yet"], ["tokyo", "Tokyo"], ["osaka", "Osaka"], ["kyoto", "Kyoto"], ["fukuoka", "Fukuoka"], ["sapporo", "Sapporo"], ["okinawa", "Okinawa"]], companions: [["solo", "Solo"], ["partner", "With a partner"], ["family", "With family"], ["friends", "With friends"]]
            },
            plans: {
                studyLanguage: ["Language school as your first stage", "Build your Japanese first while comparing the study programmes you want to enter next.", ["Your current language level is the main practical gap before study.", "Language school can give you time to adapt and prepare for the next stage."], [["Compare study options", "move.html#study"], ["Plan your savings and costs", "account.html#budget"], ["Watch study answers", "videos.html#start-school"]]],
                studyAcademic: ["Apply directly to a college or university", "Your language level lets you focus on programme requirements and application dates.", ["Advanced Japanese opens a wider range of programmes.", "Previous higher education helps define the right academic next step."], [["Explore study programmes", "move.html#study"], ["Build a financial plan", "account.html#budget"], ["Check real experience in videos", "videos.html#start-school"]]],
                studyVocational: ["A vocational college as your main option", "Compare fields, admission requirements and employment prospects after graduation.", ["Your language level supports a more focused search.", "A vocational programme connects study to a specific profession."], [["Compare vocational colleges", "move.html#study"], ["Estimate your budget", "account.html#budget"], ["Save questions for schools", "account.html#tasks"]]],
                workCompany: ["Search directly for an employer", "Start with a Japanese resume, suitable roles and a check of your residence-status basis.", ["Advanced Japanese reduces the language barrier in hiring.", "Three or more years of experience gives you material for a strong portfolio and resume."], [["Open the work route", "move.html#work"], ["Create a task list", "account.html#tasks"], ["Check official statuses", "https://www.moj.go.jp/isa/"]]],
                workSkilled: ["Prepare for a practical work route", "Choose an in-demand field, improve job-specific Japanese and check the relevant residence status.", ["Intermediate Japanese is a base you can connect to a profession.", "Practical experience helps narrow the search to realistic roles."], [["Compare work routes", "move.html#work"], ["Add checklist stages", "account.html#tasks"], ["Watch video answers", "videos.html"]]],
                workPrep: ["Prepare for employment", "Choose relevant roles, compare their requirements with your skills and prepare your resume. Language and experience are considered separately.", ["A job search depends on the specific role, professional skills and residence-status requirements.", "Limited experience alone does not mean you need to enrol in a university."], [["Explore work routes", "move.html#work"], ["Prepare a resume and portfolio", "account.html#tasks"], ["Check official statuses", "https://www.moj.go.jp/isa/"]]],
                moveFoundation: ["Choose your basis for moving first", "A long-term move starts with a clear basis: study, work or family.", ["Long-term residence needs a specific, verifiable route.", "Once the basis is chosen, documents, timing and costs become clearer."], [["Compare study and work", "move.html"], ["Set a financial target", "account.html#budget"], ["Check official statuses", "https://www.moj.go.jp/isa/"]]],
                travelClassic: ["First trip: Tokyo — Kyoto — Osaka", "Start with a proven route, then adjust its length, accommodation and transport to your budget.", ["The classic route shows different sides of Japan without complex logistics.", "Trip length and party size already frame the plan."], [["Open ready-made routes", "travel.html#readyRoutes"], ["Estimate the trip", "travel.html#tripBudgetCalculator"], ["Save places", "travel.html#travelPlanner"]]],
                travelCulture: ["Culture route: Kyoto and Nara", "Build the trip around temples, old neighbourhoods and slower day routes.", ["The Kansai region fits your chosen interest particularly well.", "You can add Osaka without complicated transfers."], [["Open culture routes", "travel.html#readyRoutes"], ["Estimate the trip", "travel.html#tripBudgetCalculator"], ["Watch practical advice", "videos.html"]]],
                travelFood: ["Food route: Osaka and Tokyo", "Combine markets, evening districts and a few short day trips.", ["Osaka suits street food; Tokyo offers exceptional neighbourhood variety.", "Split the budget into accommodation, transport and daily spending."], [["Open food routes", "travel.html#readyRoutes"], ["Estimate the budget", "travel.html#tripBudgetCalculator"], ["Choose cities", "travel.html#travelPlanner"]]],
                travelNature: ["A slower Japan: nature and smaller cities", "Choose one region and keep free days instead of making frequent transfers.", ["A slower pace fits nature and recovery time.", "One region keeps logistics and costs easier to understand."], [["Find a slower route", "travel.html#readyRoutes"], ["Estimate the trip", "travel.html#tripBudgetCalculator"], ["Add places to the map", "travel.html#travelPlanner"]]]
            }
        },
        jp: {
            eyebrow: "あなたのルート", title: "自分に合う日本へのルートを作る", intro: "いくつかの質問に答えると、出発点と次の3つの行動がわかります。", privacy: "回答はこのブラウザに保存されます。自分で保存を選ぶまで、アカウントには追加されません。",
            goalTitle: "日本で何をしたいですか？", goalText: "一番大切な目的を選んでください。後で変更できます。", goalLegend: "主な目的", goalStudy: "留学", goalStudyHint: "日本語学校・専門学校・大学", goalWork: "就職", goalWorkHint: "仕事探しの準備", goalMove: "移住", goalMoveHint: "日本に住みたいけれど、留学か就職かはまだ未定", goalTravel: "旅行", goalTravelHint: "ルート・日程・予算",
            profileTitle: "現在の状況を教えてください", profileText: "年齢だけで判断しません。すべての回答を組み合わせて提案します。", ageLabel: "年齢層", educationLabel: "最終学歴", japaneseLabel: "日本語レベル", experienceLabel: "職歴", travelStyleLabel: "一番興味があること", tripDaysLabel: "旅行日数",
            planTitle: "希望する条件を教えてください", planText: "計画の目安であり、ビザや入学資格の判定ではありません。", budgetLabel: "利用できる予算・円", targetLabel: "来日の希望時期", cityLabel: "希望する都市", companionsLabel: "同行者", back: "戻る", next: "次へ", build: "ルートを見る",
            select: "選択してください", steps: ["目的", "現在の状況", "時期と予算"], error: "続けるには、必要な項目を入力してください。", resultKicker: "おすすめの出発点", scoreLabel: "計画ができました", scoreHint: "次の3つの行動を確認しましょう。応募・在留条件は別途確認が必要です。", why: "このルートを勧める理由", nextActions: "次の3つの行動", source: "最新の条件は公式サイトで確認してください：", saveAccount: "マイページに保存", restart: "もう一度作る", localSaved: "この端末にルートを保存しました。", accountSaved: "ルートと3つのタスクをマイページに追加しました。", saveFailed: "マイページに保存できませんでした。ルートはこの端末に残っています。", login: "ログイン・新規登録 →", saving: "保存中…",
            factDate: "目標時期", factCity: "都市", factBudget: "予算", factContext: "条件", anyCity: "後で決める", solo: "一人で", partner: "パートナーと", family: "家族と", friends: "友人と",
            paceSoon: "準備期間が短いため、直近の募集時期と書類の準備状況を先に確認しましょう。", paceNormal: "準備を無理のない段階に分けられる期間があります。", budgetLow: "必要経費と予備費を特に丁寧に比較する必要があります。", budgetOk: "最初の試算に使える予算ですが、希望都市の費用と照らし合わせましょう。", companionsReason: "{{companions}}の計画です。全員分の費用と必要書類を確認しましょう。", officialStudy: "Study in Japan", officialWork: "出入国在留管理庁", officialTravel: "日本政府観光局（JNTO）",
            options: {
                age: [["under20", "20歳未満"], ["20-29", "20～29歳"], ["30-39", "30～39歳"], ["40-49", "40～49歳"], ["50plus", "50歳以上"]], education: [["school", "高校まで"], ["college", "短大・専門学校"], ["bachelor", "大学卒"], ["master", "大学院卒以上"]], japanese: [["none", "まだ学んでいない"], ["n5", "初級・N5～N4"], ["n3", "中級・N3"], ["n2", "上級・N2～N1"]], experience: [["none", "職歴なし"], ["up2", "2年未満"], ["3plus", "3年以上"]], travelStyle: [["classic", "初めての日本"], ["culture", "文化と歴史"], ["food", "食と都市"], ["nature", "自然とのんびり旅"]], city: [["any", "まだ決めていない"], ["tokyo", "東京"], ["osaka", "大阪"], ["kyoto", "京都"], ["fukuoka", "福岡"], ["sapporo", "札幌"], ["okinawa", "沖縄"]], companions: [["solo", "一人"], ["partner", "パートナー"], ["family", "家族"], ["friends", "友人"]]
            },
            plans: {
                studyLanguage: ["最初の段階は日本語学校", "まず日本語力を伸ばしながら、その後に進む学校やプログラムを比較しましょう。", ["現在の日本語力が、留学準備で最初に埋めたい差です。", "日本語学校では、生活に慣れながら次の進学準備ができます。"], [["留学方法を比較する", "move.html#study"], ["貯金と費用を計算する", "account.html#budget"], ["留学動画を見る", "videos.html#start-school"]]],
                studyAcademic: ["専門学校・大学へ直接出願", "現在の日本語力なら、各プログラムの条件と出願時期を具体的に調べられます。", ["高い日本語力により選べるプログラムが増えます。", "これまでの高等教育を基に次の学習段階を選べます。"], [["学校を調べる", "move.html#study"], ["資金計画を作る", "account.html#budget"], ["体験動画を見る", "videos.html#start-school"]]],
                studyVocational: ["専門学校を中心に検討", "分野、入学条件、卒業後の就職を比較しましょう。", ["現在の日本語力なら具体的な学校探しを始められます。", "専門課程は学習と仕事を結びつけやすい選択肢です。"], [["専門学校を比較する", "move.html#study"], ["予算を計算する", "account.html#budget"], ["学校への質問を保存する", "account.html#tasks"]]],
                workCompany: ["企業への直接応募", "日本語の履歴書、適切な求人、在留資格の確認から始めましょう。", ["高い日本語力は採用時の言葉の壁を小さくします。", "3年以上の経験を履歴書やポートフォリオに活用できます。"], [["就職ルートを見る", "move.html#work"], ["タスクを作る", "account.html#tasks"], ["在留資格を確認する", "https://www.moj.go.jp/isa/"]]],
                workSkilled: ["実務型の就職ルートを準備", "需要のある分野を選び、仕事で使う日本語を伸ばし、在留資格を確認しましょう。", ["中級の日本語を職種に結びつけられます。", "実務経験を基に現実的な求人を絞れます。"], [["就職方法を比較する", "move.html#work"], ["準備タスクを追加する", "account.html#tasks"], ["動画で確認する", "videos.html"]]],
                workPrep: ["就職に向けた準備", "希望職種を選び、応募条件と自分のスキルを比較して履歴書を準備しましょう。日本語力と職歴は別々に考えます。", ["仕事探しでは、求人ごとの条件、専門スキル、在留資格を確認しましょう。", "職歴が少ないという理由だけで大学への進学が必要になるわけではありません。"], [["就職ルートを調べる", "move.html#work"], ["履歴書とポートフォリオを準備する", "account.html#tasks"], ["在留資格を確認する", "https://www.moj.go.jp/isa/"]]],
                moveFoundation: ["移住の基盤を先に選ぶ", "長期滞在には、留学・就職・家族など明確な基盤が必要です。", ["長期滞在には確認できる具体的なルートが必要です。", "基盤を選ぶと、書類・時期・費用を正確に考えられます。"], [["留学と就職を比較する", "move.html"], ["資金目標を作る", "account.html#budget"], ["在留資格を確認する", "https://www.moj.go.jp/isa/"]]],
                travelClassic: ["初めての旅：東京・京都・大阪", "定番ルートを基に、日数、宿泊、交通を予算に合わせて調整しましょう。", ["複雑な移動を避けながら日本の様々な魅力を体験できます。", "旅行日数と人数を計画の条件に入れています。"], [["モデルコースを見る", "travel.html#readyRoutes"], ["旅行費用を計算する", "travel.html#tripBudgetCalculator"], ["場所を保存する", "travel.html#travelPlanner"]]],
                travelCulture: ["文化の旅：京都と奈良", "寺社、古い町並み、ゆったりした一日のルートを中心に作りましょう。", ["関西は選んだ興味に特に合う地域です。", "複雑な移動なしで大阪も追加できます。"], [["文化ルートを見る", "travel.html#readyRoutes"], ["旅行費用を計算する", "travel.html#tripBudgetCalculator"], ["動画でヒントを見る", "videos.html"]]],
                travelFood: ["食の旅：大阪と東京", "市場、夜の街、短い日帰り旅行を組み合わせましょう。", ["大阪では食べ歩き、東京では多様な街を楽しめます。", "宿泊、交通、毎日の食費に予算を分けましょう。"], [["食のルートを見る", "travel.html#readyRoutes"], ["予算を計算する", "travel.html#tripBudgetCalculator"], ["都市を選ぶ", "travel.html#travelPlanner"]]],
                travelNature: ["自然と小さな町を楽しむゆったり旅", "一つの地域を選び、移動を増やさず自由な日を残しましょう。", ["ゆったりしたペースは自然と休息に合います。", "一地域に絞ると移動と費用がわかりやすくなります。"], [["ゆったりルートを探す", "travel.html#readyRoutes"], ["旅行費用を計算する", "travel.html#tripBudgetCalculator"], ["地図に場所を追加する", "travel.html#travelPlanner"]]]
            }
        }
    };

    // Destinations added with the shared study catalogue must also be selectable
    // in the first questionnaire, not only after a route has been generated.
    for (const [lang, copy] of Object.entries(localeData)) {
        for (const city of ["Nagoya", "Kobe", "Kanazawa", "Hiroshima", "Higashihiroshima", "Yokohama", "Tsukuba", "Nagano", "Okazaki", "Sendai", "Beppu", "Nara", "Kumamoto", "Kagoshima"]) {
            copy.options.city.push([city.toLowerCase(), JSGGuideCatalog.cityLabel(city, lang)]);
        }
    }
    const nextButton = document.getElementById("routeNext");
    const backButton = document.getElementById("routeBack");
    const error = document.getElementById("routeFormError");
    const startup = document.getElementById("routeStartup");
    const startLocal = startup?.querySelector("[data-route-start-local]");
    let startupComplete = false;
    let restoringSaved = false;
    let restoreCancelled = false;
    let restoreTimer;
    let currentAnswers = null;
    let saving = false;
    let studyController = null;
    let careerController = null;
    let compareController = null;
    let flowController = null;
    let tripController = null;
    let workController = null;
    let impactController = null;
    let updateWorkRegions = () => {};
    const quiz = window.JSGRouteQuiz.mount(form, language, () => copy());

    function validAnswers(data) {
        if (!data || typeof data !== "object" || !["study", "work", "move", "travel"].includes(data.goal)) return false;
        const groups = ["city", "companions", ...(data.goal === "travel" ? ["travelStyle"] : ["age", "education", "japanese", ...(data.goal === "study" ? [] : ["experience"])])];
        return groups.every((group) => (JSGRouteLanguages.options(group, "en", localeData.en.options[group]) || localeData.en.options[group]).some(([key]) => key === data[group]))
            && (data.budget === null && data.budgetUnknown === true || Number.isSafeInteger(data.budget) && data.budget >= 0 && data.budget <= 50000000)
            && (data.targetDate === "" && data.targetUnknown === true || typeof data.targetDate === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(data.targetDate))
            && (data.goal !== "travel" || data.tripDays === null && data.tripDaysUnknown === true || Number.isInteger(data.tripDays) && data.tripDays >= 1 && data.tripDays <= 60);
    }

    function storeLocally(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { storageWarning(); return false; }
    }

    function language() {
        let preference;
        try { preference = localStorage.getItem("siteLanguage"); } catch { /* Optional preference. */ }
        const value = window.appI18n?.getLanguage?.() || preference || "ru";
        return localeData[value] ? value : "ru";
    }

    function storageWarning() {
        let notice = document.getElementById("routeStorageWarning");
        if (!notice) {
            notice = document.createElement("p"); notice.id = "routeStorageWarning";
            notice.className = "route-privacy"; notice.setAttribute("role", "status");
            document.getElementById("routeApp").prepend(notice);
        }
        notice.textContent = {
            ru: "Браузер не даёт изменить локальные данные. Анкета работает, но сохранение и сброс черновика на этом устройстве не подтверждены. Сохрани маршрут в кабинет перед закрытием.",
            en: "Browser storage is unavailable. The questionnaire works, but saving or resetting this device's draft cannot be confirmed. Save your route to your account before closing.",
            jp: "ブラウザの保存領域を利用できません。質問には回答できますが、この端末の下書きの保存・リセットは確認できません。閉じる前にマイページへ保存してください。"
        }[language()];
    }

    function copy() { return localeData[language()]; }
    function startupCopy() {
        return {
            ru: { loading: "Готовим анкету…", saved: "Открываем сохранённый маршрут… Можно не ждать и продолжить с местным черновиком.", local: "Продолжить с черновиком на этом устройстве", timeout: "Загрузка сохранённого маршрута заняла слишком много времени. Открыт черновик на этом устройстве; ответы не потеряны. Сохранённый маршрут можно открыть позже из кабинета." },
            en: { loading: "Preparing your questionnaire…", saved: "Opening your saved route… You can continue with the draft on this device without waiting.", local: "Continue with the draft on this device", timeout: "Loading the saved route took too long. The draft on this device is open; your answers are preserved. You can open the saved route from your account later." },
            jp: { loading: "質問を準備しています…", saved: "保存済みルートを開いています… 待たずに、この端末の下書きを続けることもできます。", local: "この端末の下書きを続ける", timeout: "保存済みルートの読み込みに時間がかかっています。この端末の下書きを開きました。回答は保持されています。保存済みルートは後でマイページから開けます。" }
        }[language()];
    }

    function renderStartup() {
        const status = startup?.querySelector("[data-route-startup-status]");
        if (status) status.textContent = startupCopy()[restoringSaved ? "saved" : "loading"];
        if (startLocal) { startLocal.textContent = startupCopy().local; startLocal.hidden = !restoringSaved; }
    }

    function finishStartup() {
        if (startupComplete) return;
        startupComplete = true;
        window.clearTimeout(restoreTimer);
        document.getElementById("routeApp")?.setAttribute("aria-busy", "false");
        if (startup) startup.hidden = true;
        form.removeAttribute("inert");
        if (result.hidden) {
            form.hidden = false;
            document.querySelector(".route-progress-wrap").hidden = false;
            quiz.render();
        }
    }

    function continueLocally() {
        if (!restoringSaved) return;
        // A response from an abandoned restore must never replace newer input.
        restoreCancelled = true;
        restoringSaved = false;
        const url = new URL(location.href);
        url.searchParams.delete("saved");
        url.searchParams.delete("edit");
        if (url.hash === "#result") url.hash = "";
        history.replaceState(null, "", url.pathname + url.search + url.hash);
        finishStartup();
        if (document.activeElement === startLocal) quiz.focus();
    }
    function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[character]); }
    function interpolate(text, values) { return text.replace(/\{\{(\w+)\}\}/g, (_match, key) => values[key] || ""); }
    function selectedLabel(group, value) { return (JSGRouteLanguages.options(group, language(), copy().options[group]) || copy().options[group])?.find(([key]) => key === value)?.[1] || value; }

    function populateSelect(select) {
        const value = select.value;
        const group = select.dataset.routeOptions;
        const choices = JSGRouteLanguages.options(group, language(), copy().options[group]) || copy().options[group] || JSGWorkGuide.options(language())[group];
        select.replaceChildren(new Option(copy().select, ""), ...choices.map(([key, label]) => new Option(label, key)));
        if ([...select.options].some((option) => option.value === value)) select.value = value;
    }

    function renderCopy() {
        renderStartup();
        if (document.getElementById("routeStorageWarning")) storageWarning();
        document.querySelectorAll("[data-route-copy]").forEach((element) => {
            const value = copy()[element.dataset.routeCopy];
            if (value) element.textContent = value;
        });
        document.querySelectorAll("[data-route-options]").forEach(populateSelect);
        document.title = `${copy().title} — Japan Start Guide`;
        document.querySelector('[data-route-copy="budgetLabel"]').textContent = catalogCopy[language()].budgetLabel;
        document.querySelector('[data-route-copy="planText"]').textContent = catalogCopy[language()].budgetNote;
        updateLanguageAdvice();
        for (const [name, id] of [["workTarget", "routeWorkTargetLabel"], ["workSector", "routeWorkSectorLabel"]]) document.getElementById(id).textContent = JSGWorkGuide.questions(language())[name][0];
        for (const [name, id] of [["english", "routeEnglishLabel"], ["studyTeaching", "routeTeachingLabel"]]) document.getElementById(id).textContent = JSGRouteLanguages.question(name, language())[0];
        quiz.refresh();
        if (currentAnswers) renderResult(currentAnswers, false);
    }

    function updateProfiles() {
        const travel = form.elements.goal.value === "travel";
        for (const field of document.querySelectorAll("[data-relocation-profile] select")) {
            field.disabled = travel;
            field.required = !travel;
        }
        const travelGroup = document.querySelector("[data-travel-profile]");
        travelGroup.hidden = !travel;
        for (const field of travelGroup.querySelectorAll("input,select")) {
            field.disabled = !travel;
            field.required = travel;
        }
        document.querySelector("[data-relocation-profile]").hidden = travel;
        const target = form.elements.studyTarget;
        target.disabled = form.elements.goal.value !== "study";
        target.required = false;
        target.closest("label").hidden = target.disabled;
        form.elements.workTarget.disabled = form.elements.goal.value !== "work";
        form.elements.workTarget.required = false;
        form.elements.workSector.disabled = form.elements.workTarget.disabled || form.elements.workTarget.value !== "ssw";
        form.elements.workSector.required = false;
        form.elements.experience.disabled = travel || form.elements.goal.value === "study";
        form.elements.experience.required = !form.elements.experience.disabled;
        form.elements.age.disabled = travel;
        form.elements.age.required = !travel;
        for (const name of ["studyTeaching", "english"]) {
            form.elements[name].disabled = target.disabled || target.value === "language";
            form.elements[name].required = !form.elements[name].disabled;
        }
        updateLanguageAdvice();
    }

    function updateLanguageAdvice() {
        if (!window.JSGRoutePath) return;
        const c = JSGRoutePath.copy[language()];
        document.getElementById("routeStudyTargetLabel").textContent = c.target;
        [...form.elements.studyTarget.options].forEach((option, i) => { option.textContent = c.targets[i]; });
        JSGRoutePath.panel(document.getElementById("routeLanguageAdvice"), getAnswers(), language(), value => {
            if (value === "english") {
                form.elements.studyTeaching.value = "english";
                form.elements.studyTeaching.dispatchEvent(new Event("change", { bubbles: true }));
                quiz.restore("studyTeaching"); quiz.focus(); error.hidden = true; saveDraft();
                return;
            }
            if (!validateStep({ choosingPreparation: value === "school" })) return;
            form.elements.languagePath.value = value;
            if (value === "skip") form.elements.languageSchool.value = "";
            // "Japanese only" and "skip Japanese school" must not contradict.
            if (value === "skip" && form.elements.studyTarget.value === "language") form.elements.studyTarget.value = "undecided";
            updateProfiles();
            if (value === "school") {
                quiz.restore("languageSchool"); quiz.focus(); error.hidden = true; saveDraft();
            } else advanceQuiz();
        }, { questionnaire: true });
    }

    function updateStep() {
        quiz.render();
        error.hidden = true;
    }

    function validateStep({ choosingPreparation = false } = {}) {
        if (!choosingPreparation && !quiz.validatePreparation()) return false;
        if (!quiz.validateEducation()) return false;
        const fields = quiz.fields().filter((field) => !field.disabled && field.required);
        const invalid = fields.find((field) => field.type === "radio" ? !form.elements[field.name].value : !field.value || !field.checkValidity());
        if (!invalid) return true;
        error.textContent = copy().error;
        error.hidden = false;
        quiz.invalidFocus();
        return false;
    }

    function getAnswers() {
        const values = Object.fromEntries(new FormData(form).entries());
        const answers = {
            goal: values.goal,
            age: values.age,
            education: values.education || "",
            educationBasis: values.educationBasis || "",
            educationWorkTarget: values.goal === "study" && values.educationWorkTarget === "company" ? "company" : "",
            educationInstitution: values.educationInstitution || "",
            japanese: values.japanese || "",
            ...JSGRouteLanguages.normalize(values),
            studyTarget: values.studyTarget || "undecided",
            ...JSGWorkGuide.normalize({workTarget: values.workTarget, workSector: values.workSector}),
            languagePath: ["school", "skip"].includes(values.languagePath) ? values.languagePath : "",
            experience: values.experience || "",
            travelStyle: values.travelStyle || "",
            tripDays: values.tripDaysUnknown === "true" ? null : Number(values.tripDays || 0),
            tripDaysUnknown: values.tripDaysUnknown === "true",
            budget: values.budgetUnknown === "true" ? null : Number(values.budget || 0),
            budgetUnknown: values.budgetUnknown === "true",
            targetDate: values.targetUnknown === "true" ? "" : values.targetDate,
            targetUnknown: values.targetUnknown === "true",
            city: values.city,
            companions: values.companions
        };
        if (answers.languagePath === "school" && answers.goal !== "travel") {
            const selected = JSGRouteQuiz.selectedSchool(values.languageSchool);
            answers.languageSchool = selected?.value || (values.languageSchool === "later" ? "later" : "");
            if (selected && selected.city.toLowerCase() === answers.city) {
                answers.studyPlan = { ...JSGStudyPlan.normalize(undefined, answers, JSGGuideCatalog), school: selected.school.id, city: selected.city, confirmed: true };
            }
        }
        if (answers.educationWorkTarget === "company") {
            answers.careerPlan = JSGStudyCareer.normalize({ enabled: true, workTarget: "company" });
            const chosen = JSGRouteQuiz.selectedInstitution(values.educationInstitution, answers.studyTarget);
            if (chosen && !JSGRouteLanguages.educationState(answers).blocked) {
                if (answers.studyPlan?.confirmed) {
                    answers.studyPlan.continuation = JSGStudyContinuation.normalize({ enabled: true, type: answers.studyTarget, school: chosen.school.id, city: chosen.city }, answers.studyPlan, answers.studyTarget);
                } else if (answers.languagePath !== "school") {
                    answers.studyPlan = JSGStudyPlan.normalize({ school: chosen.school.id, city: chosen.city, confirmed: true, months: answers.studyTarget === "university" ? 48 : 24 }, answers, JSGGuideCatalog);
                }
            }
        }
        return answers;
    }

    // School-detail links are only applied after the visitor completes the chosen
    // route. They never open a second calculator or override a different city/goal.
    function applyRequestedSchool(answers) {
        const request = window.JSGTuitionEstimate?.readRequest(location.search);
        if (!request || !JSGRouteMatcher.languagePath(answers) || answers.studyPlan?.confirmed) return answers;
        const school = JSGStudyPlan.schools(JSGGuideCatalog).find(item => item.id === request.school);
        const city = JSGGuideCatalog.schoolCities(school).find(value => value.toLowerCase() === answers.city);
        if (!city || request.city && request.city !== city) return answers;
        return { ...answers, studyPlan: { ...JSGStudyPlan.normalize(undefined, answers, JSGGuideCatalog), school: request.school, confirmed: true, city, months: request.months } };
    }

    function choosePlan(data) {
        if (data.goal === "travel") { const style = data.travelStyle === 'any' ? 'classic' : data.travelStyle || 'classic'; return `travel${style[0].toUpperCase()}${style.slice(1)}`; }
        if (window.JSGRouteMatcher?.languagePath(data)) return "studyLanguage";
        if (data.goal === "move") return "moveFoundation";
        if (data.goal === "study") {
            if (data.studyTarget === "college") return "studyVocational";
            if (data.studyTarget === "university") return "studyAcademic";
            return ["bachelor", "master"].includes(data.education) ? "studyAcademic" : "studyVocational";
        }
        if (data.japanese === "n2" && data.experience === "3plus") return "workCompany";
        if (["n2", "n3"].includes(data.japanese) && ["up2", "3plus"].includes(data.experience)) return "workSkilled";
        return "workPrep";
    }

    function monthsUntil(targetDate) {
        const [year, month] = targetDate.split("-").map(Number);
        const now = new Date();
        return (year - now.getFullYear()) * 12 + month - now.getMonth() - 1;
    }

    function officialSource(goal) {
        if (goal === "travel") return [copy().officialTravel, "https://www.japan.travel/en/"];
        if (goal === "study") return [copy().officialStudy, "https://www.studyinjapan.go.jp/en/"];
        return [copy().officialWork, "https://www.moj.go.jp/isa/"];
    }

    function dateLabel(value) {
        if (!value) return quiz.copy().unknown;
        const [year, month] = value.split("-").map(Number);
        return new Intl.DateTimeFormat(language() === "jp" ? "ja-JP" : language() === "en" ? "en-US" : "ru-RU", { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));
    }

    function formatBudget(value) {
        if (value === null) return quiz.copy().unknown;
        return new Intl.NumberFormat(language() === "jp" ? "ja-JP" : language() === "en" ? "en-US" : "ru-RU", { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(value);
    }

    function recommendation(data) {
        let planKey = choosePlan(data);
        let plan = copy().plans[planKey];
        if (window.JSGRoutePath && window.JSGRouteMatcher) {
            const pathCopy = JSGRoutePath.copy[language()];
            if (JSGRouteMatcher.languagePath(data)) {
                const target = data.goal === "work" || data.goal === "move" ? data.goal : ["university", "college"].includes(data.studyTarget) ? data.studyTarget : "language";
                plan = [plan[0], pathCopy[target], [pathCopy.optional, pathCopy.language], plan[3]];
            } else if (data.goal === "study" && data.languagePath === "skip") {
                const target = JSGRouteMatcher.studyType(data);
                plan = [pathCopy.skipped, pathCopy[target], [pathCopy.optional, pathCopy[target]], plan[3]];
            }
        }
        if (data.goal === "work") {
            const work = JSGWorkGuide.recommendation(data, language());
            if (work && !JSGRouteMatcher.languagePath(data)) {
                if (work.title) planKey += `:${JSGWorkGuide.normalize(data).workTarget}`;
                plan = [work.title || plan[0], work.summary || plan[1], work.reasons || plan[2], work.actions];
            } else if (work?.title) {
                plan = [plan[0], JSGWorkGuide.languageAdvice(data, language()), plan[2], plan[3]];
            }
        }
        if (JSGRouteLanguages.exploresEnglish(data)) {
            planKey = "studyEnglish";
            plan = JSGRouteLanguages.recommendation(data, language());
        } else if (JSGRouteLanguages.considersEnglish(data)) {
            const lc = JSGRouteLanguages.copy[language()];
            plan = [plan[0], lc.schoolOnly, [lc.explanation, lc.schoolOnly], plan[3]];
        }
        if (JSGRouteLanguages.needsStudyChoice(data, JSGRouteMatcher.languagePath(data))) {
            planKey = 'studyExplore'; plan = JSGRouteLanguages.studyChoicePlan(language());
        }
        if (data.goal === "travel" && (Number.isInteger(data.tripDays) && data.tripDays < 6 || ["fukuoka", "sapporo", "okinawa"].includes(data.city))) {
            const city = selectedLabel("city", data.city === "any" ? "tokyo" : data.city);
            const localPlans = {
                ru: [`${city}: один регион без спешки`, "Построй поездку вокруг одного города и ближайших мест. Выбранные интересы помогут наполнить дни.", ["Короткой поездке или выбранному удалённому региону подходит меньше дальних переездов.", `Тема поездки: ${selectedLabel("travelStyle", data.travelStyle)}.`]],
                en: [`${city}: one region at your own pace`, "Build the trip around one city and nearby places. Use your interests to plan each day.", ["A short visit or a distant region works best with fewer long transfers.", `Trip focus: ${selectedLabel("travelStyle", data.travelStyle)}.`]],
                jp: [`${city}：一つの地域をゆっくり巡る`, "一つの都市と周辺の場所を中心に、興味に合わせて日程を組みましょう。", ["短い旅行や離れた地域では、長距離移動を減らすと計画しやすくなります。", `旅のテーマ：${selectedLabel("travelStyle", data.travelStyle)}。`]]
            };
            plan = [...localPlans[language()], plan[3]];
        }
        const context = data.goal === "travel" ? data.tripDaysUnknown ? quiz.copy().unknown : `${data.tripDays} ${language() === "jp" ? "日" : language() === "en" ? "days" : "дн."}` : selectedLabel("age", data.age);
        const companionKey = data.companions;
        const reasons = [...plan[2], !data.targetDate ? quiz.copy().datePending : monthsUntil(data.targetDate) < 6 ? copy().paceSoon : copy().paceNormal, data.budget === null ? quiz.copy().budgetPending : copy().budgetOk];
        if (!["solo", "unknown"].includes(companionKey)) reasons.push(interpolate(copy().companionsReason, { companions: copy()[companionKey] }));
        reasons.push(...JSGRouteLanguages.profileNotes(data, language()));
        const actions = plan[3].map(action => [...action]);
        if (window.JSGRouteMatcher && window.JSGGuideCatalog) {
            const selection = JSGRouteMatcher.match(data, JSGGuideCatalog);
            const first = selection.items[0];
            if (first && !selection.alternatives && data.goal !== "study" && !JSGRouteMatcher.languagePath(data)) {
                const title = typeof first.title === "string" ? first.title : first.title[language()];
                actions[0] = [title, first.href];
            }
        }
        return { planKey, title: plan[0], summary: plan[1], baseReasons: plan[2], reasons, actions, context };
    }

    const catalogCopy = {
        ru: { title: "Варианты из каталога для тебя", alternative: "Ближайшие альтернативы", note: "Сначала — совпадение города и условий, затем интересы. Это подбор из каталога сайта, без гарантии поступления или наличия мест.", none: "Точного совпадения по всем условиям нет. Ниже — варианты с ограничениями: можно изменить бюджет, город или длительность.", work: "В каталоге нет актуальных вакансий. Следующие шаги помогут подготовиться к поиску работодателя; школа не предлагается как обязательный путь.", move: "Сначала выбери основание — учёба или работа. После этого мастер сможет подобрать конкретные варианты из учебного каталога.", open: "Открыть этот вариант →", city: "Нужный город есть в маршруте / кампусах", otherCity: "Другой город — потребуется изменить предпочтение", interest: "Совпадает с твоими интересами", days: "Длительность", long: "Длиннее выбранного срока", fitsBudget: "Введённый бюджет покрывает верхнюю границу указанного ориентира", overBudget: "Бюджет ниже верхней границы ориентира", unknown: "Нет сопоставимой годовой цены — уточни стоимость у школы", travelCost: "На человека, без перелёта. Ориентир каталога; проверь цены на свои даты.", schoolCost: "Только первый год учёбы, без жилья и жизни. Ориентир каталога; проверь стоимость у школы.", language: "Языковая школа", university: "Университет", college: "Профессиональный колледж", budgetLabel: "Бюджет на одного человека, ¥", budgetNote: "Для путешествия — на всю поездку; для учёбы — средства на первый год. Расходы семьи нужно считать отдельно." },
        en: { title: "Catalogue options for you", alternative: "Closest alternatives", note: "City and practical constraints come first, followed by interests. These are catalogue suggestions, not a guarantee of admission or availability.", none: "No option matches all conditions. These alternatives need a change of budget, city or duration.", work: "The catalogue has no live job vacancies. The next steps help prepare your employer search; language school is not a required route.", move: "Choose a basis first: study or work. The guide can then suggest specific study options.", open: "Open this option →", city: "Your city is included in the route or campuses", otherCity: "Different city — a preference change is needed", interest: "Matches your interests", days: "Duration", long: "Longer than your available time", fitsBudget: "Your budget covers the upper end of this estimate", overBudget: "Your budget is below the upper end of the estimate", unknown: "No comparable annual price — ask the school", travelCost: "Per person, excluding flights. Catalogue estimate; check prices for your dates.", schoolCost: "First-year tuition only, excluding housing and living costs. Catalogue estimate; confirm with the school.", language: "Language school", university: "University", college: "Vocational college", budgetLabel: "Budget per person, ¥", budgetNote: "For travel: the whole trip. For study: funds for the first year. Calculate family costs separately." },
        jp: { title: "カタログから選んだ候補", alternative: "条件に近い別の候補", note: "都市と日数・予算を優先し、次に興味を比較します。カタログからの提案であり、入学や空き状況の保証ではありません。", none: "すべての条件に合う候補はありません。予算・都市・日数の調整が必要な候補を表示しています。", work: "このカタログには最新の求人はありません。次の行動で企業探しを準備しましょう。日本語学校は必須ではありません。", move: "まず留学か就職かを選びましょう。その後、具体的な学校を提案できます。", open: "この候補を見る →", city: "希望都市がルート・キャンパスに含まれます", otherCity: "別の都市です。希望条件の変更が必要です", interest: "興味に合うテーマです", days: "日数", long: "希望の日数より長いルートです", fitsBudget: "入力予算は概算の上限を満たしています", overBudget: "入力予算は概算の上限を下回っています", unknown: "比較できる年間学費がありません。学校に確認してください", travelCost: "1人分・航空券を除くカタログの概算です。旅行日の料金を確認してください。", schoolCost: "初年度の学費のみ。住居・生活費を含みません。学校に最新の金額を確認してください。", language: "日本語学校", university: "大学", college: "専門学校", budgetLabel: "1人分の予算・円", budgetNote: "旅行は全日程、留学は初年度の資金です。家族分の費用は別に計算してください。" }
    };

    function refreshStudyLinks() {
        const selected = form.hidden ? currentAnswers : getAnswers();
        if (!selected || selected.goal === "travel" || selected.goal === "work" && !JSGRouteMatcher.languagePath(selected)) {
            for (const link of document.querySelectorAll('#siteNavigation a[data-study-navigation]')) link.href = link.dataset.studyNavigation;
            return;
        }
        const context = JSGRouteLanguages.studyContext.fromAnswers({ ...selected, languagePath: JSGRouteMatcher.languagePath(selected) ? "school" : selected.languagePath });
        for (const link of document.querySelectorAll('#routeResult a[href], #siteNavigation a[href]')) {
            const url = new URL(link.href, location.href);
            if (url.origin !== location.origin) continue;
            if (link.closest('#siteNavigation') && ['/map.html', '/move.html'].includes(url.pathname)) {
                link.dataset.studyNavigation = url.pathname;
                link.href = url.pathname === '/map.html' ? JSGRouteLanguages.studyContext.mapUrl(context) : JSGRouteLanguages.studyContext.catalogueUrl(context);
                continue;
            }
            if (url.pathname === "/map.html" && !url.searchParams.has("mode")) link.href = JSGRouteLanguages.studyContext.mapUrl(context);
            if (url.pathname === "/move.html" && (url.hash === "#study" || url.searchParams.has("school"))) link.href = JSGRouteLanguages.studyContext.catalogueUrl(context, url.searchParams.get("school"));
        }
    }
    // Also covers React islands and links re-rendered after a school/city change.
    result.addEventListener("click", refreshStudyLinks, true);
    document.getElementById("siteNavigation")?.addEventListener("click", refreshStudyLinks, true);

    function renderCatalog(data) {
        if (JSGRouteLanguages.exploresEnglish(data) || JSGRouteLanguages.needsStudyChoice(data, JSGRouteMatcher.languagePath(data))) return;
        if (!window.JSGRouteMatcher || !window.JSGGuideCatalog) return;
        if (data.goal === "work" && !JSGRouteMatcher.languagePath(data)) return;
        if ((data.goal === "study" || JSGRouteMatcher.languagePath(data)) && data.studyPlan) data = { ...data, city: data.studyPlan.city?.toLowerCase() || "any" };
        const selection = JSGRouteMatcher.match(data, JSGGuideCatalog);
        const c = catalogCopy[language()];
        const section = document.createElement("section");
        section.className = "route-catalog";
        const cards = selection.items.map(item => {
            const title = typeof item.title === "string" ? item.title : item.title[language()];
            const hasFees = item.kind === "school" && window.JSGSchoolFees?.list(item.schoolName || title, item.campusCity || undefined).length;
            const reasons = [data.city === "any" ? copy().anyCity : item.city ? c.city : c.otherCity];
            const duration = `${c.days}: ${item.days} ${language() === "jp" ? "日" : language() === "en" ? "days" : "дн."}`;
            if (item.kind === "route") {
                if (item.duration === false) reasons.push(c.long);
                if (item.interest) reasons.push(c.interest);
                if (item.seasonal) reasons.push({
                    ru: item.season === false ? "Сезон маршрута не совпадает с выбранным месяцем" : item.season === true ? "Месяц соответствует сезону маршрута; погоду и природные события уточни отдельно" : "Сезонный маршрут: сначала уточни месяц поездки",
                    en: item.season === false ? "The route's season does not match your month" : item.season === true ? "Your month matches the route's season; check weather and natural events separately" : "Seasonal route: confirm your travel month first",
                    jp: item.season === false ? "選択した月はこのルートの季節と一致しません" : item.season === true ? "選択月はルートの季節に合います。天候や自然の見頃は別途確認してください" : "季節限定のルートです。まず旅行月を確認してください"
                }[language()]);
            }
            if (item.budget !== null && !hasFees) reasons.push(item.budget ? c.fitsBudget : c.overBudget);
            const unknownPrice = { ru: "Стоимость уточняется", en: "Price to be confirmed", jp: "費用は要確認" }[language()];
            const cost = hasFees ? { ru: "Есть официальные тарифы", en: "Official fees available", jp: "公式料金データあり" }[language()] : item.range ? `${formatBudget(item.range[0])}–${formatBudget(item.range[1])}` : unknownPrice;
            const costNote = hasFees ? { ru: "Выбери кампус, программу, срок и дату начала в расчёте ниже.", en: "Choose campus, programme, duration and start date in the calculator below.", jp: "下の計算欄でキャンパス・コース・期間・開始月を選んでください。" }[language()] : item.range ? (item.kind === "route" ? c.travelCost : c.schoolCost) : c.unknown;
            const meta = item.type ? `${c[item.type]} · ${item.cityText}` : duration;
            const choose = item.kind === "school" && window.JSGStudyPlan ? `<button type="button" class="btn btn-primary study-select" data-study-school="${escapeHtml(item.id)}">${escapeHtml({ ru: "Выбрать для расчёта", en: "Use in my budget", jp: "費用計算に選ぶ" }[language()])}</button>` : "";
            return `<article class="route-catalog-card"><h4>${escapeHtml(title)}</h4><p class="route-catalog-meta">${escapeHtml(meta)}</p><div class="route-catalog-price"><strong>${escapeHtml(cost)}</strong><p>${escapeHtml(costNote)}</p></div><ul>${reasons.map(reason => `<li>${escapeHtml(reason)}</li>`).join("")}</ul><div class="route-catalog-actions"><a class="btn btn-secondary" href="${escapeHtml(item.href)}">${escapeHtml(c.open)}</a>${choose}</div></article>`;
        }).join("");
        section.innerHTML = `<h3>${escapeHtml(selection.alternatives ? c.alternative : c.title)}</h3><p>${escapeHtml(!selection.items.length ? c[selection.mode] : selection.alternatives ? c.none : c.note)}</p><div class="route-catalog-grid">${cards}</div>`;
        if (selection.mode === "study") section.querySelector("p").textContent = !selection.items.length
            ? { ru: "В выбранном городе нет вариантов для этого учебного пути в нашем каталоге. Измени город или выбери школу вручную в настройках ниже. Другой город автоматически не подставляется.", en: "Our catalogue has no options for this study path in your city. Change the city or choose a school in the settings below. We do not substitute another city.", jp: "この都市には希望の進路に合う候補がカタログにありません。都市を変更するか、下の設定で学校を選んでください。都市を自動変更することはありません。" }[language()]
            : { ru: "Варианты в выбранном городе и подходящем типе обучения. Это не рейтинг школ: при равных условиях порядок алфавитный. Стоимость, требования и набор уточняются отдельно. Выбери школу сам — в расчёт она попадёт только после твоего выбора.", en: "Options in your city and the suggested study category. This is not a school ranking; ties are alphabetical. Check fees, requirements and intake separately. You choose which school enters your budget.", jp: "希望都市と提案された進路の候補です。学校ランキングではなく、同条件では名前順です。費用・入学条件・募集は別途確認してください。費用計算に使う学校はご自身で選択します。" }[language()];
        if (selection.mode === "travel" && !selection.alternatives) section.querySelector("p").textContent = {
            ru: "Учитываем город, длительность и бюджет, затем интересы и сезонные ограничения. Это идеи поездки из каталога: цены и доступность на свои даты проверь перед бронированием.",
            en: "We consider city, duration and budget, then interests and seasonal limits. These are catalogue trip ideas: confirm prices and availability for your dates before booking.",
            jp: "都市・日数・予算に加え、興味や季節の条件を考慮した旅行案です。予約前に旅行日の料金と空き状況を確認してください。"
        }[language()];
        if (selection.mode === "work") section.querySelector("h3").textContent = copy().goalWork;
        (result.querySelector(".study-plan") || result.querySelector(".route-result-grid")).before(section);
    }

    function selectStudySchool(id) {
        studyController.selectSchool(id);
        if (studyController.selected()) flowController?.go(1);
    }

    function changePlan(next, commit) {
        const apply = () => { commit(); impactController?.remember(); };
        if (!impactController?.request(next, apply)) apply();
    }

    function renderResult(data, persist = true) {
        if (!validAnswers(data)) return;
        impactController?.destroy(); impactController = null;
        // A language-only render keeps the successful save; changed answers do not.
        const savedTripHref = !persist && data.goal === "travel" ? result.querySelector('.route-login-link[data-route-saved="true"]')?.getAttribute("href") : null;
        const tripStep = data.goal === "travel" ? Number(result.querySelector(".trip-plan")?.dataset.tripStep) : null;
        const workStep = data.goal === "work" ? Number(result.querySelector(".work-plan")?.dataset.workStep) : null;
        data = { ...data, ...JSGRouteLanguages.normalize(data), ...JSGWorkGuide.normalize(data.goal === "work" ? data : {}) };
        const englishRoute = JSGRouteLanguages.exploresEnglish(data);
        const studyChoice = JSGRouteLanguages.needsStudyChoice(data, JSGRouteMatcher.languagePath(data));
        if (englishRoute || studyChoice) delete data.studyPlan;
        if(data.goal==="study"){data.careerPlan=JSGStudyCareer.normalize(data.careerPlan);if(window.JSGJourneyPlan)data.journeyPlan=JSGJourneyPlan.normalize(data.journeyPlan);}
        else delete data.careerPlan;
        flowController = null;
        tripController = null;
        workController = null;
        updateWorkRegions = () => {};
        careerController = null;
        currentAnswers = data;
        const c = copy();
        const rec = recommendation(data);
        const readiness = 100;
        const source = officialSource(data.goal);
        JSGRouteLanguages.unmount(result.querySelector('[data-language-programmes]'));
        JSGRouteLanguages.unmount(result.querySelector('[data-study-choice]'));
        JSGRouteLanguages.unmountSummaries(result);
        result.classList.remove('route-short-result');
        const facts = [[c.factDate, dateLabel(data.targetDate)], [c.factCity, data.studyPlan?.city || (data.city === "any" ? c.anyCity : selectedLabel("city", data.city))], [c.factBudget, formatBudget(data.budget)], [c.factContext, rec.context]];
        result.innerHTML = `<div class="route-result-head"><div><span class="route-result-kicker">${escapeHtml(c.resultKicker)}</span><h2>${escapeHtml(rec.title)}</h2><p class="route-result-summary">${escapeHtml(rec.summary)}</p></div><div class="route-score"><span>${escapeHtml(c.scoreLabel)}</span><strong>3 / 3</strong><progress class="route-score-progress" max="100" value="${readiness}"></progress><small>${escapeHtml(c.scoreHint)}</small></div></div><div class="route-facts">${facts.map(([label, value]) => `<div class="route-fact"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join("")}</div><div class="route-result-grid"><section class="route-reasons"><h3>${escapeHtml(c.why)}</h3><ul>${rec.reasons.map((reason) => `<li>${escapeHtml(reason)}</li>`).join("")}</ul></section><section class="route-next"><h3>${escapeHtml(c.nextActions)}</h3><ol>${rec.actions.map(([title, href]) => `<li><a href="${escapeHtml(href)}"><span>${escapeHtml(title)}</span><b aria-hidden="true">→</b></a></li>`).join("")}</ol></section></div><p class="route-source-note">${escapeHtml(c.source)} <a href="${escapeHtml(source[1])}" target="_blank" rel="noopener noreferrer">${escapeHtml(source[0])} ↗</a></p><div class="route-result-actions"><button class="btn btn-primary" type="button" data-save-route>${escapeHtml(c.saveAccount)}</button><button class="btn btn-secondary" type="button" data-restart-route>${escapeHtml(c.restart)}</button><a class="route-login-link" href="account.html#saved" hidden>${escapeHtml(c.login)}</a><p class="route-save-status" role="status">${escapeHtml(c.localSaved)}</p></div>`;
        if (savedTripHref) {
            const link = result.querySelector(".route-login-link");
            link.href = savedTripHref; link.dataset.routeSaved = "true"; link.hidden = false;
            link.textContent = JSGRouteLanguages.resultCopy[language()].openAccount;
            result.querySelector("[data-save-route]").disabled = true;
            result.querySelector(".route-save-status").textContent = JSGTripPlan.copy[language()].saveDone;
        }
        form.hidden = true;
        quiz.hideNote();
        if (window.JSGRoutePath) {
            const advice = document.createElement("section"); advice.className = "route-path-advice";
            result.querySelector(".route-facts").after(advice);
            JSGRoutePath.panel(advice, data, language(), value => {
                if (saving) return;
                if (value === "school" && JSGRouteMatcher.languagePath(currentAnswers)) {
                    flowController?.go(0);
                    result.querySelector(".route-catalog")?.scrollIntoView({ block: "start", behavior: "auto" });
                    result.querySelector("[data-study-school]")?.focus({ preventScroll: true });
                    return;
                }
                if (value === "skip" && currentAnswers.languagePath === "skip") return;
                window.JSGSchoolCompare?.reset();
                const next = { ...currentAnswers, languagePath: value };
                if (value === "skip" && next.studyTarget === "language") next.studyTarget = "undecided";
                // A changed preparation path requires a new explicit school choice.
                delete next.studyPlan;
                delete next.languageSchool;
                form.elements.languageSchool.value = "";
                form.elements.languagePath.value = value;
                form.elements.studyTarget.value = next.studyTarget || "undecided";
                renderResult(next);
                result.querySelector(".route-path-advice")?.querySelector(`[data-language-path="${value}"]`)?.focus();
            });
        }
        renderCatalog(data);
        compareController = null;
        let previousJourneyHomes = data.studyPlan ? [data.studyPlan.residenceCity||data.studyPlan.city,data.studyPlan.continuation?.city] : [];
        studyController = !englishRoute && !studyChoice && window.JSGStudyPlan?.mount(result, data, language(), (state, message, storageError) => {
            const previous = impactController?.current() || currentAnswers;
            const cityChanged = currentAnswers.studyPlan?.city !== state.city;
            const dateChanged = currentAnswers.studyPlan?.start !== state.start;
            let next = { ...previous, studyPlan: state };
            const homes=[state.residenceCity||state.city,state.continuation?.city];
            if(data.goal==="study"&&window.JSGJourneyPlan){
                const journeyPlan=JSGJourneyPlan.normalize(previous.journeyPlan);
                if(previousJourneyHomes.length && homes[0]!==previousJourneyHomes[0]){journeyPlan.second.moving=null;if(!state.continuation?.enabled)journeyPlan.work.moving=null;}
                if(previousJourneyHomes.length && homes[1]!==previousJourneyHomes[1]){
                    journeyPlan.second.moving=null;journeyPlan.work.moving=null;
                    if(!journeyPlan.second.city)journeyPlan.second.setup=null;
                }
                next={...next,journeyPlan};
            }
            if (dateChanged) { next.targetDate = state.start; next.targetUnknown = !state.start; }
            // Controllers keep editable nested objects; committed answers must not share them.
            next = JSON.parse(JSON.stringify(next));
            changePlan(next, () => {
                currentAnswers = next; previousJourneyHomes=homes;
                if (dateChanged) {
                    form.elements.targetDate.value = state.start;
                    result.querySelector(".route-fact strong").textContent = dateLabel(state.start);
                }
                if (cityChanged) {
                    result.querySelectorAll(".route-fact strong")[1].textContent = state.city || copy().anyCity;
                    result.querySelector(".route-catalog")?.remove();
                    renderCatalog({ ...currentAnswers, city: state.city.toLowerCase() || "any" });
                    refreshStudyLinks();
                    result.querySelectorAll("[data-study-school]").forEach(button => button.addEventListener("click", () => selectStudySchool(button.dataset.studySchool)));
                }
                const stored = storeLocally(resultKey, currentAnswers);
                storeLocally(draftKey, currentAnswers);
                result.querySelector(".route-save-status").textContent = stored ? message : storageError;
                result.querySelector("[data-save-route]").disabled = saving;
                compareController?.update();
                careerController?.update();
                flowController?.update(currentAnswers);
            });
        }) || null;
        if (studyController) {
            currentAnswers = { ...data, studyPlan: JSON.parse(JSON.stringify(studyController.state())) };
            result.querySelectorAll("[data-study-school]").forEach(button => button.addEventListener("click", () => selectStudySchool(button.dataset.studySchool)));
            result.querySelectorAll(".study-config fieldset, .study-continuation fieldset, [data-study-school]").forEach(field => { field.disabled = saving; });
            compareController = window.JSGSchoolCompare?.mount(result, () => studyController.state(), (id, programme, amounts = {}) => {
                if (saving) return;
                studyController.selectSchool(id);
                const field = result.querySelector("#study-feeOption");
                if (programme && field && [...field.options].some(option => option.value === programme)) {
                    field.value = programme;
                    field.dispatchEvent(new Event("change", { bubbles: true }));
                }
                for (const key of ["rent", "living", "flight", "setup", "reserve"]) {
                    if (!Object.hasOwn(amounts, key)) continue;
                    const input = result.querySelector(`#study-${key}`);
                    input.value = amounts[key];
                    input.dispatchEvent(new Event("change", { bubbles: true }));
                }
                flowController?.go(1);
            }, language(), () => saving, JSGRouteMatcher.languagePath(data) ? "language" : data.languagePath === "skip" || ["college", "university"].includes(data.studyTarget) ? JSGRouteMatcher.studyType(data) : null) || null;
        }
        if (englishRoute) {
            const host = document.createElement('div'); host.dataset.languageProgrammes = '';
            result.querySelector('.route-result-grid').before(host);
            JSGRouteLanguages.programmes(host, data, language(), JSGEnglishPrograms.programmes, Object.fromEntries(JSGStudyPlan.schools(JSGGuideCatalog).map(s => [s.id, s.name])), () => {
                if (saving) return;
                form.elements.studyTeaching.value = 'japanese'; form.elements.languagePath.value = '';
                renderResult({ ...currentAnswers, studyTeaching: 'japanese', languagePath: '' });
            });
        }
        if (studyChoice) {
            const host = document.createElement('div'); host.dataset.studyChoice = '';
            result.querySelector('.route-result-grid').before(host);
            JSGRouteLanguages.studyChoice(host, language(), value => {
                if (saving) return;
                form.elements.studyTarget.value = value;
                renderResult({ ...currentAnswers, studyTarget: value });
                result.querySelector('#study-school')?.focus();
            });
        }
        document.querySelector(".route-progress-wrap").hidden = true;
        result.hidden = false;
        result.querySelector("[data-save-route]").addEventListener("click", saveToAccount);
        result.querySelector("[data-restart-route]").addEventListener("click", requestRestart);
        result.querySelector("[data-save-route]").disabled = saving || Boolean(savedTripHref);
        result.querySelector("[data-restart-route]").disabled = saving;
        result.querySelector(".route-score-progress").setAttribute("aria-label", c.scoreLabel);
        if (data.goal === "travel" && window.JSGTripPlan) {
            result.classList.remove("route-guided", "route-calm"); delete result.dataset.flowStage;
            window.JSGRouteFlow?.reset();
            tripController = JSGTripPlan.mount(result, currentAnswers, language(), (state, message, storageError) => {
                currentAnswers = { ...currentAnswers, tripPlan: state };
                const stored = storeLocally(resultKey, currentAnswers); storeLocally(draftKey, currentAnswers);
                result.querySelector(".route-save-status").textContent = stored ? message : storageError;
                result.querySelector("[data-save-route]").disabled = saving;
                result.querySelector(".route-login-link").hidden = true;
                delete result.querySelector(".route-login-link").dataset.routeSaved;
            }, () => saving, tripStep);
            currentAnswers = { ...currentAnswers, tripPlan: tripController.state() };
            flowController = tripController;
        } else if (data.goal === "work" && !studyController && window.JSGWorkPlan) {
            result.classList.remove("route-guided", "route-calm"); delete result.dataset.flowStage;
            window.JSGRouteFlow?.reset();
        } else if (englishRoute || studyChoice) {
            result.classList.remove('route-guided', 'route-calm'); delete result.dataset.flowStage;
            window.JSGRouteFlow?.reset();
            flowController = JSGRouteFlow.mount(result, null, language(), () => saving, currentAnswers);
        } else flowController = window.JSGRouteFlow?.mount(result, studyController, language(), () => saving, currentAnswers, (studyPlan, message) => {
            if (saving) return;
            const next = { ...currentAnswers, studyPlan };
            if (studyPlan.start !== currentAnswers.studyPlan.start) {
                next.targetDate = studyPlan.start; next.targetUnknown = false;
            }
            changePlan(next,()=>{
                form.elements.targetDate.value = next.targetDate;
                renderResult(next);
                flowController?.go(flowController?.finalStage??2);
                result.querySelector(".route-save-status").textContent = message;
                result.querySelector("#route-overview-heading")?.focus();
            });
        }) || null;
        careerController=JSGStudyCareer.mount(result,studyController,()=>currentAnswers,language(),careerPlan=>{
            if(saving)return;
            const previous=impactController?.current()||currentAnswers;
            let next={...previous,careerPlan:JSGStudyCareer.normalize(careerPlan)};
            if(window.JSGJourneyPlan&&previous.careerPlan?.city!==careerPlan.city){
                const journeyPlan=JSGJourneyPlan.normalize(previous.journeyPlan);
                journeyPlan.work={...journeyPlan.work,city:"",rent:null,setup:null,moving:null};
                next={...next,journeyPlan};
            }
            changePlan(next,()=>{
                currentAnswers=JSON.parse(JSON.stringify(next));
                const stored=storeLocally(resultKey,currentAnswers);storeLocally(draftKey,currentAnswers);
                result.querySelector(".route-save-status").textContent=JSGStudyCareer.copy[language()][stored?"saved":"storage"];
                result.querySelector("[data-save-route]").disabled=false;
                careerController?.update();
                flowController?.update(currentAnswers);
            });
        },()=>saving);
        if(window.JSGJourneyPlan&&studyController&&data.goal==="study"){
            const journey=JSGJourneyPlan.mount(result,studyController,()=>currentAnswers,language(),(journeyPlan,message)=>{
                if(saving)return;
                const next={...(impactController?.current()||currentAnswers),journeyPlan};
                changePlan(next,()=>{
                    currentAnswers=JSON.parse(JSON.stringify(next));
                    const stored=storeLocally(resultKey,currentAnswers);storeLocally(draftKey,currentAnswers);
                    result.querySelector('.route-save-status').textContent=stored?message:JSGStudyCareer.copy[language()].storage;
                    result.querySelector('[data-save-route]').disabled=false;
                    flowController?.update(currentAnswers);
                });
            },()=>saving);
            flowController?.attachJourney?.(journey);
        }
        JSGWorkGuide.mount(result, currentAnswers, language(), patch => {
            if (saving) return;
            const next = {...currentAnswers, ...patch};
            // Changing the career destination must not erase an explicitly
            // chosen language school, dates or manually entered costs.
            const work = JSGWorkGuide.normalize(next);
            form.elements.workTarget.value = work.workTarget; form.elements.workSector.value = work.workSector;
            updateProfiles();
            renderResult({...next, ...work});
            workController?.go(0);
            result.querySelector(".work-guide h3")?.focus();
        }, () => saving);
        if (data.goal === "work" && !studyController && window.JSGWorkPlan) {
            workController = JSGWorkPlan.mount(result, currentAnswers, language(), (state, message, storageError) => {
                currentAnswers = {...currentAnswers, workPlan: state};
                const stored = storeLocally(resultKey, currentAnswers); storeLocally(draftKey, currentAnswers);
                result.querySelector(".route-save-status").textContent = stored ? message : storageError;
                result.querySelector("[data-save-route]").disabled = saving;
                result.querySelector(".route-login-link").hidden = true;
            }, () => saving, workStep);
            currentAnswers = {...currentAnswers, workPlan: workController.state()};
            flowController = workController;
        }
        // A worker who chooses language preparation still needs a future work city.
        // Keep that city in workPlan, never in the selected school/campus settings.
        if (data.goal === "work" && studyController) {
            currentAnswers = {...currentAnswers,workPlan:JSGWorkBudget.normalize(currentAnswers.workPlan,{...currentAnswers,city:""})};
            const wrap=document.createElement("details");wrap.className="flow-details";wrap.dataset.flowAt="2";wrap.classList.toggle("flow-off",result.dataset.flowStage!=="2");
            const heading=document.createElement("summary");heading.textContent={ru:"Где работать после языковой подготовки?",en:"Where to work after language preparation?",jp:"日本語学習後、どこで働く？"}[language()];
            const host=document.createElement("div");wrap.append(heading,host);result.querySelector(".route-result-actions").after(wrap);
            const change=patch=>{if(saving)return;currentAnswers={...currentAnswers,workPlan:JSGWorkBudget.normalize({...currentAnswers.workPlan,...patch})};const stored=storeLocally(resultKey,currentAnswers);storeLocally(draftKey,currentAnswers);result.querySelector(".route-save-status").textContent=stored?copy().localSaved:JSGWorkPlan.copy[language()].storage;result.querySelector("[data-save-route]").disabled=false;result.querySelector(".route-login-link").hidden=true;updateWorkRegions();};
            updateWorkRegions=()=>JSGRouteLanguages.workRegions(host,{
                language:language(),value:currentAnswers.workPlan.regions,city:currentAnswers.workPlan.city,profile:currentAnswers,study:true,disabled:saving,
                rents:JSGHousingData.cities.flatMap(city=>JSGHousingData.get(city).examples).filter(item=>item.type==="apartment"&&item.high!==null).map(item=>({...item,area:item.area[{ru:0,en:1,jp:2}[language()]]})),
                onChange:regions=>change({regions}),onPick:(region,regions)=>change({city:region.city,regions,...(region.city!==currentAnswers.workPlan.city?Object.fromEntries(JSGWorkBudget.housingKeys.map(key=>[key,null])):{})})
            });
            updateWorkRegions();
        }
        if (studyController && window.JSGRouteImpact) impactController = JSGRouteImpact.mount(result,()=>currentAnswers,language(),(previous,stage,trigger)=>{
            renderResult(previous,false);
            if (stage !== undefined && Number.isInteger(Number(stage))) flowController?.go(Number(stage));
            const focus=[...result.querySelectorAll('[id], [name], [data-study-school]')].find(el=>trigger&&(trigger.id&&el.id===trigger.id||trigger.name&&el.getAttribute('name')===trigger.name||trigger.school&&el.dataset.studySchool===trigger.school));
            focus?.focus({preventScroll:true});
        },()=>saving);
        if (persist) {
            storeLocally(resultKey, currentAnswers);
            storeLocally(draftKey, currentAnswers);
            // Consume an entry hint once a route has been built, so reloading
            // a saved study route cannot force the visitor back to work.
            const routeUrl = new URL(location.href);
            routeUrl.searchParams.delete("work");
            for (const key of ['mapCity', 'mapPath', 'mapTeaching', 'path', 'teaching', 'city', 'goal', 'preparation']) routeUrl.searchParams.delete(key);
            routeUrl.hash = "result";
            history.replaceState(null, "", routeUrl.pathname + routeUrl.search + routeUrl.hash);
        }
        refreshStudyLinks();
    }

    async function saveToAccount(event) {
        if (impactController?.isPending()) return;
        if (saving || !currentAnswers) return;
        if (tripController && !tripController.valid()) return;
        if (workController && !workController.valid()) return;
        const journey=currentAnswers.goal==="study"&&window.JSGJourneyPlan?.calculate(currentAnswers);
        if(journey?.overlap){result.querySelector('.route-save-status').textContent=JSGJourneyPlan.copy[language()].overlap;flowController?.go(journey.path?.status==="overlap"?2:3);return;}
        const invalidDuration = result.querySelector("#study-months");
        if (studyController && invalidDuration && !invalidDuration.checkValidity()) {
            result.querySelector(".route-save-status").textContent = invalidDuration.validationMessage;
            flowController?.go(1); invalidDuration.focus(); invalidDuration.reportValidity(); return;
        }
        const invalidCost = [...result.querySelectorAll(".study-config input, .study-continuation:not([hidden]) input, .journey-home:not([hidden]) input")].find(field => !field.disabled && !field.closest('[data-continuation-content][hidden]') && field.value !== "" && !field.validity.valid);
        if (invalidCost) {
            result.querySelector(".route-save-status").textContent = { ru: "Исправь выделенную сумму или дату перед сохранением.", en: "Correct the highlighted amount or date before saving.", jp: "保存前に強調された金額・日付を修正してください。" }[language()];
            flowController?.go(invalidCost.name === "start" ? 1 : currentAnswers.goal==="study"&&window.JSGJourneyPlan?3:2);
            for (let parent = invalidCost.parentElement; parent && parent !== result; parent = parent.parentElement) if (parent.tagName === "DETAILS") parent.open = true;
            invalidCost.focus(); invalidCost.reportValidity(); return;
        }
        if (studyController && !studyController.selected()) {
            result.querySelector(".route-save-status").textContent = { ru: "Сначала выбери и подтверди школу и город в настройках обучения.", en: "Choose and confirm your school and city in the study settings first.", jp: "最初に留学設定で学校と都市を選択・確認してください。" }[language()];
            result.querySelector(".study-config")?.scrollIntoView({ block: "start", behavior: "auto" });
            result.querySelector("#study-school")?.focus();
            return;
        }
        saving = true;
        tripController?.update();
        workController?.update();
        updateWorkRegions();
        careerController?.update();
        compareController?.update();
        flowController?.update(currentAnswers);
        const button = event.currentTarget;
        const status = result.querySelector(".route-save-status");
        const loginLink = result.querySelector(".route-login-link");
        const account = window.JapanStartAccount;
        button.disabled = true;
        result.querySelectorAll(".study-config fieldset, .study-continuation fieldset, [data-study-school]").forEach(field => { field.disabled = true; });
        status.textContent = copy().saving;
        try {
        const signedIn = account && await account.ready;
        if (!signedIn) {
            status.textContent = { ru: "План пока только в этом браузере. Войди — вернём тебя к нему, чтобы завершить сохранение в кабинет.", en: "Your plan is still only in this browser. Sign in and we will bring you back to finish saving it to your account.", jp: "プランはまだこのブラウザーにのみ保存されています。ログイン後、このプランに戻ってアカウントへの保存を完了できます。" }[language()];
            loginLink.href = "account.html?continue=route";
            loginLink.hidden = false;
            button.disabled = false;
            return;
        }
        const snapshot = JSON.parse(JSON.stringify(currentAnswers));
        const rec = recommendation(snapshot);
        const metadata = { url: `personal-route.html?saved=${snapshot.goal}#result`, goal: snapshot.goal, planKey: rec.planKey, answers: snapshot, generatedAt: new Date().toISOString() };
        if(snapshot.goal==="study"&&snapshot.careerPlan?.enabled)metadata.note=JSGStudyCareer.accountNote(snapshot,language());
        if(snapshot.goal==="work"&&studyController&&snapshot.workPlan?.city)metadata.note=[JSGRouteLanguages.workLabel(snapshot.workPlan.regions,language()),JSGGuideCatalog.cityLabel(snapshot.workPlan.city,language()),JSGStudyCareer.copy[language()].budget].filter(Boolean).join(" · ");
        if (studyController) metadata.studyBudget = window.JSGRouteBudget
            ? JSGRouteBudget.calculate(snapshot.studyPlan, JSGStudyPlan.schools(JSGGuideCatalog).find(school => school.id === snapshot.studyPlan.school))
            : JSGStudyPlan.calculate(snapshot.studyPlan);
        if (studyController && window.JSGStudyContinuation) metadata.studyPathBudget = JSGStudyContinuation.calculate(snapshot.studyPlan);
        if (studyController && snapshot.goal==="study" && window.JSGJourneyPlan) {
            const total=JSGJourneyPlan.calculate(snapshot);
            if(total){metadata.studyBudget=total.budget;metadata.studyPathBudget=total.path;}
            // Answers are the source of truth; do not duplicate the school budgets
            // and source records inside the API's 32 KB payload.
            if(total)metadata.journeyBudget=Object.fromEntries(["version","total","totalLow","complete","datesReady","start","end","months","work","transitions","missing","fundingGap","monthlySavings"].map(key=>[key,total[key]]));
            if(total?.housing?.length)metadata.journeyBudget.housing=total.housing.map(h=>Object.fromEntries(["key","city","type","start","end","months","rent","utilities","management","monthly","setup","upfront","renewal","total"].map(key=>[key,h[key]])));
        }
        if (studyController && window.JSGSchoolFees) {
            const school = JSGStudyPlan.schools(JSGGuideCatalog).find(item => item.id === snapshot.studyPlan.school);
            const fees = JSGSchoolFees.quote(school.name, snapshot.studyPlan);
            if (snapshot.studyPlan.feeMode === "official" && fees.status === "available") metadata.studyFees = { source: fees.option.source, version: fees.version, parts: fees.parts, total: fees.total, low: fees.low };
        }
        if (window.JSGRouteMatcher && window.JSGGuideCatalog) metadata.recommendations = JSGRouteMatcher.match(currentAnswers, JSGGuideCatalog).items.map(item => ({ id: item.id, kind: item.kind }));
        if (studyController) metadata.recommendations = [{ id: snapshot.studyPlan.school, kind: "school" }];
        if (JSGRouteLanguages.exploresEnglish(snapshot)) metadata.recommendations = [];
        if (tripController) {
            const trip = JSGTripBudget.calculate(snapshot.tripPlan);
            metadata.tripBudget = { version: trip.version, total: trip.total, totalLow: trip.totalLow, complete: trip.complete, missing: trip.missing };
            metadata.recommendations = trip.route ? [{id: trip.route.id, kind: "route"}] : [];
        }
        if (workController) {
            const work = JSGWorkBudget.calculate(snapshot.workPlan);
            metadata.workBudget = {version: work.version, total: work.total, totalLow: work.totalLow, complete: work.complete, missing: work.missing};
            metadata.recommendations = [];
        }
        const routeSaved = await account.saveItem({ itemType: "route", itemKey: `personal:${currentAnswers.goal}`, title: workController ? workController.title() : tripController ? tripController.title() : studyController ? studyController.title() : rec.title, metadata });
        const tasks = studyController ? studyController.tasks() : rec.actions.map(([title]) => title);
        const taskItems = workController ? workController.tasks() : tripController ? tripController.tasks() : tasks.map((title, index) => ({ category: "personal-route", itemKey: studyController ? `personal-route:${snapshot.goal}:${snapshot.studyPlan.school}:stage:${index + 1}` : `personal-route:${snapshot.goal}:${rec.planKey}:${index + 1}`, title, completed: false, dueDate: null }));
        taskItems.push(...JSGStudyCareer.tasks(snapshot,language()));
        const tasksSaved = routeSaved && await account.saveChecklistItems(taskItems);
        if (routeSaved && tasksSaved) {
            loginLink.href = `account.html?route=${encodeURIComponent(snapshot.goal)}#overview`;
            loginLink.dataset.routeSaved = "true";
            loginLink.textContent = { ru: "Перейти к моему маршруту в кабинете →", en: "Open my route in the account →", jp: "アカウントでマイルートを見る →" }[language()];
            loginLink.hidden = false;
            status.textContent = tripController ? JSGTripPlan.copy[language()].saveDone : studyController ? { ru: "Учебный план, расчёт и шесть этапов добавлены в кабинет.", en: "Study plan, budget and six stages saved to your account.", jp: "留学プラン、費用計算、6つのステップを保存しました。" }[language()] : copy().accountSaved;
            if(snapshot.goal==="study"&&snapshot.careerPlan?.enabled)status.textContent=JSGStudyCareer.copy[language()].accountSaved;
            if(workController)status.textContent=JSGWorkPlan.copy[language()].saveDone;
            button.disabled = true;
        } else {
            status.textContent = copy().saveFailed;
            button.disabled = false;
        }
        } catch {
            status.textContent = copy().saveFailed;
            button.disabled = false;
        } finally {
            saving = false;
            result.querySelectorAll(".study-config fieldset, .study-continuation fieldset, [data-study-school]").forEach(field => { field.disabled = false; });
            const activeStatus = result.querySelector(".route-save-status");
            if (activeStatus !== status && activeStatus) {
                activeStatus.textContent = status.textContent;
                result.querySelector("[data-save-route]").disabled = button.disabled;
                const activeLink = result.querySelector(".route-login-link");
                activeLink.hidden = loginLink.hidden;
                activeLink.setAttribute("href", loginLink.getAttribute("href"));
                activeLink.textContent = loginLink.textContent;
                if (loginLink.dataset.routeSaved) activeLink.dataset.routeSaved = "true";
            }
            tripController?.update();
            workController?.update();
            updateWorkRegions();
            careerController?.update();
            compareController?.update();
            flowController?.update(currentAnswers);
            result.querySelector("[data-restart-route]").disabled = false;
        }
    }

    function saveDraft() {
        const values = {};
        new FormData(form).forEach((value, key) => { values[key] = value; });
        values.__question = quiz.current();
        storeLocally(draftKey, values);
    }

    function readLocal(key) {
        let stored;
        try { stored = localStorage.getItem(key); } catch { storageWarning(); return null; }
        try { return JSON.parse(stored || "null"); }
        catch { return null; } // A bad record must not delete a separate, valid draft/result.
    }

    async function restore() {
        try {
            const values = readLocal(draftKey);
            if (values) {
                Object.entries(values).forEach(([name, value]) => {
                    const field = form.elements[name];
                    if (!field) return;
                    if (field.length && !field.tagName) [...field].forEach((radio) => { radio.checked = radio.value === value; });
                    else field.value = value;
                });
            }
            updateProfiles();
            quiz.restore(values?.__question);
            // Explicit handoff from the owner map: only validated catalogue cities
            // and enumerated goals. No saved result/account record is overwritten.
            const mapParams = new URLSearchParams(location.search);
            const entry = JSGRouteLanguages.studyContext.read(location.search);
            const hasMapEntry = Boolean(entry) && !mapParams.has("saved") && !mapParams.has("work");
            if (hasMapEntry) {
                for (const [name, value] of Object.entries(JSGRouteLanguages.studyContext.answers(entry))) form.elements[name].value = value;
                updateProfiles(); quiz.restore("japanese");
            }
            const requestedWork = new URLSearchParams(location.search).get("work");
            const hasWorkEntry = JSGWorkGuide.options("en").workTarget.some(([id]) => id === requestedWork) && !new URLSearchParams(location.search).has("saved");
            if (hasWorkEntry) {
                form.elements.goal.value = "work";
                form.elements.workTarget.value = requestedWork;
                form.elements.workSector.value = "undecided";
                form.elements.languagePath.value = "";
                form.elements.languageSchool.value = "";
                updateProfiles(); quiz.restore(requestedWork === "ssw" ? "workSector" : "workTarget");
            }
            const savedResult = readLocal(resultKey);
            if (!hasWorkEntry && !hasMapEntry && validAnswers(savedResult) && location.hash === "#result" && !new URLSearchParams(location.search).has("saved")) {
                renderResult(savedResult, false);
                flowController?.go(tripController ? 1 : 2);
            }
        } catch (_error) { /* Keep stored answers intact if a restore cannot be rendered. */ }
        const savedGoal = new URLSearchParams(location.search).get("saved");
        if (["study", "work", "move", "travel"].includes(savedGoal)) {
            restoringSaved = true;
            renderStartup();
            restoreTimer = window.setTimeout(() => {
                if (!restoringSaved) return;
                continueLocally();
                error.textContent = startupCopy().timeout;
                error.hidden = false;
            }, 8000);
            try {
                const answers = await window.JapanStartAccount?.loadPersonalRoute?.(savedGoal);
                if (restoreCancelled) return;
                if (validAnswers(answers)) {
                    for (const [name, value] of Object.entries(answers)) {
                        if (form.elements[name]) form.elements[name].value = value;
                    }
                    updateProfiles();
                    renderResult(answers);
                    if (studyController && new URLSearchParams(location.search).get("edit") === "study") {
                        flowController?.go(0);
                        const settings = result.querySelector(".study-config");
                        settings?.scrollIntoView({ block: "start", behavior: "auto" });
                        settings?.querySelector("select")?.focus({ preventScroll: true });
                    } else flowController?.go(tripController ? 1 : flowController?.finalStage??2);
                } else {
                    error.textContent = copy().login;
                    error.hidden = false;
                    const link = document.createElement("a");
                    link.href = "account.html#saved";
                    link.textContent = copy().login;
                    error.replaceChildren(link);
                }
            } catch {
                if (restoreCancelled) return;
                error.textContent = copy().saveFailed;
                error.hidden = false;
            } finally {
                restoringSaved = false;
                window.clearTimeout(restoreTimer);
            }
        }
    }

    function requestRestart() {
        if (saving) return;
        if (document.querySelector(".route-reset-dialog")) return;
        const c={
            ru:{title:"Начать маршрут заново?",text:"Выбранные школы, расчёт и следующие этапы текущего черновика будут сброшены. Ранее сохранённый маршрут в кабинете останется.",cancel:"Продолжить текущий маршрут",confirm:"Да, начать заново"},
            en:{title:"Start a new route?",text:"Schools, costs and next stages in this draft will be reset. A previously saved account route will remain.",cancel:"Keep my current route",confirm:"Yes, start again"},
            jp:{title:"最初から作り直しますか？",text:"この下書きの学校・費用・次の段階はリセットされます。アカウントに保存済みのルートは残ります。",cancel:"現在のルートを続ける",confirm:"はい、作り直す"}
        }[language()];
        const trigger=document.activeElement, dialog=document.createElement("dialog");dialog.className="route-reset-dialog";
        dialog.setAttribute("aria-labelledby","route-reset-title");dialog.setAttribute("aria-describedby","route-reset-text");
        dialog.innerHTML=`<h2 id="route-reset-title">${escapeHtml(c.title)}</h2><p id="route-reset-text">${escapeHtml(c.text)}</p><button type="button" class="btn btn-primary" data-cancel-reset autofocus>${escapeHtml(c.cancel)}</button><button type="button" class="btn btn-secondary" data-confirm-reset>${escapeHtml(c.confirm)}</button>`;
        dialog.querySelector("[data-cancel-reset]").addEventListener("click",()=>dialog.close());
        dialog.querySelector("[data-confirm-reset]").addEventListener("click",()=>{if(saving)return;dialog.close();restart();});
        dialog.addEventListener("close",()=>{dialog.remove();if(trigger?.isConnected)trigger.focus({preventScroll:true});});
        document.body.append(dialog);dialog.showModal();dialog.querySelector("[data-cancel-reset]").focus();
    }

    function restart() {
        if (saving) return;
        impactController?.destroy(); impactController = null;
        continueLocally();
        window.JSGRouteFlow?.reset(); flowController = null;
        window.JSGSchoolCompare?.reset();
        compareController = null;
        try { localStorage.removeItem(resultKey); } catch { storageWarning(); }
        currentAnswers = null;
        updateWorkRegions = () => {};
        result.hidden = true;
        JSGRouteLanguages.unmount(result.querySelector('[data-language-programmes]'));
        JSGRouteLanguages.unmount(result.querySelector('[data-study-choice]'));
        JSGRouteLanguages.unmountSummaries(result);
        result.replaceChildren();
        form.hidden = false;
        document.querySelector(".route-progress-wrap").hidden = false;
        quiz.reset();
        error.hidden = true;
        history.replaceState(null, "", location.pathname);
        form.querySelector("[name=goal]").focus();
    }

    function setDefaultTarget() {
        const field = form.elements.targetDate;
        field.min = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}`;
        field.max = "2099-12";
        // Never turn an unchosen date into an apparently confirmed arrival month.
    }

    // Also guard programmatic/autofill interaction during an outstanding restore.
    for (const event of ["input", "change", "click", "educationStudy"]) form.addEventListener(event, continueLocally, true);
    startLocal?.addEventListener("click", continueLocally);
    form.addEventListener("educationStudy", event => {
        if (!["college", "university"].includes(event.detail) || form.elements.goal.value !== "work" || form.elements.workTarget.value !== "company") return;
        form.elements.educationWorkTarget.value = "company";
        form.elements.educationBasis.value = "";
        form.elements.educationInstitution.value = "";
        form.elements.goal.value = "study";
        form.elements.studyTarget.value = event.detail;
        // Preserve completed education and any explicitly selected language school.
        form.elements.studyTeaching.value ||= "japanese";
        form.elements.english.value ||= "unknown";
        updateProfiles(); quiz.restore(JSGRouteLanguages.considersEnglish(getAnswers()) ? "studyTeaching" : "educationInstitution"); quiz.focus(); error.hidden = true; saveDraft();
    });
    form.addEventListener("change", (event) => {
        if (["goal", "studyTarget", "workTarget", "education"].includes(event.target.name)) {
            form.elements.educationBasis.value = "";
            form.elements.educationInstitution.value = "";
        }
        if (["goal", "workTarget"].includes(event.target.name)) form.elements.educationWorkTarget.value = "";
        if (["budget", "targetDate", "tripDays"].includes(event.target.name)) {
            form.elements[{budget:'budgetUnknown',targetDate:'targetUnknown',tripDays:'tripDaysUnknown'}[event.target.name]].value = "false";
        }
        // Changing proficiency or teaching language must not erase an explicit preparation choice.
        if (["goal", "studyTarget", "workTarget", "workSector"].includes(event.target.name)) {
            form.elements.languagePath.value = "";
            form.elements.languageSchool.value = "";
            form.elements.languageSchoolCity.value = "";
        }
        if (event.target.name === "workTarget") form.elements.workSector.value = "undecided";
        if (["goal", "studyTarget", "workTarget"].includes(event.target.name)) updateProfiles();
        else updateLanguageAdvice();
        updateStep();
        saveDraft();
        error.hidden = true;
        refreshStudyLinks();
    });
    form.addEventListener("input", (event) => {
        if (["budget", "targetDate", "tripDays"].includes(event.target.name)) {
            form.elements[{budget:'budgetUnknown',targetDate:'targetUnknown',tripDays:'tripDaysUnknown'}[event.target.name]].value = "false";
            quiz.render();
        }
        saveDraft();
    });
    form.addEventListener("submit", (event) => { event.preventDefault(); nextButton.click(); });
    function advanceQuiz() {
        if (!validateStep()) return;
        if (!quiz.last()) {
            quiz.go(1);
            error.hidden = true;
            saveDraft();
        } else {
            if (!validAnswers(getAnswers())) {
                quiz.reset(); error.textContent = copy().error; error.hidden = false; quiz.focus(); return;
            }
            renderResult(applyRequestedSchool(getAnswers()));
            result.focus();
        }
    }
    nextButton.addEventListener("click", advanceQuiz);
    backButton.addEventListener("click", () => {
        quiz.go(-1);
        error.hidden = true;
        saveDraft();
    });
    window.addEventListener("languageChanged", renderCopy);

    renderCopy();
    setDefaultTarget();
    restore().finally(() => { finishStartup(); refreshStudyLinks(); });
})();
