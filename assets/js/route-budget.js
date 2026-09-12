/* Planning estimates, never an invoice. Unknown costs are not zero. */
(function (root) {
    "use strict";
    const source = "https://www.studyinjapan.go.jp/en/life/cost-of-living/";
    const defaults = Object.freeze({ food: 32000, utilities: 8000, transport: 4000, health: 3000, personal: 17000 });
    const number = value => ["string", "number"].includes(typeof value) && String(value).trim() !== "" && Number.isSafeInteger(Number(value)) && Number(value) >= 0 && Number(value) <= 100000000 ? Number(value) : null;
    const copy = {
        ru: { start: "Подготовить к приезду", total: "На весь срок", partial: "Пока учтена только часть расходов", estimate: "Ориентировочный бюджет", startNote: "На старте резервируем всю указанную стоимость учёбы, перелёт, обустройство и первые {n} мес. жизни, с запасом. Это часть общего бюджета, не дополнительная сумма и не график оплаты школы.", startupMonths: "Запас на жизнь к приезду", months: "мес.", missing: "Ещё не учтено: ", tuition: "Обучение и учебные сборы", rent: "Жильё", living: "Жизнь без аренды", food: "Еда", utilities: "Коммунальные расходы", transport: "Транспорт", health: "Страхование и медицина", personal: "Личные расходы и досуг", flight: "Перелёт", setup: "Документы и обустройство", extras: "Дополнительные сборы школы", reserve: "Непредвиденные расходы", unknown: "Уточнить", official: "Таблица школы для выбранных условий", reference: "Справочная цена — актуальность уточни", manual: "Твоя сумма", scenario: "Плановый ориентир / твои настройки", source: "Тарифы и состав сборов ↗", caution: "Цены и условия могут меняться. Проверь полный счёт, набор и дополнительные сборы на сайте школы. Годовая цена не умножается автоматически на длительность программы.", insurance: "Госмедстраховка из таблицы Minsai исключена из учебных сборов: она учитывается в расходах на жизнь.", monthly: "На жизнь в месяц", gap: "Осталось накопить на весь срок", fundsMissing: "Укажи свои средства, чтобы увидеть, сколько ещё накопить.", edit: "Настроить расходы", details: "Разбить расходы на жизнь", bundle: "Одной суммой", categories: "По категориям", categoriesNote: "Вместо общей суммы, не дополнительно к ней. Начальные значения — JASSO 2023: еда 32 000, коммунальные 8 000, транспорт 4 000, страхование и медицина 3 000, личные расходы и досуг 17 000 ¥/мес. Это не текущие тарифы; замени своими.", extraNote: "Только сборы сверх учтённой учебной суммы. Если всё включено, введи 0. Для справочной цены состав нужно уточнить. При смене школы или курса это поле очищается.", perMonth: "¥ / месяц", extrasInput: "Сборы сверх учебной суммы, ¥", sourceLiving: "Источник ориентиров: JASSO, исследование 2023 ↗", range: "Диапазон зависит от программы и состава сборов; это не подтверждение наличия курса или мест." },
        en: { start: "Prepare before arrival", total: "For the entire stay", partial: "Only part of the costs is included", estimate: "Estimated budget", startNote: "Reserve all listed study fees, flights, setup and the first {n} months of living costs, with contingency. This is part of the full budget, not an additional amount or the school's payment schedule.", startupMonths: "Living-cost buffer on arrival", months: "months", missing: "Not yet included: ", tuition: "Tuition and school fees", rent: "Housing", living: "Living costs excluding rent", food: "Food", utilities: "Utilities", transport: "Transport", health: "Insurance and medical care", personal: "Personal costs and leisure", flight: "Flights", setup: "Documents and setup", extras: "Additional school charges", reserve: "Contingency", unknown: "Confirm amount", official: "School fee table for selected conditions", reference: "Reference fees — confirm current rates", manual: "Your amount", scenario: "Planning estimate / your settings", source: "Fees and included charges ↗", caution: "Fees and conditions may change. Check the full invoice, intake and extra charges with the school. Annual fees are not automatically multiplied by programme length.", insurance: "National health insurance in Minsai's table is excluded from study fees here: it belongs in living costs.", monthly: "Monthly living costs", gap: "Still to save for the full stay", fundsMissing: "Enter your available funds to see how much is still needed.", edit: "Adjust costs", details: "Break down living costs", bundle: "One total", categories: "By category", categoriesNote: "Replaces the single total; it is not added on top. JASSO 2023 starting figures: food 32,000, utilities 8,000, transport 4,000, insurance and medical care 3,000, personal costs and leisure 17,000 yen/month. Not current quotes; replace with your own figures.", extraNote: "Only charges beyond the included study amount. Enter 0 if everything is included. Confirm coverage of reference prices. Changing school or course clears this field.", perMonth: "¥ / month", extrasInput: "Charges beyond study amount, ¥", sourceLiving: "Starting estimates: JASSO 2023 survey ↗", range: "The range depends on programme and included fees; it does not confirm course availability or places." },
        jp: { start: "来日前に準備する資金", total: "滞在全期間の予算", partial: "まだ一部の費用のみ計上", estimate: "概算予算", startNote: "表示学費全額・航空券・初期費用・最初の{n}か月の生活費と予備費を確保する想定です。総予算の一部であり、追加費用や学校の支払日程ではありません。", startupMonths: "来日時の生活費の準備期間", months: "か月", missing: "未計上：", tuition: "学費・学校諸費用", rent: "住居費", living: "家賃以外の生活費", food: "食費", utilities: "光熱費", transport: "交通費", health: "保険・医療費", personal: "個人支出・娯楽", flight: "航空券", setup: "書類・生活準備", extras: "学校の追加費用", reserve: "予備費", unknown: "要確認", official: "選択条件に対応する学校料金表", reference: "参考料金・最新料金は要確認", manual: "入力した金額", scenario: "計画用の目安・設定値", source: "学費・諸費用の詳細 ↗", caution: "費用・条件は変わる場合があります。学校に総請求額・入学時期・追加費用を確認してください。年額をコース年数で自動的に掛け合わせません。", insurance: "民際の表の国民健康保険料は学費から除外し、生活費として計上します。", monthly: "毎月の生活費", gap: "全期間の追加貯蓄額", fundsMissing: "手元資金を入力すると不足額を表示します。", edit: "費用を調整", details: "生活費を項目別に設定", bundle: "合計金額で入力", categories: "項目別に入力", categoriesNote: "合計額を置き換えます。二重加算しません。初期値はJASSO 2023調査：食費32,000円、光熱費8,000円、交通費4,000円、保険・医療費3,000円、個人支出・娯楽17,000円／月。最新の見積ではありません。自分の金額に変更してください。", extraNote: "計上済みの学費以外の追加費用のみ入力。すべて含まれる場合は0。参考料金の対象範囲は要確認。学校・コース変更時にリセットします。", perMonth: "円／月", extrasInput: "学費以外の追加費用（円）", sourceLiving: "初期値の出典：JASSO 2023調査 ↗", range: "コース・諸費用の範囲による概算幅です。コース開講や空き状況を保証しません。" }
    };
    function normalize(value) {
        return { version: 1, startupMonths: [1, 3, 6].includes(Number(value?.startupMonths)) ? Number(value.startupMonths) : 3,
            extras: number(value?.extras), livingParts: value?.livingParts && typeof value.livingParts === "object" ? Object.fromEntries(Object.keys(defaults).map(key => [key, number(value.livingParts[key])])) : null };
    }
    function tuition(state, school) {
        if (!school) return { low: null, high: null, status: "unknown", sources: [] };
        const entered = number(state.tuition);
        if (entered !== null && state.feeMode !== "official") return { low: entered, high: entered, status: "manual", sources: [] };
        const quote = root.JSGSchoolFees?.quote(school.name, state);
        if (state.feeMode === "official" && quote?.status === "available") return { low: quote.low, high: quote.total, status: "official", sources: [quote.option.source] };
        const reference = root.JSGTuitionEstimate?.get(school.name, state.city, state.months);
        if (reference?.status !== "estimate" || reference.firstYear && Number(state.months) !== 12) return { low: null, high: null, status: "unknown", sources: [] };
        // Minsai's published package contains NHI; our living-cost allowance already includes it.
        const insurance = reference.insurance ? 18000 * Number(state.months) / 12 : 0;
        return { low: Math.max(0, reference.low - insurance), high: Math.max(0, reference.high - insurance), status: "reference", insurance: Boolean(insurance), sources: [...new Map(reference.items.map(item => [item.source.url, item.source])).values()] };
    }
    function calculate(state, school, now) {
        const base = root.JSGStudyPlan.calculate(state, now);
        if (!base) return null;
        const options = normalize(state.budgetOptions), fee = tuition(state, school);
        const months = Number(state.months), startupMonths = Math.min(months, options.startupMonths);
        const lines = [];
        const add = (key, amount, monthly = false, status = "scenario", high = amount) => lines.push({ key, low: amount === null ? null : amount * (monthly ? months : 1), high: high === null ? null : high * (monthly ? months : 1), startupLow: amount === null ? null : amount * (monthly ? startupMonths : 1), startupHigh: high === null ? null : high * (monthly ? startupMonths : 1), monthly: monthly ? amount : null, status });
        add("tuition", fee.low, false, fee.status, fee.high);
        // A manually entered full quote already includes mandatory fees. References need an explicit check.
        const extras = options.extras ?? (fee.status === "manual" ? 0 : null);
        add("extras", extras, false, extras === null ? "unknown" : "manual");
        add("rent", number(state.rent), true);
        if (options.livingParts) for (const key of Object.keys(defaults)) add(key, options.livingParts[key], true);
        else add("living", number(state.living), true);
        add("flight", number(state.flight), false, "manual"); add("setup", number(state.setup), false, "manual");
        const missing = lines.filter(line => line.low === null).map(line => line.key);
        const sum = key => lines.reduce((total, line) => total + (line[key] ?? 0), 0);
        const low = sum("low"), high = sum("high"), startupLow = sum("startupLow"), startupHigh = sum("startupHigh");
        const reserve = amount => Math.ceil(amount * Number(state.reserve) / 100);
        const totalLow = low + reserve(low), total = high + reserve(high);
        const funds = number(state.funds), complete = missing.length === 0;
        const gap = complete && funds !== null ? Math.max(0, total - funds) : null;
        const monthlyLines = lines.filter(line => ["rent", "living", ...Object.keys(defaults)].includes(line.key));
        return { ...base, version: 1, missing, complete, totalLow, total, subtotal: high, contingency: reserve(high), contingencyLow: reserve(low), startupLow: startupLow + reserve(startupLow), startup: startupHigh + reserve(startupHigh), startupMonths, monthly: monthlyLines.some(line => line.monthly === null) ? null : monthlyLines.reduce((sum, line) => sum + line.monthly, 0), gap, monthlySavings: gap !== null && base.monthsLeft ? Math.ceil(gap / base.monthsLeft) : null, lines, tuition: fee, source };
    }
    const escape = value => String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
    function render(host, budget, language) {
        const c = copy[language] || copy.ru;
        const money = value => value === null ? c.unknown : new Intl.NumberFormat(language === "jp" ? "ja-JP" : language === "en" ? "en-US" : "ru-RU", { style: "currency", currency: "JPY", maximumFractionDigits: 0 }).format(value);
        const range = (low, high) => low === high ? money(high) : `${money(low)} – ${money(high)}`;
        const card = (title, low, high) => `<div class="route-budget-total"><span>${escape(title)}</span><strong>${escape(range(low, high))}</strong><small>${escape(budget.complete ? c.estimate : c.partial)}</small></div>`;
        const rows = [...budget.lines, { key: "reserve", low: budget.contingencyLow, high: budget.contingency, status: "scenario" }];
        host.innerHTML = `<div class="route-budget-totals">${card(c.start, budget.startupLow, budget.startup)}${card(c.total, budget.totalLow, budget.total)}</div><p class="route-budget-assumption">${escape(c.startNote.replace("{n}", budget.startupMonths))}</p>${budget.missing.length ? `<p class="study-missing">${escape(c.missing + budget.missing.map(key => c[key]).join(" · "))}</p>` : ""}<dl class="study-breakdown">${rows.map(line => `<div><dt>${escape(c[line.key])}<small>${escape(line.low === null ? c.unknown : c[line.status])}</small></dt><dd>${escape(range(line.low, line.high))}</dd></div>`).join("")}</dl><div class="study-stats"><div><span>${escape(c.monthly)}</span><strong>${escape(money(budget.monthly))}</strong></div>${budget.gap !== null ? `<div><span>${escape(c.gap)}</span><strong>${escape(money(budget.gap))}</strong></div>` : ""}</div><p class="route-budget-caution">${escape(c.caution)}</p>${budget.tuition.insurance ? `<p>${escape(c.insurance)}</p>` : ""}${budget.tuition.low !== budget.tuition.high ? `<p>${escape(c.range)}</p>` : ""}${budget.tuition.sources.filter(item => /^https:\/\//.test(item.url)).map(item => `<a class="route-budget-source" href="${escape(item.url)}" target="_blank" rel="noopener noreferrer">${escape(c.source)}</a>`).join("")}`;
    }
    function controls(form, state, language) {
        const c = copy[language] || copy.ru, options = normalize(state.budgetOptions);
        state.budgetOptions = options;
        const expenses = form.querySelectorAll("fieldset")[1];
        const extra = document.createElement("div"); extra.className = "study-fields route-budget-controls";
        extra.innerHTML = `<label>${escape(c.startupMonths)}<select name="budgetStartup">${[1, 3, 6].map(n => `<option value="${n}"${n === options.startupMonths ? " selected" : ""}>${n} ${escape(c.months)}</option>`).join("")}</select></label><label>${escape(c.extrasInput)}<input name="budgetExtras" type="number" min="0" max="100000000" step="1" inputmode="numeric" value="${options.extras ?? ""}" placeholder="${escape(c.unknown)}" aria-describedby="budget-extras-help"><small id="budget-extras-help">${escape(c.extraNote)}</small></label>`;
        expenses.append(extra);
        const details = document.createElement("details"); details.className = "route-budget-living";
        details.innerHTML = `<summary>${escape(c.details)}</summary><label>${escape(c.details)}<select name="budgetLivingMode"><option value="bundle">${escape(c.bundle)}</option><option value="categories"${options.livingParts ? " selected" : ""}>${escape(c.categories)}</option></select></label><div class="study-fields" data-living-parts${options.livingParts ? "" : " hidden"}>${Object.keys(defaults).map(key => `<label>${escape(c[key])} · ${escape(c.perMonth)}<input name="budget-${key}" type="number" min="0" max="100000000" step="1" inputmode="numeric" value="${options.livingParts ? options.livingParts[key] ?? "" : defaults[key]}"></label>`).join("")}</div><p>${escape(c.categoriesNote)}</p><a href="${source}" target="_blank" rel="noopener noreferrer">${escape(c.sourceLiving)}</a>`;
        form.elements.living.closest("label").after(details);
        const syncLiving = () => {
            form.elements.living.readOnly = Boolean(options.livingParts);
            details.querySelector("[data-living-parts]").hidden = !options.livingParts;
            for (const key of Object.keys(defaults)) form.elements[`budget-${key}`].disabled = !options.livingParts;
            if (options.livingParts) {
                const values = Object.values(options.livingParts);
                state.living = values.some(x => x === null) ? null : values.reduce((sum, n) => sum + n, 0);
                form.elements.living.value = state.living ?? "";
            }
        };
        syncLiving();
        return { change(field) {
            // The comparison can explicitly replace the aggregate even while it is read-only in this UI.
            if (field.name === "living" && options.livingParts) { options.livingParts = null; form.elements.budgetLivingMode.value = "bundle"; syncLiving(); return false; }
            if (field.name === "budgetStartup") options.startupMonths = Number(field.value);
            else if (field.name === "budgetExtras") options.extras = number(field.value);
            else if (field.name === "budgetLivingMode") options.livingParts = field.value === "categories" ? Object.fromEntries(Object.keys(defaults).map(key => [key, number(form.elements[`budget-${key}`].value)])) : null;
            else if (field.name.startsWith("budget-") && options.livingParts) options.livingParts[field.name.slice(7)] = number(field.value);
            else return false;
            syncLiving(); return true;
        }, resetFees() { options.extras = null; form.elements.budgetExtras.value = ""; } };
    }
    root.JSGRouteBudget = Object.freeze({ normalize, calculate, controls, render, defaults });
})(globalThis);
