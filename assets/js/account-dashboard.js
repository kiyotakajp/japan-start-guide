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
    const el = id => document.getElementById(id);
    const text = (tag, value, className) => { const node = document.createElement(tag); node.textContent = value; if (className) node.className = className; return node; };
    let importing = false;
    let linking = false;

    function renderStageProgress(tasks) {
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
            const items = tasks.filter(task => group.categories.length ? group.categories.includes(task.category) : !known.has(task.category));
            const done = items.filter(task => task.completed).length;
            const percent = items.length ? Math.floor(done / items.length * 100) : 0;
            const row = text("div", "", "dashboard-stage-row"); row.dataset.stage = group.name.toLowerCase();
            row.dataset.empty = String(!items.length);
            const label = text("label", accountT(`dashboardStage${group.name}`));
            label.htmlFor = `dashboardStage${group.name}`;
            const count = text("span", items.length ? `${done} / ${items.length}` : accountT("dashboardStageEmpty"));
            const progress = document.createElement("progress"); progress.id = label.htmlFor;
            progress.max = 100; progress.value = percent;
            progress.setAttribute("aria-valuetext", items.length ? accountT("dashboardStageValue", { done, total: items.length, percent }) : accountT("dashboardStageEmpty"));
            row.append(label, count, progress); host.append(row);
        }
    }

    function renderMetrics() {
        const tasks = accountState.checklistItems;
        const done = tasks.filter(task => task.completed).length;
        const percent = tasks.length ? Math.floor(done / tasks.length * 100) : 0;
        el("dashboardGreeting").textContent = accountT("dashboardGreeting", { name: accountState.user?.displayName || "" });
        el("dashboardDone").textContent = `${done} / ${tasks.length}`;
        el("dashboardSaved").textContent = accountState.savedItems.length;
        el("dashboardVideos").textContent = accountState.savedItems.filter(item => item.itemType === "video").length;
        el("dashboardDeadlines").textContent = tasks.filter(task => !task.completed && task.dueDate).length;
        el("dashboardPercent").textContent = `${percent}%`;
        el("dashboardProgressBar").value = percent;
        renderStageProgress(tasks);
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
        const tasks = accountState.checklistItems.filter(task => task.category === "documents");
        const done = tasks.filter(task => task.completed).length;
        el("documentsCount").textContent = `${done}/${tasks.length}`;
        el("dashboardDocumentsProgress").textContent = tasks.length ? accountT("checklistProgress", { done, total: tasks.length }) : accountT("dashboardDocsEmpty");
        el("addDocumentsBtn").hidden = documents.every(item => tasks.some(task => task.itemKey === item.key));
        el("addDocumentsBtn").disabled = importing;
        const rail = el("dashboardDocuments"); rail.replaceChildren();
        documents.forEach((item, index) => {
            const task = tasks.find(task => task.itemKey === item.key);
            const li = document.createElement("li");
            li.dataset.state = task?.completed ? "done" : task ? "pending" : "missing";
            const marker = text("span", task?.completed ? "✓" : index + 1, "dashboard-document-marker"); marker.setAttribute("aria-hidden", "true");
            li.append(marker, text("strong", accountT(`dashboardDoc${item.name}`)), text("small", accountT(task?.completed ? "dashboardDocumentDone" : task ? "dashboardDocumentPending" : "dashboardDocumentMissing")));
            rail.append(li);
        });
        const list = el("documentsList"); list.replaceChildren();
        tasks.forEach(task => list.append(createPlannerTask(task)));
    }

    async function addDocuments() {
        if (importing || !accountState.user) return;
        const userId = accountState.user.id;
        const items = documents.filter(item => !accountState.checklistItems.some(task => task.category === "documents" && task.itemKey === item.key))
            .map(item => ({ category: "documents", itemKey: item.key, title: accountT(`dashboardTask${item.name}`), completed: false, dueDate: null }));
        if (!items.length) return;
        importing = true; el("addDocumentsBtn").disabled = true;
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
            el("addDocumentsBtn").disabled = false;
        }
    }

    function initialize() {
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
    window.JSGAccountDashboard = Object.freeze({ renderMetrics, renderBudget, render: () => { renderMetrics(); renderBudget(); renderDocuments(); }, initialize });
})();
