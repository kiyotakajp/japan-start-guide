/* Final-step presentation. No answers, dates or financial values are written here. */
(function (root) {
    "use strict";
    const copy = {
        ru: { subtitle: "Твой план на одной странице", hint: "Все выбранные этапы, сроки и расходы собраны вместе. Неизвестные суммы отмечены отдельно." },
        en: { subtitle: "Your plan at a glance", hint: "Your selected stages, dates and costs in one place. Unknown amounts are marked separately." },
        jp: { subtitle: "プランをひと目で", hint: "選択した段階・日程・費用をまとめました。不明な金額は別に表示しています。" }
    };
    function update(result, language) {
        if (!result.classList.contains("route-journey") || !root.JSGJourneyNext) return;
        const c = copy[language] || copy.ru, active = result.dataset.flowPage === "plan";
        const heading = result.querySelector(".flow-heading");
        let subtitle = result.querySelector(".plan-heading-note");
        if (!subtitle) {
            subtitle = document.createElement("p"); subtitle.className = "plan-heading-note";
            heading.after(subtitle);
        }
        subtitle.textContent = c.subtitle; subtitle.hidden = !active;
        const navigation = root.JSGRouteLanguages.flowNavigationFor(result);
        navigation?.level(active ? 1 : undefined);
        if (active) navigation?.hint(c.hint);
        const mark = (element, key) => { if (element) element.dataset.planDetail = key; };
        mark(result.querySelector(".result-details"), "stages");
        mark(result.querySelector(".journey-housing-report"), "housing");
        mark(result.querySelector(".study-budget")?.closest(".flow-details"), "budget");
        mark(result.querySelector("[data-flow-expenses]"), "expenses");
        mark(result.querySelector(".study-timeline")?.closest(".flow-details"), "timeline");
        mark(result.querySelector(".route-result-grid")?.closest(".flow-details"), "reasons");
        mark(result.querySelector(".school-inquiry"), "inquiry");
        // Move the existing print control (and its listener), not a second action.
        const actions = result.querySelector(".route-result-actions"), tools = result.querySelector(".study-tools");
        if (actions && tools && !actions.contains(tools)) actions.append(tools);
    }
    root.JSGJourneySummary = Object.freeze({ update });
})(globalThis);
