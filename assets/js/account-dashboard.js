/* Read-only dashboard summaries. Document marks use the existing authenticated checklist API. */
(() => {
    const copy = {
        ru: {
            navGuide: "Гид", viewDocuments: "Документы", documentsDescription: "Отмечай готовность документов. Файлы остаются у тебя.",
            dashboardJourney: "Твоя Япония начинается здесь", dashboardGreeting: "Привет, {name}", dashboardWelcome: "Маршрут продолжается!",
            dashboardProgress: "Твой прогресс", dashboardDoneLabel: "Готово", dashboardDeadlinesLabel: "Со сроком", dashboardOverall: "Общий прогресс",
            dashboardCountScope: "Счётчики сохранений — по загруженным записям.", dashboardOpen: "Открыть →",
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
    const documents = ["Passport", "Finance", "Form", "Photo"].map(name => ({ name, key: `preparation-v1-${name.toLowerCase()}` }));
    const el = id => document.getElementById(id);
    const text = (tag, value, className) => { const node = document.createElement(tag); node.textContent = value; if (className) node.className = className; return node; };
    let importing = false;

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
        el("dashboardCountScope").hidden = !accountState.savedCursor;
    }

    function renderBudget() {
        const plan = selectedPlan();
        el("dashboardBudgetCaption").textContent = plan?.name || accountT("noPlans");
        const categories = new Map();
        for (const entry of plan ? accountState.entries : []) {
            const amount = Number(entry.amount);
            if (entry.entryType === "expense" && Number.isFinite(amount) && amount > 0) categories.set(entry.category, (categories.get(entry.category) || 0) + amount);
        }
        const total = [...categories.values()].reduce((sum, amount) => sum + amount, 0);
        el("dashboardExpenseTotal").textContent = plan ? formatMoney(total, plan.currency) : "—";
        el("dashboardBudgetEmpty").hidden = total > 0;
        const host = el("dashboardExpenses");
        host.replaceChildren();
        // A compact preview only; the full breakdown remains in Budget.
        for (const [index, [category, amount]] of [...categories].sort((a, b) => b[1] - a[1]).slice(0, 4).entries()) {
            const row = document.createElement("div");
            row.dataset.spendingTone = index;
            const label = text("span", category);
            const value = text("strong", formatMoney(amount, plan.currency));
            const bar = document.createElement("progress");
            bar.max = total; bar.value = amount;
            bar.setAttribute("aria-label", category);
            row.append(label, value, bar); host.append(row);
        }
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
    window.JSGAccountDashboard = Object.freeze({ renderMetrics, render: () => { renderMetrics(); renderBudget(); renderDocuments(); }, initialize });
})();
