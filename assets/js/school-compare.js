(function (root) {
    "use strict";
    const copy = {
        ru: { title: "Сравни школы перед выбором", intro: "Отметь 2–3 школы. Город, срок и дата одинаковы для всех; кампус и программу выбирай в каждой карточке. Это сравнение учебных сборов, без жилья, перелёта и личных расходов.", mark: "В сравнение", compare: "Сравнить", count: "Выбрано", add: "Добавить другую школу в этом городе", placeholder: "Выбери школу", city: "Сначала выбери город в настройках обучения ниже.", limit: "Можно сравнить не больше трёх школ. Сними отметку с одной, чтобы добавить другую.", minimum: "Выбери минимум две школы для сравнения.", reset: "При смене города список сравнения очищен.", remove: "Убрать", terms: "Условия сравнения", months: "мес.", change: "Изменить дату и срок", programme: "Кампус и программа", selectProgramme: "Выбери программу", price: "Учёба за выбранный срок", unknown: "Уточнить у школы", noProgramme: "Нет подтверждённого тарифа для этого кампуса. Запроси полный счёт школы.", schedule: "Для этой даты и длительности программа не подтверждена.", date: "Дата вне периода проверенного тарифа. Нужен новый счёт школы.", included: "Что включено в сумму", requirements: "Язык и условия поступления", deadline: "Срок подачи документов", housing: "Жильё и его стоимость", source: "Источник учебных сборов", checked: "Тариф проверен", coverage: "Период действия источника", school: "Официальный сайт школы ↗", choose: "Выбрать для моего маршрута", review: "Неизвестная цена не означает бесплатное обучение. Дата проверки относится только к тарифу. Уточни требования, сроки, жильё и актуальный счёт напрямую у школы.", saved: "Выбрано для маршрута. Проверь расчёт и сохрани его в аккаунт.", academic: "Подготовка к поступлению", career: "Японский для карьеры", culture: "Язык и культура", general: "Долгосрочный японский", application: "Рассмотрение заявления", admission: "Вступительный сбор", tuition: "Обучение", materials: "Материалы", facilities: "Обслуживание и инфраструктура", activities: "Мероприятия", package: "Учебный пакет", bookNote: "Включена верхняя граница примеров стоимости учебников; фактический комплект уточни у школы.", study: "Ставки за период обучения", intake: "Период набора" },
        en: { title: "Compare schools before choosing", intro: "Select 2–3 schools. City, duration and start date are shared; choose a campus and programme in each card. Only school fees are compared, excluding housing, flights and personal expenses.", mark: "Compare this school", compare: "Compare", count: "Selected", add: "Add another school in this city", placeholder: "Choose a school", city: "Choose a city in the study settings below first.", limit: "Compare up to three schools. Remove one before adding another.", minimum: "Select at least two schools to compare.", reset: "The comparison was cleared because the city changed.", remove: "Remove", terms: "Comparison conditions", months: "months", change: "Change date and duration", programme: "Campus and programme", selectProgramme: "Choose a programme", price: "School fees for this duration", unknown: "Ask the school", noProgramme: "No verified fees for this campus. Request a full school quote.", schedule: "This programme is not verified for the selected date and duration.", date: "Date outside the verified fee period. Request an updated quote.", included: "Included in the amount", requirements: "Language and admission requirements", deadline: "Application deadline", housing: "Housing and its cost", source: "School-fee source", checked: "Fees checked", coverage: "Source coverage", school: "Official school website ↗", choose: "Choose for my route", review: "An unknown price does not mean free tuition. The check date applies only to fees. Confirm requirements, deadlines, housing and your current invoice directly with the school.", saved: "Selected for your route. Review the estimate and save it to your account.", academic: "Academic preparation", career: "Career Japanese", culture: "Language and culture", general: "Long-term Japanese", application: "Application", admission: "Admission", tuition: "Tuition", materials: "Materials", facilities: "Facilities and management", activities: "Activities", package: "Study package", bookNote: "Includes the upper end of sample book costs; confirm your actual materials with the school.", study: "Rates for the study period", intake: "Intake period" },
        jp: { title: "学校を比較して選ぶ", intro: "2～3校を選択してください。都市・期間・開始日は共通です。各カードでキャンパスとコースを選びます。比較するのは学費のみで、住居・航空券・生活費は含みません。", mark: "比較に追加", compare: "比較する", count: "選択済み", add: "この都市の別の学校を追加", placeholder: "学校を選ぶ", city: "最初に下の留学設定で都市を選んでください。", limit: "比較できるのは3校までです。別の学校を追加するには1校を外してください。", minimum: "比較する学校を2校以上選んでください。", reset: "都市が変わったため比較リストをクリアしました。", remove: "外す", terms: "比較条件", months: "か月", change: "開始日と期間を変更", programme: "キャンパス・コース", selectProgramme: "コースを選んでください", price: "選択期間の学費", unknown: "学校に確認", noProgramme: "このキャンパスの確認済み料金はありません。学校に見積総額を依頼してください。", schedule: "この開始日と期間のコースは確認されていません。", date: "確認済み料金の適用期間外です。最新の見積を依頼してください。", included: "金額に含まれるもの", requirements: "日本語・入学条件", deadline: "出願締切", housing: "住居と費用", source: "学費の出典", checked: "学費の確認日", coverage: "資料の適用期間", school: "学校公式サイト ↗", choose: "自分のルートに選ぶ", review: "料金不明は無料という意味ではありません。確認日は学費のみが対象です。入学条件・締切・住居・最新の請求書は学校に直接確認してください。", saved: "ルートに選択しました。試算を確認し、アカウントに保存してください。", academic: "進学準備", career: "キャリア日本語", culture: "日本語・文化", general: "長期日本語", application: "選考料", admission: "入学金", tuition: "授業料", materials: "教材費", facilities: "施設・管理費", activities: "課外活動費", package: "学習パッケージ", bookNote: "教材費は学校の例の上限を計上しています。実際の教材は学校に確認してください。", study: "在学期間の料金", intake: "入学対象期間" }
    };
    // Temporary comparison choices only; account data is written by the route's Save button.
    let city = null, selected = [], expanded = false;
    const programmes = new Map();
    const node = (tag, value, className) => { const el = document.createElement(tag); if (value !== undefined) el.textContent = value; if (className) el.className = className; return el; };
    function mount(result, getState, choose, language, busy = () => false) {
        const c = copy[language] || copy.ru;
        const catalog = root.JSGGuideCatalog;
        const schools = root.JSGStudyPlan.schools(catalog);
        const host = node("section", undefined, "school-compare"); host.id = "schoolCompare";
        host.setAttribute("aria-labelledby", "schoolCompareTitle");
        result.querySelector(".study-plan").before(host);
        const status = node("p", "", "compare-status"); status.setAttribute("role", "status");
        function toggle(id, checked) {
            if (checked && !selected.includes(id)) {
                if (selected.length >= 3) { status.textContent = c.limit; update(); return; }
                selected.push(id);
            } else if (!checked) selected = selected.filter(key => key !== id);
            status.textContent = "";
            update();
        }
        function update() {
            const focus = host.contains(document.activeElement) ? document.activeElement.dataset.compareFocus : null;
            const state = getState();
            if (city !== state.city) {
                if (city !== null && selected.length) status.textContent = c.reset;
                city = state.city; selected = []; programmes.clear(); expanded = false;
            }
            const available = schools.filter(school => catalog.schoolCities(school).includes(city));
            selected = selected.filter(id => available.some(school => school.id === id)).slice(0, 3);
            // Decorate newly rendered recommendation cards without duplicate listeners.
            for (const action of result.querySelectorAll(".route-catalog [data-study-school]")) {
                const id = action.dataset.studySchool;
                let checkbox = action.parentElement.querySelector("[data-compare-school]");
                if (!checkbox) {
                    const label = node("label", undefined, "compare-check");
                    checkbox = document.createElement("input"); checkbox.type = "checkbox"; checkbox.dataset.compareSchool = id;
                    checkbox.setAttribute("aria-label", `${c.mark}: ${action.closest("article").querySelector("h4").textContent}`);
                    checkbox.addEventListener("change", () => toggle(id, checkbox.checked));
                    label.append(checkbox, node("span", c.mark)); action.parentElement.append(label);
                }
                checkbox.checked = selected.includes(id);
                checkbox.disabled = !available.some(school => school.id === id) || selected.length >= 3 && !checkbox.checked;
            }
            host.replaceChildren();
            const title = node("h3", c.title); title.id = "schoolCompareTitle";
            host.append(title, node("p", c.intro), status);
            if (!city) { host.append(node("p", c.city)); return; }
            const controls = node("div", undefined, "compare-controls");
            const label = node("label", c.add);
            const add = document.createElement("select"); add.dataset.compareFocus = "add";
            add.append(new Option(c.placeholder, ""));
            for (const school of available.filter(school => !selected.includes(school.id))) add.append(new Option(catalog.campusName(school, city), school.id));
            add.disabled = selected.length >= 3 || add.options.length === 1;
            add.addEventListener("change", () => { if (add.value) toggle(add.value, true); });
            label.append(add); controls.append(label);
            const open = node("button", `${c.compare} · ${selected.length}/3`, "btn btn-secondary"); open.type = "button"; open.disabled = selected.length < 2; open.dataset.compareFocus = "open";
            open.setAttribute("aria-expanded", String(expanded)); open.setAttribute("aria-controls", "schoolCompareGrid");
            open.addEventListener("click", () => { expanded = !expanded; update(); });
            controls.append(open); host.append(controls);
            const chips = node("div", undefined, "compare-selected");
            for (const id of selected) {
                const school = available.find(item => item.id === id);
                const remove = node("button", `${catalog.campusName(school, city)} ×`); remove.type = "button"; remove.dataset.compareFocus = `remove-${id}`;
                remove.setAttribute("aria-label", `${c.remove}: ${catalog.campusName(school, city)}`);
                remove.addEventListener("click", () => toggle(id, false)); chips.append(remove);
            }
            host.append(chips);
            if (selected.length < 2) host.append(node("p", c.minimum));
            const grid = node("div", undefined, "compare-grid"); grid.id = "schoolCompareGrid"; grid.hidden = !expanded || selected.length < 2;
            if (expanded && selected.length >= 2) {
                host.append(node("p", `${c.terms}: ${city} · ${state.start} · ${state.months} ${c.months}`, "compare-terms"));
                const terms = node("button", c.change, "btn btn-secondary"); terms.type = "button";
                terms.addEventListener("click", () => { const field = result.querySelector("#study-months"); field.scrollIntoView({ block: "center", behavior: "auto" }); field.focus(); }); host.append(terms);
                for (const id of selected) grid.append(card(available.find(school => school.id === id), state));
                host.append(node("p", c.review));
            }
            host.append(grid);
            if (focus) ([...host.querySelectorAll("[data-compare-focus]")].find(el => el.dataset.compareFocus === focus && !el.disabled) || add).focus({ preventScroll: true });
        }
        function card(school, state) {
            const article = node("article", undefined, "compare-card"); article.dataset.comparisonSchool = school.id;
            const name = catalog.campusName(school, city);
            article.append(node("h4", name), node("p", city, "compare-campus"));
            const options = root.JSGSchoolFees.list(school.name, city);
            let optionId = programmes.get(school.id) || "";
            if (!options.some(option => option.id === optionId)) optionId = "";
            const programmeLabel = node("label", c.programme);
            const select = document.createElement("select"); select.dataset.compareFocus = `programme-${school.id}`;
            select.setAttribute("aria-label", `${c.programme}: ${name}`);
            select.append(new Option(options.length ? c.selectProgramme : c.unknown, ""));
            for (const option of options) select.append(new Option(`${option.campus} · ${c[option.program]}`, option.id));
            select.value = optionId; select.disabled = !options.length;
            select.addEventListener("change", () => { programmes.set(school.id, select.value); update(); });
            programmeLabel.append(select); article.append(programmeLabel);
            const quote = root.JSGSchoolFees.quote(school.name, { ...state, feeOption: optionId });
            const money = amount => new Intl.NumberFormat(language === "jp" ? "ja-JP" : language === "en" ? "en-US" : "ru-RU", { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(amount);
            const dl = document.createElement("dl");
            const row = (label, content, className = "") => { const box = node("div", undefined, className); const value = node("dd"); if (typeof content === "string") value.textContent = content; else value.append(content); box.append(node("dt", label), value); dl.append(box); };
            row(c.price, quote.status === "available" ? money(quote.total) : c.unknown, "compare-price");
            row(c.included, quote.status === "available" ? quote.parts.map(([key]) => c[key]).join(" · ") : c.unknown);
            row(c.requirements, c.unknown); row(c.deadline, c.unknown); row(c.housing, c.unknown);
            if (quote.option) {
                const source = node("a", c.source); source.href = quote.option.source.url; source.target = "_blank"; source.rel = "noopener noreferrer";
                row(c.source, source); row(c.checked, quote.option.source.checked);
                row(c.coverage, `${c[quote.option.source.scope]}: ${quote.option.source.from} → ${quote.option.source.until}`);
            } else { row(c.source, c.unknown); row(c.checked, c.unknown); }
            article.append(dl);
            const explanation = quote.status === "available" ? (quote.estimatedMaterials ? c.bookNote : "") : !optionId && options.length ? c.selectProgramme : c[quote.status] || c.noProgramme;
            article.append(node("p", explanation, "compare-explanation"));
            const website = node("a", c.school); website.href = catalog.campusUrl(school, city); website.target = "_blank"; website.rel = "noopener noreferrer"; article.append(website);
            const apply = node("button", c.choose, "btn btn-primary"); apply.type = "button"; apply.dataset.compareChoose = school.id;
            apply.disabled = busy() || options.length > 0 && !optionId;
            apply.addEventListener("click", () => { choose(school.id, optionId); status.textContent = c.saved; });
            article.append(apply);
            return article;
        }
        update();
        return { update };
    }
    root.JSGSchoolCompare = Object.freeze({ mount, reset() { city = null; selected = []; programmes.clear(); expanded = false; } });
})(globalThis);
