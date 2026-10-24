/* Progressive disclosure only: the existing route and fee models own the data. */
(function (root) {
    "use strict";
    let stage = null;
    let navigate = null;
    let pages = {};
    const copy = {
        ru: { steps: ["Школа", "Срок и стоимость", "Мой план"], hints: ["Выбери одну школу в своём городе.", "Выбери срок. Дату можно добавить позже — предварительный план доступен и без неё.", "Проверь итог и сохрани маршрут. Расходы можно уточнить ниже."], next: ["К сроку и стоимости →", "Посмотреть мой план →"], back: "Назад", edit: "Изменить ответы", school: "Сначала выбери и подтверди школу.", date: "Проверь срок и месяц начала.", choice: "Мой выбор и требования", facts: "Мои ответы", compare: "Сравнить школы — необязательно", expenses: "Уточнить расходы и накопления", tariff: "Подробный тариф и условия курса", breakdown: "Из чего складывается бюджет", timeline: "Все этапы подготовки", reasons: "Почему такой маршрут и что делать дальше", sources: "Источники и ограничения расчёта", receipt: "Что входит в цену", more: "Подробнее о варианте", progress: "Настройка маршрута" },
        en: { steps: ["School", "Dates and tuition", "My plan"], hints: ["Choose one school in your city.", "Choose the duration. Add the date later if needed; a preliminary plan is available without it.", "Review the result and save your route. You can refine expenses below."], next: ["Continue to dates and tuition →", "Show my plan →"], back: "Back", edit: "Edit answers", school: "Choose and confirm a school first.", date: "Check the duration and start month.", choice: "My choice and requirements", facts: "My answers", compare: "Compare schools — optional", expenses: "Refine expenses and savings", tariff: "Detailed fees and course conditions", breakdown: "Budget breakdown", timeline: "All preparation stages", reasons: "Why this route and next actions", sources: "Sources and estimate limitations", receipt: "What the price includes", more: "More about this option", progress: "Route setup" },
        jp: { steps: ["学校", "期間と学費", "マイプラン"], hints: ["希望都市で学校を1校選びましょう。", "期間を選びましょう。日程が未定でも概算プランを確認でき、開始月は後で追加できます。", "結果を確認して保存しましょう。費用は下で調整できます。"], next: ["期間と学費へ →", "プランを見る →"], back: "戻る", edit: "回答を変更", school: "最初に学校を選択・確認してください。", date: "期間と開始月を確認してください。", choice: "選択内容と条件", facts: "回答内容", compare: "学校を比較（任意）", expenses: "費用と貯蓄を調整", tariff: "学費の内訳とコース条件", breakdown: "予算の内訳", timeline: "すべての準備ステップ", reasons: "提案理由と次の行動", sources: "出典と試算の注意点", receipt: "料金に含まれるもの", more: "この候補の詳細", progress: "ルートの設定" }
    };
    const feeCopy = {
        ru: { exact: "Есть тариф из опубликованной таблицы для выбранной программы и набора. Перед оплатой подтверди сумму и места у школы.", reference: "Ниже — справочная цена для выбранного города и срока, не подтверждённый тариф на твой набор.", missing: "Цены для этого города и срока в справочнике нет. Запроси расчёт у школы; полученную сумму можно внести вручную." },
        en: { exact: "Published fees match the selected programme and intake. Confirm the amount and places with the school before paying.", reference: "Below is a reference price for this city and duration, not a confirmed quote for your intake.", missing: "No price is listed for this city and duration. Ask the school for a quote; you can enter the amount manually." },
        jp: { exact: "選択したコース・入学時期に対応する公表料金があります。支払前に金額と空き状況を学校に確認してください。", reference: "下の金額は選択した都市・期間の参考額です。希望の入学時期への適用は未確認です。", missing: "この都市・期間の料金は未掲載です。学校に見積もりを依頼してください。確認した金額は手動で入力できます。" }
    };
    const node = (tag, text, cls) => { const el = document.createElement(tag); if (text) el.textContent = text; if (cls) el.className = cls; return el; };
    const beginner = {
        ru: { restart: "Начать заново", language: "Сначала выбираем языковую школу для подготовки. Колледж, университет и работу можно добавить позже — в шаге «Мой план».", final: "План можно сохранить уже сейчас. Следующую учёбу и работу добавляй только если хочешь — это необязательные этапы." },
        en: { restart: "Start again", language: "First, choose a language school for preparation. You can add college, university and work later in My plan.", final: "You can save your plan now. Further study and work are optional; add them only if you want to." },
        jp: { restart: "最初から作り直す", language: "まず準備のための日本語学校を選びます。専門学校・大学や就職は、後の「マイプラン」で追加できます。", final: "今のプランのまま保存できます。進学や就職は任意なので、希望する場合だけ追加してください。" }
    };
    function fold(element, label) {
        if (!element) return null;
        const details = node("details", "", "flow-details"); details.append(node("summary", label));
        element.before(details); details.append(element); return details;
    }
    function mount(result, controller, language, busy = () => false, answers = {}, applyAlternative) {
        const journeyMode = answers.goal === "study" && Boolean(controller) && Boolean(root.JSGJourneyPlan);
        const baseJourneyCopy = root.JSGJourneyPlan?.copy[language];
        const journeyCopy = journeyMode&&root.JSGJourneyNext?root.JSGJourneyNext.flowCopy(baseJourneyCopy,language):baseJourneyCopy;
        const c = journeyMode ? { ...copy[language], steps: journeyCopy.steps, hints: journeyCopy.hints, next: journeyCopy.next } : copy[language] || copy.ru;
        pages=journeyMode?(root.JSGJourneyNext?.flow||{school:0,dates:1,study:2,work:2,housing:3,plan:4}):{school:0,dates:1,plan:2};
        const finalStage = pages.plan, housingStage = journeyMode ? pages.housing : 2, workStage=journeyMode?pages.work:2;
        let journey = null;
        result.classList.add("route-calm");
        result.classList.toggle("route-journey", journeyMode);
        result.classList.remove("route-guided","journey-next-design"); delete result.dataset.flowStage; navigate = null;
        fold(result.querySelector(".route-facts"), c.facts);
        if (!controller) {
            stage = null;
            result.classList.add('route-short-result');
            fold(result.querySelector(".route-result-grid"), c.reasons);
            fold(result.querySelector('.route-path-advice'), c.choice);
            fold(result.querySelector('.route-source-note'), c.sources);
            const overview = root.JSGRouteOverview?.mount(result, null, language, answers, busy);
            if (overview) overview.section.after(result.querySelector(".route-result-actions"));
            return { update() { overview?.update(); }, go() {} };
        }
        fold(result.querySelector(".route-result-grid"), c.reasons);
        result.classList.add("route-guided");
        result.classList.toggle("route-journey", journeyMode);
        const advice = fold(result.querySelector(".route-path-advice"), c.choice);
        const mark = (element, stages) => { if (element) element.dataset.flowAt = stages; return element; };
        const form = result.querySelector(".study-config"), basic = form.querySelector("fieldset");
        const expenses = fold(form.querySelectorAll("fieldset")[1], c.expenses);
        mark(expenses, String(housingStage)); expenses.dataset.flowExpenses = "";
        if(journeyMode){ expenses.querySelector("summary").textContent=journeyCopy.first; expenses.open=true; }
        const housing = form.querySelector(".housing-guide");
        if (housing) {
            expenses.before(housing);
            const title = language === "jp" ? "住居：費用と検索先" : language === "en" ? "Housing: costs and where to search" : "Жильё: стоимость и где искать";
            const housingDetails = mark(fold(housing, title), String(housingStage)); housingDetails.dataset.flowHousing = "";
        }
        mark(fold(result.querySelector("#schoolCompare"), c.compare), "0");
        mark(fold(result.querySelector(".study-timeline"), c.timeline), String(finalStage));
        mark(result.querySelector(".route-result-grid").parentElement, String(finalStage));
        mark(result.querySelector(".route-result-actions"), String(finalStage));
        mark(result.querySelector(".study-tools"), String(finalStage));
        mark(result.querySelector(".study-sources"), String(finalStage));
        mark(result.querySelector(".study-plan > p"), String(finalStage));
        mark(result.querySelector(".route-source-note"), String(finalStage));
        mark(advice, "0");
        const field = name => form.elements[name]?.closest("label");
        mark(field("city"), "0"); mark(field("school")?.closest(".study-wide"), "0");
        for (const name of ["months", "start", "feeOption"]) mark(field(name), "1");
        mark(result.querySelector("[data-study-duration]"), "1");
        // Keep housing with the optional living-cost fields, not in the course step.
        if (field("housing")) expenses.querySelector(".study-fields").prepend(field("housing"));
        const tariff = result.querySelector(".study-tariff");
        if (tariff) { basic.append(tariff); mark(fold(tariff, c.tariff), "1"); }
        mark(result.querySelector(".study-quick-receipt"), "1");
        mark(result.querySelector(".route-academic-calendar"), "1");
        for (const element of basic.querySelectorAll(":scope > p, :scope > a, :scope > button")) mark(element, element.classList.contains("study-selection-status") || element.tagName === "BUTTON" ? "0" : "1");
        const budget = mark(result.querySelector(".study-budget"), String(finalStage)); form.before(budget);
        const inquiry = mark(result.querySelector(".school-inquiry"), String(finalStage)); if (inquiry) budget.after(inquiry);
        const continuation = mark(result.querySelector(".study-continuation"), "2"); if (continuation) (inquiry || budget).after(continuation);
        const overview = root.JSGRouteOverview?.mount(result, controller, language, answers, busy, applyAlternative);
        if (overview) {
            mark(overview.section, String(finalStage));
            // The save action belongs beside the result, not below every optional detail.
            overview.section.after(result.querySelector(".route-result-actions"));
            mark(fold(budget, overview.copy.details), String(finalStage));
            if (continuation) mark(fold(continuation, overview.copy.continuation), journeyMode ? "2 3" : "2");
        }
        const navigation = node("nav", "", "flow-progress"); navigation.setAttribute("aria-label", c.progress);
        navigation.style.setProperty("--route-step-count",String(c.steps.length));
        const status = node("p", "", "flow-status"); status.setAttribute("role", "status");
        const heading = node("h3", "", "flow-heading"); heading.tabIndex = -1;
        const hint = node("p", "", "flow-hint");
        result.prepend(navigation, heading, hint, status);
        const buttons = c.steps.map((title, i) => {
            const button = node("button", `${i + 1}. ${!journeyMode && language === "ru" && i === 1 ? "Срок и цена" : title}`); button.type = "button"; button.dataset.flowStep = i;
            button.dataset.flowTarget=Object.keys(pages).find(key=>pages[key]===i)||"";
            if(journeyMode){const number=node("span",String(i+1),"flow-step-number");number.setAttribute("aria-hidden","true");button.replaceChildren(number,node("span",title,"flow-step-label"));button.setAttribute("aria-label",`${i+1}. ${title}`);}
            button.addEventListener("click", () => go(i)); navigation.append(button); return button;
        });
        const controls = node("div", "", "flow-controls");
        const back = node("button", c.back, "btn btn-secondary"), next = node("button", "", "btn btn-primary"), edit = node("button", beginner[language].restart, "flow-edit");
        for (const b of [back, next, edit]) b.type = "button";
        back.dataset.flowBack = ""; next.dataset.flowNext = "";
        back.addEventListener("click", () => go(stage - 1)); next.addEventListener("click", () => go(stage + 1));
        edit.addEventListener("click", () => { if (!busy()) result.querySelector("[data-restart-route]").click(); });
        controls.append(edit, back, next); result.append(controls);
        stage ??= controller.selected() ? 1 : 0;
        function go(value) {
            if (busy()) return;
            if (value > 0 && !controller.selected()) { status.textContent = c.school; stage = 0; update(); form.elements.school.focus(); return; }
            if (value > 1) {
                const invalid = [form.elements.months, form.elements.start].find(input => (input.name === "months" && !input.value) || !input.checkValidity());
                if (invalid) { status.textContent = invalid.validationMessage || c.date; stage = 1; update(); invalid.focus(); return; }
            }
            if(journeyMode && value>2){
                const first=controller.state(), path=root.JSGStudyContinuation.calculate(first);
                const career=root.JSGStudyCareer.normalize(answers.careerPlan);
                const blocked=path?.status==="choose"&&!first.continuation.school? [journeyCopy.secondRequired,'[name="continuation-school"]',2]
                    :path?.status==="overlap"?[journeyCopy.overlap,'[name="continuation-start"]',2]
                    :value>workStage&&career.enabled&&career.regions.field==="undecided"?[journeyCopy.field,'[data-work-field="undecided"]',workStage]:null;
                if(blocked){stage=blocked[2];update();status.textContent=blocked[0];reveal(result.querySelector(blocked[1]));return;}
                if(value>housingStage){const invalid=[...result.querySelectorAll('.journey-home input, .study-continuation input, .study-config input')].find(input=>input.value!==""&&!input.disabled&&!input.closest('[data-continuation-content][hidden]')&&!input.checkValidity());
                    const combined=root.JSGJourneyPlan.calculate({...answers,studyPlan:first});
                    if(invalid||combined?.overlap){stage=housingStage;update();status.textContent=combined?.overlap?journeyCopy.overlap:journeyCopy.costs;reveal(invalid||result.querySelector('[data-journey-field="work.start"]'));return;}
                }
            }
            status.textContent = ""; stage = Math.max(0, Math.min(finalStage, value)); update();
            heading.focus({ preventScroll: true }); heading.scrollIntoView({ block: "start", behavior: "auto" });
        }
        function reveal(target){if(!target)return;for(let el=target.parentElement;el&&el!==result;el=el.parentElement)if(el.tagName==="DETAILS")el.open=true;target.focus();target.scrollIntoView({block:"center",behavior:"auto"});target.classList.remove("journey-attention");void target.offsetWidth;target.classList.add("journey-attention");}
        function update(latestAnswers) {
            if(latestAnswers?.goal)answers=latestAnswers;
            if (!controller.selected()) stage = 0;
            overview?.update(answers);
            result.dataset.flowStage = stage;
            result.dataset.flowPage = Object.keys(pages).find(key=>pages[key]===stage)||"";
            journey?.update();
            const catalogue = mark(result.querySelector(".route-catalog"), "0");
            // City and the complete school picker precede suggestions, including
            // when changing the city regenerates the catalogue.
            const study = result.querySelector(".study-plan");
            if (catalogue && catalogue.previousElementSibling !== study) {
                const focused = study.contains(document.activeElement) ? document.activeElement : null;
                catalogue.before(study);
                focused?.focus({ preventScroll: true });
            }
            for (const el of result.querySelectorAll("[data-flow-at]")) el.classList.toggle("flow-off", !el.dataset.flowAt.split(" ").includes(String(stage)));
            heading.textContent = c.steps[stage];
            hint.textContent = journeyMode ? c.hints[stage] : answers.goal === "study" && stage === 2 ? beginner[language].final
                : answers.goal === "study" && stage === 0 && root.JSGRouteMatcher?.languagePath(answers) ? beginner[language].language : c.hints[stage];
            buttons.forEach((button, i) => { if (i === stage) button.setAttribute("aria-current", "step"); else button.removeAttribute("aria-current"); button.disabled = busy(); });
            // Keep the selected step in view on narrow screens without moving page focus.
            if(journeyMode && navigation.scrollWidth > navigation.clientWidth){const current=buttons[stage];navigation.scrollLeft=current.offsetLeft-(navigation.clientWidth-current.offsetWidth)/2;}
            back.hidden = stage === 0; next.hidden = stage === finalStage; next.textContent = c.next[stage] || "";
            edit.hidden = stage === finalStage;
            for (const button of [back, next, edit]) button.disabled = busy();
            basic.querySelector("legend").textContent = c.steps[stage];
            // Dynamic model output is re-created on edits; fold only the new nodes.
            const breakdown = budget.querySelector(":scope > .study-breakdown"); if (breakdown) fold(breakdown, c.breakdown);
            for (const card of result.querySelectorAll(".route-catalog-card")) {
                if (card.querySelector(":scope > .flow-details")) continue;
                const detail = fold(card.querySelector(".route-catalog-price"), c.more);
                if (detail) { const list = card.querySelector(":scope > ul"), link = card.querySelector(".route-catalog-actions > a"); if (list) detail.append(list); if (link) detail.append(link); }
            }
            const receipt = result.querySelector(".study-quick-receipt");
            if (receipt?.querySelector(".tuition-amount") && !receipt.querySelector(".flow-details")) {
                const extra = [...receipt.children].filter(el => el.tagName === "P" && !el.classList.contains("tuition-caution") && !el.classList.contains("tuition-important") && el !== receipt.querySelector("p"));
                if (extra.length) { const detail = fold(extra[0], c.receipt); extra.slice(1).forEach(el => detail.append(el)); }
            }
            let quoteStatus = basic.querySelector(".flow-course-status");
            if (!quoteStatus) { quoteStatus = node("p", "", "flow-course-status"); receipt.before(quoteStatus); mark(quoteStatus, "1"); }
            const state = controller.state(), school = root.JSGStudyPlan.schools(root.JSGGuideCatalog).find(item => item.id === state.school);
            const kind = school && root.JSGSchoolFees?.quote(school.name, state).status === "available" ? "exact"
                : school && root.JSGTuitionEstimate?.get(school.name, state.city, state.months).status === "estimate" ? "reference" : "missing";
            quoteStatus.hidden = !school;
            quoteStatus.dataset.feeStatus = kind;
            quoteStatus.textContent = feeCopy[language]?.[kind] || feeCopy.ru[kind];
            quoteStatus.classList.toggle("flow-off", stage !== 1);
            root.JSGJourneyDates?.update(result, controller, language);
            root.JSGJourneySummary?.update(result, language);
            root.JSGJourneySchool?.update(result, controller, language, answers);
        }
        update();
        navigate = go;
        return { update, go, attachJourney(value){journey=value;update();}, finalStage };
    }
    // Printing must include the complete plan rather than only the current step.
    let printDetails = [];
    root.addEventListener("beforeprint", () => { printDetails = [...document.querySelectorAll("#routeResult details")].map(el => [el, el.open]); printDetails.forEach(([el]) => { el.open = true; }); });
    root.addEventListener("afterprint", () => { printDetails.forEach(([el, open]) => { el.open = open; }); printDetails = []; });
    root.JSGRouteFlow = Object.freeze({ mount, go(value) { navigate?.(value); }, goPage(name){if(Number.isInteger(pages[name]))navigate?.(pages[name]);}, reset() { stage = null; navigate = null; pages={}; } });
})(globalThis);
