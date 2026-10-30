(function (root) {
    "use strict";
    const copy = {
        ru: { title: "Сравни школы перед выбором", intro: "Отметь 2–3 школы. Город, срок и дата одинаковы для всех; кампус и программу выбирай в каждой карточке. Это сравнение учебных сборов, без жилья, перелёта и личных расходов.", mark: "В сравнение", compare: "Сравнить", count: "Выбрано", add: "Добавить другую школу в этом городе", placeholder: "Выбери школу", city: "Сначала выбери город в настройках обучения ниже.", limit: "Можно сравнить не больше трёх школ. Сними отметку с одной, чтобы добавить другую.", minimum: "Выбери минимум две школы для сравнения.", reset: "При смене города список сравнения очищен.", remove: "Убрать", terms: "Условия сравнения", months: "мес.", change: "Изменить дату и срок", programme: "Кампус и программа", selectProgramme: "Выбери программу", price: "Учёба за выбранный срок", unknown: "Уточнить у школы", noProgramme: "Нет подтверждённого тарифа для этого кампуса. Запроси полный счёт школы.", schedule: "Для этой даты и длительности программа не подтверждена.", date: "Дата вне периода проверенного тарифа. Нужен новый счёт школы.", included: "Что включено в сумму", requirements: "Язык и условия поступления", deadline: "Срок подачи документов", housing: "Жильё и его стоимость", source: "Источник учебных сборов", checked: "Тариф проверен", coverage: "Период действия источника", school: "Официальный сайт школы ↗", choose: "Выбрать для моего маршрута", review: "Неизвестная цена не означает бесплатное обучение. Дата проверки относится только к тарифу. Уточни требования, сроки, жильё и актуальный счёт напрямую у школы.", saved: "Выбрано для маршрута. Проверь расчёт и сохрани его в аккаунт.", academic: "Подготовка к поступлению", career: "Японский для карьеры", culture: "Язык и культура", general: "Долгосрочный японский", application: "Рассмотрение заявления", admission: "Вступительный сбор", tuition: "Обучение", materials: "Материалы", facilities: "Обслуживание и инфраструктура", activities: "Мероприятия", package: "Учебный пакет", bookNote: "Включена верхняя граница примеров стоимости учебников; фактический комплект уточни у школы.", study: "Ставки за период обучения", intake: "Период набора" },
        en: { title: "Compare schools before choosing", intro: "Select 2–3 schools. City, duration and start date are shared; choose a campus and programme in each card. Only school fees are compared, excluding housing, flights and personal expenses.", mark: "Compare this school", compare: "Compare", count: "Selected", add: "Add another school in this city", placeholder: "Choose a school", city: "Choose a city in the study settings below first.", limit: "Compare up to three schools. Remove one before adding another.", minimum: "Select at least two schools to compare.", reset: "The comparison was cleared because the city changed.", remove: "Remove", terms: "Comparison conditions", months: "months", change: "Change date and duration", programme: "Campus and programme", selectProgramme: "Choose a programme", price: "School fees for this duration", unknown: "Ask the school", noProgramme: "No verified fees for this campus. Request a full school quote.", schedule: "This programme is not verified for the selected date and duration.", date: "Date outside the verified fee period. Request an updated quote.", included: "Included in the amount", requirements: "Language and admission requirements", deadline: "Application deadline", housing: "Housing and its cost", source: "School-fee source", checked: "Fees checked", coverage: "Source coverage", school: "Official school website ↗", choose: "Choose for my route", review: "An unknown price does not mean free tuition. The check date applies only to fees. Confirm requirements, deadlines, housing and your current invoice directly with the school.", saved: "Selected for your route. Review the estimate and save it to your account.", academic: "Academic preparation", career: "Career Japanese", culture: "Language and culture", general: "Long-term Japanese", application: "Application", admission: "Admission", tuition: "Tuition", materials: "Materials", facilities: "Facilities and management", activities: "Activities", package: "Study package", bookNote: "Includes the upper end of sample book costs; confirm your actual materials with the school.", study: "Rates for the study period", intake: "Intake period" },
        jp: { title: "学校を比較して選ぶ", intro: "2～3校を選択してください。都市・期間・開始日は共通です。各カードでキャンパスとコースを選びます。比較するのは学費のみで、住居・航空券・生活費は含みません。", mark: "比較に追加", compare: "比較する", count: "選択済み", add: "この都市の別の学校を追加", placeholder: "学校を選ぶ", city: "最初に下の留学設定で都市を選んでください。", limit: "比較できるのは3校までです。別の学校を追加するには1校を外してください。", minimum: "比較する学校を2校以上選んでください。", reset: "都市が変わったため比較リストをクリアしました。", remove: "外す", terms: "比較条件", months: "か月", change: "開始日と期間を変更", programme: "キャンパス・コース", selectProgramme: "コースを選んでください", price: "選択期間の学費", unknown: "学校に確認", noProgramme: "このキャンパスの確認済み料金はありません。学校に見積総額を依頼してください。", schedule: "この開始日と期間のコースは確認されていません。", date: "確認済み料金の適用期間外です。最新の見積を依頼してください。", included: "金額に含まれるもの", requirements: "日本語・入学条件", deadline: "出願締切", housing: "住居と費用", source: "学費の出典", checked: "学費の確認日", coverage: "資料の適用期間", school: "学校公式サイト ↗", choose: "自分のルートに選ぶ", review: "料金不明は無料という意味ではありません。確認日は学費のみが対象です。入学条件・締切・住居・最新の請求書は学校に直接確認してください。", saved: "ルートに選択しました。試算を確認し、アカウントに保存してください。", academic: "進学準備", career: "キャリア日本語", culture: "日本語・文化", general: "長期日本語", application: "選考料", admission: "入学金", tuition: "授業料", materials: "教材費", facilities: "施設・管理費", activities: "課外活動費", package: "学習パッケージ", bookNote: "教材費は学校の例の上限を計上しています。実際の教材は学校に確認してください。", study: "在学期間の料金", intake: "入学対象期間" }
    };
    const budgetCopy = {
        ru: { intro: "Сравни 2–3 школы: программы, требования, жильё и бюджет на весь срок. Данные по условиям дополнены для ISI Kyoto, ARC Kyoto и Kyoto Minsai; остальные школы пока заполнены частично.", review: "Цены, программы и правила могут меняться. Это ориентир для планирования, не оферта, гарантия поступления или визы. Перед подачей и оплатой проверь условия своего кампуса и запроси полный счёт. Проверка источника не подтверждает наличие мест.", budgetTitle: "Общие расходы для сравнения", budgetNote: "На одного человека, в иенах. Аренда и быт одинаковы для всех карточек — это твой сценарий, не стоимость общежития конкретной школы. Его цены смотри в карточке. Доход от подработки и стипендии не вычитаем.", defaults: "Если своих сумм ещё нет: аренда ¥41 000 (Tokyo ¥57 000), быт ¥64 000 — ориентиры на основе JASSO 2023. Перелёт ¥100 000, обустройство ¥150 000 и запас 15% — условные суммы для примера, не рыночные тарифы. Замени их своими.", rent: "Аренда / месяц, ¥", living: "Быт без аренды / месяц, ¥", flight: "Перелёт всего, ¥", setup: "Документы и обустройство, ¥", reserve: "Запас, %", sample: "Пример — измени под себя", routeValue: "Из твоего маршрута", ownValue: "Твой сценарий сравнения", breakdown: "Из чего складывается бюджет", total: "Ориентировочно на весь срок", partial: "Полного итога пока нет", missing: "Не хватает: ", tuition: "Учебные сборы", rentTotal: "Аренда за весь срок", livingTotal: "Быт за весь срок", reserveTotal: "Запас на непредвиденное", invalid: "Укажи целое неотрицательное число; запас — от 0 до 100%.", sourceFacts: "Источник условий ↗", factsChecked: "Проверено", summary: "Программы и сроки", schedules: "Сочетания срока и месяца старта", livingSource: "JASSO: источник ориентира на жизнь ↗", details: "Условия школы и источники", referencePrice: "Справочные учебные сборы, не текущий тариф", reference: "Справочник 2025; цену на выбранный год нужно подтвердить. Госмедстраховка из таблицы исключена из учебных сборов: учти её в расходах на быт, не дважды. Включены материалы, сборы и страхование студента из таблицы; дополнительные расходы уточни.", referenceTotal: "Пример общего бюджета по справочным сборам", referenceCoverage: "Документ 2025 · срок актуальности не подтверждён", advanced: "Углублённая подготовка (не для начинающих)", chooseReference: "Выбрать школу и уточнить счёт", referenceSave: "Школа и бытовые расходы перенесены. Справочную цену обучения не переносим как актуальную: введи полный счёт в расчёте ниже.", choose: "Выбрать и перенести расчёт", saved: "Школа и расходы перенесены. Проверь суммы и сохрани маршрут в аккаунт.", noTotal: "Выбери подходящую программу и проверь дату / срок. Неизвестные учебные сборы не считаются нулём.", extra: "В быт включи еду, коммунальные услуги, связь, транспорт, страховку и личные расходы. В обустройство — документы, переводы, экзамены, депозит, комиссии, мебель и временное жильё. Не учитывай один расход дважды; семейные расходы добавь отдельно." },
        en: { intro: "Compare 2–3 schools: programmes, requirements, housing and a whole-stay budget. Conditions are enriched for ISI Kyoto, ARC Kyoto and Kyoto Minsai; other schools are still partially documented.", review: "Prices, programmes and rules may change. This planning estimate is not an offer or an admission/visa guarantee. Confirm your campus conditions and request a full invoice before applying or paying. Checking a source does not confirm availability.", budgetTitle: "Shared comparison expenses", budgetNote: "One person, Japanese yen. Rent and living costs are identical across cards: your scenario, not a specific school's dorm price. Check accommodation information in each card. No assumed job income or scholarships are deducted.", defaults: "Without your own figures: rent ¥41,000 (Tokyo ¥57,000), other living costs ¥64,000 are based on JASSO 2023. Flights ¥100,000, setup ¥150,000 and a 15% reserve are illustrative assumptions, not market quotes. Replace with your figures.", rent: "Monthly rent, ¥", living: "Monthly living excluding rent, ¥", flight: "Flights in total, ¥", setup: "Documents and setup, ¥", reserve: "Reserve, %", sample: "Example — adjust for yourself", routeValue: "From your route", ownValue: "Your comparison scenario", breakdown: "Budget breakdown", total: "Estimated whole-stay budget", partial: "Full total not available yet", missing: "Missing: ", tuition: "School fees", rentTotal: "Rent for the whole stay", livingTotal: "Living for the whole stay", reserveTotal: "Contingency reserve", invalid: "Enter a non-negative whole number; reserve must be 0–100%.", sourceFacts: "Conditions source ↗", factsChecked: "Checked", summary: "Programmes and duration", schedules: "Duration and intake-month combinations", livingSource: "JASSO: living cost reference ↗", details: "School conditions and sources", referencePrice: "Reference school fees, not a current quote", reference: "2025 guide; confirm fees for your year. National health insurance is excluded from these school fees: include it in living costs, not twice. Includes listed materials, fees and student insurance; confirm additional charges.", referenceTotal: "Illustrative total using reference fees", referenceCoverage: "2025 document · validity not confirmed", advanced: "Advanced academic (not for beginners)", chooseReference: "Choose school and confirm invoice", referenceSave: "School and living expenses transferred. Reference tuition is not treated as current: enter a full school invoice in the calculator below.", choose: "Choose and transfer estimate", saved: "School and expenses transferred. Review the figures and save your route to your account.", noTotal: "Choose a suitable programme and check date/duration. Unknown school fees are not treated as zero.", extra: "Living costs should include food, utilities, phone, transport, insurance and personal expenses. Setup includes documents, translations, exams, deposits, fees, furniture and temporary housing. Avoid double counting; add family costs separately." },
        jp: { intro: "2〜3校のコース、条件、住居、全期間の予算を比較。ISI京都・ARC京都・京都民際の情報を追加しました。他校は情報が一部のみです。", review: "料金・コース・規則は変更される場合があります。計画用の概算であり、料金の確約や入学・査証の保証ではありません。出願・支払前にキャンパスへ条件と見積総額を確認してください。出典の確認日は空席の保証ではありません。", budgetTitle: "比較用の共通生活費", budgetNote: "1人分・日本円。家賃と生活費は各校共通の想定で、学校の寮費ではありません。各カードの住居情報を確認してください。未確定のアルバイト収入・奨学金は差し引きません。", defaults: "未入力時：家賃41,000円（東京57,000円）、その他生活費64,000円はJASSO 2023調査を基準。航空券100,000円、初期費用150,000円、予備費15%は計算例であり相場の見積ではありません。自分の金額に変更してください。", rent: "月額家賃（円）", living: "家賃以外の月額生活費（円）", flight: "航空券合計（円）", setup: "書類・生活準備（円）", reserve: "予備費（%）", sample: "計算例：自分の金額に変更", routeValue: "ルートの設定値", ownValue: "比較用の入力値", breakdown: "予算の内訳", total: "全期間の概算予算", partial: "総額はまだ計算できません", missing: "未入力：", tuition: "学費", rentTotal: "全期間の家賃", livingTotal: "全期間の生活費", reserveTotal: "予備費", invalid: "0以上の整数を入力。予備費は0〜100%。", sourceFacts: "条件の出典 ↗", factsChecked: "確認日", summary: "コース・期間", schedules: "期間・開始月の組合せ", livingSource: "JASSO：生活費の出典 ↗", details: "学校の条件・出典", referencePrice: "参考学費：現行料金ではありません", reference: "2025年資料。希望年度の料金は要確認。国民健康保険料はこの学費から除外し生活費に計上します。二重計上しないでください。資料の教材・諸費用・留学生保険を含み、追加料金は要確認。", referenceTotal: "参考学費による総予算の計算例", referenceCoverage: "2025年資料・適用期間未確認", advanced: "上級進学（初級者向けではありません）", chooseReference: "学校を選び見積を確認", referenceSave: "学校と生活費を反映しました。参考学費は現行料金として転記しません。下の計算欄に学校の見積総額を入力してください。", choose: "学校・試算を反映", saved: "学校と費用を反映しました。金額を確認し、アカウントに保存してください。", noTotal: "対応コース・日程・期間を確認してください。不明な学費を0円として扱いません。", extra: "生活費には食費・光熱費・通信・交通・保険・個人支出を含めます。初期費用には書類・翻訳・試験・敷金・手数料・家具・仮住まいを計上。二重計上を避け、家族の費用は別途追加してください。" }
    };
    for (const lang of Object.keys(copy)) Object.assign(copy[lang], budgetCopy[lang]);
    Object.assign(copy.ru, { intro: "Сравни 2–3 школы: программы, опубликованные цены и расходы на жизнь. Подробные условия и источники раскрываются по нажатию. Справочная цена не подтверждает доступность набора." });
    Object.assign(copy.en, { intro: "Compare 2–3 schools: programmes, published fees and living costs. Expand conditions and sources when needed. A reference price does not confirm intake availability." });
    Object.assign(copy.jp, { intro: "2〜3校の課程・公表料金・生活費を比較。条件・出典はクリックで展開。参考料金は入学枠の保証ではありません。" });
    const expenseKeys = ["rent", "living", "flight", "setup", "reserve"];
    const numeric = value => ["number", "string"].includes(typeof value) && String(value).trim() !== "" && Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 100000000 ? Number(value) : null;
    let overrides = {}, previousExpenses = {};
    function expenses(state) {
        const defaults = { rent: state.city === "Tokyo" ? 57000 : 41000, living: 64000, flight: 100000, setup: 150000, reserve: 15 };
        return Object.fromEntries(expenseKeys.map(key => [key, Object.hasOwn(overrides, key) ? overrides[key] : state[key] === null || state[key] === undefined ? defaults[key] : state[key]]));
    }
    function estimate(state, amounts, quote) {
        const missing = expenseKeys.filter(key => numeric(amounts[key]) === null || key === "reserve" && Number(amounts[key]) > 100);
        if (!["available", "reference"].includes(quote.status) || numeric(quote.total) === null) missing.unshift("tuition");
        if (missing.length) return { missing, budget: null };
        return { missing, budget: root.JSGStudyPlan.calculate({ ...state, ...amounts, tuition: quote.total, funds: 0 }) };
    }
    // Temporary comparison choices only; account data is written by the route's Save button.
    let city = null, selected = [], expanded = false;
    const programmes = new Map();
    function mount(result, getState, choose, language, busy = () => false, schoolType = null) {
        const c = copy[language] || copy.ru, catalog = root.JSGGuideCatalog;
        const schools = root.JSGStudyPlan.schools(catalog).filter(school => !schoolType || school.type === schoolType);
        const host = document.createElement("section");
        host.className = "school-compare"; host.id = "schoolCompare"; host.setAttribute("aria-labelledby", "schoolCompareTitle");
        result.querySelector(".study-plan").before(host);
        let status = "";
        const available = () => schools.filter(school => catalog.schoolCities(school).includes(getState().city));
        const model = school => {
            const state = getState(), amounts = expenses(state);
            const options = [...root.JSGSchoolFees.list(school.name, state.city), ...(root.JSGSchoolProfiles?.options(school.name, state.city) || [])];
            const optionId = options.some(option => option.id === programmes.get(school.id)) ? programmes.get(school.id) : "";
            const option = options.find(item => item.id === optionId);
            const quote = option?.reference ? root.JSGSchoolProfiles.quote(school.name, { ...state, feeOption: optionId }) : root.JSGSchoolFees.quote(school.name, { ...state, feeOption: optionId });
            return { state, amounts, options, optionId, option, quote, calculation: estimate(state, amounts, quote) };
        };
        function toggle(id, checked) {
            if (!panel.active() || !available().some(school => school.id === id)) return;
            if (checked && !selected.includes(id)) {
                if (selected.length >= 3) { status = c.limit; update(); return; }
                selected.push(id);
            } else if (!checked) selected = selected.filter(key => key !== id);
            status = ""; update();
        }
        const panel = root.JSGRouteLanguages.mountSchoolComparison(host, {
            toggle, busy,
            expand() { expanded = !expanded; update(); },
            expense(key, value) { overrides[key] = value; update(); },
            programme(id, value) { programmes.set(id, value); update(); },
            terms() {
                root.JSGRouteFlow?.go(1);
                const field = result.querySelector("#study-months");
                field?.scrollIntoView({ block: "center", behavior: "auto" }); field?.focus();
            },
            choose(id) {
                const school = available().find(item => item.id === id);
                if (busy() || !school || !selected.includes(id)) return;
                // Re-read the exact current campus, programme, date and expenses.
                const current = model(school);
                if (current.options.length && !current.optionId || current.calculation.missing.some(key => key !== "tuition")) { update(); return; }
                choose(id, current.option?.reference ? "" : current.optionId, { ...current.amounts });
                status = current.option?.reference ? c.referenceSave : c.saved; update();
            }
        });
        function projectCard(school) {
            const { state, options, optionId, quote, calculation } = model(school);
            const profile = root.JSGSchoolProfiles?.get(school.name, state.city);
            const priced = ["available", "reference"].includes(quote.status);
            return { id: school.id, name: catalog.campusName(school, state.city),
                summary: profile?.summary ? profile.summary.text[language] || profile.summary.text.ru : null,
                programme: optionId, options, quote, calculation, website: catalog.campusUrl(school, state.city),
                receipt: !priced && root.JSGTuitionEstimate ? root.JSGTuitionEstimate.comparisonData(school, state.city, state.months, language) : null,
                facts: ["summary", "fees", "requirements", "deadline", "housing"].map(key => {
                    const entry = profile?.[key];
                    return { key, text: entry ? entry.text[language] || entry.text.ru : c.unknown, source: entry?.source || null, checked: entry?.checked || null };
                })
            };
        }
        function update() {
            if (!panel.active()) return;
            const state = getState();
            if (city !== state.city) {
                if (city !== null && selected.length) status = c.reset;
                city = state.city; selected = []; programmes.clear(); expanded = false; overrides = {}; previousExpenses = {};
            }
            for (const key of expenseKeys) {
                if (Object.hasOwn(previousExpenses, key) && previousExpenses[key] !== state[key]) delete overrides[key];
                previousExpenses[key] = state[key];
            }
            const local = available(), amounts = expenses(state);
            selected = selected.filter(id => local.some(school => school.id === id)).slice(0, 3);
            root.JSGRouteLanguages.resultCatalogueFor(result.querySelector(".route-catalog"))?.comparison({
                selected: [...selected], available: local.map(school => school.id), label: c.mark
            }, toggle);
            panel.update({ language, copy: c, city: state.city, start: state.start, months: state.months, status, expanded, busy: busy(),
                available: local.map(school => ({ id: school.id, name: catalog.campusName(school, state.city) })), selected: [...selected],
                expenses: expenseKeys.map(key => ({ key, value: amounts[key], origin: Object.hasOwn(overrides, key) ? "ownValue" : state[key] === null || state[key] === undefined ? "sample" : "routeValue",
                    invalid: numeric(amounts[key]) === null || key === "reserve" && Number(amounts[key]) > 100 })),
                cards: city && expanded && selected.length >= 2 ? selected.map(id => projectCard(local.find(school => school.id === id))) : []
            });
        }
        update(); return { update };
    }
    root.JSGSchoolCompare = Object.freeze({ mount, estimate, reset() { city = null; selected = []; programmes.clear(); expanded = false; overrides = {}; previousExpenses = {}; } });
})(globalThis);
