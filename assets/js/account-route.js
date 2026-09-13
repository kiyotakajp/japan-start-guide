/* A saved route is separate from the money ledger; opening it never writes data. */
(function () {
    "use strict";
    const copy = {
        ru: { heading: "Мой маршрут", choose: "Выбранный маршрут", empty: "Собери персональный маршрут и сохрани его в аккаунт. Здесь появятся условия, расчёт и шаги подготовки.", create: "Собрать маршрут", edit: "Изменить условия и расчёт", open: "Открыть и изменить маршрут", city: "Город", start: "Приезд", duration: "Срок", month: "мес.", days: "дн.", budget: "Бюджет по твоим ответам", total: "Расчёт за весь срок с резервом", partial: "Промежуточный итог — не все расходы указаны", funds: "Средства в расчёте", gap: "Ещё нужно по расчёту", monthly: "Расходы на жизнь в месяц", note: "Это сохранённый сценарий, не счёт школы. Накопления и операции кабинета учитываются отдельно. Изменения расчёта сохраняются по кнопке в маршруте.", progress: "Подготовка по маршруту", next: "Ближайший шаг", all: "Все шаги маршрута", complete: "Все добавленные шаги выполнены. Открой маршрут и проверь, актуальны ли условия и сроки.", missing: "Часть шагов ещё не добавлена. Открой маршрут и сохрани его повторно — выполненные задачи останутся отмеченными.", scope: "Здесь только шаги выбранного маршрута. Остальные задачи остаются в разделе «Подготовка».", goal: "Создать цель накоплений из расчёта", goalNote: "Создаётся отдельная цель на полную сумму. Существующие бюджеты и операции не меняются; уже имеющиеся средства не переносятся автоматически.", unknown: "Не указано", done: "готово", types: { study: "Учёба", work: "Работа", move: "Переезд", travel: "Путешествие" } },
        en: { heading: "My route", choose: "Selected route", empty: "Build a personal route and save it to your account. Your choices, estimate and preparation steps will appear here.", create: "Build a route", edit: "Edit choices and estimate", open: "Open and edit route", city: "City", start: "Arrival", duration: "Duration", month: "months", days: "days", budget: "Budget from your answers", total: "Full-stay estimate including reserve", partial: "Partial estimate — some costs are missing", funds: "Funds in estimate", gap: "Still needed in estimate", monthly: "Monthly living costs", note: "This is a saved scenario, not a school invoice. Account savings and transactions are tracked separately. Save calculator changes using the button in your route.", progress: "Route preparation", next: "Next step", all: "All route steps", complete: "All added steps are complete. Open your route and check that its conditions and dates are still current.", missing: "Some steps have not been added. Open and save the route again; completed tasks will stay checked.", scope: "Only steps for this route are shown here. Other tasks remain in Preparation.", goal: "Create a savings goal from estimate", goalNote: "Creates a separate goal for the full amount. Existing budgets and transactions stay unchanged; available funds are not transferred automatically.", unknown: "Not specified", done: "done", types: { study: "Study", work: "Work", move: "Move", travel: "Travel" } },
        jp: { heading: "マイルート", choose: "選択中のルート", empty: "パーソナルルートを作成してアカウントに保存すると、条件・費用・準備のステップがここに表示されます。", create: "ルートを作る", edit: "条件と費用を変更", open: "ルートを開いて変更", city: "都市", start: "来日予定", duration: "期間", month: "か月", days: "日", budget: "回答時の予算", total: "予備費込みの全期間の概算", partial: "一部の費用が未入力の概算", funds: "計算上の手元資金", gap: "計算上の不足額", monthly: "毎月の生活費", note: "保存された試算であり、学校の請求書ではありません。口座の貯蓄・収支記録とは別です。計算の変更はルート内の保存ボタンで保存してください。", progress: "ルートの準備", next: "次のステップ", all: "すべてのステップ", complete: "追加済みのステップは完了しました。ルートを開き、条件と日程が最新か確認しましょう。", missing: "未追加のステップがあります。ルートを開いて再保存してください。完了済みのタスクはそのまま残ります。", scope: "選択中のルートのステップのみ表示しています。他のタスクは「準備」に残ります。", goal: "概算から貯蓄目標を作る", goalNote: "総額の新しい目標を作ります。既存の予算・収支は変更されません。手元資金は自動転記されません。", unknown: "未設定", done: "完了", types: { study: "留学", work: "仕事", move: "移住", travel: "旅行" } }
    };
    let selectedKey = "";
    const text = (tag, value, className) => {
        const element = document.createElement(tag);
        element.textContent = value;
        if (className) element.className = className;
        return element;
    };
    function routeTasks(route, tasks) {
        const m = route.metadata || {};
        const school = m.answers?.studyPlan?.school;
        const preparation = m.goal === "study" || ["work", "move"].includes(m.goal) && m.answers?.languagePath === "school";
        const prefix = preparation && school ? `personal-route:${m.goal}:${school}:stage:` : `personal-route:${m.goal}:${m.planKey}:`;
        const expected = preparation && school ? 6 : 3;
        const keys = Array.from({ length: expected }, (_, i) => `${prefix}${i + 1}`);
        return { expected, keys, items: keys.map(key => tasks.find(task => task.category === "personal-route" && task.itemKey === key)).filter(Boolean) };
    }
    function render() {
        const host = document.getElementById("accountRoute");
        if (!host) return;
        const c = copy[currentLanguage] || copy.ru;
        const priorFocus = host.contains(document.activeElement) ? document.activeElement.dataset.routeFocus : null;
        const expanded = host.querySelector("details")?.open;
        host.replaceChildren();
        const heading = text("h2", c.heading); heading.id = "accountRouteHeading";
        host.append(heading);
        const routes = accountState.savedItems.filter(item => item.itemType === "route" && Object.hasOwn(c.types, item.metadata?.goal) && item.itemKey === `personal:${item.metadata.goal}`);
        if (!routes.length) {
            host.append(text("p", c.empty));
            const link = text("a", c.create, "btn btn-primary"); link.href = "personal-route.html"; host.append(link);
            selectedKey = "";
            return;
        }
        const route = routes.find(item => item.itemKey === selectedKey) || routes[0];
        selectedKey = route.itemKey;
        const label = text("label", c.choose, "account-field");
        const select = document.createElement("select"); select.dataset.routeFocus = "select";
        for (const item of routes) { const option = text("option", c.types[item.metadata.goal]); option.value = item.itemKey; option.selected = item === route; select.append(option); }
        select.addEventListener("change", () => { selectedKey = select.value; render(); });
        label.append(select); host.append(label);
        const m = route.metadata, a = m.answers || {}, state = a.studyPlan;
        const study = (m.goal === "study" || ["work", "move"].includes(m.goal) && a.languagePath === "school") && state;
        const destination = study ? state.city : a.city;
        const destinationCard = document.createElement("div"); destinationCard.className = "account-route-destination";
        const image = window.JSGAccountVisuals?.cityImage(destination);
        if (image) destinationCard.append(image);
        const destinationCopy = document.createElement("div"); destinationCopy.className = "account-destination-copy";
        destinationCopy.append(text("span", c.types[m.goal], "account-destination-type"), text("h3", route.title));
        destinationCopy.append(text("p", window.JSGGuideCatalog?.cityLabel(destination, currentLanguage) || c.unknown, "account-destination-city"));
        destinationCard.append(destinationCopy); host.append(destinationCard);
        // Recompute from the saved inputs, never trust a client-supplied total.
        const firstBudget = study ? state.budgetOptions && window.JSGRouteBudget
            ? JSGRouteBudget.calculate(state, JSGStudyPlan.schools(JSGGuideCatalog).find(school => school.id === state.school))
            : window.JSGStudyPlan?.calculate(state) : null;
        const path = study && window.JSGStudyContinuation ? JSGStudyContinuation.calculate(state) : null;
        const budget = path && firstBudget ? { ...firstBudget, total: path.total, totalLow: path.totalLow ?? path.total, complete: path.complete, gap: path.gap ?? null } : firstBudget;
        const pathCopy = window.JSGStudyContinuation?.copy[currentLanguage] || window.JSGStudyContinuation?.copy.en;
        const amount = value => typeof value === "number" && Number.isFinite(value) && value >= 0 ? formatMoney(value, "JPY") : c.unknown;
        const month = value => /^20\d{2}-(0[1-9]|1[0-2])$/.test(value) ? new Intl.DateTimeFormat(accountLocale(), { year: "numeric", month: "long" }).format(new Date(`${value}-01T12:00:00`)) : c.unknown;
        const facts = document.createElement("dl"); facts.className = "account-route-facts";
        const fact = (name, value, kind) => { const cell = document.createElement("div"); if (kind) cell.dataset.fact = kind; cell.append(text("dt", name), text("dd", value)); facts.append(cell); };
        fact(c.city, window.JSGGuideCatalog?.cityLabel(study ? state.city : a.city, currentLanguage) || c.unknown);
        fact(c.start, month(study ? state.start : a.targetDate));
        if (study || m.goal === "travel") fact(c.duration, `${study ? state.months : a.tripDays} ${study ? c.month : c.days}`);
        if (path) {
            fact(pathCopy.next, path.name || c.unknown);
            fact(pathCopy.finish, month(path.end));
            host.append(text("p", path.status === "overlap" ? pathCopy.overlap : path.status !== "ready" ? pathCopy.incomplete : pathCopy.planNote, "planner-muted"));
        }
        if (budget) {
            const budgetLabels = { ru: ["Подготовить к приезду · часть бюджета", "Оценка пересчитана по сохранённым настройкам и текущему справочнику. Это не подтверждённый счёт."], en: ["Prepare before arrival · part of budget", "Estimate recalculated from saved settings and the current catalogue, not a confirmed invoice."], jp: ["来日前の準備資金・総予算の一部", "保存した設定と現在の資料による再計算です。確定した請求額ではありません。"] }[currentLanguage] || ["Prepare before arrival", "Planning estimate"];
            const range = (low, high) => typeof low === "number" && low !== high ? `${amount(low)} – ${amount(high)}` : amount(high);
            fact(path ? budget.complete ? pathCopy.total : pathCopy.partial : budget.complete ? c.total : c.partial, range(budget.totalLow, budget.total), "total");
            if (budget.version === 1) { fact(budgetLabels[0], range(budget.startupLow, budget.startup)); host.append(text("p", budgetLabels[1], "planner-muted")); }
            fact(c.monthly, state.rent === null || state.living === null ? c.unknown : amount(budget.monthly));
            fact(c.funds, amount(state.funds));
            if (budget.complete) fact(c.gap, amount(budget.gap));
        } else fact(c.budget, amount(a.budget));
        host.append(facts);
        const actions = document.createElement("div"); actions.className = "account-route-actions";
        const edit = text("a", study ? c.edit : c.open, "btn btn-primary");
        edit.href = `personal-route.html?saved=${m.goal}${study ? "&edit=study" : ""}#result`;
        actions.append(edit); host.append(actions, text("p", c.note, "planner-muted"));
        if (budget?.complete) {
            const goal = text("button", c.goal, "btn btn-secondary"); goal.type = "button";
            goal.addEventListener("click", () => {
                openPlanDialog(true);
                const form = accountElements.planForm;
                form.elements.name.value = route.title.slice(0, 100);
                form.elements.planType.value = "study";
                form.elements.currency.value = "JPY";
                form.elements.targetAmount.value = budget.total;
                form.elements.targetDate.value = `${state.start}-01`;
            });
            actions.append(goal); host.append(text("p", c.goalNote, "planner-muted"));
        }
        const tasks = routeTasks(route, accountState.checklistItems);
        const done = tasks.items.filter(task => task.completed).length;
        const progressLabel = text("h3", `${c.progress} · ${done} / ${tasks.expected} ${c.done}`);
        const progress = document.createElement("progress"); progress.className = "planner-progress"; progress.max = tasks.expected; progress.value = done; progress.setAttribute("aria-label", progressLabel.textContent);
        host.append(progressLabel, progress);
        // Missing imports remain pending, not complete or actionable checkboxes.
        const rail = window.JSGAccountVisuals?.steps(tasks.keys.map(key => tasks.items.find(task => task.itemKey === key)?.completed));
        if (rail) host.append(rail);
        const next = tasks.items.find(task => !task.completed);
        const taskRow = task => {
            const row = createPlannerTask(task, true);
            const toggle = row.querySelector("input");
            toggle.dataset.routeTask = task.id;
            toggle.addEventListener("change", () => {
                for (const other of host.querySelectorAll("[data-route-task]")) {
                    if (other.dataset.routeTask === task.id) other.disabled = true;
                }
            }, { capture: true });
            return row;
        };
        host.append(text("h4", c.next));
        if (next) {
            const item = taskRow(next);
            item.querySelector("input").dataset.routeFocus = "next";
            host.append(item);
        } else host.append(text("p", tasks.items.length < tasks.expected ? c.missing : c.complete));
        if (next && tasks.items.length < tasks.expected) host.append(text("p", c.missing, "planner-muted"));
        const details = document.createElement("details"); details.open = Boolean(expanded);
        const summary = text("summary", c.all); summary.dataset.routeFocus = "details"; details.append(summary);
        for (const task of tasks.items) {
            const row = taskRow(task);
            row.querySelector("input").dataset.routeFocus = task.id;
            details.append(row);
        }
        host.append(details, text("p", c.scope, "planner-muted"));
        if (priorFocus) ([...host.querySelectorAll("[data-route-focus]")].find(el => el.dataset.routeFocus === priorFocus) || summary).focus();
    }
    window.addEventListener("languageChanged", () => { if (accountState.user) render(); });
    window.JSGAccountRoute = Object.freeze({ render, routeTasks });
})();
