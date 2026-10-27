/* Workspace UI; authentication and persistence stay in account.js. */
const plannerCopy = {
    ru: {
        skipToContent: "К содержимому", loadingAccount: "Загружаем твой кабинет…", loadFailed: "Не удалось загрузить данные. Они не потеряны — попробуй ещё раз.", retryButton: "Попробовать снова", authTabsLabel: "Вход или регистрация",
        plannerSubtitle: "Мой путь в Японию", plannerNavigation: "Разделы кабинета", viewOverview: "Обзор", viewBudget: "Бюджет", viewTasks: "Подготовка", viewSaved: "Сохранённое", viewProfile: "Профиль",
        overviewDescription: "Привет, {name}! Вот как продвигается твоя подготовка.", budgetDescription: "Записывай расходы, следи за накоплениями и планируй свой бюджет.", tasksDescription: "От большой цели — к небольшим, понятным шагам.", savedDescription: "Твои школы, города и места. Всё нужное для следующего шага.", profileDescription: "Личные данные и доступ к твоему аккаунту.",
        planScope: "У каждого плана свой бюджет. Задачи и сохранения общие для аккаунта.", cloudStorageNote: "Твои планы сохраняются в аккаунте и доступны на других устройствах.", backToGuide: "← К путеводителю",
        onboardingTitle: "Начнём с твоей цели", onboardingText: "Укажи, сколько хочешь накопить и к какой дате. Здесь появится твой план накоплений.", setupGoal: "Настроить цель", editButton: "Изменить", closeButton: "Закрыть",
        monthlySaving: "Откладывать в месяц", monthlyHint: "Остаток разделён на {months} мес.", setTargetHint: "Укажи сумму и дату цели", untilGoal: "До целевой даты", daysLeft: "{days} дн.", todayGoal: "Сегодня", pastGoal: "Дата уже прошла", noGoalDate: "Дата не выбрана", quickSaving: "+ Пополнить накопления", openBudget: "Открыть бюджет",
        savingsAccounting: "Накопления — отдельный счётчик цели. Они не вычитаются из баланса и не учитываются как доход повторно.", nextSteps: "Ближайшие шаги", allTasks: "Все задачи", quickTask: "+ Добавить задачу", nextEmpty: "Здесь появятся твои ближайшие задачи. Добавь свою или выбери готовые шаги в разделе «Подготовка».", allTasksDone: "Все задачи выполнены. Можно выдохнуть — и спланировать следующий шаг.",
        usefulFromGuide: "Полезное на сайте", guideSchools: "Учёба и школы", guideSchoolsHint: "Выбрать направление и сохранить варианты", guideCalculator: "Калькулятор поездки", guideCalculatorHint: "Оценить расходы перед поездкой", guideRoutes: "Города и маршруты", guideRoutesHint: "Выбрать места для своего путешествия", guideArrival: "Первые дни в Японии", guideArrivalHint: "Быт и подготовка к переезду",
        entryNeedsPlan: "Сначала создай план — нажми «+ Новый план».", spendingTitle: "На что уходят деньги", historyScope: "Показаны последние 250 операций плана. Разбивка и поиск работают по этой выборке; сводка учитывает все операции.", spendingEmpty: "Запиши первый расход, чтобы увидеть разбивку по категориям.", exportCsv: "Скачать выборку CSV", searchEntries: "Поиск по категории или заметке", searchPlaceholder: "Найти…", filterAll: "Все", noMatches: "Ничего не найдено. Попробуй изменить поиск или фильтр.",
        taskTitleLabel: "Что нужно сделать", taskFilterLabel: "Показать задачи", filterOpen: "Предстоит", filterOverdue: "Срок прошёл", filterDone: "Готово", starterTitle: "Не знаешь, с чего начать?", starterText: "Добавь базовые шаги и подстрой их под себя. Это ориентир для подготовки, не официальный список документов. Уже добавленные задачи не изменятся.", starterType: "Я планирую", addStarter: "Добавить базовые шаги", taskScope: "Задачи общие для всех твоих планов. В кабинете отображаются до 500 задач.", starterAdded: "Шаги подготовки добавлены. Теперь можно назначить сроки.", starterExists: "Эти шаги уже есть в твоём списке.", editTask: "Изменить задачу", saveTask: "Сохранить задачу", taskSaved: "Задача сохранена.", confirmDeleteTask: "Удалить эту задачу?", overdue: "Срок прошёл", noOpenTasks: "Незавершённых задач нет. Добавь новую или посмотри выполненные.",
        savedHelp: "Сохраняй школы и места на сайте, пока ты в аккаунте. Здесь можно открыть их и добавить следующий шаг в подготовку.", searchSaved: "Поиск по названию или городу", savedFilterLabel: "Раздел", savedSchools: "Школы и учёба", savedPlaces: "Места и маршруты", savedServices: "Услуги", findSchool: "Найти школу", findPlaces: "Выбрать места", savedScope: "Общая коллекция аккаунта, до 500 последних сохранений.", openSaved: "Открыть сайт ↗", openGuide: "Открыть раздел ↗", savedToTask: "+ В подготовку", savedTaskPrefix: "Изучить: {title}", confirmDeleteSaved: "Удалить это сохранение из аккаунта?", savedTaskAdded: "Задача добавлена в «Подготовку».", savedTaskExists: "Задача для этого сохранения уже есть в подготовке.",
        emailConfirmed: "Email подтверждён", browserImportTitle: "Старые сохранения", browserImportText: "Если сохранял школы и места до входа в аккаунт, перенеси их из этого браузера. Уже существующие задачи не перезапишутся.", accountAccessTitle: "Доступ к аккаунту", accountAccessText: "Чтобы сменить пароль, выйди и нажми «Забыли пароль?». Ссылка придёт на твою почту.", currencyLockHint: "В плане с операциями валюту менять нельзя: создай отдельный план. Конвертация валют не выполняется.", currencyLockedError: "В плане уже есть операции. Для другой валюты создай новый план.", dateOrderError: "Целевая дата должна быть не раньше даты начала.", budgetCategories: "Жильё|Учёба|Транспорт|Еда|Документы|Связь|Билеты|Доход|Накопления", budgetCaption: "{name} · Все суммы в {currency}", deleteNamed: "Удалить: {title}", editNamed: "Изменить: {title}"
    },
    en: {
        skipToContent: "Skip to content", loadingAccount: "Loading your planner…", loadFailed: "Your data could not be loaded. It has not been lost — please try again.", retryButton: "Try again", authTabsLabel: "Log in or register",
        plannerSubtitle: "My journey to Japan", plannerNavigation: "Account sections", viewOverview: "Overview", viewBudget: "Budget", viewTasks: "Preparation", viewSaved: "Saved", viewProfile: "Profile",
        overviewDescription: "Hello, {name}! Here is how your preparation is going.", budgetDescription: "Record spending, track savings and plan your budget.", tasksDescription: "Turn a big goal into small, manageable steps.", savedDescription: "Your schools, cities and places. Everything for the next step.", profileDescription: "Your personal details and account access.",
        planScope: "Each plan has its own budget. Tasks and saved items are shared across your account.", cloudStorageNote: "Your plans are saved to your account and available on other devices.", backToGuide: "← Back to the guide",
        onboardingTitle: "Start with your goal", onboardingText: "Set the amount you want to save and a target date. Your savings plan will appear here.", setupGoal: "Set a goal", editButton: "Edit", closeButton: "Close",
        monthlySaving: "Save each month", monthlyHint: "Remaining amount divided by {months} months", setTargetHint: "Set a target amount and date", untilGoal: "Until your target date", daysLeft: "{days} days", todayGoal: "Today", pastGoal: "Date has passed", noGoalDate: "No date selected", quickSaving: "+ Add savings", openBudget: "Open budget",
        savingsAccounting: "Savings are a separate goal tracker. They are not deducted from the balance or counted again as income.", nextSteps: "Next steps", allTasks: "All tasks", quickTask: "+ Add a task", nextEmpty: "Your next tasks will appear here. Add one or choose starter steps in Preparation.", allTasksDone: "All tasks are complete. Take a breath — and plan your next step.",
        usefulFromGuide: "Explore the guide", guideSchools: "Study and schools", guideSchoolsHint: "Choose a path and save your options", guideCalculator: "Trip calculator", guideCalculatorHint: "Estimate expenses before your trip", guideRoutes: "Cities and routes", guideRoutesHint: "Find places for your journey", guideArrival: "First days in Japan", guideArrivalHint: "Everyday life and moving preparations",
        entryNeedsPlan: "Create a plan first using “+ New plan”.", spendingTitle: "Where your money goes", historyScope: "Showing the latest 250 entries for this plan. Breakdown and search use this selection; the overview includes all entries.", spendingEmpty: "Record your first expense to see a category breakdown.", exportCsv: "Export selection as CSV", searchEntries: "Search category or note", searchPlaceholder: "Search…", filterAll: "All", noMatches: "No matches. Try a different search or filter.",
        taskTitleLabel: "What needs to be done", taskFilterLabel: "Show tasks", filterOpen: "To do", filterOverdue: "Overdue", filterDone: "Done", starterTitle: "Not sure where to start?", starterText: "Add basic steps and adapt them to your situation. This is a planning guide, not an official document checklist. Existing tasks will not change.", starterType: "I am planning", addStarter: "Add starter steps", taskScope: "Tasks are shared across all your plans. Up to 500 tasks are displayed.", starterAdded: "Preparation steps added. You can now set deadlines.", starterExists: "These steps are already in your list.", editTask: "Edit task", saveTask: "Save task", taskSaved: "Task saved.", confirmDeleteTask: "Delete this task?", overdue: "Overdue", noOpenTasks: "No unfinished tasks. Add a new one or view completed tasks.",
        savedHelp: "Save schools and places on the site while signed in. Open them here or add a next step to your preparation.", searchSaved: "Search name or city", savedFilterLabel: "Section", savedSchools: "Schools and study", savedPlaces: "Places and routes", savedServices: "Services", findSchool: "Find a school", findPlaces: "Find places", savedScope: "Your account collection, up to 500 recent saved items.", openSaved: "Open website ↗", openGuide: "Open guide section ↗", savedToTask: "+ Add to preparation", savedTaskPrefix: "Explore: {title}", confirmDeleteSaved: "Remove this saved item from your account?", savedTaskAdded: "Task added to Preparation.", savedTaskExists: "A task for this saved item is already in Preparation.",
        emailConfirmed: "Email confirmed", browserImportTitle: "Earlier saved items", browserImportText: "If you saved schools or places before signing in, import them from this browser. Existing tasks will not be overwritten.", accountAccessTitle: "Account access", accountAccessText: "To change your password, sign out and choose “Forgot your password?”. A link will be sent to your email.", currencyLockHint: "A plan with entries cannot change currency. Create a separate plan. Currency conversion is not provided.", currencyLockedError: "This plan already has entries. Create a new plan for a different currency.", dateOrderError: "The target date cannot be before the start date.", budgetCategories: "Housing|Study|Transport|Food|Documents|Mobile|Tickets|Income|Savings", budgetCaption: "{name} · All amounts in {currency}", deleteNamed: "Delete: {title}", editNamed: "Edit: {title}"
    },
    jp: {
        skipToContent: "本文へ", loadingAccount: "マイページを読み込み中…", loadFailed: "データを読み込めませんでした。データは失われていません。再度お試しください。", retryButton: "再試行", authTabsLabel: "ログイン・登録",
        plannerSubtitle: "日本へのマイプラン", plannerNavigation: "マイページのメニュー", viewOverview: "概要", viewBudget: "予算", viewTasks: "準備", viewSaved: "保存", viewProfile: "プロフィール",
        overviewDescription: "こんにちは、{name}さん！準備の進み具合を確認しましょう。", budgetDescription: "支出を記録し、貯金を確認して予算を立てましょう。", tasksDescription: "大きな目標を、小さなステップに。", savedDescription: "学校、都市、行きたい場所をまとめて確認。", profileDescription: "個人情報とアカウントへのアクセス。",
        planScope: "予算はプランごとに管理します。タスクと保存項目はアカウント全体で共通です。", cloudStorageNote: "プランはアカウントに保存され、ほかの端末でも利用できます。", backToGuide: "← ガイドへ戻る",
        onboardingTitle: "目標を設定しましょう", onboardingText: "貯めたい金額と目標日を設定すると、貯金プランが表示されます。", setupGoal: "目標を設定", editButton: "編集", closeButton: "閉じる",
        monthlySaving: "毎月の貯金目安", monthlyHint: "残額を{months}か月で分割", setTargetHint: "目標金額と日付を設定", untilGoal: "目標日まで", daysLeft: "{days}日", todayGoal: "今日", pastGoal: "目標日を過ぎました", noGoalDate: "日付未設定", quickSaving: "+ 貯金を追加", openBudget: "予算を開く",
        savingsAccounting: "貯金は目標専用の記録です。残高から差し引かれず、収入にも重複して計上されません。", nextSteps: "次のステップ", allTasks: "すべてのタスク", quickTask: "+ タスクを追加", nextEmpty: "次のタスクがここに表示されます。「準備」で追加するか、基本ステップを選んでください。", allTasksDone: "すべて完了しました。ひと息ついて、次のステップを考えましょう。",
        usefulFromGuide: "ガイドを活用", guideSchools: "留学・学校", guideSchoolsHint: "進路を選び、候補を保存", guideCalculator: "旅行費用計算", guideCalculatorHint: "旅行前に費用を見積もる", guideRoutes: "都市・ルート", guideRoutesHint: "旅行で行きたい場所を探す", guideArrival: "来日直後の生活", guideArrivalHint: "生活と引っ越しの準備",
        entryNeedsPlan: "「+ 新しいプラン」から先にプランを作成してください。", spendingTitle: "支出の内訳", historyScope: "このプランの最新250件を表示します。内訳と検索はこの範囲が対象です。概要は全記録を集計します。", spendingEmpty: "最初の支出を記録すると内訳が表示されます。", exportCsv: "表示分をCSVで保存", searchEntries: "カテゴリー・メモを検索", searchPlaceholder: "検索…", filterAll: "すべて", noMatches: "該当する項目がありません。検索や絞り込みを変更してください。",
        taskTitleLabel: "やること", taskFilterLabel: "タスクの絞り込み", filterOpen: "未完了", filterOverdue: "期限超過", filterDone: "完了", starterTitle: "何から始めればいい？", starterText: "基本ステップを追加して、自分の状況に合わせて編集できます。公式の必要書類リストではありません。既存のタスクは変更されません。", starterType: "計画の種類", addStarter: "基本ステップを追加", taskScope: "タスクは全プランで共通です。最大500件表示します。", starterAdded: "準備ステップを追加しました。期限を設定できます。", starterExists: "これらのステップはすでに追加されています。", editTask: "タスクを編集", saveTask: "タスクを保存", taskSaved: "保存しました。", confirmDeleteTask: "このタスクを削除しますか？", overdue: "期限超過", noOpenTasks: "未完了のタスクはありません。新しく追加するか、完了済みを確認できます。",
        savedHelp: "ログイン中に学校や場所を保存しましょう。ここから開いたり、準備のタスクに追加できます。", searchSaved: "名前・都市で検索", savedFilterLabel: "種類", savedSchools: "学校・留学", savedPlaces: "場所・ルート", savedServices: "サービス", findSchool: "学校を探す", findPlaces: "場所を探す", savedScope: "アカウント全体のコレクション。最新500件まで表示します。", openSaved: "サイトを開く ↗", openGuide: "ガイドを開く ↗", savedToTask: "+ 準備に追加", savedTaskPrefix: "調べる：{title}", confirmDeleteSaved: "この保存項目を削除しますか？", savedTaskAdded: "準備にタスクを追加しました。", savedTaskExists: "この項目のタスクはすでにあります。",
        emailConfirmed: "メール確認済み", browserImportTitle: "以前の保存項目", browserImportText: "ログイン前に保存した学校や場所を、このブラウザから移行できます。既存のタスクは上書きされません。", accountAccessTitle: "アカウントへのアクセス", accountAccessText: "パスワードを変更するには、ログアウト後「パスワードを忘れた方」を選んでください。メールにリンクが届きます。", currencyLockHint: "記録のあるプランは通貨を変更できません。別のプランを作成してください。通貨換算は行いません。", currencyLockedError: "記録があるため通貨を変更できません。新しいプランを作成してください。", dateOrderError: "目標日は開始日以降にしてください。", budgetCategories: "家賃|留学|交通|食費|書類|通信|チケット|収入|貯金", budgetCaption: "{name} · 通貨：{currency}", deleteNamed: "削除：{title}", editNamed: "編集：{title}"
    }
};
Object.entries(plannerCopy).forEach(([language, copy]) => Object.assign(translations[language], copy));
Object.entries({
    ru: { savedNoteDetails: "Заметка и условия", openSavedRoute: "Открыть маршрут →", milestoneGroup:"Отметки накоплений", milestoneNext:"До отметки {percent}%: ещё {amount}", milestoneDone:"Отметка {percent}% достигнута · {amount}", savedDisplay:"Вид сохранений", displayList:"Список", displayCards:"Карточки", openSavedItem:"Открыть: {title}" },
    en: { savedNoteDetails: "Note and conditions", openSavedRoute: "Open journey →", milestoneGroup:"Savings milestones", milestoneNext:"To reach {percent}%: {amount} to go", milestoneDone:"{percent}% milestone reached · {amount}", savedDisplay:"Saved items display", displayList:"List", displayCards:"Cards", openSavedItem:"Open: {title}" },
    jp: { savedNoteDetails: "メモ・条件", openSavedRoute: "ルートを開く →", milestoneGroup:"貯金の目安", milestoneNext:"{percent}%まで、あと{amount}", milestoneDone:"{percent}%達成・{amount}", savedDisplay:"保存項目の表示", displayList:"リスト", displayCards:"カード", openSavedItem:"開く：{title}" }
}).forEach(([language, copy]) => Object.assign(translations[language], copy));
Object.entries({ru:"Выбрать или создать бюджет",en:"Choose or create a budget",jp:"予算の選択・新規作成"}).forEach(([lang,value])=>{translations[lang].budgetSwitcher=value;});
Object.entries({
    ru: {overviewDescription:"Твой следующий шаг, накопления и сохранённый путь.", nextSteps:"Следующий шаг", nextScope:"Ближайшая невыполненная задача из всех твоих маршрутов.", budgetChoice:"Бюджет накоплений и расходов", savingsDetails:"План накоплений и дата цели", savingsHeading:"Мои накопления", budgetSeparation:"Твои записи о деньгах. Расчёт маршрута — отдельно, ниже.", planScope:"Бюджеты хранят твои денежные записи. Маршруты, задачи и сохранения не меняются при переключении бюджета.", entryNeedsPlan:"Сначала нажми «+ Новый бюджет» и задай цель.", onboardingText:"Укажи, сколько хочешь накопить и к какой дате."},
    en: {overviewDescription:"Your next step, savings and saved journey.", nextSteps:"Next step", nextScope:"The next unfinished task across all your routes.", budgetChoice:"Savings and spending budget", savingsDetails:"Savings schedule and target date", savingsHeading:"My savings", budgetSeparation:"Your money records. The route estimate is separate, below.", planScope:"Budgets contain your money records. Switching budgets does not change routes, tasks or saved items.", entryNeedsPlan:"Choose “+ New budget” and set your goal first.", onboardingText:"Set the amount you want to save and a target date."},
    jp: {overviewDescription:"次のステップ、貯金、保存したルートを確認。", nextSteps:"次のステップ", nextScope:"すべてのルートから、次の未完了タスクを表示しています。", budgetChoice:"貯金・収支の予算", savingsDetails:"貯金ペースと目標日", savingsHeading:"自分の貯金", budgetSeparation:"自分の収支記録です。ルートの概算は下に別表示します。", planScope:"予算には収支を記録します。切り替えてもルート・タスク・保存項目は変わりません。", entryNeedsPlan:"まず「+ 新しい予算」で目標を設定してください。", onboardingText:"貯めたい金額と目標日を設定してください。"}
}).forEach(([language,copy])=>Object.assign(translations[language],copy));
Object.entries({ru:["Жильё и переезд","От выбора жилья до первых дней на месте — по одному шагу."],en:["Housing & arrival","From choosing accommodation to your first days — one step at a time."],jp:["住居・来日準備","住まい探しから来日直後まで、一歩ずつ準備しましょう。"]}).forEach(([language,copy])=>Object.assign(translations[language],{viewHousing:copy[0],housingDescription:copy[1]}));

// The workspace is about keeping useful information, not a money dashboard.
Object.entries({ru:"Сохранено",en:"Saved",jp:"保存"}).forEach(([lang,label]) => { translations[lang].workspaceSaved = label; });
Object.entries({
    ru:{savedToTask:"Добавить дело",savedTaskAdded:"Дело добавлено в «Мои дела».",savedTaskExists:"Это сохранение уже есть в «Моих делах».",allTasks:"Все дела"},
    en:{savedToTask:"Add to to-do",savedTaskAdded:"Task added to To-do.",savedTaskExists:"This saved item is already in To-do.",allTasks:"All tasks"},
    jp:{savedToTask:"やることに追加",savedTaskAdded:"「やること」に追加しました。",savedTaskExists:"この項目は「やること」に追加済みです。",allTasks:"すべてのタスク"}
}).forEach(([lang,copy])=>Object.assign(translations[lang],copy));
Object.entries({
    ru: {viewOverview:"Мой план", viewTasks:"Мои дела", overviewDescription:"Маршрут, ближайший шаг и всё, что ты сохранил.", moreTools:"Ещё", recentSaved:"Под рукой", recentSavedHint:"Последние сохранённые школы, места и видео.", allSaved:"Все сохранения", saveFirstHint:"Нашёл полезное на сайте? Нажми «Сохранить» — и оно будет здесь.", savedHelp:"Открой нужное или добавь дело, чтобы вернуться к нему позже.", savedDescription:"Школы, места, видео и маршруты, которые ты выбрал.", budgetDescription:"Твои денежные записи и отдельно — сохранённый сценарий зарплаты.", budgetSeparation:"Накопления и расходы учитываются отдельно от оценки стоимости маршрута.", starterTitle:"Готовые списки дел", nextEmpty:"Добавь своё дело или возьми готовый список в «Моих делах».", nextScope:"Ближайшее дело из всех твоих маршрутов.", collectionInfo:"О сохранениях", browseMore:"Найти на сайте"},
    en: {viewOverview:"My plan", viewTasks:"To-do", overviewDescription:"Your route, next step and saved information.", moreTools:"More", recentSaved:"Quick access", recentSavedHint:"Recently saved schools, places and videos.", allSaved:"All saved items", saveFirstHint:"Found something useful? Choose “Save” on the site to keep it here.", savedHelp:"Open an item or add a task to follow up on it later.", savedDescription:"The schools, places, videos and routes you chose.", budgetDescription:"Your money records, with a saved salary scenario shown separately.", budgetSeparation:"Savings and spending are separate from the route cost estimate.", starterTitle:"Ready-made checklists", nextEmpty:"Add a task or choose a ready-made list in To-do.", nextScope:"The next task across all your routes.", collectionInfo:"About saved items", browseMore:"Explore the guide"},
    jp: {viewOverview:"マイプラン", viewTasks:"やること", overviewDescription:"ルート・次のステップ・保存した情報をまとめて確認。", moreTools:"その他", recentSaved:"すぐ開く", recentSavedHint:"最近保存した学校・場所・動画。", allSaved:"保存した項目をすべて見る", saveFirstHint:"役立つ情報を見つけたら「保存」を押すと、ここから開けます。", savedHelp:"項目を開くか、後で確認するためにタスクを追加できます。", savedDescription:"選んだ学校・場所・動画・ルート。", budgetDescription:"自分の収支記録と、別枠の保存済み給与シナリオを確認できます。", budgetSeparation:"貯金・支出はルートの費用概算とは別に記録します。", starterTitle:"準備リストを追加", nextEmpty:"「やること」でタスクを追加するか、準備リストを選びましょう。", nextScope:"すべてのルートから次のタスクを表示。", collectionInfo:"保存について", browseMore:"ガイドで探す"}
}).forEach(([lang, copy]) => Object.assign(translations[lang], copy));

Object.entries({
    ru: { searchSaved: "Поиск по названию, городу или заметке", savedNoteDetails: "Описание и условия", confirmDeleteSaved: "Удалить это сохранение вместе с личной заметкой из аккаунта?" },
    en: { searchSaved: "Search name, city or note", savedNoteDetails: "Description and conditions", confirmDeleteSaved: "Remove this saved item and its personal note from your account?" },
    jp: { searchSaved: "名前・都市・メモで検索", savedNoteDetails: "説明・条件", confirmDeleteSaved: "この保存項目と個人メモを削除しますか？" }
}).forEach(([lang, values]) => Object.assign(translations[lang], values));

Object.entries({
    ru: { savedLimitError:"В сохранениях уже 500 записей. Удали ненужное, чтобы добавить новое. Старые заметки и маршруты не удалены.", savedLoadMore:"Показать ещё сохранения", savedMoreLoaded:"Сохранения загружены. Поиск учитывает и новые записи.", savedScope:"До 500 сохранений в аккаунте. Если старых записей больше, их можно открыть кнопкой «Показать ещё»." },
    en: { savedLimitError:"You have 500 saved items. Remove an unused item to add another. Existing notes and routes are unchanged.", savedLoadMore:"Load more saved items", savedMoreLoaded:"More items loaded and included in search.", savedScope:"Up to 500 saved items per account. Older items above this limit are available through Load more." },
    jp: { savedLimitError:"保存項目が500件に達しています。不要な項目を削除してから追加してください。既存のメモやルートは削除されていません。", savedLoadMore:"保存項目をもっと見る", savedMoreLoaded:"追加の保存項目を読み込みました。検索にも含まれます。", savedScope:"保存は500件まで。以前の項目がそれ以上ある場合は「もっと見る」から開けます。" }
}).forEach(([lang, values]) => Object.assign(translations[lang], values));

const plannerUi = { view: "overview", editingTask: null, milestone: null, milestonePlan: null };
const plannerEl = (id) => document.getElementById(id);
const plannerText = (id, text) => { plannerEl(id).textContent = text; };

function setPlannerView(view, focus = false) {
    if (view === "preparation") view = "tasks"; // Keep older shared video links useful.
    if (!["overview", "budget", "tasks", "documents", "housing", "neighborhood", "admissions", "saved", "profile"].includes(view)) view = "overview";
    plannerUi.view = view;
    plannerEl("plannerMore").open = ["housing","neighborhood"].includes(view);
    plannerEl("plannerSectionSelect").value = view;
    document.querySelectorAll(".planner-view").forEach((section) => { section.hidden = section.id !== `view-${view}`; });
    document.querySelectorAll(".planner-nav [data-view]").forEach((button) => {
        if (button.dataset.view === view) button.setAttribute("aria-current", "page");
        else button.removeAttribute("aria-current");
    });
    const titleKey = { overview: "viewOverview", budget: "viewBudget", tasks: "viewTasks", documents: "viewDocuments", housing: "viewHousing", neighborhood: "viewNeighborhood", admissions: "viewAdmissions", saved: "viewSaved", profile: "viewProfile" }[view];
    plannerEl("plannerViewTitle").dataset.i18n = titleKey;
    plannerText("plannerViewTitle", accountT(titleKey));
    plannerText("plannerViewDescription", accountT(`${view}Description`, { name: accountState.user?.displayName || "" }));
    if (accountState.user) history.replaceState(null, "", `${location.pathname}${location.search}#${view}`);
    if (focus) plannerEl("plannerViewTitle").focus();
    window.JSGAccountArrival?.heading();
    if (view === "neighborhood") window.JSGAccountNeighborhood?.render();
    window.JSGAccountAdmissions?.render();
}

function switchAuthTab(tab, focus = false) {
    document.querySelectorAll("[data-auth-tab]").forEach((button) => {
        const active = button.dataset.authTab === tab;
        button.setAttribute("aria-selected", String(active));
        button.tabIndex = active ? 0 : -1;
        plannerEl(`${button.dataset.authTab}Form`).hidden = !active;
        if (active && focus) button.focus();
    });
}

function openPlanDialog(isNew = false) {
    accountState.planFormMode = isNew || !selectedPlan() ? "new" : "edit";
    fillPlanForm();
    plannerEl("planDialog").showModal();
    accountElements.planForm.elements.name.focus();
}

function renderSavingsMilestones() {
    const plan = selectedPlan(), goal = JSGPlanner.goal(plan, todayLocal());
    const unit = plan?.currency === "JPY" ? 1 : 100;
    const threshold = percent => Math.ceil(goal.target * percent / 100 * unit) / unit;
    if (plannerUi.milestonePlan !== plan?.id) { plannerUi.milestonePlan = plan?.id; plannerUi.milestone = null; }
    const percent = plannerUi.milestone || [25,50,75,100].find(value => goal.saved < threshold(value)) || 100;
    const target = threshold(percent), left = Math.max(0, target - goal.saved);
    document.querySelectorAll("[data-savings-milestone]").forEach(button => {
        const value = Number(button.dataset.savingsMilestone);
        button.setAttribute("aria-pressed", String(value === percent));
        button.dataset.reached = String(goal.target > 0 && goal.saved >= threshold(value));
    });
    plannerText("savingsMilestoneHint", goal.target > 0 ? accountT(left > 0 ? "milestoneNext" : "milestoneDone", { percent, amount: formatMoney(left > 0 ? left : target, plan?.currency) }) : "");
}

function renderPlannerOverview() {
    window.JSGAccountGuideTools?.render();
    window.JSGAccountRoute?.render();
    window.JSGAccountHousing?.render();
    const plan = selectedPlan();
    if (!plan) plannerEl("budgetChooser").open = true;
    const goal = JSGPlanner.goal(plan, todayLocal());
    const hasTarget = goal.target > 0;
    const hasSavings = goal.saved !== 0;
    plannerEl("plannerOnboarding").hidden = hasTarget;
    plannerEl("overviewGoalStatus").hidden = !hasTarget;
    plannerEl("overviewSavingsAmount").hidden = !hasTarget && !hasSavings;
    plannerEl("overviewSavingsDetails").hidden = !hasTarget;
    plannerEl("overviewAddSaving").hidden = !hasTarget && !hasSavings;
    document.querySelector(".planner-goal-card").dataset.hasTarget = String(hasTarget);
    document.querySelector(".planner-goal-card .planner-card-head [data-edit-plan]").hidden = !hasTarget;
    renderSavingsMilestones();
    plannerText("overviewPlanName", plan?.name || accountT("noPlans"));
    plannerText("overviewPlanType", accountT("savingsHeading"));
    plannerText("monthlySavingValue", goal.monthly === null ? "—" : formatMoney(goal.monthly, plan?.currency));
    plannerText("monthlySavingHint", goal.monthly === null ? accountT(goal.days !== null && goal.days < 0 ? "pastGoal" : "setTargetHint") : accountT("monthlyHint", { months: goal.months }));
    plannerText("goalCountdown", goal.days === null ? "—" : goal.days < 0 ? accountT("pastGoal") : goal.days === 0 ? accountT("todayGoal") : accountT("daysLeft", { days: goal.days }));
    plannerText("goalDateHint", plan?.targetDate ? formatDate(plan.targetDate) : accountT("noGoalDate"));
    const {tasks, total} = JSGAccountDashboard.taskContext();
    const done = tasks.filter((task) => task.completed).length;
    const taskPercent = total ? Math.floor(done / total * 100) : 0;
    plannerEl("overviewTaskRing").hidden = !total;
    plannerEl("overviewTaskRing").style.setProperty("--task-progress", `${taskPercent}%`);
    plannerText("overviewTaskPercent", `${taskPercent}%`);
    plannerText("overviewTaskProgress", accountT("checklistProgress", { done, total }));
    plannerEl("overviewTaskProgress").title = accountT("nextScope");
    plannerEl("checklistProgress").value = accountState.checklistItems.length ? accountState.checklistItems.filter(task => task.completed).length / accountState.checklistItems.length * 100 : 0;
    window.JSGAccountDashboard?.render();
    window.JSGAccountArrival?.render();
    window.JSGAccountNeighborhood?.render();
}

function renderRecentSaved() {
    window.JSGAccountDashboard?.renderMetrics();
    const host = plannerEl("overviewSaved");
    host.replaceChildren();
    // Personal routes already have their own card. API order is newest saves first.
    const items = accountState.savedItems.filter(item => !(item.itemType === "route" && /^personal:(study|work|move|travel)$/.test(item.itemKey))).slice(0, 3);
    plannerEl("overviewSavedEmpty").hidden = items.length > 0;
    host.hidden = !items.length;
    for (const item of items) {
        const destination = savedItemDestination(item);
        const link = document.createElement("a");
        link.className = "planner-recent-item";
        link.href = destination.href;
        link.setAttribute("aria-label", accountT("openSavedItem", { title:item.title }));
        if (destination.external) { link.target = "_blank"; link.rel = "noopener noreferrer"; }
        const image = window.JSGAccountVisuals?.cityImage(item.metadata?.city, "planner-recent-image");
        const icon = document.createElement("span"); icon.className = "planner-recent-icon"; icon.setAttribute("aria-hidden", "true");
        icon.textContent = item.itemType === "video" ? "▶" : ["study", "school"].includes(item.itemType) ? "学" : "☆";
        const body = document.createElement("div");
        const name = document.createElement("strong"); name.textContent = item.title;
        const meta = document.createElement("span"); meta.textContent = accountT(`savedType${item.itemType[0].toUpperCase()}${item.itemType.slice(1)}`);
        body.append(meta, name); link.append(image || icon, body); host.append(link);
    }
}

function createPlannerTask(task, compact = false) {
    const item = document.createElement("article");
    item.className = `account-list-item${task.completed ? " is-complete" : ""}`;
    item.dataset.taskId = task.id;
    if (!compact) item.tabIndex = -1;
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.className = "account-check-toggle";
    toggle.checked = task.completed;
    toggle.setAttribute("aria-label", task.title);
    toggle.addEventListener("change", async () => {
        toggle.disabled = true;
        await updateChecklistItem(task.id, { completed: toggle.checked });
    });
    const copy = document.createElement("div");
    copy.className = "account-list-copy";
    const title = document.createElement("strong");
    title.textContent = task.title;
    copy.append(title);
    if (task.dueDate) {
        const due = document.createElement("small");
        const overdue = !task.completed && JSGPlanner.day(task.dueDate) < todayLocal();
        due.textContent = `${accountT(overdue ? "overdue" : "duePrefix")} · ${formatDate(task.dueDate)}`;
        if (overdue) due.className = "planner-overdue";
        copy.append(due);
    }
    item.append(toggle, copy);
    if (!compact) {
        const actions = document.createElement("div");
        actions.className = "planner-task-actions";
        const edit = createIconButton(accountT("editNamed", { title: task.title }), () => {
            plannerUi.editingTask = task.id;
            const form = plannerEl("taskEditForm");
            form.elements.title.value = task.title;
            form.elements.dueDate.value = JSGPlanner.day(task.dueDate);
            plannerEl("taskDialog").showModal();
        });
        edit.textContent = "✎";
        actions.append(edit, createIconButton(accountT("deleteNamed", { title: task.title }), () => deleteChecklistItem(task.id)));
        item.append(actions);
    }
    return item;
}

function filteredPlannerEntries() {
    return JSGPlanner.entries(accountState.entries, plannerEl("entryFilter").value, plannerEl("entrySearch").value);
}

function renderPlannerBudget() {
    const plan = selectedPlan();
    plannerText("budgetPlanCaption", plan ? accountT("budgetCaption", { name: plan.name, currency: plan.currency }) : accountT("noPlans"));
    plannerEl("entryNoPlan").hidden = Boolean(plan);
    const categories = new Map();
    accountState.entries.filter((entry) => entry.entryType === "expense").forEach((entry) => categories.set(entry.category, (categories.get(entry.category) || 0) + Number(entry.amount)));
    const total = [...categories.values()].reduce((sum, value) => sum + value, 0);
    const spendingBar = plannerEl("spendingVisualBar");
    spendingBar.replaceChildren(); spendingBar.hidden = !(total > 0);
    const breakdown = plannerEl("expenseBreakdown");
    breakdown.replaceChildren();
    plannerEl("spendingEmpty").hidden = total > 0;
    [...categories].sort((a, b) => b[1] - a[1]).forEach(([category, value], index) => {
        const row = document.createElement("div");
        row.dataset.spendingTone = String(index % 6);
        if (value > 0) {
            const segment = document.createElement("span"); segment.dataset.spendingTone = String(index % 6);
            segment.style.flexGrow = String(value); spendingBar.append(segment);
        }
        const line = document.createElement("div");
        line.className = "planner-line";
        const label = document.createElement("span");
        label.textContent = category;
        const money = document.createElement("strong");
        money.textContent = formatMoney(value, plan?.currency);
        line.append(label, money);
        const progress = document.createElement("progress");
        progress.className = "planner-progress";
        progress.max = 100;
        progress.value = total ? value / total * 100 : 0;
        progress.setAttribute("aria-label", `${category}: ${Math.round(progress.value)}%`);
        row.append(line, progress);
        breakdown.append(row);
    });
    const datalist = plannerEl("budgetCategories");
    datalist.replaceChildren();
    accountT("budgetCategories").split("|").forEach((category) => {
        const option = document.createElement("option");
        option.value = category;
        datalist.append(option);
    });
}

function renderPlanner() {
    setPlannerView(plannerUi.view);
    plannerText("plannerAvatar", (accountState.user?.displayName || "日").slice(0, 1).toLocaleUpperCase());
    plannerText("accountUserName", accountState.user?.displayName || "");
    renderPlannerOverview();
    renderPlannerBudget();
}

const starterSteps = {
    ru: {
        study: ["Сравнить школы и сохранить подходящие варианты", "Уточнить у школы условия поступления и сроки подачи", "Проверить актуальные требования к визе в официальных источниках", "Составить бюджет обучения, жилья и резервных расходов", "Выбрать жильё и спланировать первые дни после приезда"],
        move: ["Определить цель переезда и проверить подходящий статус пребывания", "Проверить необходимые документы в официальных источниках", "Составить бюджет переезда и финансовый резерв", "Сравнить районы и варианты жилья", "Составить список дел на первые дни в Японии"],
        travel: ["Выбрать даты, города и продолжительность поездки", "Проверить правила въезда для своего гражданства", "Рассчитать бюджет поездки с резервом", "Сравнить перелёт, жильё и условия отмены", "Спланировать маршрут, связь и страховку"]
    },
    en: {
        study: ["Compare schools and save suitable options", "Ask the school about entry requirements and deadlines", "Check current visa requirements with official sources", "Budget for tuition, housing and a reserve", "Choose housing and plan your first days after arrival"],
        move: ["Define your purpose for moving and check a suitable residence status", "Check required documents with official sources", "Plan moving costs and an emergency reserve", "Compare neighbourhoods and housing options", "Make a checklist for your first days in Japan"],
        travel: ["Choose travel dates, cities and trip length", "Check entry rules for your citizenship", "Estimate trip costs including a reserve", "Compare flights, accommodation and cancellation terms", "Plan your route, connectivity and insurance"]
    },
    jp: {
        study: ["学校を比較し、候補を保存する", "学校に入学条件と出願期限を確認する", "公式情報で最新のビザ要件を確認する", "学費・住居費・予備費を計算する", "住居を選び、来日直後の予定を立てる"],
        move: ["移住の目的を決め、適切な在留資格を確認する", "公式情報で必要書類を確認する", "引っ越し費用と予備費を計算する", "地域と住居の候補を比較する", "来日直後にやることをまとめる"],
        travel: ["旅行の日程・都市・日数を決める", "自分の国籍に適用される入国条件を確認する", "予備費を含めて旅行予算を計算する", "航空券・宿泊・キャンセル条件を比較する", "ルート・通信・保険を計画する"]
    }
};

async function addStarterTasks() {
    const button = plannerEl("addStarterBtn");
    const type = plannerEl("starterType").value;
    const items = (starterSteps[currentLanguage] || starterSteps.ru)[type].map((title, index) => ({ category: "starter", itemKey: `${type}-v1-${index}`, title, completed: false, dueDate: null }))
        .filter((item) => !accountState.checklistItems.some((task) => task.category === item.category && task.itemKey === item.itemKey));
    if (!items.length) return showAccountNotice(accountT("starterExists"));
    button.disabled = true;
    try {
        await accountApi("/api/checklist-items/import", { method: "POST", body: { items } });
        accountState.checklistItems = (await accountApi("/api/checklist-items")).checklistItems;
        plannerEl("taskFilter").value = "open";
        renderChecklist();
        showAccountNotice(accountT("starterAdded"));
    } catch (error) { showAccountNotice(localizedError(error), true); }
    finally { button.disabled = false; }
}

async function savedItemToTask(saved, button) {
    const key = `saved-${saved.id}`;
    if (accountState.checklistItems.some((task) => task.category === "saved" && task.itemKey === key)) return showAccountNotice(accountT("savedTaskExists"));
    button.disabled = true;
    try {
        await accountApi("/api/checklist-items/import", { method: "POST", body: { items: [{ category: "saved", itemKey: key, title: accountT("savedTaskPrefix", { title: saved.title }).slice(0, 200), completed: false }] } });
        accountState.checklistItems = (await accountApi("/api/checklist-items")).checklistItems;
        renderChecklist();
        showAccountNotice(accountT("savedTaskAdded"));
    } catch (error) { showAccountNotice(localizedError(error), true); }
    finally { button.disabled = false; }
}

function exportPlannerEntries() {
    const items = filteredPlannerEntries();
    if (!items.length || !selectedPlan()) return;
    const types = { income: "entryTypeIncome", expense: "entryTypeExpense", saving: "entryTypeSaving" };
    const rows = [["entryDateLabel", "entryTypeLabel", "entryCategoryLabel", "entryAmountLabel", "currencyLabel", "entryNoteLabel"].map((key) => accountT(key)),
        ...items.map((entry) => [JSGPlanner.day(entry.occurredOn), accountT(types[entry.entryType]), entry.category, entry.amount, selectedPlan().currency, entry.note])];
    const url = URL.createObjectURL(new Blob([JSGPlanner.csv(rows)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `japan-budget-${todayLocal()}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function initializePlanner() {
    plannerUi.view = location.hash.slice(1) || "overview";
    document.querySelectorAll("[data-savings-milestone]").forEach(button => button.addEventListener("click", () => {
        plannerUi.milestone = Number(button.dataset.savingsMilestone);
        renderSavingsMilestones();
    }));
    document.querySelectorAll("[data-saved-display]").forEach(button => button.addEventListener("click", () => {
        const display = button.dataset.savedDisplay;
        plannerEl("savedList").dataset.display = display;
        document.querySelectorAll("[data-saved-display]").forEach(option => option.setAttribute("aria-pressed", String(option.dataset.savedDisplay === display)));
    }));
    document.querySelectorAll("[data-auth-tab]").forEach((button) => {
        button.addEventListener("click", () => switchAuthTab(button.dataset.authTab));
        button.addEventListener("keydown", (event) => {
            if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
                event.preventDefault();
                const tab = event.key === "Home" ? "login" : event.key === "End" ? "register" : button.dataset.authTab === "login" ? "register" : "login";
                switchAuthTab(tab, true);
            }
        });
    });
    document.querySelectorAll("[data-view], [data-go-view]").forEach((button) => button.addEventListener("click", () => {
        setPlannerView(button.dataset.view || button.dataset.goView, true);
        if (button.dataset.goView === "saved") {
            plannerEl("savedFilter").value = button.dataset.savedFilter || "all";
            plannerEl("savedSearch").value = "";
            renderSavedItems();
        }
        if (button.dataset.taskFilter) {
            plannerEl("taskFilter").value = button.dataset.taskFilter;
            renderChecklist();
        }
        if (button.dataset.focus) {
            const input = plannerEl(button.dataset.focus);
            const disclosure = input?.closest("details");
            if (disclosure) disclosure.open = true;
            input?.focus();
        }
    }));
    plannerEl("plannerSectionSelect").addEventListener("change", (event) => setPlannerView(event.target.value, true));
    window.addEventListener("hashchange", () => { if (accountState.user) setPlannerView(location.hash.slice(1), true); });
    document.querySelectorAll("[data-edit-plan]").forEach((button) => button.addEventListener("click", () => openPlanDialog()));
    document.querySelectorAll("[data-close-dialog]").forEach((button) => button.addEventListener("click", () => plannerEl(button.dataset.closeDialog).close()));
    document.querySelectorAll("[data-add-entry]").forEach((button) => button.addEventListener("click", () => {
        if (!selectedPlan()) return openPlanDialog(true);
        setPlannerView("budget");
        accountElements.entryForm.elements.entryType.value = button.dataset.addEntry;
        accountElements.entryForm.elements.category.value = accountT("entryTypeSaving");
        plannerEl("entryAmountInput").focus();
    }));
    plannerEl("entryFilter").addEventListener("change", renderEntries);
    plannerEl("entrySearch").addEventListener("input", renderEntries);
    plannerEl("savedFilter").addEventListener("change", renderSavedItems);
    plannerEl("savedSearch").addEventListener("input", renderSavedItems);
    plannerEl("taskFilter").addEventListener("change", renderChecklist);
    plannerEl("addStarterBtn").addEventListener("click", addStarterTasks);
    window.JSGAccountDashboard?.initialize();
    plannerEl("exportEntriesBtn").addEventListener("click", exportPlannerEntries);
    plannerEl("taskEditForm").addEventListener("submit", async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        setFormBusy(form, true);
        const success = await updateChecklistItem(plannerUi.editingTask, { title: form.elements.title.value, dueDate: form.elements.dueDate.value || null });
        setFormBusy(form, false);
        if (success) { plannerEl("taskDialog").close(); showAccountNotice(accountT("taskSaved")); }
    });
    plannerEl("retryAccountBtn").addEventListener("click", async () => {
        if (!accountState.user) return window.location.reload();
        try { await showLoggedIn({ user: accountState.user, csrfToken: accountState.csrfToken }); }
        catch (error) { showAccountNotice(localizedError(error), true); }
    });
}
