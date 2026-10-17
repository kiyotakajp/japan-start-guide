/* Presentation and inline conversions only. JSGTripBudget remains the yen authority. */
(function () {
    "use strict";
    const root = document.getElementById("tripBudgetCalculator");
    const api = window.JSGVisitorTools;
    if (!root || !api) return;
    const $ = id => document.getElementById(id);
    const select = $("tripCurrencySelect"), manual = $("tripManualRateInput");
    const copy = {
        parameters: ["Параметры поездки", "Trip settings", "旅行の条件"],
        parametersHint: ["Заполни поля, чтобы получить расчёт", "Enter your details for an estimate", "条件を入力して費用を確認"],
        reset: ["Сбросить всё", "Reset all", "リセット"], basics: ["Основное", "The basics", "基本情報"],
        comfort: ["Стиль и комфорт", "Style & comfort", "旅行スタイルと宿泊"], route: ["Маршрут", "Itinerary", "ルート"],
        extras: ["Дополнительно", "Extras", "その他"], calculate: ["Рассчитать бюджет", "Calculate budget", "予算を計算"],
        private: ["Без регистрации. Изменения сохраняются только в этом браузере.", "No sign-up. Changes are saved only in this browser.", "登録不要。変更はこのブラウザにのみ保存されます。"],
        draftSaved: ["Параметры сохранены в этом браузере. Можно вернуться позже.", "Settings saved in this browser. You can come back later.", "条件をこのブラウザに保存しました。後から再開できます。"],
        draftRestored: ["Восстановлены параметры прошлой поездки. Проверь даты перед расчётом.", "Previous trip settings restored. Check the dates before calculating.", "前回の旅行条件を復元しました。計算前に日付をご確認ください。"],
        draftCleared: ["Параметры сброшены, сохранённый черновик удалён из этого браузера.", "Settings reset; the saved draft was removed from this browser.", "条件をリセットし、このブラウザの下書きを削除しました。"],
        draftUnavailable: ["Браузер не разрешает сохранять параметры. Расчёт работает, но после закрытия данные могут потеряться.", "This browser cannot save settings. Estimates work, but your inputs may be lost after leaving.", "ブラウザに保存できません。計算はできますが、画面を離れると入力が失われる場合があります。"],
        draftInvalid: ["Не все сохранённые параметры удалось восстановить. Проверь поля перед расчётом.", "Some saved settings could not be restored. Check the fields before calculating.", "保存された条件の一部を復元できませんでした。計算前に入力欄をご確認ください。"],
        estimateHint: ["Ориентир с учётом дат и сезона", "An estimate adjusted for dates and season", "日程・季節を考慮した目安"],
        total: ["Итого на поездку", "Total for your trip", "旅行全体の合計"],
        currency: ["Валюта пересчёта", "Display currency", "換算先の通貨"], breakdown: ["Разбивка расходов", "Cost breakdown", "費用の内訳"],
        retry: ["Повторить загрузку курса", "Retry exchange rate", "レートを再取得"],
        ownRate: ["Указать свой курс", "Use my own rate", "自分のレートを入力"],
        rateHint: ["Пустое поле — справочный курс. Пересчёт без комиссий банка.", "Leave blank for the reference rate. Bank fees are excluded.", "空欄なら参考レートを使用。銀行手数料は含みません。"],
        loading: ["Загружаю справочный курс…", "Loading reference rate…", "参考レートを取得中…"],
        unavailable: ["Курс недоступен. Расчёт в иенах работает — повтори загрузку или укажи свой курс.", "Rate unavailable. Yen estimates still work — retry or enter your own rate.", "レートを取得できません。円の計算は利用できます。再取得するか自分のレートを入力してください。"],
        invalidRate: ["Укажи положительный курс: сколько выбранной валюты за 1 JPY.", "Enter a positive rate: selected currency per 1 JPY.", "1 JPYあたりの換算先通貨を正の数で入力してください。"],
        manualRate: ["По твоему курсу", "Using your rate", "入力したレート"],
        stale: ["Сохранённый курс — проверь перед оплатой", "Saved rate — check before paying", "保存済みレート・支払前に再確認"],
        rateDate: ["Курс на", "Rate dated", "レート日付"],
        source: ["Источник: Frankfurter", "Source: Frankfurter", "出典：Frankfurter"],
        noFees: ["Приблизительно, без комиссий", "Approximate, excluding fees", "手数料を含まない概算"],
        yenOnly: ["Основной расчёт — в японских иенах (JPY).", "The original estimate is in Japanese yen (JPY).", "元の計算は日本円（JPY）です。"],
        noDates: ["Даты не выбраны", "No dates selected", "日付未選択"]
    };
    const language = () => window.appI18n?.getLanguage() || "ru";
    const text = key => copy[key][{ru: 0, en: 1, jp: 2}[language()] ?? 0];
    const locale = () => ({ru: "ru-RU", en: "en-US", jp: "ja-JP"}[language()] || "ru-RU");
    const symbols = { tripFlightRange: "tl-plane", tripStayRange: "tl-house", tripFoodRange: "tl-food", tripTransportRange: "tl-train", tripActivitiesRange: "tl-camera", tripExtrasRange: "tb-shield", tripReserveRange: "tl-bag", tripPerPersonRange: "tb-person", tripPerDayRange: "tb-calendar" };
    function icon(id) {
        const node = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        node.setAttribute("class", "tl-icon tb-line-icon"); node.setAttribute("aria-hidden", "true");
        const use = document.createElementNS(node.namespaceURI, "use"); use.setAttribute("href", `#${id}`); node.append(use);
        return node;
    }
    function decorate() {
        for (const [id, symbol] of Object.entries(symbols)) {
            const value = $(id); if (!value) continue;
            const row = value.parentElement;
            if (!row.querySelector(".tb-line-icon")) row.prepend(icon(symbol));
            if (!row.querySelector("[data-trip-converted]")) {
                const out = document.createElement("small"); out.dataset.tripConverted = id; row.append(out);
            }
        }
        const info = $("tripBudgetTips").querySelector("p");
        if (info && !info.querySelector("svg")) info.prepend(icon("tb-info"));
    }
    function render() {
        if (!window.document || !root.isConnected) return;
        decorate();
        const draftCopy = { saved: "draftSaved", restored: "draftRestored", cleared: "draftCleared", unavailable: "draftUnavailable", invalid: "draftInvalid" };
        const draftNote = root.querySelector('[data-budget-copy="private"]');
        if (draftNote) draftNote.textContent = text(draftCopy[$("tripBudgetForm").dataset.draftStatus] || "private");
        const state = api.getRateState(), code = select.value, item = state.rates[code];
        const own = manual.value !== "" || manual.validity.badInput;
        const factor = own ? Number(manual.value) : item?.rate;
        const valid = Number.isFinite(factor) && factor > 0 && factor <= 1e6 && !manual.validity.badInput;
        const format = value => new Intl.NumberFormat(locale(), { style: "currency", currency: code, maximumFractionDigits: 0 }).format(value);
        for (const out of root.querySelectorAll("[data-trip-converted]")) {
            const values = api.parseYen($(out.dataset.tripConverted)?.textContent || "");
            out.hidden = code === "JPY";
            out.textContent = code !== "JPY" && valid && values ? `≈ ${format(values[0] * factor)}${values.length > 1 && values[0] !== values[1] ? ` – ${format(values[1] * factor)}` : ""}` : "—";
        }
        manual.setAttribute("aria-invalid", String(own && !valid));
        const status = $("tripCurrencyStatus");
        status.replaceChildren();
        const message = code === "JPY" ? text("yenOnly") : own ? valid ? `${text("manualRate")} · 1 JPY = ${factor} ${code}` : text("invalidRate") : item ? `${text("rateDate")} ${item.date} · ${text("noFees")}${state.failed || state.stale ? ` · ${text("stale")}` : ""}` : state.loading ? text("loading") : text("unavailable");
        status.append(document.createTextNode(message));
        if (code !== "JPY" && item && !own) {
            const link = document.createElement("a"); link.href = "https://frankfurter.dev/"; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = text("source"); status.append(" · ", link);
        }
        $("tripCurrencyRetry").hidden = code === "JPY" || own || (!state.failed && !state.stale && Boolean(item));
        $("tripCurrencyRetry").disabled = state.loading;
        $("tripManualRate").hidden = code === "JPY";
        $("tripManualLabel").textContent = `1 JPY = … ${code}`;
        const start = $("tripStartDate").value, end = $("tripEndDate").value;
        $("tripDateBadge").textContent = start && end ? `${start} → ${end}` : text("noDates");
    }
    function translate() {
        root.querySelectorAll("[data-budget-copy]").forEach(node => { node.textContent = text(node.dataset.budgetCopy); });
        render();
    }
    function load(force = false) { if (select.value !== "JPY" && manual.value === "") api.requestRates(force); }
    try { const saved = localStorage.getItem("jsg-currency-v1"); if ([...select.options].some(option => option.value === saved)) select.value = saved; } catch { /* Optional preference. */ }
    select.addEventListener("change", () => {
        manual.value = ""; $("tripManualRate").open = false;
        try { localStorage.setItem("jsg-currency-v1", select.value); } catch { /* Optional preference. */ }
        render(); load();
    });
    manual.addEventListener("input", render);
    $("tripCurrencyRetry").addEventListener("click", () => load(true));
    $("tripBudgetDetails").addEventListener("toggle", () => { if (window.document && root.isConnected && $("tripBudgetDetails").open) { render(); load(); } });
    window.addEventListener("languageChanged", translate);
    window.addEventListener("jsg:trip-budget-updated", render);
    window.addEventListener("jsg:trip-draft-updated", render);
    window.addEventListener("jsg:exchange-rates-updated", render);
    translate();
    if ($("tripBudgetDetails").open) load();
})();
