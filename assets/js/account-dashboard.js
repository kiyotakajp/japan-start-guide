/* Read-only dashboard summaries. Document marks use the existing authenticated checklist API. */
(() => {
    const copy = {
        ru: {
            navGuide: "Гид", viewDocuments: "Документы", documentsDescription: "Отмечай готовность документов. Файлы остаются у тебя.",
            dashboardJourney: "Твоя Япония начинается здесь", dashboardGreeting: "Привет, {name}", dashboardWelcome: "Маршрут продолжается!",
            dashboardProgress: "Твой прогресс", dashboardDoneLabel: "Готово", dashboardDeadlinesLabel: "Со сроком", dashboardOverall: "Общий прогресс",
            dashboardCountScope: "Счётчики сохранений — по загруженным записям.", dashboardOpen: "Открыть →",
            dashboardStagePreparation: "Маршрут и подготовка", dashboardStageDocuments: "Документы", dashboardStageArrival: "Жильё и адаптация", dashboardStagePersonal: "Личные дела",
            dashboardStageEmpty: "Пока нет дел", dashboardStageValue: "Готово {done} из {total} · {percent}%", dashboardStageScope: "Выполненные дела по направлениям · все твои маршруты",
            dashboardExplore: "С чего начать", dashboardExploreCity: "Выбрать город", dashboardExploreCityHint: "Сравнить варианты на карте", dashboardExploreHousing: "Разобраться с жильём", dashboardExploreHousingHint: "Варианты и первые расходы", dashboardExploreDocs: "Подготовить документы", dashboardExploreDocsHint: "Твой список готовности",
            dashboardBudgetEmpty: "Добавь расходы — здесь появится разбивка по категориям.", dashboardBudgetScope: "Расходы в последних 250 операциях. Не прогноз стоимости переезда.",
            dashboardMaterials: "Полезные материалы", dashboardAllMaterials: "Весь гид →", dashboardSchoolGuide: "Как поступить в школу", dashboardStepGuide: "Пошаговый гид",
            dashboardArrivalGuide: "Первые шаги в Японии", dashboardArrivalHint: "После переезда", dashboardVideoGuide: "Ответы в видео", dashboardVideoHint: "Личный опыт",
            dashboardDocumentList: "Подготовка документов", dashboardDocumentHint: "Личный список подготовки, не универсальный пакет для визы. Требования зависят от твоей программы и ситуации. Здесь хранятся только отметки — не загружай паспорт и другие личные документы.",
            dashboardAddDocuments: "Добавить список подготовки", dashboardDocumentGuide: "COE, виза и статус: разобраться →", dashboardDocsEmpty: "Добавь список и отмечай готовность.",
            dashboardDocumentPending: "Предстоит", dashboardDocumentDone: "Готово", dashboardDocumentMissing: "Не добавлено", dashboardDocsAdded: "Список добавлен. Отметки также доступны в «Моих делах».",
            dashboardDocPassport: "Паспорт", dashboardDocFinance: "Финансы", dashboardDocForm: "Анкета", dashboardDocPhoto: "Фото",
            dashboardTaskPassport: "Проверить срок действия загранпаспорта и требования к копиям", dashboardTaskFinance: "Уточнить и подготовить финансовые документы для своей заявки",
            dashboardTaskForm: "Заполнить актуальную анкету по требованиям своей программы", dashboardTaskPhoto: "Подготовить фото нужного формата для своей заявки"
        },
        en: {
            navGuide: "Guide", viewDocuments: "Documents", documentsDescription: "Track document preparation. Keep your files with you.",
            dashboardJourney: "Your Japan journey starts here", dashboardGreeting: "Hi, {name}", dashboardWelcome: "Your journey continues!",
            dashboardProgress: "Your progress", dashboardDoneLabel: "Done", dashboardDeadlinesLabel: "With a due date", dashboardOverall: "Overall progress",
            dashboardCountScope: "Saved counts include loaded records only.", dashboardOpen: "Open →",
            dashboardStagePreparation: "Route and preparation", dashboardStageDocuments: "Documents", dashboardStageArrival: "Housing and settling in", dashboardStagePersonal: "Personal tasks",
            dashboardStageEmpty: "No tasks yet", dashboardStageValue: "{done} of {total} done · {percent}%", dashboardStageScope: "Completed tasks by area · across all your routes",
            dashboardExplore: "Where to start", dashboardExploreCity: "Choose a city", dashboardExploreCityHint: "Compare options on the map", dashboardExploreHousing: "Explore housing", dashboardExploreHousingHint: "Options and initial costs", dashboardExploreDocs: "Prepare documents", dashboardExploreDocsHint: "Your preparation checklist",
            dashboardBudgetEmpty: "Record expenses to see a category breakdown here.", dashboardBudgetScope: "Expenses in the latest 250 transactions. Not a moving-cost estimate.",
            dashboardMaterials: "Useful guides", dashboardAllMaterials: "All guides →", dashboardSchoolGuide: "Applying to a school", dashboardStepGuide: "Step by step",
            dashboardArrivalGuide: "Your first days in Japan", dashboardArrivalHint: "After moving", dashboardVideoGuide: "Answers in videos", dashboardVideoHint: "Personal experience",
            dashboardDocumentList: "Document preparation", dashboardDocumentHint: "A personal preparation list, not a universal visa checklist. Requirements depend on your programme and situation. Only completion marks are stored here — do not upload passports or other private documents.",
            dashboardAddDocuments: "Add preparation checklist", dashboardDocumentGuide: "COE, visa and status explained →", dashboardDocsEmpty: "Add a checklist to track preparation.",
            dashboardDocumentPending: "To do", dashboardDocumentDone: "Done", dashboardDocumentMissing: "Not added", dashboardDocsAdded: "Checklist added. These items are also available in To-do.",
            dashboardDocPassport: "Passport", dashboardDocFinance: "Finances", dashboardDocForm: "Form", dashboardDocPhoto: "Photo",
            dashboardTaskPassport: "Check passport validity and copy requirements", dashboardTaskFinance: "Confirm and prepare financial documents for your application",
            dashboardTaskForm: "Complete the current application form for your programme", dashboardTaskPhoto: "Prepare a photo in the format required for your application"
        },
        jp: {
            navGuide: "ガイド", viewDocuments: "書類", documentsDescription: "書類の準備状況を記録。ファイルは手元で保管してください。",
            dashboardJourney: "ここから始まる、日本への一歩", dashboardGreeting: "こんにちは、{name}さん", dashboardWelcome: "次の一歩を進めましょう。",
            dashboardProgress: "準備の進み具合", dashboardDoneLabel: "完了", dashboardDeadlinesLabel: "期限あり", dashboardOverall: "全体の進捗",
            dashboardCountScope: "保存件数は読み込み済みの項目のみです。", dashboardOpen: "開く →",
            dashboardStagePreparation: "ルートと準備", dashboardStageDocuments: "書類", dashboardStageArrival: "住まいと新生活", dashboardStagePersonal: "個人のタスク",
            dashboardStageEmpty: "まだタスクがありません", dashboardStageValue: "{total}件中{done}件完了・{percent}%", dashboardStageScope: "分野別の完了タスク・すべてのルートが対象",
            dashboardExplore: "ここから始めよう", dashboardExploreCity: "都市を選ぶ", dashboardExploreCityHint: "地図で候補を比較", dashboardExploreHousing: "住まいを調べる", dashboardExploreHousingHint: "選択肢と初期費用", dashboardExploreDocs: "書類を準備する", dashboardExploreDocsHint: "自分の準備チェックリスト",
            dashboardBudgetEmpty: "支出を記録すると、カテゴリー別の内訳が表示されます。", dashboardBudgetScope: "直近250件の取引に含まれる支出。移住費用の見積もりではありません。",
            dashboardMaterials: "役立つガイド", dashboardAllMaterials: "すべて見る →", dashboardSchoolGuide: "学校への出願", dashboardStepGuide: "手順ガイド",
            dashboardArrivalGuide: "来日後の最初の一歩", dashboardArrivalHint: "引っ越し後", dashboardVideoGuide: "動画で答える", dashboardVideoHint: "実体験から",
            dashboardDocumentList: "書類の準備", dashboardDocumentHint: "個人用の準備リストであり、すべてのビザに共通する必要書類一覧ではありません。要件はプログラムや状況によって異なります。ここには完了状況のみを保存します。パスポートなどの個人書類はアップロードしないでください。",
            dashboardAddDocuments: "準備リストを追加", dashboardDocumentGuide: "COE・ビザ・在留資格の違い →", dashboardDocsEmpty: "リストを追加して準備状況を記録しましょう。",
            dashboardDocumentPending: "これから", dashboardDocumentDone: "完了", dashboardDocumentMissing: "未追加", dashboardDocsAdded: "リストを追加しました。「やること」からも確認できます。",
            dashboardDocPassport: "旅券", dashboardDocFinance: "財務書類", dashboardDocForm: "申請書", dashboardDocPhoto: "写真",
            dashboardTaskPassport: "パスポートの有効期限とコピーの要件を確認する", dashboardTaskFinance: "申請に必要な財務書類を確認して準備する",
            dashboardTaskForm: "プログラムの要件に従って最新の申請書を記入する", dashboardTaskPhoto: "申請で指定された形式の写真を準備する"
        }
    };
    Object.entries(copy).forEach(([lang, values]) => Object.assign(translations[lang], values));
    Object.entries({
        ru: { dashboardSavedMoney:"Накоплено", dashboardSavingsProgress:"Прогресс накоплений", dashboardRemaining:"Ещё нужно", dashboardRangeRemaining:"До верхней оценки", dashboardBuildBudget:"Рассчитать маршрут", dashboardEditBudget:"Открыть расчёт →", dashboardBudgetSettings:"Связать накопления", dashboardChooseBudget:"Бюджет накоплений · JPY", dashboardLinkBudget:"Связать с маршрутом", dashboardUnlinkBudget:"Отвязать бюджет", dashboardNewBudget:"Создать отдельный бюджет", dashboardLinkNote:"Связь не меняет операции и финансовую цель. Деньги из анкеты не прибавляются к накоплениям.", dashboardNoRoute:"Сохрани маршрут — здесь появятся его бюджет и прогресс накоплений.", dashboardEstimate:"На весь маршрут", dashboardUpperEstimate:"На весь маршрут · верхняя оценка", dashboardPartial:"Расчёт неполный — уточни расходы в маршруте.", dashboardNoEstimate:"В маршруте пока нет расчёта расходов.", dashboardLinkHint:"Выбери бюджет накоплений — покажем, сколько осталось собрать.", dashboardLinked:"Накопления из бюджета: {name}", dashboardManualGoal:"Твоя финансовая цель", dashboardNoJPY:"Нет свободного бюджета в енах", dashboardLinkedSuccess:"Бюджет связан с маршрутом. Операции и цель не изменены.", dashboardUnlinkedSuccess:"Связь убрана. Накопления и записи сохранены.", dashboardLinkConflict:"Этот бюджет или маршрут уже связан. Обнови страницу и проверь связь.", dashboardLinkCurrency:"Расчёт маршрута — в енах. Нужен отдельный бюджет JPY; конвертация не выполняется." },
        en: { dashboardSavedMoney:"Saved", dashboardSavingsProgress:"Savings progress", dashboardRemaining:"Still needed", dashboardRangeRemaining:"To upper estimate", dashboardBuildBudget:"Calculate a route", dashboardEditBudget:"Open estimate →", dashboardBudgetSettings:"Link savings", dashboardChooseBudget:"Savings budget · JPY", dashboardLinkBudget:"Link to this route", dashboardUnlinkBudget:"Unlink budget", dashboardNewBudget:"Create a separate budget", dashboardLinkNote:"Linking does not change transactions or your savings target. Funds entered in the questionnaire are not added to savings.", dashboardNoRoute:"Save a route to see its cost estimate and savings progress here.", dashboardEstimate:"Whole-route estimate", dashboardUpperEstimate:"Whole route · upper estimate", dashboardPartial:"Incomplete estimate — add missing costs in your route.", dashboardNoEstimate:"This route has no cost estimate yet.", dashboardLinkHint:"Choose a savings budget to see how much more you need.", dashboardLinked:"Savings from: {name}", dashboardManualGoal:"Your savings target", dashboardNoJPY:"No available JPY budget", dashboardLinkedSuccess:"Budget linked. Transactions and savings target are unchanged.", dashboardUnlinkedSuccess:"Unlinked. Savings and records are unchanged.", dashboardLinkConflict:"This budget or route is already linked. Refresh to check its association.", dashboardLinkCurrency:"Route estimates use yen. Choose a separate JPY budget; no currency conversion is performed." },
        jp: { dashboardSavedMoney:"貯金済み", dashboardSavingsProgress:"貯金の進捗", dashboardRemaining:"あと必要", dashboardRangeRemaining:"概算上限まで", dashboardBuildBudget:"ルートを計算", dashboardEditBudget:"概算を開く →", dashboardBudgetSettings:"貯金を連携", dashboardChooseBudget:"貯金用の予算・JPY", dashboardLinkBudget:"このルートに連携", dashboardUnlinkBudget:"連携を解除", dashboardNewBudget:"別の予算を作成", dashboardLinkNote:"連携しても取引や貯金目標は変更しません。質問で入力した手元資金は貯金に加算しません。", dashboardNoRoute:"ルートを保存すると、費用の概算と貯金の進捗を確認できます。", dashboardEstimate:"ルート全体の概算", dashboardUpperEstimate:"ルート全体・概算上限", dashboardPartial:"未入力の費用があります。ルートで確認してください。", dashboardNoEstimate:"このルートにはまだ費用の概算がありません。", dashboardLinkHint:"貯金用の予算を選ぶと、あと必要な金額が表示されます。", dashboardLinked:"貯金元：{name}", dashboardManualGoal:"自分の貯金目標", dashboardNoJPY:"連携できる円予算がありません", dashboardLinkedSuccess:"予算を連携しました。取引や目標は変更していません。", dashboardUnlinkedSuccess:"連携を解除しました。貯金・記録は保存されています。", dashboardLinkConflict:"この予算かルートは既に連携されています。再読み込みして確認してください。", dashboardLinkCurrency:"ルートの概算は円です。JPYの予算を選んでください。通貨換算は行いません。" }
    }).forEach(([lang, values]) => Object.assign(translations[lang], values));
    const documents = ["Passport", "Finance", "Form", "Photo"].map(name => ({ name, key: `preparation-v1-${name.toLowerCase()}` }));
    const documentCopy = {
        ru: {
            choose:"Документы для маршрута", general:"Общие документы · прежний список", all:"Все документы", create:"Составить список документов", restore:"Добавить недостающие пункты", open:"Открыть документы →", guide:"Инструкция по теме →",
            scope:"Отметки относятся только к этому маршруту и выбранному этапу. Если меняются школа, работодатель, даты или требования — проверь список заново. Это план подготовки, не подтверждение готовности заявки.",
            legacy:"Прежние общие отметки сохранены отдельно и не переносятся в новые маршруты автоматически.", noRoute:"Без сохранённого маршрута доступен общий список. Сохрани маршрут, чтобы получить отдельный список для своей цели.", missing:"В списке документов есть недобавленные пункты. Открой документы и восстанови их.",
            types:{study:"Учёба",work:"Работа",travel:"Путешествие",move:"Переезд"},
            study:[["passport","Паспорт","Проверить паспорт и требования школы к копиям"],["application","Заявка в школу","Получить актуальный список школы: анкета, фото и документы об образовании, если запрошены"],["funding","Финансирование","Уточнить и собрать запрошенные подтверждения финансирования обучения"],["entry","COE и въезд","Сверить документы и этапы COE / визы со школой и официальной инструкцией для своей ситуации"]],
            work:[["passport","Паспорт","Проверить паспорт и требуемые копии для своей заявки"],["resume","Резюме и опыт","Подготовить резюме и запрошенные подтверждения образования и опыта"],["offer","Условия работы","Получить письменные условия предложения и список документов от работодателя"],["entry","Статус и заявка","Сверить пакет для своего рабочего статуса с работодателем и официальной инструкцией"]],
            travel:[["passport","Паспорт и въезд","Проверить паспорт и условия въезда для своего гражданства и поездки"],["application","Заявка при необходимости","Уточнить, нужна ли виза; если нужна — собрать пакет по официальному списку"],["bookings","Брони и маршрут","Сохранить подтверждения транспорта, проживания и план поездки"],["contacts","Страховка и контакты","Проверить условия страховки, сохранить экстренные контакты и доступные офлайн копии"]],
            move:[["basis","Основание переезда","Определить основание пребывания и найти официальную инструкцию для него"],["passport","Паспорт","Проверить паспорт и требования к копиям для выбранного основания"],["application","Комплект заявки","Уточнить у принимающей стороны запрошенные документы и сроки"],["copies","Проверка комплекта","Проверить комплект, переводы и сроки действия по инструкции своей заявки"]]
        },
        en: {
            choose:"Documents for route", general:"Shared documents · previous checklist", all:"All documents", create:"Create document checklist", restore:"Add missing items", open:"Open documents →", guide:"Related guide →",
            scope:"Marks belong only to this route and selected stage. Recheck the list when the school, employer, dates or requirements change. This is a preparation plan, not confirmation that an application is ready.", legacy:"Previous shared marks are kept separately and are not automatically copied to new routes.", noRoute:"Without a saved route, you can use the shared checklist. Save a route for a separate goal-specific list.", missing:"Some document items are missing. Open Documents to add them back.", types:{study:"Study",work:"Work",travel:"Travel",move:"Move"},
            study:[["passport","Passport","Check your passport and the school's copy requirements"],["application","School application","Obtain the school's current list: form, photo and education records if requested"],["funding","Funding","Confirm and collect the requested evidence of study funding"],["entry","COE and entry","Check COE / visa documents and steps with the school and official guidance for your situation"]],
            work:[["passport","Passport","Check your passport and copies required for your application"],["resume","CV and experience","Prepare your CV and requested evidence of education and experience"],["offer","Work conditions","Obtain written offer conditions and the employer's document list"],["entry","Status and application","Check the documents for your work status with the employer and official guidance"]],
            travel:[["passport","Passport and entry","Check your passport and entry conditions for your nationality and trip"],["application","Application if needed","Check whether a visa is needed; if so, follow the official document list"],["bookings","Bookings and itinerary","Save transport and accommodation confirmations and your itinerary"],["contacts","Insurance and contacts","Check insurance terms; save emergency contacts and offline copies"]],
            move:[["basis","Basis for moving","Choose the basis for your stay and find its official instructions"],["passport","Passport","Check your passport and copy requirements for the chosen basis"],["application","Application documents","Confirm requested documents and deadlines with the receiving organisation"],["copies","Final review","Check documents, translations and validity against your application instructions"]]
        },
        jp: {
            choose:"ルート別の書類", general:"共通の書類・以前のリスト", all:"すべての書類", create:"書類リストを作成", restore:"不足項目を追加", open:"書類を開く →", guide:"関連ガイド →",
            scope:"チェックはこのルートと選択した段階にのみ対応します。学校・雇用主・日程・要件が変わったら再確認してください。準備用の計画であり、申請書類の適合を証明するものではありません。", legacy:"以前の共通チェックは別に保存され、新しいルートには自動転記されません。", noRoute:"ルート未保存の場合は共通リストを利用できます。目的別リストにはルートを保存してください。", missing:"書類リストに未追加の項目があります。「書類」から追加してください。", types:{study:"留学",work:"仕事",travel:"旅行",move:"移住"},
            study:[["passport","旅券","旅券と学校が指定するコピーの要件を確認する"],["application","学校への出願","学校の最新リストを取得し、申請書・写真・求められる学歴資料を確認する"],["funding","経費支弁","求められる学費・生活費の支弁証明を確認して準備する"],["entry","COEと入国","自分の状況に必要なCOE・査証の書類と手順を学校・公式案内で確認する"]],
            work:[["passport","旅券","申請に必要な旅券とコピーを確認する"],["resume","履歴・職歴","履歴書と求められる学歴・職歴資料を準備する"],["offer","労働条件","書面の労働条件と雇用主の必要書類リストを入手する"],["entry","在留資格と申請","就労資格の必要書類を雇用主と公式案内で確認する"]],
            travel:[["passport","旅券・入国条件","国籍と旅行に応じた旅券・入国条件を確認する"],["application","必要な場合の申請","査証の要否を確認し、必要なら公式リストに沿って準備する"],["bookings","予約と旅程","交通・宿泊の予約確認と旅程を保存する"],["contacts","保険・連絡先","保険条件を確認し、緊急連絡先とオフライン資料を保存する"]],
            move:[["basis","滞在の根拠","滞在の根拠を決め、該当する公式案内を確認する"],["passport","旅券","選んだ根拠に必要な旅券とコピーを確認する"],["application","申請書類","受入先に必要書類と期限を確認する"],["copies","最終確認","申請案内に沿って書類・翻訳・有効期限を確認する"]]
        }
    };
    const sharedDocumentCopy = {
        ru: ["Общие документы · из гида и прежние", "Списки из гида и прежние общие документы доступны здесь и в прогрессе «Все дела». Они не привязаны к конкретному маршруту; его готовность отмечается отдельно."],
        en: ["Shared documents · guides and earlier lists", "Guide checklists and earlier shared documents appear here and in All tasks progress. They are not linked to a particular route; track its readiness separately."],
        jp: ["共通の書類・ガイドと以前のリスト", "ガイドのリストと以前の共通書類は、ここおよび「すべてのタスク」の進捗に表示されます。特定のルートには紐付きません。ルートの準備状況は別に記録してください。"]
    };
    const docT = () => ({ ...(documentCopy[currentLanguage] || documentCopy.ru), general: (sharedDocumentCopy[currentLanguage] || sharedDocumentCopy.ru)[0], legacy: (sharedDocumentCopy[currentLanguage] || sharedDocumentCopy.ru)[1] });
    let documentView = "route", documentOwner;
    let requestedDocumentView = new URLSearchParams(location.search).get("documents") === "general" ? "general" : null;
    const documentRoutes = () => accountState.savedItems.filter(item => item.itemType === "route" && Object.hasOwn(docT().types, item.metadata?.goal) && item.itemKey === `personal:${item.metadata.goal}`);
    const isRouteDocument = task => /^personal:(study|work|move|travel):documents-v1:/.test(task.itemKey || "");
    // Keep the stored identity of guide imports: changing category would duplicate existing lists.
    const isDocumentTask = task => task.category === "documents" || task.category === "guide-tools" && /^documents-(admission|student-coe|student-visa|renewal|work-coe|family-coe):[a-z0-9-]{1,40}$/.test(task.itemKey || "");
    function documentModel(route) {
        const c = docT(), goal = route?.metadata?.goal, a = route?.metadata?.answers || {};
        const type = goal === "study" || ["work","move"].includes(goal) && a.languagePath === "school" ? "study" : goal;
        const token = value => typeof value === "string" && /^[a-z0-9_-]{1,40}$/i.test(value) ? value.toLowerCase() : "unspecified";
        // Exact first-stage school/campus and work path, never borrow another application's marks.
        const profile = type === "study" ? `study-${token(a.studyPlan?.school)}-${token(a.studyPlan?.city)}` : type === "work" ? `work-${token(a.workTarget)}-${token(a.workSector)}` : type;
        const steps = route ? c[type].map(([id,label,title]) => ({key:`${route.itemKey}:documents-v1:${profile}:${id}`,label,title:`${c.types[type]}: ${title}`}))
            : documents.map(item => ({key:item.key,label:accountT(`dashboardDoc${item.name}`),title:accountT(`dashboardTask${item.name}`)}));
        const all = accountState.checklistItems.filter(isDocumentTask);
        const tasks = route ? steps.map(step => all.find(task => task.itemKey === step.key)).filter(Boolean) : all.filter(task => !isRouteDocument(task));
        const missing = !route && tasks.some(task => task.category === "guide-tools") ? [] : steps.filter(step => !tasks.some(task => task.itemKey === step.key));
        return {route,type,steps,tasks,missing,guide:{study:"coe",work:"visa-work",travel:"visa-study-travel",move:"visa-basics"}[type] || "coe"};
    }
    function openDocuments(view = "route") {
        documentView = view; renderDocuments(); setPlannerView("documents", true);
        (el("addDocumentsBtn").hidden ? el("documentRouteSelect") : el("addDocumentsBtn")).focus();
    }
    const el = id => document.getElementById(id);
    const text = (tag, value, className) => { const node = document.createElement(tag); node.textContent = value; if (className) node.className = className; return node; };
    let importing = false;
    let linking = false;
    let scopeOwner, taskScope = "route";
    const nextCopy = {
        ru: { route:"Этот маршрут", all:"Все дела", scope:"Прогресс и следующий шаг", shared:"Общие документы и личные дела — во «Всех делах».", saved:"Сохранения и видео — по всему аккаунту.", missing:"Не все шаги добавлены в дела: {count}. Они пока не считаются выполненными.", rent:"Укажи стоимость жилья", rentWhy:"В расчёте маршрута не заполнено жильё. Без него сумма расходов неполная.", tuition:"Уточни стоимость обучения", tuitionWhy:"В расчёте не указана стоимость обучения. Добавь сумму для выбранной программы.", budget:"Дополни расчёт маршрута", budgetWhy:"В сохранённом расчёте есть пропуски или незавершённый этап. Проверь параметры — неизвестные суммы не считаем нулём.", edit:"Открыть расчёт →", restore:"Добавь недостающие шаги", restoreWhy:"Открой сохранённый маршрут и снова сохрани его в аккаунт. Существующие отметки останутся.", openRoute:"Открыть маршрут →", due:"Срок этого дела — {date}. Начни с него или уточни дату, если планы изменились.", overdue:"Срок этого дела прошёл: {date}. Проверь, актуально ли оно, и обнови отметку или срок.", ordered:"Первое незавершённое дело в этом маршруте. Выполни его и отметь здесь.", personal:"Ближайшее незавершённое дело. Задачи со сроком идут первыми.", openTask:"Открыть дело →", start:"Собери свой маршрут", startWhy:"Выбери цель и сохрани план — здесь появятся связанные с ним шаги и расчёт.", startAction:"Подобрать маршрут →", done:"Добавленные шаги выполнены", doneWhy:"Проверь, не изменились ли условия и планы. Отметки отражают твои дела, а не решение школы или визового ведомства.", empty:"Выбери следующее дело", emptyWhy:"Добавь личную задачу или собери маршрут, чтобы продолжить подготовку." },
        en: { route:"This route", all:"All tasks", scope:"Progress and next step", shared:"Shared documents and personal tasks are under All tasks.", saved:"Saved items and videos cover your whole account.", missing:"{count} route steps have not been added yet. They are not counted as completed.", rent:"Add your housing cost", rentWhy:"Housing is missing from your route estimate, so the total is incomplete.", tuition:"Confirm tuition costs", tuitionWhy:"Tuition is missing from the estimate. Add the amount for your selected programme.", budget:"Complete your route estimate", budgetWhy:"The saved estimate has missing inputs or an unfinished stage. Review it; unknown amounts are not treated as zero.", edit:"Open estimate →", restore:"Add the missing steps", restoreWhy:"Open your saved route and save it to your account again. Existing completion marks are retained.", openRoute:"Open route →", due:"This task is due {date}. Start here, or adjust the date if plans have changed.", overdue:"This task was due {date}. Check whether it is still relevant and update its status or date.", ordered:"The first unfinished task in this route. Complete it and mark it here.", personal:"Your next unfinished task. Tasks with due dates come first.", openTask:"Open task →", start:"Build your route", startWhy:"Choose your goal and save a plan to see its steps and cost estimate here.", startAction:"Find my route →", done:"Added steps completed", doneWhy:"Check whether requirements or plans have changed. These marks track your tasks, not a school or visa decision.", empty:"Choose your next task", emptyWhy:"Add a personal task or build a route to continue preparing." },
        jp: { route:"このルート", all:"すべてのタスク", scope:"進捗と次の一歩", shared:"共通の書類・個人のタスクは「すべてのタスク」にあります。", saved:"保存と動画の件数はアカウント全体です。", missing:"未追加のルートの手順が{count}件あります。完了には数えません。", rent:"住居費を入力する", rentWhy:"ルートの概算に住居費が未入力のため、合計は未完成です。", tuition:"学費を確認する", tuitionWhy:"概算に学費が未入力です。選択したプログラムの金額を入力してください。", budget:"ルートの概算を完成させる", budgetWhy:"保存した概算に未入力の項目か未完成の段階があります。不明な金額はゼロとして扱いません。", edit:"概算を開く →", restore:"未追加の手順を追加する", restoreWhy:"保存したルートを開き、アカウントに再保存してください。既存の完了記録は保持されます。", openRoute:"ルートを開く →", due:"このタスクの期限は{date}です。ここから始めるか、予定が変わった場合は日付を更新しましょう。", overdue:"このタスクの期限（{date}）は過ぎています。内容を確認し、状態か期限を更新しましょう。", ordered:"このルートで最初の未完了タスクです。終わったらここで完了にしましょう。", personal:"次の未完了タスクです。期限のあるタスクが先に表示されます。", openTask:"タスクを開く →", start:"自分のルートを作る", startWhy:"目的を選んでプランを保存すると、手順と費用の概算がここに表示されます。", startAction:"ルートを選ぶ →", done:"追加した手順は完了です", doneWhy:"条件や予定に変更がないか確認しましょう。これは自分のタスクの記録であり、学校や査証の審査結果ではありません。", empty:"次のタスクを選ぶ", emptyWhy:"個人のタスクを追加するか、ルートを作成して準備を進めましょう。" }
    };
    const nextT = (key, values = {}) => Object.entries(values).reduce((result, [name,value]) => result.replaceAll(`{${name}}`, String(value)), (nextCopy[currentLanguage] || nextCopy.ru)[key]);

    function taskContext() {
        if (scopeOwner !== accountState.user?.id) { scopeOwner = accountState.user?.id; taskScope = "route"; }
        const context = window.JSGAccountRoute?.currentBudget();
        const scoped = taskScope === "route" && Boolean(context);
        if (!scoped) return { context, scoped, tasks:accountState.checklistItems, missing:0, total:accountState.checklistItems.length };
        const preparation = JSGAccountRoute.routeTasks(context.route, accountState.checklistItems);
        // Only exact route documents and housing; legacy shared marks stay in All tasks.
        const housing = window.JSGAccountHousing?.model(context.route, currentLanguage, accountState.checklistItems).steps.map(step => step.task).filter(Boolean) || [];
        const docs = documentModel(context.route);
        const tasks = [...preparation.items, ...housing, ...docs.tasks];
        const missing = Math.max(0, preparation.expected - preparation.items.length);
        const missingDocuments = docs.tasks.length ? docs.missing.length : 0;
        return { context, scoped, tasks, missing, missingDocuments, total:tasks.length + missing + missingDocuments };
    }

    function renderNextStep() {
        const scope = taskContext(), { tasks, total, context, scoped, missing, missingDocuments } = scope;
        const done = tasks.filter(task => task.completed).length;
        el("overviewTaskProgress").textContent = accountT("checklistProgress", { done, total });
        el("overviewTaskProgress").title = scoped ? JSGAccountRoute.displayTitle(context.route, currentLanguage) : nextT("all");
        const next = JSGPlanner.tasks(tasks, "open", todayLocal()).slice(0,3);
        const task = next[0], due = task?.dueDate && JSGPlanner.day(task.dueDate);
        const urgent = due && due <= todayLocal();
        const routeLink = context ? `personal-route.html?saved=${context.m.goal}${context.study ? "&edit=study" : ""}#result` : "personal-route.html";
        let kind, title, why, label, href;
        if (scoped && !urgent && context.budget?.complete !== true) {
            kind = "budget";
            // Continuation stages can have their own missing costs; do not mislabel those as first-stage rent.
            const absent = context.path ? [] : context.budget?.missing || [];
            const field = absent.includes("rent") ? "rent" : absent.includes("tuition") ? "tuition" : "budget";
            title = nextT(field); why = nextT(`${field}Why`); label = nextT("edit"); href = routeLink;
        } else if (scoped && !urgent && missing) {
            kind = "missing"; title = nextT("restore"); why = nextT("restoreWhy"); label = nextT("openRoute"); href = routeLink;
        } else if (scoped && !urgent && missingDocuments) {
            kind = "documents"; title = docT().restore; why = docT().missing; label = docT().open;
        } else if (task) {
            kind = "task"; title = task.title;
            why = due ? nextT(due < todayLocal() ? "overdue" : "due", {date:formatDate(task.dueDate).replace(/\.$/, "")}) : nextT(scoped ? "ordered" : "personal");
            label = nextT("openTask");
        } else if (!context && !total) {
            kind = "start"; title = nextT("start"); why = nextT("startWhy"); label = nextT("startAction"); href = "personal-route.html";
        } else {
            kind = total ? "done" : "empty"; title = nextT(kind); why = nextT(`${kind}Why`);
            if (scoped) { label = nextT("openRoute"); href = routeLink; }
        }
        const host = el("overviewRecommendation"); host.replaceChildren(); host.dataset.kind = kind;
        // A task's own checkbox supplies its title; don't repeat it in the recommendation.
        if (kind !== "task") host.append(text("h3", title));
        host.append(text("p", why));
        if (label) {
            const action = text(href ? "a" : "button", label, "btn ghost");
            if (href) action.href = href;
            else {
                action.type = "button";
                action.addEventListener("click", () => {
                    if (kind === "documents") { openDocuments(); return; }
                    el("taskFilter").value = "all";
                    renderChecklist(); setPlannerView("tasks", true);
                    const row = [...el("checklistList").children].find(node => node.dataset.taskId === String(task.id));
                    row?.focus();
                });
            }
            host.append(action);
        }
        const list = el("overviewTasks"); list.replaceChildren();
        next.forEach(task => list.append(createPlannerTask(task, true)));
        el("overviewQuickTask").hidden = scoped || next.length > 0;
    }

    function renderStageProgress(tasks, missing = 0, missingDocuments = 0) {
        // Each existing task belongs to exactly one group; never infer readiness from saves or visits.
        const groups = [
            { name: "Preparation", categories: ["personal-route", "starter"] },
            { name: "Documents", categories: ["documents"] },
            { name: "Arrival", categories: ["housing", "arrival"] },
            { name: "Personal", categories: [] }
        ];
        const known = new Set(groups.flatMap(group => group.categories));
        const host = el("dashboardStageProgress"); host.replaceChildren();
        for (const group of groups) {
            const items = tasks.filter(task => group.name === "Documents" ? isDocumentTask(task) : group.categories.length ? group.categories.includes(task.category) : !known.has(task.category) && !isDocumentTask(task));
            const done = items.filter(task => task.completed).length;
            const total = items.length + (group.name === "Preparation" ? missing : group.name === "Documents" ? missingDocuments : 0);
            const percent = total ? Math.floor(done / total * 100) : 0;
            const row = text("div", "", "dashboard-stage-row"); row.dataset.stage = group.name.toLowerCase();
            row.dataset.empty = String(!total);
            const label = text("label", accountT(`dashboardStage${group.name}`));
            label.htmlFor = `dashboardStage${group.name}`;
            const count = text("span", total ? `${done} / ${total}` : accountT("dashboardStageEmpty"));
            const progress = document.createElement("progress"); progress.id = label.htmlFor;
            progress.max = 100; progress.value = percent;
            progress.setAttribute("aria-valuetext", total ? accountT("dashboardStageValue", { done, total, percent }) : accountT("dashboardStageEmpty"));
            row.append(label, count, progress); host.append(row);
            if (group.name === "Documents") {
                const button = text("button", total ? docT().open : docT().create, "planner-link dashboard-document-action");
                button.type = "button";
                button.addEventListener("click", () => openDocuments(total && taskScope === "all" ? "all" : "route"));
                row.append(button);
            }
        }
    }

    function renderMetrics() {
        const { tasks, total, missing, missingDocuments, context, scoped } = taskContext();
        const done = tasks.filter(task => task.completed).length;
        const percent = total ? Math.floor(done / total * 100) : 0;
        el("dashboardGreeting").textContent = accountT("dashboardGreeting", { name: accountState.user?.displayName || "" });
        el("dashboardDone").textContent = `${done} / ${total}`;
        el("dashboardSaved").textContent = accountState.savedItems.length;
        el("dashboardVideos").textContent = accountState.savedItems.filter(item => item.itemType === "video").length;
        el("dashboardDeadlines").textContent = tasks.filter(task => !task.completed && task.dueDate).length;
        el("dashboardPercent").textContent = `${percent}%`;
        el("dashboardProgressBar").value = percent;
        el("dashboardTaskScope").setAttribute("aria-label", nextT("scope"));
        for (const button of el("dashboardTaskScope").querySelectorAll("button")) {
            const route = button.dataset.taskScope === "route";
            button.textContent = nextT(route ? "route" : "all");
            button.disabled = route && !context;
            button.setAttribute("aria-pressed", String(route === scoped));
        }
        el("dashboardStageScope").textContent = scoped ? `${JSGAccountRoute.displayTitle(context.route, currentLanguage)} · ${nextT("shared")}` : accountT("dashboardStageScope");
        el("dashboardSavedScope").textContent = nextT("saved");
        el("dashboardMissingSteps").hidden = !missing;
        el("dashboardMissingSteps").textContent = missing ? nextT("missing", {count:missing}) : "";
        renderStageProgress(tasks, missing, missingDocuments);
        el("dashboardCountScope").hidden = !accountState.savedCursor;
    }

    const linkedPlan = context => context ? accountState.plans.find(plan => plan.routeKey === context.route.itemKey && plan.currency === "JPY") : selectedPlan();
    function renderBudget() {
        const context = window.JSGAccountRoute?.currentBudget();
        const plan = linkedPlan(context), budget = context?.budget;
        const total = context ? budget?.total : plan?.targetAmount;
        const known = typeof total === "number" && Number.isFinite(total) && total > 0;
        const complete = known && (!context || budget.complete === true);
        const range = context && Number.isFinite(budget?.totalLow) && budget.totalLow < total;
        const currency = context ? "JPY" : plan?.currency;
        const goal = JSGPlanner.goal({targetAmount:complete ? total : 0, savedTotal:plan?.savedTotal}, todayLocal());
        el("dashboardBudgetCaption").textContent = context ? JSGAccountRoute.displayTitle(context.route, currentLanguage) : plan?.name || accountT("dashboardBuildBudget");
        el("dashboardExpenseTotal").textContent = known ? formatMoney(total, currency) : "—";
        el("dashboardBudgetStatus").textContent = context ? complete ? accountT(range ? "dashboardUpperEstimate" : "dashboardEstimate") : accountT(known ? "dashboardPartial" : "dashboardNoEstimate") : known ? accountT("dashboardManualGoal") : "";
        el("dashboardBudgetEmpty").hidden = Boolean(context && plan);
        el("dashboardBudgetEmpty").textContent = accountT(context ? "dashboardLinkHint" : "dashboardNoRoute");
        el("dashboardSavings").hidden = !plan || (!context && !known);
        el("dashboardSavedMoney").textContent = plan ? formatMoney(goal.saved, currency) : "—";
        el("dashboardRemainingLabel").textContent = accountT(range ? "dashboardRangeRemaining" : "dashboardRemaining");
        el("dashboardRemainingMoney").textContent = plan && complete ? formatMoney(goal.remaining, currency) : "—";
        el("dashboardSavingsProgress").hidden = !complete;
        el("dashboardSavingsProgress").value = goal.progress;
        const link = el("dashboardRouteBudgetLink");
        link.href = context ? `personal-route.html?saved=${context.m.goal}${context.study ? "&edit=study" : ""}#result` : "personal-route.html";
        link.textContent = accountT(context ? "dashboardEditBudget" : "dashboardBuildBudget");
        link.removeAttribute("data-i18n");
        const settings = el("dashboardBudgetSettings");
        settings.hidden = !context && !plan?.routeKey;
        el("dashboardLinkedBudget").textContent = plan && (context || plan.routeKey) ? accountT("dashboardLinked", {name:plan.name}) : "";
        const choices = accountState.plans.filter(item => item.currency === "JPY" && !item.routeKey);
        const select = el("dashboardBudgetSelect"), prior = select.value;
        select.replaceChildren();
        for (const item of choices) { const option = text("option", item.name); option.value = item.id; select.append(option); }
        if (choices.some(item => item.id === prior)) select.value = prior;
        else if (choices.some(item => item.id === accountState.selectedPlanId)) select.value = accountState.selectedPlanId;
        if (!choices.length) { const option = text("option", accountT("dashboardNoJPY")); option.value = ""; select.append(option); }
        el("dashboardBudgetChoice").hidden = !context || Boolean(plan);
        select.disabled = linking || !choices.length;
        el("dashboardLinkBudget").hidden = !context || Boolean(plan);
        el("dashboardLinkBudget").disabled = linking || !choices.length;
        el("dashboardUnlinkBudget").hidden = !plan?.routeKey;
        el("dashboardUnlinkBudget").disabled = linking;
        el("dashboardNewBudget").hidden = Boolean(plan) || !context;
        el("dashboardNewBudget").disabled = linking;
    }

    async function changeBudgetLink(unlink = false) {
        if (linking || !accountState.user) return;
        const context = window.JSGAccountRoute?.currentBudget();
        const plan = unlink ? linkedPlan(context) : accountState.plans.find(item => item.id === el("dashboardBudgetSelect").value && item.currency === "JPY" && !item.routeKey);
        if (!plan || (!unlink && !context)) return;
        const userId = accountState.user.id, routeKey = unlink ? null : context.route.itemKey;
        linking = true; renderBudget();
        try {
            await accountApi(`/api/budget-plans/${encodeURIComponent(plan.id)}/route`, {method:"PATCH", body:{routeKey}});
            if (accountState.user?.id !== userId) return;
            plan.routeKey = routeKey;
            renderBudget();
            showAccountNotice(accountT(unlink ? "dashboardUnlinkedSuccess" : "dashboardLinkedSuccess"));
        } catch (error) {
            if (accountState.user?.id === userId) showAccountNotice(accountT(error.code === "BUDGET_ALREADY_LINKED" ? "dashboardLinkConflict" : error.code === "ROUTE_CURRENCY_MISMATCH" ? "dashboardLinkCurrency" : "genericError"), true);
        } finally { linking = false; if (accountState.user?.id === userId) renderBudget(); }
    }

    function renderDocuments() {
        if (documentOwner !== accountState.user?.id) {
            documentOwner = accountState.user?.id;
            documentView = accountState.user ? requestedDocumentView || "route" : "route";
            if (accountState.user) requestedDocumentView = null;
        }
        const route = window.JSGAccountRoute?.currentBudget()?.route, c = docT();
        const overview = documentModel(route), model = documentModel(documentView === "route" ? route : null);
        const tasks = documentView === "all" ? accountState.checklistItems.filter(isDocumentTask) : model.tasks;
        const done = tasks.filter(task => task.completed).length;
        const total = model.route && documentView !== "all" ? model.steps.length : tasks.length;
        el("documentsCount").textContent = `${done}/${total}`;
        const overviewDone = overview.tasks.filter(task => task.completed).length;
        el("dashboardDocumentsProgress").textContent = (route ? `${JSGAccountRoute.displayTitle(route, currentLanguage)} · ` : "") + (overview.tasks.length ? accountT("checklistProgress", { done:overviewDone, total:route ? overview.steps.length : overview.tasks.length }) : accountT("dashboardDocsEmpty"));
        const select = el("documentRouteSelect");
        select.replaceChildren();
        for (const choice of [...documentRoutes().map(item => ({value:item.itemKey,label:JSGAccountRoute.displayTitle(item,currentLanguage)})),{value:"general",label:c.general},{value:"all",label:c.all}]) {
            const option = text("option", choice.label); option.value = choice.value; select.append(option);
        }
        select.value = documentView === "route" ? route?.itemKey || "general" : documentView;
        select.disabled = importing;
        el("documentRouteLabel").textContent = c.choose;
        el("documentRouteHint").textContent = model.route && documentView !== "all" ? `${c.types[model.type]} · ${c.scope} ${c.legacy}` : `${route ? "" : `${c.noRoute} `}${c.legacy}`;
        const guide = el("documentRouteGuide"); guide.href = `guide.html#${model.guide}`; guide.textContent = c.guide;
        const add = el("addDocumentsBtn"); add.removeAttribute("data-i18n");
        add.textContent = model.route ? model.tasks.length ? c.restore : c.create : accountT("dashboardAddDocuments");
        add.hidden = documentView === "all" || !model.missing.length;
        el("addDocumentsBtn").disabled = importing;
        const rail = el("dashboardDocuments"); rail.replaceChildren();
        const overviewSteps = !route && overview.tasks.length ? overview.tasks.slice(0, 4).map(task => ({key:task.itemKey,label:task.title})) : overview.steps;
        overviewSteps.forEach((item, index) => {
            const task = overview.tasks.find(task => task.itemKey === item.key);
            const li = document.createElement("li");
            li.dataset.state = task?.completed ? "done" : task ? "pending" : "missing";
            const marker = text("span", task?.completed ? "✓" : index + 1, "dashboard-document-marker"); marker.setAttribute("aria-hidden", "true");
            li.append(marker, text("strong", item.label), text("small", accountT(task?.completed ? "dashboardDocumentDone" : task ? "dashboardDocumentPending" : "dashboardDocumentMissing")));
            rail.append(li);
        });
        const list = el("documentsList"); list.replaceChildren();
        tasks.forEach(task => list.append(createPlannerTask(task)));
        const preview = el("documentPreview"); preview.replaceChildren();
        preview.hidden = documentView === "all" || !model.missing.length;
        // Show the proposed checklist before the user creates account records.
        if (!preview.hidden) for (const step of model.missing) preview.append(text("li", step.title));
    }

    async function addDocuments() {
        if (importing || !accountState.user) return;
        const userId = accountState.user.id;
        if (documentView === "all") return;
        const model = documentModel(documentView === "route" ? window.JSGAccountRoute?.currentBudget()?.route : null);
        const items = model.missing.map(item => ({ category: "documents", itemKey: item.key, title: item.title, completed: false, dueDate: null }));
        if (!items.length) return;
        importing = true; renderDocuments();
        try {
            await accountApi("/api/checklist-items/import", { method: "POST", body: { items } });
            if (accountState.user?.id !== userId) return;
            const payload = await accountApi("/api/checklist-items");
            if (accountState.user?.id !== userId) return;
            accountState.checklistItems = payload.checklistItems;
            renderChecklist();
            showAccountNotice(accountT("dashboardDocsAdded"));
        } catch (error) {
            if (accountState.user?.id === userId) showAccountNotice(localizedError(error), true);
        } finally {
            importing = false;
            if (accountState.user) renderDocuments();
        }
    }

    function initialize() {
        const label = text("label", "", "account-field document-route-picker"), caption = text("span", ""); caption.id = "documentRouteLabel";
        const select = document.createElement("select"); select.id = "documentRouteSelect"; label.append(caption, select);
        const hint = text("p", "", "planner-muted"); hint.id = "documentRouteHint";
        const preview = document.createElement("ul"); preview.id = "documentPreview"; preview.className = "document-preview";
        el("addDocumentsBtn").before(label, hint, preview);
        const guide = el("view-documents").querySelector('a[href="guide.html#coe"]'); guide.id = "documentRouteGuide"; guide.removeAttribute("data-i18n");
        select.addEventListener("change", () => {
            if (importing) return;
            if (["general","all"].includes(select.value)) { documentView = select.value; renderDocuments(); }
            else if (documentRoutes().some(route => route.itemKey === select.value)) {
                documentView = "route"; JSGAccountRoute.selectRoute(select.value);
            }
        });
        document.querySelector('.dashboard-documents [data-go-view="documents"]').addEventListener("click", () => {
            documentView = "route"; renderDocuments();
        });
        el("dashboardTaskScope").querySelectorAll("button").forEach(button => button.addEventListener("click", () => {
            taskScope = button.dataset.taskScope;
            renderMetrics(); renderNextStep();
        }));
        el("addDocumentsBtn").addEventListener("click", addDocuments);
        el("dashboardLinkBudget").addEventListener("click", () => changeBudgetLink());
        el("dashboardUnlinkBudget").addEventListener("click", () => changeBudgetLink(true));
        el("dashboardBudgetOpen").addEventListener("click", () => {
            const plan = linkedPlan(window.JSGAccountRoute?.currentBudget());
            if (plan && plan.id !== accountState.selectedPlanId) {
                const select = el("planSelect"); select.value = plan.id; select.dispatchEvent(new Event("change"));
            }
            setPlannerView("budget", true);
        });
        el("dashboardNewBudget").addEventListener("click", () => {
            const context = window.JSGAccountRoute?.currentBudget();
            openPlanDialog(true);
            const form = el("planForm");
            if (context) {
                form.elements.name.value = JSGAccountRoute.displayTitle(context.route, currentLanguage).slice(0,100);
                form.elements.currency.value = "JPY";
                if (context.budget?.complete && Number.isFinite(context.budget.total)) form.elements.targetAmount.value = context.budget.total;
            }
        });
        // Local line icons, matching the site's icon system; no remote font or image dependency.
        const icons = {
            overview: "M4 4h16v16H4z M4 9h16 M9 4v16 M14 9v11 M4 14h16",
            saved: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z",
            tasks: "M20 12v8H4V4h12 M8 11l4 4L21 5",
            budget: "M11 3a9 9 0 1 0 10 10H11z M14 2v8h8a9 9 0 0 0-8-8z",
            documents: "M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6 M9 16h6",
            profile: "M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
            housing: "m3 11 9-8 9 8 M5 10v11h14V10 M9 21v-7h6v7",
            video: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 7l8 5-8 5z",
            calendar: "M4 5h16v16H4z M4 10h16 M8 2v6 M16 2v6"
        };
        const addIcon = (host, name) => {
            if (!host || !icons[name]) return;
            const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
            for (const [key, value] of Object.entries({ viewBox: "0 0 24 24", width: "24", height: "24", fill: "none", stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false" })) svg.setAttribute(key, value);
            const path = document.createElementNS("http://www.w3.org/2000/svg", "path"); path.setAttribute("d", icons[name]); svg.append(path); host.replaceChildren(svg);
        };
        document.querySelectorAll(".planner-nav [data-view]").forEach(button => addIcon(button.firstElementChild, button.dataset.view));
        document.querySelectorAll(".dashboard-metric-icon").forEach((host, index) => addIcon(host, ["tasks", "saved", "video", "calendar"][index]));
    }
    window.JSGAccountDashboard = Object.freeze({ taskContext, documentModel, renderMetrics, renderBudget, render: () => { renderMetrics(); renderNextStep(); renderBudget(); renderDocuments(); }, initialize });
})();
