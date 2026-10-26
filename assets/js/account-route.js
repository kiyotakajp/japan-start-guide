/* A saved route is separate from the money ledger; opening it never writes data. */
(function () {
    "use strict";
    const copy = {
        ru: { heading: "Мой маршрут", choose: "Выбранный маршрут", empty: "Собери персональный маршрут и сохрани его в аккаунт. Здесь появятся условия, расчёт и шаги подготовки.", create: "Собрать маршрут", edit: "Изменить условия и расчёт", open: "Открыть и изменить маршрут", city: "Город", start: "Приезд", duration: "Срок", month: "мес.", days: "дн.", budget: "Бюджет по твоим ответам", total: "Расчёт за весь срок с резервом", partial: "Промежуточный итог — не все расходы указаны", funds: "Средства в расчёте", gap: "Ещё нужно по расчёту", monthly: "Расходы на жизнь в месяц", note: "Это сохранённый сценарий, не счёт школы. Накопления и операции кабинета учитываются отдельно. Изменения расчёта сохраняются по кнопке в маршруте.", progress: "Подготовка по маршруту", next: "Ближайший шаг", all: "Все шаги маршрута", complete: "Все добавленные шаги выполнены. Открой маршрут и проверь, актуальны ли условия и сроки.", missing: "Часть шагов ещё не добавлена. Открой маршрут и сохрани его повторно — выполненные задачи останутся отмеченными.", scope: "Здесь только шаги выбранного маршрута. Остальные задачи остаются в разделе «Подготовка».", goal: "Создать цель накоплений из расчёта", goalNote: "Создаётся отдельная цель на полную сумму. Существующие бюджеты и операции не меняются; уже имеющиеся средства не переносятся автоматически.", unknown: "Не указано", done: "готово", types: { study: "Учёба", work: "Работа", move: "Переезд", travel: "Путешествие" } },
        en: { heading: "My route", choose: "Selected route", empty: "Build a personal route and save it to your account. Your choices, estimate and preparation steps will appear here.", create: "Build a route", edit: "Edit choices and estimate", open: "Open and edit route", city: "City", start: "Arrival", duration: "Duration", month: "months", days: "days", budget: "Budget from your answers", total: "Full-stay estimate including reserve", partial: "Partial estimate — some costs are missing", funds: "Funds in estimate", gap: "Still needed in estimate", monthly: "Monthly living costs", note: "This is a saved scenario, not a school invoice. Account savings and transactions are tracked separately. Save calculator changes using the button in your route.", progress: "Route preparation", next: "Next step", all: "All route steps", complete: "All added steps are complete. Open your route and check that its conditions and dates are still current.", missing: "Some steps have not been added. Open and save the route again; completed tasks will stay checked.", scope: "Only steps for this route are shown here. Other tasks remain in Preparation.", goal: "Create a savings goal from estimate", goalNote: "Creates a separate goal for the full amount. Existing budgets and transactions stay unchanged; available funds are not transferred automatically.", unknown: "Not specified", done: "done", types: { study: "Study", work: "Work", move: "Move", travel: "Travel" } },
        jp: { heading: "マイルート", choose: "選択中のルート", empty: "パーソナルルートを作成してアカウントに保存すると、条件・費用・準備のステップがここに表示されます。", create: "ルートを作る", edit: "条件と費用を変更", open: "ルートを開いて変更", city: "都市", start: "来日予定", duration: "期間", month: "か月", days: "日", budget: "回答時の予算", total: "予備費込みの全期間の概算", partial: "一部の費用が未入力の概算", funds: "計算上の手元資金", gap: "計算上の不足額", monthly: "毎月の生活費", note: "保存された試算であり、学校の請求書ではありません。口座の貯蓄・収支記録とは別です。計算の変更はルート内の保存ボタンで保存してください。", progress: "ルートの準備", next: "次のステップ", all: "すべてのステップ", complete: "追加済みのステップは完了しました。ルートを開き、条件と日程が最新か確認しましょう。", missing: "未追加のステップがあります。ルートを開いて再保存してください。完了済みのタスクはそのまま残ります。", scope: "選択中のルートのステップのみ表示しています。他のタスクは「準備」に残ります。", goal: "概算から貯蓄目標を作る", goalNote: "総額の新しい目標を作ります。既存の予算・収支は変更されません。手元資金は自動転記されません。", unknown: "未設定", done: "完了", types: { study: "留学", work: "仕事", move: "移住", travel: "旅行" } }
    };
    Object.assign(copy.ru,{scope:"Здесь только шаги выбранного маршрута. Остальные — в «Моих делах»."});
    Object.assign(copy.en,{scope:"Only this route’s tasks are shown here. Other tasks are in To-do."});
    Object.assign(copy.jp,{scope:"このルートのタスクのみ表示しています。他のタスクは「やること」にあります。"});
    const compactCopy = {
        ru: {details:"Расчёт и условия", stages:"Этапы сохранённого пути", language:"Языковая школа", college:"Колледж", university:"Университет", nextStudy:"Дальнейшая учёба — выбор уточняется", work:"Работа после учёбы", intention:"Запланировано, не трудоустройство", careerCosts:"Расчёт ниже относится к учёбе. Расходы после выпуска и доход от будущей работы не включены.", separation:"Это оценка будущих расходов, а не твои накопления.", incomplete:"Неполная оценка", estimate:"Ориентир расходов"},
        en: {details:"Estimate and details", stages:"Your saved journey stages", language:"Language school", college:"Vocational college", university:"University", nextStudy:"Further study — choice to confirm", work:"Work after study", intention:"Planned, not a job offer", careerCosts:"The estimate below covers study. Post-graduation expenses and future salary are not included.", separation:"Estimated future costs, not your savings.", incomplete:"Partial estimate", estimate:"Estimated costs"},
        jp: {details:"費用の概算と条件", stages:"保存したルートの段階", language:"日本語学校", college:"専門学校", university:"大学", nextStudy:"進学先は確認中", work:"留学後の就職", intention:"就職先の確定ではなく予定です", careerCosts:"下の概算は留学費用です。卒業後の支出や将来の給与は含みません。", separation:"今後の費用の概算で、現在の貯金ではありません。", incomplete:"一部のみの概算", estimate:"費用の目安"}
    };
    let selectedKey = "";
    const requestedGoal = new URLSearchParams(location.search).get("route");
    const requestedKey = ["study", "work", "move", "travel"].includes(requestedGoal) ? `personal:${requestedGoal}` : "";
    const selectedStages = new Map();
    const text = (tag, value, className) => {
        const element = document.createElement(tag);
        element.textContent = value;
        if (className) element.className = className;
        return element;
    };
    function routeTasks(route, tasks) {
        const m = route.metadata || {};
        if (m.goal === "work" && m.answers?.workPlan && m.answers.languagePath !== "school" && window.JSGWorkPlan) {
            const keys = JSGWorkPlan.tasks(m.answers, currentLanguage).map(task => task.itemKey);
            return {expected:keys.length,keys,items:keys.map(key=>tasks.find(task=>task.category==="personal-route"&&task.itemKey===key)).filter(Boolean)};
        }
        if (m.goal === "travel" && m.answers?.tripPlan && window.JSGTripPlan) {
            const keys = JSGTripPlan.tasks(currentLanguage).map(task => task.itemKey);
            return {expected: keys.length, keys, items: keys.map(key => tasks.find(task => task.category === "personal-route" && task.itemKey === key)).filter(Boolean)};
        }
        const school = m.answers?.studyPlan?.school;
        const preparation = m.goal === "study" || ["work", "move"].includes(m.goal) && m.answers?.languagePath === "school";
        const prefix = preparation && school ? `personal-route:${m.goal}:${school}:stage:` : `personal-route:${m.goal}:${m.planKey}:`;
        const keys = Array.from({ length: preparation && school ? 6 : 3 }, (_, i) => `${prefix}${i + 1}`);
        if (m.goal === "study" && school && m.answers?.careerPlan?.enabled === true) {
            keys.push(...JSGStudyCareer.tasks({...m.answers, goal: m.goal}, currentLanguage).map(task => task.itemKey));
        }
        return { expected: keys.length, keys, items: keys.map(key => tasks.find(task => task.category === "personal-route" && task.itemKey === key)).filter(Boolean) };
    }
    function budgetContext(route) {
        if (!route) return null;
        const m = route.metadata, a = m.answers || {}, state = a.studyPlan;
        const trip = m.goal === "travel" && a.tripPlan && window.JSGTripBudget ? JSGTripBudget.calculate(a.tripPlan, a) : null;
        const study = (m.goal === "study" || ["work", "move"].includes(m.goal) && a.languagePath === "school") && state;
        const work = m.goal === "work" && !study && a.workPlan && window.JSGWorkBudget ? JSGWorkBudget.calculate(a.workPlan, a) : null;
        const firstBudget = study ? state.budgetOptions && window.JSGRouteBudget
            ? JSGRouteBudget.calculate(state, JSGStudyPlan.schools(JSGGuideCatalog).find(school => school.id === state.school))
            : window.JSGStudyPlan?.calculate(state) : null;
        const path = study && window.JSGStudyContinuation ? JSGStudyContinuation.calculate(state) : null;
        const budget = work || trip || (path && firstBudget ? { ...firstBudget, total: path.total, totalLow: path.totalLow ?? path.total, complete: path.complete, gap: path.gap ?? null } : firstBudget);
        return { route, m, a, state, trip, study, work, path, budget };
    }
    function currentBudget() {
        const routes = accountState.savedItems.filter(item => item.itemType === "route" && Object.hasOwn(copy.ru.types, item.metadata?.goal) && item.itemKey === `personal:${item.metadata.goal}`);
        return budgetContext(routes.find(item => item.itemKey === selectedKey) || routes.find(item => item.itemKey === requestedKey) || routes[0]);
    }
    function render() {
        const host = document.getElementById("accountRoute");
        if (!host) return;
        const c = copy[currentLanguage] || copy.ru;
        const v = compactCopy[currentLanguage] || compactCopy.ru;
        const priorFocus = host.contains(document.activeElement) ? document.activeElement.dataset.routeFocus : null;
        const expanded = new Map([...host.querySelectorAll("details[data-route-section]")].map(el => [el.dataset.routeSection, el.open]));
        host.replaceChildren();
        const heading = text("h2", c.heading); heading.id = "accountRouteHeading";
        host.append(heading);
        const routes = accountState.savedItems.filter(item => item.itemType === "route" && Object.hasOwn(c.types, item.metadata?.goal) && item.itemKey === `personal:${item.metadata.goal}`);
        if (!routes.length) {
            delete host.dataset.routeKey;
            const empty = document.createElement("div"); empty.className = "account-route-empty";
            const image = document.createElement("img"); image.src = "assets/images/ui/site-background.webp"; image.alt = ""; image.width = 140; image.height = 140;
            const body = document.createElement("div"); body.append(text("p", c.empty));
            const link = text("a", c.create, "btn btn-primary"); link.href = "personal-route.html"; body.append(link);
            empty.append(image, body); host.append(empty);
            selectedKey = "";
            return;
        }
        const route = routes.find(item => item.itemKey === selectedKey) || routes.find(item => item.itemKey === requestedKey) || routes[0];
        if (host.dataset.routeKey !== route.itemKey) expanded.clear();
        host.dataset.routeKey = route.itemKey;
        selectedKey = route.itemKey;
        const label = text("label", c.choose, "account-field");
        const select = document.createElement("select"); select.dataset.routeFocus = "select";
        for (const item of routes) { const option = text("option", c.types[item.metadata.goal]); option.value = item.itemKey; option.selected = item === route; select.append(option); }
        select.addEventListener("change", () => { selectedKey = select.value; renderPlannerOverview(); });
        label.hidden = routes.length === 1;
        label.append(select); host.append(label);
        const { m, a, state, trip, study, work, path, budget } = budgetContext(route);
        const destination = work ? work.state.city : trip ? trip.state.city : study ? state.city : a.city;
        const destinationCard = document.createElement("div"); destinationCard.className = "account-route-destination";
        const image = window.JSGAccountVisuals?.cityImage(destination);
        if (image) destinationCard.append(image);
        const destinationCopy = document.createElement("div"); destinationCopy.className = "account-destination-copy";
        const routeTitle = displayTitle(route, currentLanguage);
        destinationCopy.append(text("span", c.types[m.goal], "account-destination-type"), text("h3", routeTitle));
        destinationCopy.append(text("p", window.JSGGuideCatalog?.cityLabel(destination, currentLanguage) || c.unknown, "account-destination-city"));
        destinationCard.append(destinationCopy); host.append(destinationCard);
        // Recompute from the saved inputs, never trust a client-supplied total.
        const pathCopy = window.JSGStudyContinuation?.copy[currentLanguage] || window.JSGStudyContinuation?.copy.en;
        const career = study ? window.JSGStudyCareer?.summary(state, {...a, goal:m.goal}, currentLanguage) : null;
        const amount = value => typeof value === "number" && Number.isFinite(value) && value >= 0 ? formatMoney(value, "JPY") : c.unknown;
        const month = value => /^20\d{2}-(0[1-9]|1[0-2])$/.test(value) ? new Intl.DateTimeFormat(accountLocale(), { year: "numeric", month: "long" }).format(new Date(`${value}-01T12:00:00`)) : c.unknown;
        const tripDates = trip ? JSGTripBudget.day(trip.state.start) !== null && JSGTripBudget.day(trip.state.end) !== null ? `${new Intl.DateTimeFormat(accountLocale()).format(new Date(`${trip.state.start}T12:00:00`))} – ${new Intl.DateTimeFormat(accountLocale()).format(new Date(`${trip.state.end}T12:00:00`))}` : month(trip.state.month) : "";
        destinationCopy.querySelector("p").append(` · ${month(work ? work.state.start : study ? state.start : a.targetDate)}`);
        // Only explicitly saved stages are shown; a planned degree or job is not a qualification.
        const stages = document.createElement("ol"); stages.className = "account-route-stages"; stages.setAttribute("aria-label", v.stages);
        const stageData = [];
        const addStage = (type, name, note, city, start) => {
            const row = document.createElement("li"); row.dataset.stageType = type;
            const button = document.createElement("button"); button.type = "button"; button.className = "account-stage-button";
            const index = stageData.length;
            button.dataset.routeFocus = `stage-${index}`;
            button.setAttribute("aria-controls", "accountStagePreview");
            button.setAttribute("aria-pressed", "false");
            button.append(text("span", String(index + 1).padStart(2, "0"), "account-stage-number"));
            const typeLabel = study ? v[type] || c.types[type] || c.types[m.goal] : c.types[m.goal];
            const body = document.createElement("div"); body.append(text("span", typeLabel, "account-stage-type"), text("strong", name));
            if (note) body.append(text("small", note));
            stageData.push({ typeLabel, name, note, city, start });
            button.append(body); row.append(button); stages.append(row);
            button.addEventListener("click", () => activateStage(index, true));
        };
        if (study) {
            const school = JSGStudyPlan.schools(JSGGuideCatalog).find(s => s.id === state.school);
            if (school) destinationCopy.querySelector("h3").textContent = `${JSGGuideCatalog.campusName(school, state.city)} · ${state.months} ${c.month}`;
            addStage(school?.type || "study", school ? JSGGuideCatalog.campusName(school, state.city) : route.title, `${state.months} ${c.month}`, state.city, state.start);
            if (path) {
                const second = JSGStudyContinuation.normalize(state.continuation, state);
                const school = JSGStudyPlan.schools(JSGGuideCatalog).find(s => s.id === second.school);
                addStage(second.type, school ? JSGGuideCatalog.campusName(school, second.city) : v.nextStudy, `${second.months} ${c.month}`, second.city, second.start);
            }
        } else addStage(m.goal, routeTitle, "", destination, work ? work.state.start : a.targetDate);
        if (career) addStage("work", career.path, [career.sector, v.intention].filter(Boolean).join(" · "), a.careerPlan.city, null);
        const firstTitle = destinationCopy.querySelector("h3").textContent;
        const stageNote = text("p", "", "account-stage-note");
        destinationCopy.append(stageNote);
        destinationCard.id = "accountStagePreview";
        const stageAnnouncement = text("span", "", "site-sr-only"); stageAnnouncement.setAttribute("aria-live", "polite");
        destinationCard.append(stageAnnouncement);
        function activateStage(index, announce = false) {
            const stage = stageData[index] || stageData[0];
            if (!stage) return;
            index = stageData.indexOf(stage);
            selectedStages.set(route.itemKey, index);
            [...stages.querySelectorAll("button")].forEach((button, i) => button.setAttribute("aria-pressed", String(i === index)));
            const city = window.JSGGuideCatalog?.cityLabel(stage.city, currentLanguage) || c.unknown;
            destinationCard.querySelector(":scope > img")?.remove();
            const photo = window.JSGAccountVisuals?.cityImage(stage.city);
            if (photo) destinationCard.prepend(photo);
            destinationCopy.querySelector(".account-destination-type").textContent = stage.typeLabel;
            destinationCopy.querySelector("h3").textContent = index === 0 ? firstTitle : stage.name;
            destinationCopy.querySelector(".account-destination-city").textContent = `${city}${stage.start ? ` · ${month(stage.start)}` : ""}`;
            stageNote.textContent = index === 0 ? "" : stage.note || "";
            stageNote.hidden = !stageNote.textContent;
            if (announce) stageAnnouncement.textContent = `${stage.typeLabel}. ${stage.name}. ${city}. ${stage.note || ""}`;
        }
        // These are preview buttons, not completion states or confirmed enrolments.
        if (stages.children.length > 1) {
            const hint = {ru:"Нажми на этап, чтобы посмотреть его",en:"Select a stage to explore it",jp:"段階を選んで内容を確認"}[currentLanguage] || "Select a stage to explore it";
            const stageDetails = document.createElement("details"); stageDetails.className = "planner-disclosure"; stageDetails.dataset.routeSection = "stages";
            stageDetails.open = Boolean(expanded.get("stages"));
            stageDetails.append(text("summary", v.stages), text("p", hint, "account-stage-hint"), stages);
            host.append(stageDetails);
        }
        activateStage(selectedStages.get(route.itemKey) || 0);
        if (trip) {
            destinationCopy.querySelector("h3").textContent = `${JSGGuideCatalog.cityLabel(destination, currentLanguage) || c.unknown} · ${trip.days ?? "—"} ${c.days}`;
            destinationCopy.querySelector(".account-destination-city").textContent = tripDates;
        }
        if (career) host.append(text("p", v.careerCosts, "planner-muted"));
        // Keep incomplete or conflicting stage choices visible even when details are closed.
        if (path && path.status !== "ready") host.append(text("p", path.status === "overlap" ? pathCopy.overlap : pathCopy.incomplete, "planner-balance-note"));
        const edit = text("a", study ? c.edit : c.open, "btn btn-primary");
        edit.href = `personal-route.html?saved=${m.goal}${study ? "&edit=study" : ""}#result`;
        edit.dataset.routeFocus = "edit"; destinationCopy.append(edit);
        if (study && window.JSGAccountNeighborhood) {
            const nearby = text("a", JSGAccountNeighborhood.label(), "btn btn-secondary account-neighborhood-entry");
            nearby.href = "#neighborhood"; nearby.dataset.routeFocus = "neighborhood";
            destinationCopy.append(nearby);
        }
        const estimate = document.createElement("details"); estimate.className = "planner-disclosure"; estimate.dataset.routeSection = "estimate"; estimate.open = Boolean(expanded.get("estimate"));
        const estimateSummary = text("summary", v.details); estimateSummary.dataset.routeFocus = "estimate"; estimate.append(estimateSummary);
        if (budget && Number.isFinite(budget.total)) {
            const preview = text("span", `${budget.complete ? v.estimate : v.incomplete}: ${amount(budget.totalLow === budget.total ? budget.total : budget.totalLow)}${Number.isFinite(budget.totalLow) && budget.totalLow !== budget.total ? ` – ${amount(budget.total)}` : ""}`, "account-estimate-preview");
            // Older saved estimates may not contain a lower bound.
            if (!Number.isFinite(budget.totalLow)) preview.textContent = `${budget.complete ? v.estimate : v.incomplete}: ${amount(budget.total)}`;
            estimateSummary.append(preview);
        }
        estimate.append(text("p", v.separation, "planner-muted"));
        host.append(estimate);
        const facts = document.createElement("dl"); facts.className = "account-route-facts";
        const fact = (name, value, kind) => { const cell = document.createElement("div"); if (kind) cell.dataset.fact = kind; cell.append(text("dt", name), text("dd", value)); facts.append(cell); };
        fact(c.city, window.JSGGuideCatalog?.cityLabel(study ? state.city : a.city, currentLanguage) || c.unknown);
        fact(c.start, month(study ? state.start : a.targetDate));
        if (study || m.goal === "travel") fact(c.duration, `${study ? state.months : a.tripDays} ${study ? c.month : c.days}`);
        if (path) {
            fact(pathCopy.next, path.name || c.unknown);
            fact(pathCopy.finish, month(path.end));
            estimate.append(text("p", path.status === "overlap" ? pathCopy.overlap : path.status !== "ready" ? pathCopy.incomplete : pathCopy.planNote, "planner-muted"));
        }
        if (trip) {
            const tripSummary = document.createElement("div"); JSGTripPlan.summary(tripSummary, trip, currentLanguage); estimate.append(tripSummary);
            if (trip.route) {
                const itinerary = document.createElement("details"); itinerary.className = "planner-disclosure";
                itinerary.append(text("summary", JSGTripPlan.copy[currentLanguage].itinerary));
                const list = document.createElement("ol");
                for (const item of trip.route.plan[currentLanguage]) { const row = text("li", `${item.day}: ${item.text}`); list.append(row); }
                itinerary.append(text("p", trip.route.title[currentLanguage]), list); estimate.append(itinerary);
            }
        } else if (work) {
            const workSummary = document.createElement("div"); JSGWorkPlan.summary(workSummary, work, currentLanguage); estimate.append(workSummary);
            const requirements = document.createElement("details"); requirements.append(text("summary", JSGWorkGuide.copy[currentLanguage].requirements),text("p", JSGWorkGuide.languageAdvice(a,currentLanguage)));
            const link = text("a", JSGWorkGuide.copy[currentLanguage].source); link.href = JSGWorkGuide.sources[a.workTarget === "ssw" ? "ssw" : "statuses"][1]; link.target="_blank";link.rel="noopener noreferrer";requirements.append(link);estimate.append(requirements);
        } else if (budget) {
            const budgetLabels = { ru: ["Подготовить к приезду · часть бюджета", "Оценка пересчитана по сохранённым настройкам и текущему справочнику. Это не подтверждённый счёт."], en: ["Prepare before arrival · part of budget", "Estimate recalculated from saved settings and the current catalogue, not a confirmed invoice."], jp: ["来日前の準備資金・総予算の一部", "保存した設定と現在の資料による再計算です。確定した請求額ではありません。"] }[currentLanguage] || ["Prepare before arrival", "Planning estimate"];
            const range = (low, high) => typeof low === "number" && low !== high ? `${amount(low)} – ${amount(high)}` : amount(high);
            fact(path ? budget.complete ? pathCopy.total : pathCopy.partial : budget.complete ? c.total : c.partial, range(budget.totalLow, budget.total), "total");
            if (budget.version === 1) { fact(budgetLabels[0], range(budget.startupLow, budget.startup)); estimate.append(text("p", budgetLabels[1], "planner-muted")); }
            fact(c.monthly, state.rent === null || state.living === null ? c.unknown : amount(budget.monthly));
            fact(c.funds, amount(state.funds));
            if (budget.complete) fact(c.gap, amount(budget.gap));
        } else fact(c.budget, amount(a.budget));
        if (!trip && !work) estimate.append(facts);
        const actions = document.createElement("div"); actions.className = "account-route-actions";
        estimate.append(actions); if (!trip && !work) estimate.append(text("p", c.note, "planner-muted"));
        if (budget?.complete) {
            const goal = text("button", c.goal, "btn btn-secondary"); goal.type = "button";
            goal.addEventListener("click", () => {
                openPlanDialog(true);
                const form = accountElements.planForm;
                form.elements.name.value = routeTitle.slice(0, 100);
                form.elements.planType.value = work ? "move" : trip ? "travel" : "study";
                form.elements.currency.value = "JPY";
                form.elements.targetAmount.value = budget.total;
                form.elements.targetDate.value = work ? work.state.start ? `${work.state.start}-01` : "" : trip ? trip.state.start : state.start ? `${state.start}-01` : "";
            });
            goal.dataset.routeFocus = "goal";
            actions.append(goal); estimate.append(text("p", c.goalNote, "planner-muted"));
        }
        const tasks = routeTasks(route, accountState.checklistItems);
        const done = tasks.items.filter(task => task.completed).length;
        const progressLabel = text("summary", `${c.progress} · ${done} / ${tasks.expected} ${c.done}`); progressLabel.dataset.routeFocus = "preparation";
        const details = document.createElement("details"); details.className = "planner-disclosure"; details.dataset.routeSection = "preparation"; details.open = Boolean(expanded.get("preparation"));
        const progress = document.createElement("progress"); progress.className = "planner-progress"; progress.max = tasks.expected; progress.value = done; progress.setAttribute("aria-label", progressLabel.textContent);
        details.append(progressLabel, progress); host.append(details);
        // Missing imports remain pending, not complete or actionable checkboxes.
        const rail = window.JSGAccountVisuals?.steps(tasks.keys.map(key => tasks.items.find(task => task.itemKey === key)?.completed));
        if (rail) details.append(rail);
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
        if (!next) details.append(text("p", tasks.items.length < tasks.expected ? c.missing : c.complete));
        if (next && tasks.items.length < tasks.expected) details.append(text("p", c.missing, "planner-muted"));
        for (const task of tasks.items) {
            const row = taskRow(task);
            row.querySelector("input").dataset.routeFocus = task === next ? "next" : task.id;
            details.append(row);
        }
        details.append(text("p", c.scope, "planner-muted"));
        if (priorFocus) ([...host.querySelectorAll("[data-route-focus]")].find(el => el.dataset.routeFocus === priorFocus) || progressLabel).focus();
    }
    function displayTitle(route, lang) {
        const answers = route.metadata?.answers;
        // Only this generated route has a stable work target. Do not translate
        // user-authored titles or overwrite the original saved record.
        if (route.itemType !== "route" || route.itemKey !== "personal:work" || route.metadata?.goal !== "work" || !answers?.workPlan || answers.languagePath === "school" || !window.JSGWorkExplorer || !window.JSGWorkBudget) return route.title;
        const {workTarget} = JSGWorkGuide.normalize(answers);
        const city = JSGWorkBudget.normalize(answers.workPlan, answers).city;
        return `${JSGWorkExplorer.pathLabel(workTarget, lang)} · ${window.JSGGuideCatalog?.cityLabel(city, lang) || copy[lang].unknown}`;
    }
    window.addEventListener("languageChanged", () => { if (accountState.user) render(); });
    function selectRoute(key) {
        if (!accountState.savedItems.some(item => item.itemType === "route" && item.itemKey === key && key === `personal:${item.metadata?.goal}` && Object.hasOwn(copy.ru.types,item.metadata?.goal))) return;
        selectedKey = key; renderPlannerOverview();
    }
    window.JSGAccountRoute = Object.freeze({ render, routeTasks, displayTitle, currentBudget, selectRoute });
})();
