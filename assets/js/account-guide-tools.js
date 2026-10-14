/* Guide scenarios are planning information, never ledger entries or actual savings. */
(function () {
    "use strict";
    const copy = {
        ru: {title:"Сценарий зарплаты на месяц", empty:"Посчитай зарплату после удержаний и расходов в гиде и сохрани сценарий. Он появится здесь отдельно от денежных операций.", net:"После удержаний", remaining:"После указанных расходов", note:"Сохранённый расчёт по введённым данным, не полученный доход и не налоговый прогноз. Не изменяет баланс, цель или накопления.", open:"Открыть расчёт зарплаты →", saved:"Снимок от", invalid:"Сохранённый сценарий не удалось прочитать. Открой расчёт и сохрани его заново."},
        en: {title:"Monthly salary scenario", empty:"Calculate pay after deductions and expenses in the guide and save a scenario. It appears here separately from money transactions.", net:"After deductions", remaining:"After entered expenses", note:"A saved calculation from entered figures, not received income or a tax forecast. It does not change the balance, target or savings.", open:"Open salary calculation →", saved:"Snapshot dated", invalid:"The saved scenario could not be read. Open the calculation and save it again."},
        jp: {title:"月の給与シナリオ", empty:"ガイドで控除・生活費後の給与を計算して保存すると、収支記録とは別にここへ表示されます。", net:"控除後", remaining:"入力した生活費の後", note:"入力値による保存済み計算で、実際の入金や税額予測ではありません。残高・目標・貯金を変更しません。", open:"給与計算を開く →", saved:"保存日", invalid:"保存した計算を読み取れませんでした。計算ページで再保存してください。"}
    };
    function parseSalary(metadata) {
        if (!metadata || metadata.version !== 1 || metadata.kind !== "guide-tool") return null;
        const values = metadata.values;
        if (!values || typeof values !== "object" || Array.isArray(values)) return null;
        const keys = ["gross", "insurance", "incomeTax", "residentTax", "other", "expenses"];
        if (!keys.every(key => typeof values[key] === "string" && /^\d+(?:\.\d+)?$/.test(values[key].trim()) && Number.isInteger(Number(values[key])) && Number(values[key]) <= 100000000)) return null;
        const deductions = Number(values.insurance) + Number(values.incomeTax) + Number(values.residentTax) + Number(values.other);
        if (deductions > Number(values.gross)) return null;
        return {net:Number(values.gross) - deductions, remaining:Number(values.gross) - deductions - Number(values.expenses)};
    }
    function node(tag, text, className) { const n = document.createElement(tag); n.textContent = text; if (className) n.className = className; return n; }
    function render() {
        const host = document.getElementById("guideSalaryScenario");
        if (!host) return;
        host.replaceChildren();
        if (!accountState.user) { host.hidden = true; return; }
        host.hidden = false;
        const c = copy[currentLanguage] || copy.ru;
        host.append(node("h2", c.title));
        const saved = accountState.savedItems.find(x => x.itemType === "study" && x.itemKey === "tool:salary");
        const result = saved && parseSalary(saved.metadata);
        if (result) {
            const values = node("div", "", "planner-insights");
            for (const [label, amount] of [[c.net, result.net], [c.remaining, result.remaining]]) {
                const item = node("div", ""); item.append(node("span", label), node("strong", formatMoney(amount, "JPY"))); values.append(item);
            }
            host.append(values, node("p", c.note, "planner-muted"));
            const stamp = typeof saved.metadata.savedAt === "string" ? new Date(saved.metadata.savedAt) : null;
            if (stamp && Number.isFinite(stamp.getTime())) host.append(node("p", `${c.saved}: ${stamp.toLocaleDateString(currentLanguage === "jp" ? "ja-JP" : currentLanguage === "en" ? "en-US" : "ru-RU")}`, "planner-muted"));
        } else host.append(node("p", saved ? c.invalid : c.empty, "planner-muted"));
        const link = node("a", c.open, "planner-link"); link.href = "guide.html#salary"; host.append(link);
    }
    window.JSGAccountGuideTools = Object.freeze({render, parseSalary});
    window.addEventListener("languageChanged", render);
})();
